import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClientNavbar } from '../../components/ClientNavbar';
import { Footer } from '../../components/Footer';
import { Reveal } from '../../components/Reveal';
import { StarRating } from '../../components/StarRating';
import { Avatar } from '../../components/Avatar';
import { api, formatPrice } from '../../services/api';
import { Category, ProviderSummary } from '../../types/domain';

export const SearchResultsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [queryText, setQueryText] = useState(searchParams.get('q') ?? '');
  const [city, setCity] = useState(searchParams.get('cidade') ?? '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('categoria') ?? '');
  const [minRating, setMinRating] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(500);
  const [maxDistance, setMaxDistance] = useState<number>(20);
  const [sortBy, setSortBy] = useState<'relevance' | 'rating' | 'price' | 'distance'>('relevance');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locError, setLocError] = useState<string | null>(null);

  useEffect(() => {
    api.listCategories().then((res) => setCategories(res.data)).catch(() => setCategories([]));
  }, []);

  const fetchProviders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (queryText.trim()) params.set('q', queryText.trim());
      if (selectedCategory) params.set('category', selectedCategory);
      if (city.trim()) params.set('city', city.trim());
      if (minRating > 0) params.set('minRating', String(minRating));
      if (maxPrice < 500) params.set('maxPrice', String(maxPrice));
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
        params.set('radiusKm', String(maxDistance));
      }
      params.set('sortBy', sortBy);

      const res = await api.searchProviders(params);
      setProviders(res.data);
    } catch {
      setProviders([]);
    } finally {
      setLoading(false);
    }
  }, [queryText, selectedCategory, city, minRating, maxPrice, maxDistance, sortBy, userCoords]);

  useEffect(() => {
    void fetchProviders();
  }, [fetchProviders]);

  const requestGeolocation = () => {
    setLocError(null);
    if (!navigator.geolocation) {
      setLocError('Geolocalização não suportada neste navegador.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocError('Permissão de localização recusada. Você pode buscar manualmente pela cidade.')
    );
  };

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (queryText.trim()) next.set('q', queryText.trim());
    if (city.trim()) next.set('cidade', city.trim());
    if (selectedCategory) next.set('categoria', selectedCategory);
    setSearchParams(next);
    void fetchProviders();
  };

  const clearFilters = () => {
    setQueryText('');
    setCity('');
    setSelectedCategory('');
    setMinRating(0);
    setMaxPrice(500);
    setMaxDistance(20);
    setUserCoords(null);
    setSearchParams({});
  };

  const activeCategoryLabel =
    categories.find((c) => c.slug === selectedCategory)?.name ?? 'Todas as categorias';

  return (
    <div>
      <ClientNavbar />

      <main className="ha-container" style={{ paddingTop: 34, paddingBottom: 72 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 26 }}>
          <div>
            <h1 className="ha-page-title">
              Profissionais{city.trim() ? ` em ${city.trim()}` : ' disponíveis'}
            </h1>
            <div style={{ color: 'var(--ha-text-secondary)', fontSize: '0.94rem' }}>
              {activeCategoryLabel}
              {queryText.trim() ? ` • Busca: "${queryText.trim()}"` : ''}
              {!loading ? ` • ${providers.length} ${providers.length === 1 ? 'resultado' : 'resultados'}` : ''}
            </div>
          </div>

          <select
            className="ha-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            style={{
              width: 'auto',
              borderRadius: 'var(--ha-radius-pill)',
              backgroundColor: 'var(--ha-sand-200)',
              border: 'none',
              fontWeight: 700,
              padding: '10px 20px',
            }}
          >
            <option value="relevance">Ordenar: Relevância</option>
            <option value="rating">Ordenar: Melhor avaliação</option>
            <option value="price">Ordenar: Menor preço</option>
            <option value="distance">Ordenar: Menor distância</option>
          </select>
        </div>

        <div className="ha-search-layout">
          <aside className="ha-card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 20px', fontSize: '1.2rem', fontWeight: 800 }}>Filtros</h2>

            <form onSubmit={applyFilters}>
              <div className="ha-field">
                <label className="ha-label">Serviço ou nome</label>
                <input
                  className="ha-input"
                  placeholder="Ex.: pintura, elétrica..."
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                />
              </div>

              <div className="ha-field">
                <label className="ha-label">Cidade ou região</label>
                <input
                  className="ha-input"
                  placeholder="Ex.: Camaragibe, PE"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="ha-field">
                <label className="ha-label">Categoria</label>
                <select
                  className="ha-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="">Todas as categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ha-field">
                <label className="ha-label">Nota mínima</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[
                    { label: '★ 4+', val: 4 },
                    { label: '★ 3+', val: 3 },
                    { label: 'Todas', val: 0 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setMinRating(opt.val)}
                      className="ha-btn ha-btn-xs"
                      style={{
                        flex: 1,
                        backgroundColor: minRating === opt.val ? 'var(--ha-forest-800)' : 'var(--ha-sand-200)',
                        color: minRating === opt.val ? '#fff' : 'var(--ha-text-primary)',
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ha-field">
                <label className="ha-label">Preço médio máximo</label>
                <input
                  type="range"
                  className="ha-range"
                  min={25}
                  max={500}
                  step={5}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: 'var(--ha-text-secondary)' }}>
                  <span>R$ 25</span>
                  <strong>{maxPrice >= 500 ? 'Qualquer valor' : `Até R$ ${maxPrice}`}</strong>
                </div>
              </div>

              <div className="ha-field" style={{ marginBottom: 18 }}>
                <label className="ha-label">Distância ({userCoords ? `Até ${maxDistance} km` : 'GPS opcional'})</label>
                <input
                  type="range"
                  className="ha-range"
                  min={2}
                  max={20}
                  step={1}
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(Number(e.target.value))}
                  disabled={!userCoords}
                />
                <button
                  type="button"
                  onClick={requestGeolocation}
                  style={{ border: 'none', background: 'none', color: 'var(--ha-forest-600)', fontWeight: 700, fontSize: '0.82rem', textAlign: 'left', padding: 0, cursor: 'pointer', marginTop: 4 }}
                >
                  {userCoords ? '✓ Localização ativa (recalcular)' : 'Usar minha localização para filtrar por km'}
                </button>
                {locError && <span style={{ fontSize: '0.78rem', color: '#8E2424' }}>{locError}</span>}
              </div>

              <button type="submit" className="ha-btn ha-btn-primary" style={{ width: '100%' }}>
                Aplicar filtros
              </button>
            </form>
          </aside>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {loading ? (
              <div className="ha-card" style={{ textAlign: 'center', padding: 48, color: 'var(--ha-text-secondary)' }}>
                Carregando profissionais...
              </div>
            ) : providers.length > 0 ? (
              providers.map((provider, idx) => (
                <Reveal key={provider.profileId} delay={idx * 55}>
                  <article
                    className="ha-card ha-card-hover"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 22, flexWrap: 'wrap', padding: 16 }}
                  >
                    <div style={{ display: 'flex', gap: 18, alignItems: 'center', flex: 1, minWidth: 260 }}>
                      <Link
                        to={`/profissional/${provider.profileId}`}
                        className="ha-img-frame"
                        style={{ width: 108, height: 102, borderRadius: 14, flexShrink: 0, display: 'block' }}
                      >
                        <Avatar src={provider.avatarUrl} name={provider.displayName} size={108} height={102} radius={14} fontSize="1.6rem" />
                      </Link>
                      <div>
                        <Link to={`/profissional/${provider.profileId}`}>
                          <h3 style={{ margin: '0 0 3px', fontSize: '1.16rem', fontWeight: 800 }}>{provider.displayName}</h3>
                        </Link>
                        <div style={{ fontSize: '0.88rem', color: 'var(--ha-text-secondary)', marginBottom: 6 }}>
                          {provider.primaryCategory}, {provider.city}
                          {provider.distanceKm !== null ? ` • ${provider.distanceKm.toFixed(1).replace('.', ',')} km` : ''}
                        </div>
                        {provider.reviewCount > 0 ? (
                          <StarRating rating={provider.averageRating} count={provider.reviewCount} size={14} />
                        ) : (
                          <span style={{ fontSize: '0.84rem', color: 'var(--ha-text-muted)' }}>Novo na plataforma</span>
                        )}
                        {provider.shortDescription && (
                          <p style={{ margin: '8px 0 0', fontSize: '0.9rem', color: 'var(--ha-text-secondary)', lineHeight: 1.45 }}>
                            {provider.shortDescription}
                          </p>
                        )}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12, minWidth: 132 }}>
                      <div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-secondary)' }}>Preço médio</div>
                        <strong style={{ fontSize: '1.3rem', letterSpacing: '-0.02em' }}>
                          {formatPrice(provider.startingPrice, provider.priceUnit)}
                        </strong>
                      </div>
                      <Link to={`/profissional/${provider.profileId}`} className="ha-btn ha-btn-primary ha-btn-sm">
                        Ver perfil
                      </Link>
                    </div>
                  </article>
                </Reveal>
              ))
            ) : (
              <div className="ha-card" style={{ textAlign: 'center', padding: 48 }}>
                <h3 style={{ margin: '0 0 8px' }}>Nenhum profissional encontrado</h3>
                <p style={{ color: 'var(--ha-text-secondary)', margin: '0 0 22px' }}>
                  Não há perfis publicados que correspondam aos filtros atuais.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button type="button" onClick={clearFilters} className="ha-btn ha-btn-sand ha-btn-sm">
                    Limpar filtros
                  </button>
                  <Link to="/criar-conta?papel=PROVIDER" className="ha-btn ha-btn-primary ha-btn-sm">
                    Sou prestador — publicar meu perfil
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
