import React from 'react';
import { Zap, FolderKanban, UserCircle, Globe, GitBranch } from 'lucide-react';

const NAV_ITEMS = [
  {
    id: 'projects',
    label: 'Quản lý Project',
    icon: FolderKanban,
  },
  {
    id: 'profiles',
    label: 'Quản lý Profile',
    icon: UserCircle,
  },
  {
    id: 'proxy',
    label: 'Quản lý Proxy',
    icon: Globe,
  },
  {
    id: 'canvas',
    label: 'Automation Action',
    icon: GitBranch,
  },
];

const Navigator = ({ activeTab, onSelectTab }) => {
  return (
    <nav className="nav-rail">
      {/* Logo */}
      <div className="nav-logo">
        <div className="nav-logo-icon">
          <Zap size={24} />
        </div>
        <span className="nav-logo-text">Auto</span>
      </div>

      {/* Divider */}
      <div className="nav-divider" />

      {/* Nav Items */}
      <div className="nav-items">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectTab(item.id)}
              title={item.label}
            >
              <div className="nav-item-icon">
                <Icon size={22} />
              </div>
              <span className="nav-item-label">{item.label}</span>
              {isActive && <div className="nav-item-indicator" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default Navigator;
