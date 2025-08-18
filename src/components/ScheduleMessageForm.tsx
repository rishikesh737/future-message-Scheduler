import { useState } from 'react';
import { post } from '@aws-amplify/api';
import { uploadData } from '@aws-amplify/storage';
import { v4 as uuidv4 } from 'uuid';
import { useNavigate } from 'react-router-dom';
import { useAuthenticator } from '@aws-amplify/ui-react';

const ScheduleMessageForm = () => {
    const { user } = useAuthenticator((context) => [context.user]);
    const navigate = useNavigate();
    const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [deliveryDate, setDeliveryDate] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    // Debug authentication
    console.log('Current user:', user);
    console.log('User timezone:', userTimeZone);

    // Test API connectivity
    const testAPI = async () => {
        try {
            console.log('Testing API connectivity...');
            const response = await post({
                apiName: 'messageapprestapi',
                path: '/items',
                options: {
                    body: {
                        id: 'test-' + Date.now(),
                        title: 'Test Message',
                        message: 'This is a test message',
                        deliveryDate: new Date().toISOString(),
                        timezone: userTimeZone,
                        owner: user?.username
                    }
                }
            });
            console.log('Test API call successful:', response);
            alert('API test successful!');
        } catch (error) {
            console.error('Test API call failed:', error);
            alert('API test failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    };

    const handleSubmit = async (event: React.FormEvent) => {
        console.log('Form submit triggered!');
        alert('Form submit triggered!'); // Temporary debug alert
        
        // Debug form values
        console.log('Form values:', { title, message, deliveryDate, userTimeZone });
        
        // Check if required fields are filled
        if (!title.trim() || !message.trim() || !deliveryDate) {
            alert('Please fill in all required fields');
            return;
        }
        
        event.preventDefault();
        setIsSubmitting(true);
        setError('');

        try {
            console.log('Starting form submission...');
            const messageId = uuidv4();
            console.log('Generated message ID:', messageId);

            // Upload message content to S3 with public access (matching Lambda function)
            const s3Key = `public/${messageId}.txt`;
            console.log('Uploading to S3 with key:', s3Key);
            console.log('Message content to upload:', message);
            console.log('Message content length:', message.length);
            
            try {
                const uploadResult = await uploadData({
                    key: s3Key,
                    data: message,
                    options: {
                        contentType: 'text/plain'
                    }
                });
                
                // Wait for the upload to complete
                const finalResult = await uploadResult.result;
                
                console.log('S3 upload successful:', finalResult);
                console.log('S3 upload result details:', {
                    key: s3Key,
                    result: finalResult
                });
                
                // Verify the upload completed successfully
                if (!finalResult || finalResult.key !== s3Key) {
                    throw new Error(`S3 upload verification failed. Expected key: ${s3Key}, Got: ${finalResult?.key}`);
                }
                
            } catch (s3Error) {
                console.error('S3 upload failed:', s3Error);
                throw new Error(`S3 upload failed: ${s3Error instanceof Error ? s3Error.message : 'Unknown S3 error'}`);
            }
            
            console.log('S3 upload successful');
            
            // Make REST API call with proper authentication
            const apiName = 'messageapprestapi';
            const path = '/items';
            const myInit = {
                body: {
                    id: messageId,
                    title: title,
                    message: message, // Send actual message content
                    deliveryDate: deliveryDate,
                    timezone: userTimeZone,
                    owner: user?.username,
                    status: 'PENDING'  // ← Add this field!
                }
            };

            console.log('Submitting message to API:', myInit.body);
            console.log('API Name:', apiName);
            console.log('Path:', path);
            
            const response = await post({
                apiName: apiName,
                path: path,
                options: myInit
            });
            
            console.log('API Response object:', response);
            
            // The response contains a Promise that we need to await
            if (response && response.response) {
                console.log('Awaiting response Promise...');
                const actualResponse = await response.response;
                console.log('Actual API Response:', actualResponse);
                
                // Check if the API call was successful
                if (actualResponse) {
                    console.log('✅ Message saved successfully to DynamoDB:', actualResponse);
                    // Navigate to messages page on success
                    navigate('/messages');
                } else {
                    console.error('❌ API response is empty:', actualResponse);
                    throw new Error('Failed to save message to database');
                }
            } else {
                console.error('❌ API response missing response Promise:', response);
                throw new Error('Failed to save message to database');
            }
            
        } catch (error) {
            console.error("Error submitting message:", error);
            console.error("Error details:", {
                name: error instanceof Error ? error.name : 'Unknown',
                message: error instanceof Error ? error.message : 'Unknown error',
                stack: error instanceof Error ? error.stack : 'No stack trace'
            });
            setError(error instanceof Error ? error.message : 'Failed to submit message');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="max-w-md w-full p-8 space-y-6 bg-gray-800 rounded-lg shadow-lg text-white">
            <h2 className="text-2xl font-bold text-center">Compose Your Message</h2>
            
            {error && (
                <div className="bg-red-600 text-white p-3 rounded-md text-sm">
                    {error}
                </div>
            )}
            
            <div>
                <label htmlFor="title" className="block text-sm font-medium mb-1">
                    Enter a title
                </label>
                <input
                    id="title"
                    required
                    className="w-full px-3 py-2 bg-gray-700 rounded-md border-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    name="title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                />
            </div>

            <div>
                <label htmlFor="message" className="block text-sm font-medium mb-1">
                    Enter a message
                </label>
                <textarea
                    id="message"
                    required
                    className="w-full px-3 py-2 bg-gray-700 rounded-md border-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    name="message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                />
            </div>

            <div>
                <label htmlFor="date" className="block text-sm font-medium mb-1">
                    Enter a delivery time
                </label>
                <input
                    id="date"
                    required
                    className="w-full px-3 py-2 bg-gray-700 rounded-md border-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-400"
                    name="date"
                    type="datetime-local"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                />
            </div>
            
            <input required type="hidden" name="timezone" value={userTimeZone} />

            <div className="pt-4 space-y-3">
                <button
                    type="button"
                    onClick={testAPI}
                    className="w-full inline-block cursor-pointer rounded-md bg-blue-500 px-4 py-2 text-center text-sm font-semibold text-white transition duration-200 ease-in-out hover:bg-blue-600"
                >
                    Test API Connection
                </button>
                
                <button
                    className={`w-full inline-block cursor-pointer rounded-md px-4 py-3 text-center text-sm font-semibold uppercase transition duration-200 ease-in-out ${
                        isSubmitting 
                            ? 'bg-gray-500 cursor-not-allowed' 
                            : 'bg-teal-500 hover:bg-teal-600'
                    } text-black`}
                    type="submit"
                    disabled={isSubmitting}
                    onClick={() => console.log('Submit button clicked!')}
                >
                    {isSubmitting ? 'Submitting...' : 'Submit'}
                </button>
            </div>
        </form>
    );
};

export default ScheduleMessageForm;
