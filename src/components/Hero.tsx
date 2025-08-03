import { Link } from 'react-router-dom'

function Hero() {
    return (
        <div className="hero min-h-screen">
            <div className="hero-content text-center">
                <div className="max-w-lg">
                    <h1 className="text-5xl font-bold">Welcome to Message Scheduler</h1>
                    {/* The project description has been removed */}
                    <p className="py-6 text-xl">
                        Schedule your messages here <span aria-hidden="true">→</span>
                    </p>
                    <Link to={'/messages'} className="btn btn-success">
                        Get Started
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default Hero