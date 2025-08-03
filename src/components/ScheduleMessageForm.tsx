
const ScheduleMessageForm = () => {
    const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
    return (
        <form className="max-w-md w-full p-8 space-y-6 bg-gray-800 rounded-lg shadow-lg text-white">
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
