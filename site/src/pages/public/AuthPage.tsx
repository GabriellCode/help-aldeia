import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HelpAldeiaLogo } from '../../components/HelpAldeiaLogo';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types/domain';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login' }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoveryInfo, setRecoveryInfo] = useState(false);

  const nextUrl = searchParams.get('next');
  const requestedRole = searchParams.get('papel') === 'PROVIDER' ? ('PROVIDER' as UserRole) : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const trimmed = identifier.trim();
        const isEmail = trimmed.includes('@');
        const user = await register({
          name: name.trim(),
          email: isEmail ? trimmed : undefined,
          phone: isEmail ? undefined : trimmed,
          password,
          role: requestedRole ?? 'CLIENT',
        });

        if (requestedRole === 'PROVIDER') {
          navigate('/prestador/perfil');
        } else if (user.role === 'ADMIN') {
          navigate('/admin');
        } else {
          navigate('/escolher-perfil');
        }
      } else {
        const user = await login(identifier.trim(), password);
        if (nextUrl) {
          navigate(nextUrl);
        } else if (user.role === 'ADMIN') {
          navigate('/admin');
        } else if (user.role === 'PROVIDER') {
          navigate('/prestador');
        } else {
          navigate('/cliente');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a autenticação.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ha-auth-split">
      <div
        style={{
          padding: '40px clamp(24px, 6vw, 72px)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          maxWidth: 560,
          width: '100%',
          margin: '0 auto',
        }}
      >
        <Link to="/" style={{ marginBottom: 38 }}>
          <HelpAldeiaLogo variant="dark" />
        </Link>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            backgroundColor: 'var(--ha-sand-200)',
            borderRadius: 'var(--ha-radius-pill)',
            padding: 4,
            marginBottom: 34,
            maxWidth: 330,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setRecoveryInfo(false);
            }}
            className="ha-btn ha-btn-sm"
            style={{
              backgroundColor: mode === 'login' ? 'var(--ha-forest-800)' : 'transparent',
              color: mode === 'login' ? '#fff' : 'var(--ha-text-primary)',
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setRecoveryInfo(false);
            }}
            className="ha-btn ha-btn-sm"
            style={{
              backgroundColor: mode === 'register' ? 'var(--ha-forest-800)' : 'transparent',
              color: mode === 'register' ? '#fff' : 'var(--ha-text-primary)',
            }}
          >
            Criar conta
          </button>
        </div>

        <h1 className="ha-page-title" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.2rem)' }}>
          {mode === 'login' ? 'Que bom ter você de volta' : 'Crie sua conta no Help Aldeia'}
        </h1>
        <p style={{ margin: '0 0 28px', color: 'var(--ha-text-secondary)', fontSize: '0.98rem' }}>
          Busque profissionais, salve favoritos e converse.
        </p>

        {error && (
          <div
            style={{
              backgroundColor: '#FDECEC',
              color: '#8E2424',
              border: '1px solid #F5C2C2',
              borderRadius: 10,
              padding: '12px 14px',
              fontSize: '0.9rem',
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="ha-field">
              <label className="ha-label">Nome completo</label>
              <input
                className="ha-input"
                placeholder="Seu nome completo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="ha-field">
            <label className="ha-label">E-mail ou telefone</label>
            <input
              className="ha-input"
              placeholder="voce@exemplo.com ou (81) 99999-9999"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <div className="ha-field" style={{ marginBottom: 10 }}>
            <label className="ha-label">Senha</label>
            <input
              type="password"
              className="ha-input"
              placeholder={mode === 'register' ? 'Mínimo de 6 caracteres' : '••••••••'}
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {mode === 'login' && (
            <div style={{ textAlign: 'right', marginBottom: 22 }}>
              <button
                type="button"
                onClick={() => setRecoveryInfo(true)}
                style={{ border: 'none', background: 'none', color: 'var(--ha-forest-600)', fontWeight: 600, fontSize: '0.88rem', cursor: 'pointer' }}
              >
                Esqueci a senha
              </button>
            </div>
          )}

          {recoveryInfo && (
            <div className="ha-callout" style={{ marginBottom: 18 }}>
              Para redefinir sua senha nesta fase piloto, entre em contato com o suporte local da Equipe Help.
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="ha-btn ha-btn-primary"
            style={{ width: '100%', padding: '14px 24px', marginTop: mode === 'register' ? 10 : 0, opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? 'Processando...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <div style={{ borderTop: '1px solid var(--ha-border)', marginTop: 28, paddingTop: 20, fontSize: '0.92rem', color: 'var(--ha-text-secondary)' }}>
          {mode === 'login' ? 'Ainda não tem conta? ' : 'Já possui uma conta? '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            style={{ border: 'none', background: 'none', color: 'var(--ha-forest-600)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
          >
            {mode === 'login' ? 'Criar conta' : 'Entrar'}
          </button>
        </div>
      </div>

      <div className="ha-auth-right">
        <div style={{ padding: '56px 56px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h2
            style={{
              fontSize: 'clamp(1.9rem, 3vw, 2.55rem)',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              margin: '0 0 14px',
              maxWidth: 440,
            }}
          >
            Conectando quem precisa a quem faz.
          </h2>
          <p style={{ margin: 0, fontSize: '1rem', opacity: 0.85 }}>Aldeia dos Camarás, Camaragibe</p>
        </div>

        <div style={{ overflow: 'hidden', position: 'relative' }}>
          <img
            src="/images/auth-piscina.jpg"
            alt="Bosque dos Camarás em Aldeia, Camaragibe"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      </div>
    </div>
  );
};
