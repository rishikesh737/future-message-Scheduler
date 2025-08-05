import { useNavigate } from 'react-router-dom';

// The signOut prop is now optional because it might not be passed if auth is false
export default function Logout({ signOut }: { signOut?: () => void }) {
    const navigate = useNavigate();

    return (
        <button
            onClick={async () => {
                if (signOut) {
                    await signOut();
                }
                navigate('/');
            }}
            className="px-2 text-lg"
        >
            Sign Out
        </button>
    );
}