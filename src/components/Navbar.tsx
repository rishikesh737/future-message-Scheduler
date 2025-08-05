import { Link } from 'react-router-dom';
import Logout from './Logout';

// Update the function signature to accept the signOut prop
function Navbar({ auth, signOut }: { auth?: boolean, signOut?: () => void }) {
    const buttonStyle = "inline-block cursor-pointer rounded-md bg-gray-800 px-4 py-3 text-center text-sm font-semibold uppercase text-white transition duration-200 ease-in-out hover:bg-gray-900";

    return (
        <div className="navbar">
            <div className="flex-1">
                <Link to="/" className="btn btn-ghost text-2xl">
                    Future Message Scheduler
                </Link>
            </div>
            <div className="flex-none">
                <ul className="menu menu-horizontal px-1">
                    <li>
                        <Link to={'/messages'} className={buttonStyle}>
                            View Messages
                        </Link>
                    </li>
                    <li>
                        <Link to={'/messages/schedule'} className={buttonStyle}>
                            Create New Message
                        </Link>
                    </li>
                    {auth && (
                        <li>
                            {/* Pass the signOut prop to the Logout component */}
                            <Logout signOut={signOut} />
                        </li>
                    )}
                </ul>
            </div>
        </div>
    );
}

export default Navbar;