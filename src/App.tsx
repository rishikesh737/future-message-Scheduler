import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import HomePage from './pages/HomePage'
import MessagesPage from './pages/MessagesPage'
import ScheduleMessagePage from './pages/ScheduleMessagePage'
import { withAuthenticator } from '@aws-amplify/ui-react'

// Wrap the pages that require authentication
const ProtectedScheduleMessagePage = withAuthenticator(ScheduleMessagePage);
const ProtectedMessagesPage = withAuthenticator(MessagesPage);

const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/messages',
    element: <ProtectedMessagesPage />, // Use the protected version
  },
  {
    path: '/messages/schedule',
    element: <ProtectedScheduleMessagePage />, // Use the protected version
  },
])
function App() {
  return <RouterProvider router={router} />
}
//export
export default App

	
