import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { HelpAldeiaLogo } from './HelpAldeiaLogo';
import { useAuth } from '../contexts/AuthContext';

export interface SidebarNavItem {
  to: string;
  label: string;
  end?: boolean;
}

interface DashboardShellProps {
  items: SidebarNavItem[];
  footerLink: { to: string; label: string };
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({ items, footerLink, children }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/entrar');
  };

  return (
    <div className="ha-dashboard">
      <aside className="ha-sidebar">
        <div>
          <Link to="/">
            <HelpAldeiaLogo variant="light" compact />
          </Link>

          <nav className="ha-sidebar-nav">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `ha-sidebar-link${isActive ? ' active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div
          style={{
            borderTop: '1px solid rgba(244, 241, 230, 0.14)',
            paddingTop: 18,
            marginTop: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
          }}
        >
          <Link to={footerLink.to} style={{ color: 'var(--ha-gold-400)', fontWeight: 600, fontSize: '0.92rem' }}>
            {footerLink.label}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              border: 'none',
              background: 'none',
              color: 'rgba(244, 241, 230, 0.72)',
              fontSize: '0.9rem',
              textAlign: 'left',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            Sair
          </button>
        </div>
      </aside>

      <main className="ha-dashboard-main">{children}</main>
    </div>
  );
};
