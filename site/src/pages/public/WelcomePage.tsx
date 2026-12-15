import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicNavbar } from '../../components/PublicNavbar';
import { Footer } from '../../components/Footer';
import { Reveal } from '../../components/Reveal';
import { StarRating } from '../../components/StarRating';
import { Avatar } from '../../components/Avatar';
import { api, formatPrice } from '../../services/api';
import { Category, ProviderSummary } from '../../types/domain';

const CATEGORY_VISUALS: Record<string, string> = {
  eletricista: '/images/carlos-almeida.jpg',
  pintor: '/images/portfolio-parede.jpg',
  manicure: '/images/joana-ribeiro.jpg',
  jardineiro: '/images/edvaldo-souza.jpg',
  encanador: '/images/portfolio-sala.jpg',
  diarista: '/images/pousada-aldeia.jpg',
};

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);

  useEffect(() => {
    api.listCategories()
      .then((res) => setCategories(res.data))
      .catch(() => setCategories([]));

    api.searchProviders(new URLSearchParams({ sortBy: 'rating' }))
      .then((res) => setProviders(res.data.slice(0, 3)))
      .catch(() => setProviders([]))
      .finally(() => setLoadingProviders(false));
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
      <PublicNavbar tone="dark" />

      {/* 1. Hero Split 50/50 */}
      <section className="ha-hero-split">
        <div className="ha-hero-content">
          <h1
            className="ha-fade-up"
            style={{
              fontSize: 'clamp(2.35rem, 4.4vw, 3.6rem)',
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: '-0.03em',
              margin: '0 0 18px',
            }}
          >
            Encontre quem faz,
            <br />
            perto de você.
          </h1>
          <p className="ha-fade-up ha-delay-1" style={{ fontSize: '1.04rem', lineHeight: 1.55, opacity: 0.9, margin: '0 0 28px', maxWidth: 480 }}>
            Veja trabalhos reais, compare avaliações e converse direto com eletricistas, pintores, manicures e muito mais da sua região.
          </p>

          <form onSubmit={handleSearch} className="ha-search-pill ha-fade-up ha-delay-2">
            <input
              type="text"
              placeholder="O que você precisa?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="ha-search-divider" />
            <input
              type="text"
              placeholder="Sua cidade"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              style={{ maxWidth: 165 }}
            />
            <button type="submit" className="ha-btn ha-btn-primary ha-btn-sm">
              Buscar
            </button>
          </form>

          {categories.length > 0 && (
            <div className="ha-fade-up ha-delay-3" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 18, fontSize: '0.84rem' }}>
              <span style={{ opacity: 0.82 }}>Mais buscados</span>
              {categories.slice(0, 4).map((cat) => (
                <Link key={cat.id} to={`/buscar?categoria=${cat.slug}`} className="ha-chip-glass">
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          <div className="ha-fade-up ha-delay-4" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 24, fontSize: '0.84rem', opacity: 0.88 }}>
            <span style={{ color: 'var(--ha-gold-500)', letterSpacing: '0.08em' }}>★★★★★</span>
            <span>Avaliações de quem já contratou, só depois do serviço concluído.</span>
          </div>
        </div>

        <div className="ha-hero-photo">
          <img src="/images/aldeia-hero.jpg" alt="Vista aérea de Aldeia dos Camarás, Camaragibe" />
        </div>
      </section>

      {/* 2. Categorias Reais do Banco */}
      <section className="ha-container" style={{ paddingTop: 56, paddingBottom: 56 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
          <h2 className="ha-section-title" style={{ margin: 0 }}>
            O que você quer resolver hoje?
          </h2>
          <Link to="/buscar" className="ha-nav-link" style={{ color: 'var(--ha-forest-600)', fontWeight: 700, fontSize: '0.9rem' }}>
            Ver todas as categorias
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 22 }}>
          {categories.slice(0, 4).map((cat, idx) => (
            <Reveal key={cat.id} delay={idx * 70}>
              <Link to={`/buscar?categoria=${cat.slug}`} style={{ display: 'block' }}>
                <div
                  className="ha-img-frame"
                  style={{
                    aspectRatio: '1.15 / 1',
                    borderRadius: 16,
                    marginBottom: 12,
                    boxShadow: 'var(--ha-shadow-sm)',
                    backgroundColor: 'var(--ha-sand-200)',
                  }}
                >
                  <img
                    src={CATEGORY_VISUALS[cat.slug] ?? '/images/aldeia-mata.jpg'}
                    alt={cat.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.08rem', marginBottom: 3 }}>{cat.name}</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--ha-text-secondary)' }}>{cat.subtitle}</div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. Faixa Verde — Como Funciona */}
      <section style={{ backgroundColor: 'var(--ha-forest-800)', color: 'var(--ha-text-on-dark)', padding: '64px 0' }}>
        <div className="ha-container ha-how-grid">
          <div>
            <h2
              style={{
                fontSize: 'clamp(1.75rem, 3vw, 2.3rem)',
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: '-0.025em',
                margin: '0 0 14px',
              }}
            >
              Do problema ao serviço feito, sem complicação.
            </h2>
            <p style={{ margin: '0 0 28px', opacity: 0.86, lineHeight: 1.55, maxWidth: 340 }}>
              Você conversa direto com o profissional e combina tudo do seu jeito.
            </p>
            <Link to="/buscar" className="ha-btn ha-btn-gold">
              Começar a buscar
            </Link>
          </div>

          <div>
            <div className="ha-how-row">
              <strong style={{ color: 'var(--ha-gold-400)', fontSize: '1.2rem' }}>Busque</strong>
              <p style={{ margin: 0, opacity: 0.9, lineHeight: 1.55, fontSize: '0.95rem' }}>
                Escolha a categoria e a cidade. Filtre por nota, preço e distância.
              </p>
            </div>
            <div className="ha-how-row">
              <strong style={{ color: 'var(--ha-gold-400)', fontSize: '1.2rem' }}>Compare</strong>
              <p style={{ margin: 0, opacity: 0.9, lineHeight: 1.55, fontSize: '0.95rem' }}>
                Abra os perfis e veja portfólio, serviços, horários e avaliações reais.
              </p>
            </div>
            <div className="ha-how-row">
              <strong style={{ color: 'var(--ha-gold-400)', fontSize: '1.2rem' }}>Converse</strong>
              <p style={{ margin: 0, opacity: 0.9, lineHeight: 1.55, fontSize: '0.95rem' }}>
                Tire dúvidas pelo chat e combine os detalhes. Depois do serviço, avalie.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Profissionais Publicados (100% Real do PostgreSQL) */}
      <section className="ha-container" style={{ paddingTop: 60, paddingBottom: 56 }}>
        <h2 className="ha-section-title">Profissionais perto de você</h2>

        {loadingProviders ? (
          <div className="ha-card" style={{ textAlign: 'center', padding: 36, color: 'var(--ha-text-secondary)' }}>
            Carregando profissionais da região...
          </div>
        ) : providers.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22 }}>
            {providers.map((provider, idx) => (
              <Reveal key={provider.profileId} delay={idx * 80}>
                <article className="ha-card ha-card-hover" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
                  <Link
                    to={`/profissional/${provider.profileId}`}
                    className="ha-img-frame"
                    style={{ display: 'block', borderRadius: 12, aspectRatio: '1.65 / 1' }}
                  >
                    <Avatar src={provider.avatarUrl} name={provider.displayName} size="100%" height="100%" radius={0} fontSize="2.2rem" />
                  </Link>

                  <div style={{ padding: '0 6px 6px' }}>
                    <Link to={`/profissional/${provider.profileId}`}>
                      <h3 style={{ margin: '0 0 3px', fontSize: '1.08rem', fontWeight: 800 }}>{provider.displayName}</h3>
                    </Link>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ha-text-secondary)', marginBottom: 8 }}>
                      {provider.primaryCategory}, {provider.city}
                    </div>
                    {provider.reviewCount > 0 ? (
                      <StarRating rating={provider.averageRating} count={provider.reviewCount} size={14} />
                    ) : (
                      <span style={{ fontSize: '0.84rem', color: 'var(--ha-text-muted)' }}>Novo na plataforma</span>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 14,
                        paddingTop: 12,
                        borderTop: '1px solid var(--ha-border-subtle)',
                      }}
                    >
                      <strong style={{ fontSize: '1rem' }}>
                        {formatPrice(provider.startingPrice, provider.priceUnit)}
                      </strong>
                      <Link to={`/profissional/${provider.profileId}`} className="ha-nav-link" style={{ color: 'var(--ha-forest-600)', fontWeight: 700, fontSize: '0.9rem' }}>
                        Ver perfil
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="ha-card" style={{ padding: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
            <div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem' }}>Ainda não há perfis publicados nesta região</h3>
              <p style={{ margin: 0, color: 'var(--ha-text-secondary)', maxWidth: 560 }}>
                Os profissionais cadastrados aparecem aqui assim que publicam sua vitrine. Se você presta serviços em Aldeia dos Camarás ou Camaragibe, cadastre seu perfil gratuitamente.
              </p>
            </div>
            <Link to="/criar-conta?papel=PROVIDER" className="ha-btn ha-btn-primary">
              Cadastrar meu perfil
            </Link>
          </div>
        )}
      </section>

      {/* 5. Região Piloto */}
      <section className="ha-container" style={{ paddingTop: 16, paddingBottom: 64 }}>
        <div className="ha-region-grid">
          <div>
            <div style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--ha-forest-600)', marginBottom: 10 }}>
              REGIÃO PILOTO
            </div>
            <h2
              style={{
                fontSize: 'clamp(1.75rem, 3vw, 2.35rem)',
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: '-0.025em',
                margin: '0 0 16px',
              }}
            >
              Começamos em Aldeia dos Camarás, Camaragibe.
            </h2>
            <p style={{ margin: '0 0 26px', color: 'var(--ha-text-secondary)', lineHeight: 1.62, fontSize: '0.96rem' }}>
              Entre a mata e as ruas do bairro, reunimos os profissionais que já atendem a vizinhança. Eletricistas, pintores, manicures e jardineiros a poucos minutos de você.
            </p>
            <Link to="/buscar?cidade=Camaragibe" className="ha-btn ha-btn-primary">
              Ver profissionais da região
            </Link>
          </div>

          <Reveal delay={100}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="ha-img-frame" style={{ borderRadius: 18, boxShadow: 'var(--ha-shadow-md)', aspectRatio: '1.9 / 1' }}>
                <img
                  src="/images/aldeia-mapa.jpg"
                  alt="Mapa satélite de Aldeia dos Camarás, Camaragibe"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div className="ha-img-frame" style={{ borderRadius: 16, boxShadow: 'var(--ha-shadow-sm)', height: 118 }}>
                <img
                  src="/images/pousada-aldeia.jpg"
                  alt="Pousada Aldeia dos Camarás"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 62%' }}
                />
              </div>
            </div>
          </Reveal>
        </div>
        <p style={{ marginTop: 14, fontSize: '0.76rem', color: 'var(--ha-text-muted)' }}>
          Fotos: Pousada Aldeia dos Camarás e imagens fornecidas. Mapa: Mapbox e OpenStreetMap.
        </p>
      </section>

      {/* 6. CTA Prestador Split */}
      <section className="ha-provider-cta-split">
        <div style={{ minHeight: 340, overflow: 'hidden' }}>
          <img
            src="/images/marcos-lima.jpg"
            alt="Profissional local em Aldeia dos Camarás"
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
          />
        </div>

        <div className="ha-provider-cta-content">
          <h2
            style={{
              fontSize: 'clamp(1.75rem, 3vw, 2.3rem)',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              margin: '0 0 14px',
            }}
          >
            Você presta serviços? Seja encontrado.
          </h2>
          <p style={{ margin: '0 0 22px', color: 'var(--ha-text-secondary)', lineHeight: 1.58, maxWidth: 460 }}>
            Monte sua vitrine gratuita com fotos, serviços, preços médios e horários. Receba mensagens de clientes da sua região.
          </p>

          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.95rem' }}>
            {[
              'Perfil com portfólio e antes e depois',
              'Preço médio e área de atendimento',
              'Chat direto com o cliente',
              'Painel com visualizações e avaliações',
            ].map((item) => (
              <li key={item} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--ha-forest-600)', flexShrink: 0 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div>
            <Link to="/criar-conta?papel=PROVIDER" className="ha-btn ha-btn-primary">
              Criar meu perfil
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Pilares de Confiança */}
      <section className="ha-container" style={{ paddingTop: 64, paddingBottom: 72 }}>
        <h2 className="ha-section-title">Confiança construída com transparência</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 22 }}>
          {[
            {
              title: 'Avaliações apenas após conclusão',
              body: 'Somente clientes com atendimento confirmado pelas duas partes no chat podem avaliar, garantindo 1 avaliação real por serviço.',
            },
            {
              title: 'Privacidade desde o primeiro contato',
              body: 'Seu telefone e endereço residencial nunca são expostos automaticamente no perfil nem no chat — você decide o que compartilhar.',
            },
            {
              title: 'Negociação direta e clara',
              body: 'Os preços médios servem como referência transparente. Você alinha escopo, prazo e valor direto com o profissional.',
            },
          ].map((pillar, idx) => (
            <Reveal key={pillar.title} delay={idx * 80}>
              <div className="ha-card ha-card-hover" style={{ height: '100%' }}>
                <strong style={{ display: 'block', fontSize: '1.08rem', marginBottom: 10, color: 'var(--ha-forest-800)' }}>
                  {pillar.title}
                </strong>
                <p style={{ margin: 0, lineHeight: 1.62, color: 'var(--ha-text-secondary)', fontSize: '0.94rem' }}>
                  {pillar.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
};
