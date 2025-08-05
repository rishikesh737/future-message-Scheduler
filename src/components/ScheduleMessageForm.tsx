import { useState } from 'react';
import { API, Storage } from 'aws-amplify'; // Reverted to top-level import
import { createMessage } from '../graphql/mutations';
import { v4 as uuidv4 } from 'uuid';
import { useNavigate } from 'react-router-dom';

const ScheduleMessageForm = () => {
    const navigate = useNavigate();
    const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [deliveryDate, setDeliveryDate] = useState('');

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        // Create a unique ID for the message
        const messageId = uuidv4();

        // Save the message content to S3
        await Storage.put(`public/${messageId}.txt`, message, {
            contentType: 'text/plain',
        });

        // Save the message metadata to DynamoDB
        const messageDetails = {
            id: messageId,
            title: title,
            message: message,
            deliveryDate: deliveryDate,
            timezone: userTimeZone,
        };

        await API.graphql({
            query: createMessage,
            variables: { input: messageDetails },
        });

        // Redirect to the messages page after submission
        navigate('/messages');
    };

    return (
        <form onSubmit={handleSubmit} className="max-w-md w-full p-8 space-y-6 bg-gray-800 rounded-lg shadow-lg text-white">
            <h2 className="text-2xl font-bold text-center">Compose Your Message</h2>
            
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

            <div className="pt-4">
                <button
                    className="w-full inline-block cursor-pointer rounded-md bg-teal-500 px-4 py-3 text-center text-sm font-semibold uppercase text-black transition duration-200 ease-in-out hover:bg-teal-600"
                    type="submit"
                >
                    Submit
                </button>
            </div>
        </form>
    );
};

export default ScheduleMessageForm;