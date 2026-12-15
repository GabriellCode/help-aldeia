import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClientNavbar } from '../../components/ClientNavbar';
import { Footer } from '../../components/Footer';
import { Reveal } from '../../components/Reveal';
import { StarRating } from '../../components/StarRating';
import { Avatar } from '../../components/Avatar';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatPrice } from '../../services/api';
import { Category, ProviderSummary } from '../../types/domain';

export const ClientHomePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(user?.city || 'Camaragibe, PE');
  const [categories, setCategories] = useState<Category[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const firstName = (user?.name || 'Cliente').split(' ')[0];

  useEffect(() => {
    Promise.all([
      api.listCategories().then((res) => setCategories(res.data)).catch(() => setCategories([])),
      api
        .searchProviders(new URLSearchParams({ sortBy: 'rating' }))
        .then((res) => setProviders(res.data.slice(0, 6)))
        .catch(() => setProviders([])),
    ]).finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city.trim()) params.set('cidade', city.trim());
    navigate(`/buscar?${params.toString()}`);
  };

  return (
    <div>
      <ClientNavbar />

      <section className="ha-client-banner">
        <div className="ha-client-banner-content">
          <h1
            className="ha-fade-up"
            style={{
              margin: '0 0 24px',
              fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)',
              fontWeight: 800,
              letterSpacing: '-0.025em',
            }}
          >
            Olá, {firstName}. O que você precisa hoje?
          </h1>

          <form onSubmit={handleSearch} className="ha-search-pill ha-fade-up ha-delay-1">
            <input
              type="text"
              placeholder="O que você precisa?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="ha-search-divider" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              style={{ maxWidth: 180, fontWeight: 600 }}
            />
            <button type="submit" className="ha-btn ha-btn-primary ha-btn-sm">
              Buscar
            </button>
          </form>
        </div>

        <div style={{ overflow: 'hidden', minHeight: 180 }}>
          <img
            src="/images/client-aerea.jpg"
            alt="Condomínios e ruas em Camaragibe e Aldeia"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      </section>

      <main className="ha-container" style={{ paddingTop: 40, paddingBottom: 68 }}>
        <h2 className="ha-section-title">Categorias</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 16, marginBottom: 46 }}>
          {categories.map((cat) => (
            <Link key={cat.id} to={`/buscar?categoria=${cat.slug}`} className="ha-card ha-card-hover" style={{ display: 'block', padding: '18px 20px' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: 5 }}>{cat.name}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--ha-text-secondary)' }}>{cat.subtitle}</div>
            </Link>
          ))}
        </div>

        <h2 className="ha-section-title">Perto de você, em {city.replace(', PE', '')}</h2>
        {loading ? (
          <div className="ha-card" style={{ padding: 36, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
            Buscando profissionais disponíveis...
          </div>
        ) : providers.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
            {providers.map((provider, idx) => (
              <Reveal key={provider.profileId} delay={idx * 70}>
                <Link
                  to={`/profissional/${provider.profileId}`}
                  className="ha-card ha-card-hover"
                  style={{ display: 'flex', gap: 18, alignItems: 'center', padding: 14 }}
                >
                  <div className="ha-img-frame" style={{ width: 108, height: 112, borderRadius: 12, flexShrink: 0 }}>
                    <Avatar src={provider.avatarUrl} name={provider.displayName} size={108} height={112} radius={12} fontSize="1.6rem" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '1.08rem', marginBottom: 2 }}>{provider.displayName}</div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ha-text-secondary)', marginBottom: 8 }}>{provider.primaryCategory}</div>
                    {provider.reviewCount > 0 ? (
                      <StarRating rating={provider.averageRating} count={provider.reviewCount} size={13} />
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--ha-text-muted)' }}>Sem avaliações ainda</span>
                    )}
                    <div style={{ marginTop: 10, fontWeight: 700, fontSize: '0.9rem' }}>
                      Preço médio {formatPrice(provider.startingPrice, provider.priceUnit)}
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="ha-card" style={{ padding: 36, textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 8px' }}>Nenhum profissional publicado ainda</h3>
            <p style={{ margin: '0 0 18px', color: 'var(--ha-text-secondary)' }}>
              Assim que profissionais cadastrarem e publicarem seus perfis, eles aparecerão aqui automaticamente.
            </p>
            <Link to="/escolher-perfil" className="ha-btn ha-btn-sand ha-btn-sm">
              Também presta serviços? Cadastrar meu perfil
            </Link>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
