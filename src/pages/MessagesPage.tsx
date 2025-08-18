import React, { useEffect, useState } from "react";
import { useAuthenticator } from "@aws-amplify/ui-react";
import { get, del, put } from "aws-amplify/api";
import { getUrl } from "aws-amplify/storage";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

interface MessageItem {
    id: string;
    title: string;
    deliveryDate: string;
    message: string;
    owner: string;
    status?: string;
}

const MessagesPage = () => {
    const { user } = useAuthenticator((context) => [context.user]);
    const [messages, setMessages] = useState<MessageItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [deletingMessage, setDeletingMessage] = useState<string | null>(null);
    const [editingMessage, setEditingMessage] = useState<MessageItem | null>(null);
    const [editForm, setEditForm] = useState({
        title: '',
        message: '',
        deliveryDate: ''
    });

    const handleDeleteMessage = async (messageId: string) => {
        if (!confirm('Are you sure you want to delete this message? This action cannot be undone.')) {
            return;
        }
        
        setDeletingMessage(messageId);
        try {
            const apiName = "messageapprestapi";
            const path = `/items/${messageId}`;
            
            await del({ apiName, path });
            
            setMessages(messages.filter(msg => msg.id !== messageId));
            alert('Message deleted successfully!');
        } catch (err) {
            console.error('Error deleting message:', err);
            alert('Failed to delete message. Please try again.');
        } finally {
            setDeletingMessage(null);
        }
    };

    const handleRescheduleMessage = (message: MessageItem) => {
        setEditingMessage(message);
        setEditForm({
            title: message.title,
            message: message.message,
            deliveryDate: message.deliveryDate
        });
    };

    const handleUpdateMessage = async () => {
        if (!editingMessage) return;
        
        try {
            const apiName = "messageapprestapi";
            const path = `/items/${editingMessage.id}`;
            
            // Update the message in DynamoDB
            await put({
                apiName,
                path,
                options: {
                    body: {
                        title: editForm.title,
                        deliveryDate: editForm.deliveryDate,
                        // Note: We can't update the message content in S3 via this API
                        // You would need to implement S3 update separately
                    }
                }
            });
            
            // Update local state
            setMessages(messages.map(msg => 
                msg.id === editingMessage.id 
                    ? { ...msg, title: editForm.title, deliveryDate: editForm.deliveryDate }
                    : msg
            ));
            
            alert('Message updated successfully!');
            setEditingMessage(null);
        } catch (err) {
            console.error('Error updating message:', err);
            alert('Failed to update message. Please try again.');
        }
    };

    const closeEditModal = () => {
        setEditingMessage(null);
        setEditForm({ title: '', message: '', deliveryDate: '' });
    };

    useEffect(() => {
        const fetchMessages = async () => {
            try {
                // Amplify will automatically handle authentication

                // Fetch message metadata from the DynamoDB table via the REST API
                const apiName = "messageapprestapi";
                const path = "/items";
                const myInit = {
                    // Let Amplify handle authentication automatically
                };

                const response = await get({ apiName, path, options: myInit }).response;
                const jsonBody = await response.body.json();

                // The API might return a single object or an array
                const items = Array.isArray(jsonBody) ? jsonBody : [jsonBody];

                if (!items) {
                    throw new Error("Invalid response format from API");
                }

                const fetchedMessages: MessageItem[] = [];

                for (const metadata of items) {
                    if (
                        metadata &&
                        typeof metadata === "object" &&
                        "id" in metadata &&
                        typeof metadata.id === "string"
                    ) {
                        const s3Key = `public/${metadata.id}.txt`;
                        try {
                            const { url } = await getUrl({
                                key: s3Key,
                                options: { accessLevel: "guest" },
                            });
                            fetchedMessages.push({
                                id: metadata.id,
                                title: typeof metadata.title === "string" ? metadata.title : "",
                                deliveryDate:
                                    typeof metadata.deliveryDate === "string"
                                        ? metadata.deliveryDate
                                        : "",
                                message: url.toString(),
                                owner: typeof metadata.owner === "string" ? metadata.owner : "",
                                status: typeof metadata.status === "string" ? metadata.status : "PENDING",
                            });
                        } catch (s3Error) {
                            console.error(
                                "Error fetching message content from S3:",
                                s3Error
                            );
                            fetchedMessages.push({
                                id: metadata.id,
                                title: typeof metadata.title === "string" ? metadata.title : "",
                                deliveryDate:
                                    typeof metadata.deliveryDate === "string"
                                        ? metadata.deliveryDate
                                        : "",
                                message: "Message content not found.",
                                owner: typeof metadata.owner === "string" ? metadata.owner : "",
                                status: typeof metadata.status === "string" ? metadata.status : "PENDING",
                            });
                        }
                    }
                }

                setMessages(fetchedMessages);
            } catch (err) {
                console.error("Error fetching messages:", err);
                setError("Failed to load messages. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        if (user) {
            fetchMessages();
        }
    }, [user]);

    if (loading) {
        return (
            <div className="flex flex-col h-screen bg-gray-900 text-white justify-center items-center">
                Loading...
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col h-screen bg-gray-900 text-white justify-center items-center text-red-400">
                {error}
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen bg-gray-900 text-white">
            <Navbar />
            <main className="flex-1 flex flex-col items-center p-4">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4">
                        Your Scheduled Messages
                    </h1>
                    <p className="text-lg text-gray-400">
                        This is where your messages to the future will appear.
                    </p>
                    {messages.length > 0 && (
                        <div className="mt-4 p-3 bg-gray-800 rounded-lg inline-block">
                            <p className="text-sm text-gray-300">
                                Total Messages: <span className="font-semibold text-white">{messages.length}</span>
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                                Pending: {messages.filter(m => !m.status || m.status === 'PENDING').length} | 
                                Sent: {messages.filter(m => m.status === 'SENT').length} | 
                                Failed: {messages.filter(m => m.status === 'FAILED').length}
                            </p>
                        </div>
                    )}
                    <p className="mt-8 text-xl font-medium">
                        Want to schedule a new message?
                    </p>
                </div>
                {messages.length > 0 ? (
                    <div className="mt-8 w-full max-w-2xl">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className="bg-gray-800 rounded-lg p-4 mb-4 shadow"
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <h2 className="text-2xl font-semibold">{msg.title}</h2>
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                        msg.status === 'SENT' ? 'bg-green-600 text-white' :
                                        msg.status === 'FAILED' ? 'bg-red-600 text-white' :
                                        'bg-yellow-600 text-white'
                                    }`}>
                                        {msg.status || 'PENDING'}
                                    </span>
                                </div>
                                <p className="text-gray-400">
                                    Delivery Date: {msg.deliveryDate}
                                </p>
                                <div className="flex space-x-3 mt-3">
                                    <button
                                        onClick={() => handleDeleteMessage(msg.id)}
                                        disabled={deletingMessage === msg.id}
                                        className={`px-4 py-2 rounded-md text-sm font-medium transition duration-200 ${
                                            deletingMessage === msg.id
                                                ? 'bg-gray-500 cursor-not-allowed'
                                                : 'bg-red-600 hover:bg-red-700'
                                        } text-white`}
                                    >
                                        {deletingMessage === msg.id ? 'Deleting...' : 'Delete'}
                                    </button>
                                    <button
                                        onClick={() => handleRescheduleMessage(msg)}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition duration-200"
                                    >
                                        Edit / Reschedule
                                    </button>
                                </div>
                                <p className="text-gray-500 text-sm mt-2">
                                    Owner: {msg.owner}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="mt-8 text-gray-400">
                        No messages scheduled yet.
                    </div>
                )}
            </main>
            <Footer />
            
            {/* Edit Message Modal */}
            {editingMessage && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
                        <h3 className="text-xl font-bold text-white mb-4">Edit Message</h3>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">
                                    Title
                                </label>
                                <input
                                    type="text"
                                    value={editForm.title}
                                    onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                                    className="w-full px-3 py-2 bg-gray-700 rounded-md border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-400 text-white"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">
                                    Delivery Date
                                </label>
                                <input
                                    type="datetime-local"
                                    value={editForm.deliveryDate}
                                    onChange={(e) => setEditForm({...editForm, deliveryDate: e.target.value})}
                                    className="w-full px-3 py-2 bg-gray-700 rounded-md border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-400 text-white"
                                />
                            </div>
                            
                            <div className="text-sm text-gray-400">
                                <p>Note: Message content cannot be edited after creation.</p>
                            </div>
                        </div>
                        
                        <div className="flex space-x-3 mt-6">
                            <button
                                onClick={handleUpdateMessage}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition duration-200"
                            >
                                Update Message
                            </button>
                            <button
                                onClick={closeEditModal}
                                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md font-medium transition duration-200"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MessagesPage;