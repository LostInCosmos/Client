import React from "react";
import "./sidebar.css";

const navItems = [
  { label: "Dashboard", icon: "🏠", key: "dashboard" },
  { label: "Inventory", icon: "🗃️", key: "inventory" },
  { label: "Upload History", icon: "📂", key: "upload-history" },
  { label: "Profile", icon: "👤", key: "profile" },
  { label: "Settings", icon: "⚙️", key: "settings" },
];

export default function Sidebar({ active, onNavigate, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">MyApp</div>
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.key}
            className={`sidebar-item ${active === item.key ? "sidebar-item-active" : ""}`}
            onClick={() => onNavigate(item.key)}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <button className="sidebar-logout" onClick={onLogout}>
        🚪 Logout
      </button>
    </aside>
  );
}
