// src/components/Layout.js
import { useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, PlusCircle, Layers, Clock, User, LogOut, CalendarDays } from "lucide-react";
import "./Layout.css";

const NAV = [
  { path: "/",          icon: LayoutDashboard, label: "Overview" },
  { path: "/profile",   icon: User,            label: "Account" },
  { path: "/strategies",icon: Layers,          label: "Strategies" },
  { path: "/days",      icon: CalendarDays,    label: "Journal" },
  { path: "/add-trade", icon: PlusCircle,      label: "New Trade" },
  { path: "/history",   icon: Clock,           label: "Trades" },
];

export default function Layout({ user, onLogout, children }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-text">TRADEX</span>
          <span className="logo-sub">TRADING OS</span>
        </div>

        <div className="sidebar-user">
          <span className="user-label">logged in as</span>
          <span className="user-name">{user.username}</span>
        </div>

        <nav className="sidebar-nav">
          {NAV.map(({ path, icon: Icon, label }) => (
            <button
              key={path}
              className={`nav-item ${location.pathname === path ? "active" : ""}`}
              onClick={() => navigate(path)}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <button className="logout-btn" onClick={onLogout}>
          <LogOut size={13} />
          <span>Logout</span>
        </button>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
