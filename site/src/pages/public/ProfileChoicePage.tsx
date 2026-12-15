import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PublicNavbar } from '../../components/PublicNavbar';
import { useAuth } from '../../contexts/AuthContext';

export const ProfileChoicePage: React.FC = () => {
  const navigate = useNavigate();
  const { chooseRole } = useAuth();
  const [busy, setBusy] = useState<'CLIENT' | 'PROVIDER' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (role: 'CLIENT' | 'PROVIDER') => {
    setBusy(role);
    setError(null);
    try {
      await chooseRole(role);
      navigate(role === 'PROVIDER' ? '/prestador' : '/cliente');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar seu perfil.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <PublicNavbar tone="cream" />

      <main className="ha-container" style={{ paddingTop: 52, paddingBottom: 76, textAlign: 'center' }}>
        <h1 className="ha-page-title" style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.6rem)' }}>
          Como você quer usar o Help Aldeia?
        </h1>
        <p style={{ color: 'var(--ha-text-secondary)', margin: '0 0 40px', fontSize: '1.05rem' }}>
          Escolha o seu perfil para continuar.
        </p>

        {error && (
          <div className="ha-callout" style={{ maxWidth: 520, margin: '0 auto 28px', color: '#8E2424', backgroundColor: '#FDECEC' }}>
            {error}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 44,
            maxWidth: 940,
            margin: '0 auto',
            textAlign: 'left',
          }}
        >
          <article className="ha-fade-up ha-delay-1" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 22 }}>
            <div>
              <div className="ha-img-frame" style={{ borderRadius: 20, aspectRatio: '1.8 / 1', marginBottom: 22, boxShadow: 'var(--ha-shadow-sm)' }}>
                <img
                  src="/images/carlos-almeida.jpg"
                  alt="Preciso de um serviço"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <h2 style={{ margin: '0 0 10px', fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Preciso de um serviço
              </h2>
              <p style={{ margin: 0, color: 'var(--ha-text-secondary)', lineHeight: 1.6, fontSize: '0.98rem' }}>
                Busque profissionais da sua região, veja trabalhos anteriores e converse antes de contratar.
              </p>
            </div>
            <div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handleSelect('CLIENT')}
                className="ha-btn ha-btn-primary"
                style={{ minWidth: 230, padding: '14px 28px' }}
              >
                {busy === 'CLIENT' ? 'Entrando...' : 'Continuar como cliente'}
              </button>
            </div>
          </article>

          <article className="ha-fade-up ha-delay-2" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 22 }}>
            <div>
              <div className="ha-img-frame" style={{ borderRadius: 20, aspectRatio: '1.8 / 1', marginBottom: 22, boxShadow: 'var(--ha-shadow-sm)' }}>
                <img
                  src="/images/marcos-lima.jpg"
                  alt="Ofereço serviços"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
                />
              </div>
              <h2 style={{ margin: '0 0 10px', fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Ofereço serviços
              </h2>
              <p style={{ margin: 0, color: 'var(--ha-text-secondary)', lineHeight: 1.6, fontSize: '0.98rem' }}>
                Monte sua vitrine com serviços, preços médios, fotos e receba contatos de novos clientes.
              </p>
            </div>
            <div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handleSelect('PROVIDER')}
                className="ha-btn ha-btn-sand"
                style={{ minWidth: 230, padding: '14px 28px' }}
              >
                {busy === 'PROVIDER' ? 'Configurando...' : 'Continuar como prestador'}
              </button>
            </div>
          </article>
        </div>
      </main>
    </div>
  );
};
