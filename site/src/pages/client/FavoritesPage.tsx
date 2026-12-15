import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClientNavbar } from '../../components/ClientNavbar';
import { Footer } from '../../components/Footer';
import { Reveal } from '../../components/Reveal';
import { StarRating } from '../../components/StarRating';
import { Avatar } from '../../components/Avatar';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatPrice } from '../../services/api';
import { ProviderSummary } from '../../types/domain';

export const FavoritesPage: React.FC = () => {
  const { toggleFavorite } = useAuth();
  const [savedProviders, setSavedProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listFavorites()
      .then((res) => setSavedProviders(res.data))
      .catch(() => setSavedProviders([]))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (providerId: string) => {
    await toggleFavorite(providerId);
    setSavedProviders((prev) => prev.filter((p) => p.profileId !== providerId));
  };

  return (
    <div>
      <ClientNavbar />

      <main className="ha-container" style={{ paddingTop: 38, paddingBottom: 72 }}>
        <h1 className="ha-page-title">Favoritos</h1>
        <p style={{ margin: '0 0 30px', color: 'var(--ha-text-secondary)', fontSize: '0.98rem' }}>
          Só você vê esta lista. Remova um profissional quando quiser.
        </p>

        {loading ? (
          <div className="ha-card" style={{ textAlign: 'center', padding: 40, color: 'var(--ha-text-secondary)', marginBottom: 32 }}>
            Carregando seus favoritos...
          </div>
        ) : savedProviders.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20, marginBottom: 40 }}>
            {savedProviders.map((provider, idx) => (
              <Reveal key={provider.profileId} delay={idx * 65}>
                <article className="ha-card ha-card-hover" style={{ padding: 14 }}>
                  <Link to={`/profissional/${provider.profileId}`}>
                    <div className="ha-img-frame" style={{ borderRadius: 12, aspectRatio: '1.45 / 1', marginBottom: 14 }}>
                      <Avatar src={provider.avatarUrl} name={provider.displayName} size="100%" height="100%" radius={12} fontSize="2rem" />
                    </div>
                    <strong style={{ display: 'block', fontSize: '1.08rem', marginBottom: 2 }}>{provider.displayName}</strong>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ha-text-secondary)', marginBottom: 8 }}>{provider.primaryCategory}</div>
                    {provider.reviewCount > 0 ? (
                      <StarRating rating={provider.averageRating} size={13} />
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--ha-text-muted)' }}>Novo na plataforma</span>
                    )}
                  </Link>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                    <strong style={{ fontSize: '1.05rem' }}>{formatPrice(provider.startingPrice, provider.priceUnit)}</strong>
                    <button
                      type="button"
                      onClick={() => handleRemove(provider.profileId)}
                      style={{ border: 'none', background: 'none', color: 'var(--ha-forest-600)', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', padding: 0 }}
                    >
                      Remover
                    </button>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="ha-card" style={{ textAlign: 'center', padding: 48, marginBottom: 34 }}>
            <h3 style={{ margin: '0 0 8px' }}>Você ainda não salvou nenhum profissional</h3>
            <p style={{ margin: 0, color: 'var(--ha-text-secondary)' }}>
              Explore os profissionais da região e toque em <strong>Salvar</strong> nos perfis que chamaram sua atenção.
            </p>
          </div>
        )}

        <div
          style={{
            backgroundColor: 'var(--ha-sand-200)',
            borderRadius: 'var(--ha-radius-md)',
            padding: '28px 34px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 18,
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 800 }}>Quer salvar mais profissionais?</h2>
            <p style={{ margin: 0, color: 'var(--ha-text-secondary)', fontSize: '0.94rem' }}>
              Busque por categoria e cidade e toque em Salvar nos perfis que gostar.
            </p>
          </div>
          <Link to="/buscar" className="ha-btn ha-btn-primary">
            Buscar serviços
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};
