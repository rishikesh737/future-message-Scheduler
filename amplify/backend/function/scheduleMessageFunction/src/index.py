import json
import boto3
import os
from datetime import datetime, timezone

# Initialize Boto3 clients for DynamoDB, S3, and SES
dynamodb = boto3.resource('dynamodb')
s3_client = boto3.client('s3')
ses_client = boto3.client('ses')
cognito_client = boto3.client('cognito-idp')

# Get table and bucket names from environment variables
table_name = os.environ['STORAGE_DYNAMO64728262_NAME']
bucket_name = os.environ['STORAGE_S3B8E77E05_BUCKETNAME']
SENDER_EMAIL = 'rishikeshpednekar34@gmail.com'

# Try to get User Pool ID from environment variables
USER_POOL_ID = None
for key in os.environ.keys():
    if 'USERPOOLID' in key:
        USER_POOL_ID = os.environ[key]
        break

if not USER_POOL_ID:
    print("Warning: No User Pool ID found in environment variables") 

def get_user_email(username):
    """
    Get the email address of a user from Cognito User Pool
    """
    try:
        if not USER_POOL_ID:
            print(f"Warning: USER_POOL_ID not found in environment variables")
            print(f"Available environment variables: {list(os.environ.keys())}")
            # For now, return a placeholder email for testing
            # In production, you would want to handle this properly
            print(f"Using placeholder email for user: {username}")
            return f"{username}@placeholder.com"
            
        print(f"Looking up email for user: {username} in User Pool: {USER_POOL_ID}")
        
        response = cognito_client.admin_get_user(
            UserPoolId=USER_POOL_ID,
            Username=username
        )
        
        print(f"User attributes: {response['UserAttributes']}")
        
        # Find the email attribute
        for attr in response['UserAttributes']:
            if attr['Name'] == 'email':
                email = attr['Value']
                print(f"Found email for user {username}: {email}")
                return email
        
        print(f"Email not found for user: {username}")
        return None
        
    except Exception as e:
        print(f"Error getting user email for {username}: {e}")
        print(f"Error type: {type(e).__name__}")
        return None

def handler(event, context):
    """
    Main handler for the scheduled Lambda function.
    It scans the DynamoDB table for messages that are ready to be sent.
    """
    print('Starting scheduled message check...')
    print(f'Environment variables: USER_POOL_ID={USER_POOL_ID}, TABLE_NAME={table_name}, BUCKET_NAME={bucket_name}')
    print(f'Sender email: {SENDER_EMAIL}')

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
            username = message_item.get('owner', 'unknown')  # Safe access with fallback
            subject = message_item.get('title', 'No Title')  # Safe access with fallback
            
            # Debug: Print all available fields
            print(f"Message {message_id} fields: {list(message_item.keys())}")
            print(f"Message {message_id} data: {message_item}")
            
            # Get the user's email address from Cognito
            to_address = get_user_email(username)
            
            if not to_address:
                print(f"Warning: Could not get email for user {username}, using placeholder")
                to_address = f"{username}@placeholder.com"
            
            try:
                print(f"Processing message {message_id}: title='{subject}', recipient={to_address}")
                
                # Get the message content from S3
                # Try multiple possible S3 keys since the frontend might store files in different locations
                possible_keys = [
                    f'public/{message_id}.txt',
                    f'public/public/{message_id}.txt',  # Double public folder
                    f'{message_id}.txt'
                ]
                
                message_body = None
                used_key = None
                
                for key in possible_keys:
                    try:
                        print(f"Trying S3 key: {key}")
                        s3_object = s3_client.get_object(Bucket=bucket_name, Key=key)
                        message_body = s3_object['Body'].read().decode('utf-8')
                        used_key = key
                        print(f"Successfully found message content with key: {key}")
                        break
                    except Exception as s3_error:
                        print(f"Key {key} not found: {s3_error}")
                        continue
                
                if not message_body:
                    raise Exception(f"Could not find message content for {message_id} in S3 with any of the tried keys: {possible_keys}")
                
                print(f"Retrieved message content from S3: {len(message_body)} characters")
                
                # Send the email using Amazon SES
                print(f"Attempting to send email via SES from {SENDER_EMAIL} to {to_address}")
                print(f"Message subject: Future Message: {subject}")
                print(f"Message body length: {len(message_body)} characters")
                
                try:
                    ses_response = ses_client.send_email(
                        Source=SENDER_EMAIL,
                        Destination={'ToAddresses': [to_address]},
                        Message={
                            'Subject': {'Data': f"Future Message: {subject}"},
                            'Body': {'Text': {'Data': message_body}}
                        }
                    )
                    print(f"SES API call successful, response: {ses_response}")
                except Exception as ses_error:
                    print(f"SES API call failed: {ses_error}")
                    print(f"SES error type: {type(ses_error).__name__}")
                    raise ses_error
                
                print(f"Email sent successfully for message ID: {message_id} to {to_address}. SES Message ID: {ses_response['MessageId']}")

                # Update the message status in DynamoDB to 'SENT'
                table.update_item(
                    Key={'id': message_id},
                    UpdateExpression="set #s = :status_sent, #sent = :sent_time",
                    ExpressionAttributeNames={
                        '#s': 'status',
                        '#sent': 'sentAt'
                    },
                    ExpressionAttributeValues={
                        ':status_sent': 'SENT',
                        ':sent_time': datetime.now(timezone.utc).isoformat()
                    }
                )
                
                print(f"Message status for {message_id} updated to SENT.")
                
            except Exception as e:
                print(f"Error sending email for message {message_id}: {e}")
                # Update status to indicate failure
                table.update_item(
                    Key={'id': message_id},
                    UpdateExpression="set #s = :status_failed, #e = :error_msg",
                    ExpressionAttributeNames={
                        '#s': 'status',
                        '#e': 'error'
                    },
                    ExpressionAttributeValues={
                        ':status_failed': 'FAILED',
                        ':error_msg': str(e)
                    }
                )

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
