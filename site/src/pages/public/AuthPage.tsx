import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HelpAldeiaLogo } from '../../components/HelpAldeiaLogo';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { authenticateWithApple, loadGoogleIdentitySdk, SocialProviderKey } from '../../services/socialAuth';
import { AuthUser, UserRole } from '../../types/domain';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
}

interface SocialConfig {
  googleClientId: string | null;
  appleClientId: string | null;
}

const GoogleIcon: React.FC = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
    />
  </svg>
);

const AppleIcon: React.FC = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login' }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register, socialLogin } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [socialSubmitting, setSocialSubmitting] = useState<SocialProviderKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [socialInfo, setSocialInfo] = useState<string | null>(null);
  const [recoveryInfo, setRecoveryInfo] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const googleButtonContainerRef = useRef<HTMLDivElement | null>(null);

  const [socialConfig, setSocialConfig] = useState<SocialConfig>({
    googleClientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || null,
    appleClientId: (import.meta.env.VITE_APPLE_CLIENT_ID as string | undefined)?.trim() || null,
  });

  const nextUrl = searchParams.get('next');
  const requestedRole = searchParams.get('papel') === 'PROVIDER' ? ('PROVIDER' as UserRole) : undefined;

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSocialInfo(null);
    setRecoveryInfo(false);
  }, [initialMode]);

  useEffect(() => {
    let active = true;
    api
      .getSocialProviders()
      .then((res) => {
        if (!active) return;
        setSocialConfig((prev) => ({
          googleClientId: res.data.googleClientId || prev.googleClientId,
          appleClientId: res.data.appleClientId || prev.appleClientId,
        }));
      })
      .catch(() => {
        // Mantém fallback das variáveis VITE_* caso a API ainda esteja inicializando
      });
    return () => {
      active = false;
    };
  }, []);

  const redirectAfterAuth = (user: AuthUser, isNewAccount: boolean) => {
    if (isNewAccount) {
      if (requestedRole === 'PROVIDER') {
        navigate('/prestador/perfil');
      } else if (user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/escolher-perfil');
      }
      return;
    }

    if (nextUrl) {
      navigate(nextUrl);
    } else if (user.role === 'ADMIN') {
      navigate('/admin');
    } else if (user.role === 'PROVIDER') {
      navigate('/prestador');
    } else {
      navigate('/cliente');
    }
  };

  const completeSocialLogin = async (provider: SocialProviderKey, idToken: string, socialName?: string) => {
    setError(null);
    setSocialInfo(null);
    setSocialSubmitting(provider);
    try {
      const { user, newUser } = await socialLogin({
        provider,
        idToken,
        name: socialName,
        role: requestedRole ?? 'CLIENT',
      });
      setShowGoogleModal(false);
      redirectAfterAuth(user, newUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a autenticação social.');
    } finally {
      setSocialSubmitting(null);
    }
  };

  useEffect(() => {
    if (!showGoogleModal || !socialConfig.googleClientId || !googleButtonContainerRef.current) {
      return;
    }

    const container = googleButtonContainerRef.current;
    container.innerHTML = '';

    window.google?.accounts?.id?.renderButton(container, {
      theme: 'outline',
      size: 'large',
      text: mode === 'register' ? 'signup_with' : 'continue_with',
      shape: 'pill',
      width: 320,
      locale: 'pt-BR',
    });
  }, [showGoogleModal, socialConfig.googleClientId, mode]);

  const handleGoogleClick = async () => {
    setError(null);
    setSocialInfo(null);
    setRecoveryInfo(false);

    if (!socialConfig.googleClientId) {
      setSocialInfo(
        'O login com Google já está integrado e pronto para uso. Para ativar neste ambiente, preencha GOOGLE_CLIENT_ID no arquivo .env e reinicie o backend.'
      );
      return;
    }

    setSocialSubmitting('GOOGLE');
    try {
      await loadGoogleIdentitySdk();
      window.google!.accounts!.id!.initialize({
        client_id: socialConfig.googleClientId,
        callback: (response) => {
          if (!response.credential) {
            setError('Não foi possível obter a credencial do Google.');
            setSocialSubmitting(null);
            return;
          }
          void completeSocialLogin('GOOGLE', response.credential);
        },
        cancel_on_tap_outside: true,
      });

      window.google!.accounts!.id!.prompt((notification) => {
        if (notification.isNotDisplayed?.() || notification.isSkippedMoment?.()) {
          setSocialSubmitting(null);
          setShowGoogleModal(true);
        } else if (notification.isDismissedMoment?.()) {
          setSocialSubmitting(null);
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível iniciar o login com Google.');
      setSocialSubmitting(null);
    }
  };

  const handleAppleClick = async () => {
    setError(null);
    setSocialInfo(null);
    setRecoveryInfo(false);

    if (!socialConfig.appleClientId) {
      setSocialInfo(
        'O login com Apple já está integrado e pronto para uso. Para ativar neste ambiente, preencha APPLE_CLIENT_ID no arquivo .env e reinicie o backend.'
      );
      return;
    }

    setSocialSubmitting('APPLE');
    try {
      const credential = await authenticateWithApple(socialConfig.appleClientId);
      await completeSocialLogin('APPLE', credential.idToken, credential.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir o login com Apple.');
      setSocialSubmitting(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSocialInfo(null);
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
        redirectAfterAuth(user, true);
      } else {
        const user = await login(identifier.trim(), password);
        redirectAfterAuth(user, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a autenticação.');
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = submitting || socialSubmitting !== null;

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
              setSocialInfo(null);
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
              setSocialInfo(null);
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
            disabled={isBusy}
            className="ha-btn ha-btn-primary"
            style={{ width: '100%', padding: '14px 24px', marginTop: mode === 'register' ? 10 : 0, opacity: isBusy ? 0.7 : 1 }}
          >
            {submitting ? 'Processando...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <div className="ha-auth-divider">ou continue com</div>

        {socialInfo && (
          <div className="ha-callout" style={{ marginBottom: 14 }}>
            {socialInfo}
          </div>
        )}

        <div className="ha-social-stack">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleGoogleClick()}
            className="ha-btn ha-btn-social ha-btn-google"
          >
            <GoogleIcon />
            <span>
              {socialSubmitting === 'GOOGLE'
                ? 'Conectando com Google...'
                : 'Continuar com Google'}
            </span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleAppleClick()}
            className="ha-btn ha-btn-social ha-btn-apple"
          >
            <AppleIcon />
            <span>
              {socialSubmitting === 'APPLE'
                ? 'Conectando com Apple...'
                : 'Continuar com Apple'}
            </span>
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--ha-border)', marginTop: 28, paddingTop: 20, fontSize: '0.92rem', color: 'var(--ha-text-secondary)' }}>
          {mode === 'login' ? 'Ainda não tem conta? ' : 'Já possui uma conta? '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
              setSocialInfo(null);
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

      {showGoogleModal && (
        <div
          className="ha-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Continuar com Google"
          onClick={() => setShowGoogleModal(false)}
        >
          <div
            className="ha-modal-card"
            style={{ maxWidth: 420, textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="ha-section-title" style={{ marginBottom: 8 }}>
              Continuar com Google
            </h2>
            <p style={{ margin: '0 0 22px', color: 'var(--ha-text-secondary)', fontSize: '0.94rem' }}>
              Selecione sua conta Google abaixo para acessar o Help Aldeia.
            </p>
            <div
              ref={googleButtonContainerRef}
              style={{ display: 'flex', justifyContent: 'center', minHeight: 44, marginBottom: 18 }}
            />
            <button
              type="button"
              className="ha-btn ha-btn-sand ha-btn-sm"
              onClick={() => setShowGoogleModal(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
