import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

const MessagesPage = () => {
    return (
        <div className="flex flex-col h-screen bg-gray-900 text-white">
            <Navbar />
            <main className="flex-1 flex flex-col items-center justify-center p-4">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4">Your Scheduled Messages</h1>
                    <p className="text-lg text-gray-400">
                        This is where your messages to the future will appear.
                    </p>
                    <p className="mt-8 text-xl font-medium">
                        Want to schedule a new message?
                    </p>
                    <Link to={'/messages/schedule'} className="mt-4 inline-block cursor-pointer rounded-md bg-purple-600 px-6 py-3 text-center text-sm font-semibold uppercase text-white transition duration-200 ease-in-out hover:bg-purple-700">
                        Create New Message
                    </Link>
                </div>
                {/* You would map over a list of messages here */}
                {/*
                <div className="mt-8 w-full max-w-2xl">
                    <ul className="space-y-4">
                        <li className="bg-gray-800 p-4 rounded-md shadow-lg flex justify-between items-center">
                            <span>Message Title</span>
                            <span className="text-gray-500">Scheduled for 2024-12-25</span>
                        </li>
                    </ul>
                </div>
                */}
            </main>
            <Footer />
        </div>
    );
};

export default MessagesPage;
