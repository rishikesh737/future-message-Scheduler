/* Amplify Params - DO NOT EDIT
    ENV
    REGION
    API_FUTUREMESSAGEAPP_GRAPHQLAPIIDOUTPUT
    API_FUTUREMESSAGEAPP_GRAPHQLAPIENDPOINTOUTPUT
    API_FUTUREMESSAGEAPP_GRAPHQLAPIKEYOUTPUT
    STORAGE_S3FUTUREMESSAGEAPP_BUCKETNAME
    MESSAGE_TABLE_NAME
    MESSAGE_BUCKET_NAME
Amplify Params - DO NOT EDIT */

const AWS = require('aws-sdk');
const { SESClient, SendEmailCommand } = require("@aws-sdk/client-ses");
const { DynamoDBClient, ScanCommand, UpdateItemCommand } = require("@aws-sdk/client-dynamodb");
const { S3Client, GetObjectCommand } = require("@aws-sdk/client-s3");
const { fromEnv } = require("@aws-sdk/credential-provider-env");

const ses = new SESClient({
    region: process.env.REGION,
    credentials: fromEnv()
});
const ddb = new DynamoDBClient({
    region: process.env.REGION,
    credentials: fromEnv()
});
const s3 = new S3Client({
    region: process.env.REGION,
    credentials: fromEnv()
});

exports.handler = async (event) => {
    console.log(`EVENT: ${JSON.stringify(event)}`);

    try {
        const now = new Date().toISOString();
        const params = {
            TableName: process.env.MESSAGE_TABLE_NAME,
            FilterExpression: "deliveryDate <= :now",
            ExpressionAttributeValues: {
                ":now": { S: now }
            }
        };

        const messagesToDeliver = await ddb.send(new ScanCommand(params));

        if (messagesToDeliver.Items && messagesToDeliver.Items.length > 0) {
            for (const messageItem of messagesToDeliver.Items) {
                const messageId = messageItem.id.S;
                const messageBody = await s3.send(new GetObjectCommand({
                    Bucket: process.env.MESSAGE_BUCKET_NAME,
                    Key: `public/${messageId}.txt`
                }));

                const messageContent = await messageBody.Body.transformToString();
                const toAddress = messageItem.owner.S;
                const subject = messageItem.title.S;
                const fromAddress = 'rishikeshpednekar34@gmail.com'; // Change this to your verified SES email

                const emailParams = {
                    Source: fromAddress,
                    Destination: {
                        ToAddresses: [toAddress],
                    },
                    Message: {
                        Subject: {
                            Data: subject,
                        },
                        Body: {
                            Html: {
                                Data: messageContent,
                            },
                        },
                    },
                };

                await ses.send(new SendEmailCommand(emailParams));

                // Update the message in DynamoDB to mark it as sent
                await ddb.send(new UpdateItemCommand({
                    TableName: process.env.MESSAGE_TABLE_NAME,
                    Key: { id: { S: messageId } },
                    UpdateExpression: "SET #status = :status",
                    ExpressionAttributeNames: { "#status": "status" },
                    ExpressionAttributeValues: { ":status": { S: "SENT" } }
                }));

                console.log(`Message ${messageId} sent successfully to ${toAddress}`);
            }
        }
    } catch (err) {
        console.error("Error processing messages", err);
    }

    return {
        statusCode: 200,
        body: JSON.stringify('Finished scheduled message check.'),
    };
};