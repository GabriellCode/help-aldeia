import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { HelpAldeiaLogo } from './HelpAldeiaLogo';
import { getInitials, useAuth } from '../contexts/AuthContext';

export const ClientNavbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `ha-nav-link${isActive ? ' active' : ''}`;

  const linkStyle = ({ isActive }: { isActive: boolean }): React.CSSProperties => ({
    fontWeight: isActive ? 700 : 500,
    color: isActive ? 'var(--ha-forest-600)' : 'var(--ha-text-primary)',
  });

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header
      style={{
        backgroundColor: scrolled ? 'rgba(244, 241, 230, 0.88)' : 'var(--ha-cream-100)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--ha-border)',
        boxShadow: scrolled ? '0 8px 24px rgba(15, 42, 26, 0.06)' : 'none',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        transition: 'background-color 0.28s ease, box-shadow 0.28s ease',
      }}
    >
      <div
        className="ha-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 74,
          gap: 16,
        }}
      >
        <Link to={isAuthenticated ? '/cliente' : '/'}>
          <HelpAldeiaLogo variant="dark" compact />
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: '0.94rem' }}>
          <NavLink to="/buscar" className={linkClass} style={linkStyle}>
            Buscar
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/favoritos" className={linkClass} style={linkStyle}>
                Favoritos
              </NavLink>
              <NavLink to="/mensagens" className={linkClass} style={linkStyle}>
                Mensagens
              </NavLink>
              {(user?.role === 'PROVIDER' || user?.role === 'ADMIN') && (
                <NavLink to="/prestador" className={linkClass} style={linkStyle}>
                  Painel
                </NavLink>
              )}
              {user?.role === 'ADMIN' && (
                <NavLink to="/admin" className={linkClass} style={linkStyle}>
                  Admin
                </NavLink>
              )}
              <Link
                to="/escolher-perfil"
                title={`${user?.name ?? ''} — Trocar perfil`}
                className="ha-btn"
                style={{
                  width: 40,
                  height: 40,
                  padding: 0,
                  borderRadius: '50%',
                  backgroundColor: 'var(--ha-forest-800)',
                  color: 'var(--ha-white)',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
              >
                {getInitials(user?.name)}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                style={{ border: 'none', background: 'none', color: 'var(--ha-text-secondary)', fontWeight: 600, fontSize: '0.86rem', cursor: 'pointer', padding: 0 }}
              >
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/entrar" className="ha-nav-link">
                Entrar
              </Link>
              <Link to="/criar-conta" className="ha-btn ha-btn-primary ha-btn-sm">
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
