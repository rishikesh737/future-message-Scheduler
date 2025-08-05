import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import ScheduleMessageForm from '../components/ScheduleMessageForm'
//import type { AuthUser } from 'aws-amplify/auth'
//import { signOut } from 'aws-amplify/auth'

// Removed the unused `user` and `signOut` props from the function signature
const ScheduleMessagePage = ({ signOut }: { signOut: () => void }) => {
    return (
        <div className="flex flex-col h-screen">
            <Navbar signOut={signOut} auth={true} />
            <main className="flex-1">
                <h1 className="text-2xl text-center">Schedule Message</h1>
                <p className="text-center mb-8">
                    Messages will be sent based on your browsers current timezone.
                </p>
                <div className="flex justify-center">
                    <ScheduleMessageForm />
                </div>
            </main>
            <Footer />
        </div>
    )
}

export default ScheduleMessagePage