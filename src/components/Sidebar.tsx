import React from 'react';
import { Link } from 'react-router-dom';
import Logout from './Logout';

interface SidebarProps {
  auth: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ auth, onClose }) => {
  return (
    <div className="drawer-side">
      <label htmlFor="my-drawer" aria-label="close sidebar" className="drawer-overlay" onClick={onClose}></label>
      <ul className="menu p-4 w-80 min-h-full bg-base-200 text-base-content">
        <li>
          <Link to="/tutorials" className="btn btn-ghost" onClick={onClose}>
            Tutorial Page
          </Link>
        </li>
        <li>
          <div className="flex items-center justify-between">
            <span>Theme Toggle</span>
            <input type="checkbox" className="toggle" />
          </div>
        </li>
        {auth && (
          <li>
            <Logout />
          </li>
        )}
      </ul>
    </div>
  );
};

export default Sidebar;