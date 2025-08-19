import json
import boto3
import os
from datetime import datetime, timezone

# Initialize Boto3 clients for DynamoDB, S3, and SES
dynamodb = boto3.resource('dynamodb')
s3_client = boto3.client('s3')
ses_client = boto3.client('ses')

# Get table and bucket names from environment variables
# Note: The environment variable names are what you defined in the CLI prompts
table_name = os.environ['TABLE_NAME']
bucket_name = os.environ['BUCKET_NAME']

# The verified SES email address to send from
SENDER_EMAIL = 'rishikeshpednekar34@gmail.com' 

def handler(event, context):
    """
    Main handler for the scheduled Lambda function.
    It scans the DynamoDB table for messages that are ready to be sent.
    """
    print('Starting scheduled message check...')

    try:
        table = dynamodb.Table(table_name)
        
        # Get the current time in ISO format for comparison
        now = datetime.now(timezone.utc).isoformat()
        
        # Scan the table for messages where the deliveryDate is in the past
        # and the status is still 'PENDING'
        response = table.scan(
            FilterExpression='deliveryDate <= :now_iso AND #s = :status',
            ExpressionAttributeNames={
                '#s': 'status'
            },
            ExpressionAttributeValues={
                ':now_iso': now,
                ':status': 'PENDING'
            }
        )
        
        messages_to_deliver = response.get('Items', [])
        
        if not messages_to_deliver:
            print('No messages to deliver at this time.')
            return {
                'statusCode': 200,
                'body': json.dumps('No messages to deliver.')
            }

        print(f"Found {len(messages_to_deliver)} message(s) to deliver.")

        # Process each message
        for message_item in messages_to_deliver:
            message_id = message_item['id']
            # Assuming 'owner' is the email address of the recipient
            to_address = message_item['owner']
            subject = message_item['title']

            # Get the message content from S3
            # Note: The S3 key is 'private/{messageId}.txt' as defined in the frontend
            s3_object = s3_client.get_object(Bucket=bucket_name, Key=f'private/{message_id}.txt')
            message_body = s3_object['Body'].read().decode('utf-8')
            
            # Send the email using Amazon SES
            ses_client.send_email(
                Source=SENDER_EMAIL,
                Destination={'ToAddresses': [to_address]},
                Message={
                    'Subject': {'Data': subject},
                    'Body': {'Text': {'Data': message_body}}
                }
            )
            
            print(f"Email sent for message ID: {message_id} to {to_address}.")

            # Update the message status in DynamoDB to 'SENT'
            table.update_item(
                Key={'id': message_id},
                UpdateExpression="set #s = :status_sent",
                ExpressionAttributeNames={
                    '#s': 'status'
                },
                ExpressionAttributeValues={
                    ':status_sent': 'SENT'
                }
            )
            
            print(f"Message status for {message_id} updated to SENT.")

    except Exception as e:
        print(f"Error during scheduled run: {e}")
        return {
            'statusCode': 500,
            'body': json.dumps(f"Internal Server Error: {str(e)}")
        }

    return {
        'statusCode': 200,
        'body': json.dumps('Scheduled message check finished successfully.')
    }
