import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpAldeiaLogo } from './HelpAldeiaLogo';
import { getInitials, useAuth } from '../contexts/AuthContext';

interface PublicNavbarProps {
  tone?: 'dark' | 'cream';
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({ tone = 'dark' }) => {
  const isDark = tone === 'dark';
  const { user, isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const dashboardPath =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'PROVIDER' ? '/prestador' : '/cliente';

  return (
    <header
      style={{
        backgroundColor: isDark
          ? scrolled
            ? 'rgba(15, 42, 26, 0.92)'
            : 'var(--ha-forest-950)'
          : scrolled
            ? 'rgba(244, 241, 230, 0.88)'
            : 'var(--ha-cream-100)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: isDark
          ? scrolled
            ? '1px solid rgba(244, 241, 230, 0.08)'
            : '1px solid transparent'
          : '1px solid var(--ha-border)',
        boxShadow: scrolled ? '0 8px 24px rgba(15, 42, 26, 0.08)' : 'none',
        color: isDark ? 'var(--ha-text-on-dark)' : 'var(--ha-text-primary)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        transition: 'background-color 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease',
      }}
    >
      <div
        className="ha-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: 74,
          gap: 16,
          flexWrap: 'wrap',
          paddingTop: 10,
          paddingBottom: 10,
        }}
      >
        <Link to="/" style={{ transition: 'opacity 0.2s ease' }}>
          <HelpAldeiaLogo variant={isDark ? 'light' : 'dark'} compact />
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: '0.93rem', fontWeight: 500, flexWrap: 'wrap' }}>
          <Link to="/buscar" className="ha-nav-link">
            Buscar serviços
          </Link>
          <Link to={isAuthenticated ? '/prestador' : '/criar-conta?papel=PROVIDER'} className="ha-nav-link">
            Para profissionais
          </Link>

          {isAuthenticated && user ? (
            <Link to={dashboardPath} className={`ha-btn ha-btn-sm ${isDark ? 'ha-btn-gold' : 'ha-btn-primary'}`}>
              {getInitials(user.name)} • Minha área
            </Link>
          ) : (
            <>
              <Link to="/entrar" className="ha-nav-link">
                Entrar
              </Link>
              <Link to="/criar-conta" className={`ha-btn ha-btn-sm ${isDark ? 'ha-btn-gold' : 'ha-btn-primary'}`}>
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
