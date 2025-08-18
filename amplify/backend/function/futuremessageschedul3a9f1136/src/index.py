import json
import boto3
import os
import uuid
from datetime import datetime, timezone

# Initialize Boto3 clients for DynamoDB and S3
dynamodb = boto3.resource('dynamodb')
s3_client = boto3.client('s3')

# Get table and bucket names from environment variables
table_name = os.environ['STORAGE_DYNAMO64728262_NAME']
bucket_name = os.environ['STORAGE_S3B8E77E05_BUCKETNAME']

def handler(event, context):
    """
    Main handler for the REST API Lambda function.
    Routes requests based on the HTTP method.
    """
    http_method = event['httpMethod']
    path_parameters = event.get('pathParameters', {})

    try:
        if http_method == 'POST':
            return handle_post(event)
        elif http_method == 'GET':
            if path_parameters and 'proxy' in path_parameters:
                return handle_get_single(path_parameters['proxy'])
            else:
                return handle_get_all()
        elif http_method == 'DELETE':
            if path_parameters and 'proxy' in path_parameters:
                return handle_delete(path_parameters['proxy'])
            else:
                return bad_request_response("DELETE method requires an ID.")
        else:
            return bad_request_response(f"Unsupported HTTP method: {http_method}")

    except Exception as e:
        print(f"Error: {e}")
        return {
            'statusCode': 500,
            'body': json.dumps(f"Internal Server Error: {str(e)}"),
            'headers': {
                'Access-Control-Allow-Origin': '*'
            }
        }

def handle_post(event):
    """Handles POST requests to create a new message."""
    body = json.loads(event['body'])
    message_id = str(uuid.uuid4())
    
    # Store message body in S3
    message_content = body['message']
    s3_client.put_object(
        Bucket=bucket_name,
        Key=f'public/{message_id}.txt',
        Body=message_content.encode('utf-8')
    )

    # Store message metadata in DynamoDB
    table = dynamodb.Table(table_name)
    item = {
        'id': message_id,
        'title': body['title'],
        'deliveryDate': body['deliveryDate'],
        'timezone': body['timezone'],
        'createdAt': datetime.now(timezone.utc).isoformat(),
        'status': 'PENDING',
        'owner': body['owner']
    }
    table.put_item(Item=item)
    
    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps({'messageId': message_id, 'status': 'success'})
    }

def handle_get_single(message_id):
    """Handles GET requests for a single message by ID."""
    table = dynamodb.Table(table_name)
    response = table.get_item(Key={'id': message_id})
    item = response.get('Item')

    if not item:
        return not_found_response("Message not found.")

    # Get message content from S3
    s3_object = s3_client.get_object(Bucket=bucket_name, Key=f'public/{message_id}.txt')
    message_content = s3_object['Body'].read().decode('utf-8')
    item['message'] = message_content

    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps(item)
    }

def handle_get_all():
    """Handles GET requests to list all messages."""
    table = dynamodb.Table(table_name)
    response = table.scan()
    items = response.get('Items', [])
    
    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps(items)
    }

def handle_delete(message_id):
    """Handles DELETE requests to remove a message."""
    table = dynamodb.Table(table_name)
    table.delete_item(Key={'id': message_id})
    
    # Delete file from S3
    s3_client.delete_object(Bucket=bucket_name, Key=f'public/{message_id}.txt')
    
    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps({'status': 'Message deleted successfully.'})
    }

def bad_request_response(message):
    """Returns a 400 Bad Request response."""
    return {
        'statusCode': 400,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps({'error': message})
    }
    
def not_found_response(message):
    """Returns a 404 Not Found response."""
    return {
        'statusCode': 404,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps({'error': message})
    }

def success_response(body):
    """Returns a 200 OK response with the given body."""
    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps(body)
    }
