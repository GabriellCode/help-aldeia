import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ClientNavbar } from '../../components/ClientNavbar';
import { Footer } from '../../components/Footer';
import { Reveal } from '../../components/Reveal';
import { StarRating } from '../../components/StarRating';
import { Avatar } from '../../components/Avatar';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatPrice, formatRelativeDate, resolveMediaUrl } from '../../services/api';
import { PortfolioItem, ProviderDetail } from '../../types/domain';

export const ProviderProfilePage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isFavorite, toggleFavorite } = useAuth();

  const [provider, setProvider] = useState<ProviderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<PortfolioItem | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Informações falsas no perfil');
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getProviderDetail(id)
      .then((res) => setProvider(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Perfil não encontrado.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleStartChat = async () => {
    if (!provider) return;
    if (!isAuthenticated) {
      navigate(`/entrar?next=${encodeURIComponent(`/profissional/${provider.profileId}`)}`);
      return;
    }
    setChatLoading(true);
    try {
      const res = await api.startConversation(provider.profileId);
      navigate(`/mensagens?conversa=${res.data.conversationId}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível iniciar a conversa.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleFavorite = async () => {
    if (!provider) return;
    if (!isAuthenticated) {
      navigate(`/entrar?next=${encodeURIComponent(`/profissional/${provider.profileId}`)}`);
      return;
    }
    await toggleFavorite(provider.profileId);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider) return;
    try {
      await api.createReport({
        targetType: 'PROFILE',
        targetId: provider.profileId,
        reason: reportReason,
        details: reportDetails,
      });
      setReportStatus('Denúncia registrada para análise da Equipe Help.');
      setReportDetails('');
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : 'Erro ao enviar denúncia.');
    }
  };

  if (loading) {
    return (
      <div>
        <ClientNavbar />
        <main className="ha-container" style={{ padding: '72px 24px', textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Carregando perfil do profissional...
        </main>
      </div>
    );
  }

  if (error || !provider) {
    return (
      <div>
        <ClientNavbar />
        <main className="ha-container" style={{ padding: '72px 24px', textAlign: 'center' }}>
          <div className="ha-card" style={{ maxWidth: 520, margin: '0 auto', padding: 36 }}>
            <h2 style={{ margin: '0 0 10px' }}>Perfil indisponível</h2>
            <p style={{ color: 'var(--ha-text-secondary)', marginBottom: 22 }}>{error ?? 'Profissional não encontrado.'}</p>
            <Link to="/buscar" className="ha-btn ha-btn-primary ha-btn-sm">
              Voltar para a busca
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const saved = isFavorite(provider.profileId);
  const isOwnProfile = user?.profileId === provider.profileId;
  const coverSrc = resolveMediaUrl(provider.coverUrl);
  const totalDist = Object.values(provider.ratingDistribution || {}).reduce((acc, v) => acc + v, 0) || 1;
  const hoursLines = (provider.workingHours || '')
    .split(/\n|\|/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div>
      <ClientNavbar />

      <div
        style={{
          height: 220,
          overflow: 'hidden',
          position: 'relative',
          background: 'linear-gradient(125deg, #1F4D2E 0%, #2E6A3E 60%, #D4B051 100%)',
        }}
      >
        {coverSrc && (
          <img
            src={coverSrc}
            alt={`Capa de ${provider.displayName}`}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 42%' }}
          />
        )}
      </div>

      <main className="ha-container" style={{ marginTop: -62, paddingBottom: 76, position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginBottom: 38 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 22, flexWrap: 'wrap' }}>
            <div
              style={{
                width: 132,
                height: 132,
                borderRadius: 22,
                border: '5px solid var(--ha-cream-100)',
                overflow: 'hidden',
                boxShadow: 'var(--ha-shadow-md)',
                flexShrink: 0,
              }}
            >
              <Avatar src={provider.avatarUrl} name={provider.displayName} size={122} radius={16} fontSize="2.4rem" />
            </div>

            <div style={{ paddingBottom: 6 }}>
              <h1 className="ha-page-title" style={{ marginBottom: 6 }}>
                {provider.displayName}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                {provider.reviewCount > 0 ? (
                  <StarRating rating={provider.averageRating} count={provider.reviewCount} size={15} />
                ) : (
                  <span style={{ fontSize: '0.9rem', color: 'var(--ha-text-muted)' }}>Ainda sem avaliações</span>
                )}
                <span style={{ color: 'var(--ha-text-secondary)', fontSize: '0.94rem' }}>
                  {provider.specialty || provider.primaryCategory}, {provider.city}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, paddingBottom: 6 }}>
            {isOwnProfile ? (
              <Link to="/prestador/perfil" className="ha-btn ha-btn-primary">
                Editar meu perfil
              </Link>
            ) : (
              <>
                <button type="button" onClick={handleStartChat} disabled={chatLoading} className="ha-btn ha-btn-primary">
                  {chatLoading ? 'Abrindo chat...' : 'Conversar'}
                </button>
                <button type="button" onClick={handleFavorite} className="ha-btn ha-btn-sand">
                  {saved ? 'Salvo ✓' : 'Salvar'}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="ha-profile-grid" style={{ marginBottom: 56 }}>
          <div>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.3rem', fontWeight: 800 }}>Sobre</h2>
            <p style={{ margin: '0 0 36px', lineHeight: 1.65, color: 'var(--ha-text-secondary)', fontSize: '0.98rem' }}>
              {provider.description || 'Este profissional ainda não adicionou uma descrição detalhada.'}
            </p>

            <h2 style={{ margin: '0 0 14px', fontSize: '1.3rem', fontWeight: 800 }}>Serviços e preços médios</h2>
            {provider.services.length > 0 ? (
              <div style={{ borderTop: '1px solid var(--ha-border)' }}>
                {provider.services.map((srv) => (
                  <div
                    key={srv.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                      padding: '18px 0',
                      borderBottom: '1px solid var(--ha-border)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '1.02rem' }}>{srv.title}</div>
                      {srv.description && (
                        <div style={{ fontSize: '0.86rem', color: 'var(--ha-text-secondary)', marginTop: 3 }}>
                          {srv.description}
                        </div>
                      )}
                      {srv.estimatedDuration && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--ha-text-muted)', marginTop: 3 }}>
                          Duração estimada: {srv.estimatedDuration}
                        </div>
                      )}
                    </div>
                    <strong style={{ fontSize: '1.08rem', whiteSpace: 'nowrap' }}>
                      {formatPrice(srv.averagePrice, srv.priceUnit)}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--ha-text-secondary)' }}>Nenhum serviço ativo cadastrado até o momento.</p>
            )}
          </div>

          <aside className="ha-card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.04rem', fontWeight: 800 }}>Horários</h3>
              {hoursLines.length > 0 ? (
                hoursLines.map((line) => (
                  <div key={line} style={{ fontSize: '0.94rem', color: 'var(--ha-text-secondary)', lineHeight: 1.6 }}>
                    {line}
                  </div>
                ))
              ) : (
                <div style={{ fontSize: '0.92rem', color: 'var(--ha-text-muted)' }}>A combinar pelo chat</div>
              )}
            </div>

            <div>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.04rem', fontWeight: 800 }}>Área atendida</h3>
              <div style={{ fontSize: '0.94rem', color: 'var(--ha-text-secondary)', lineHeight: 1.55 }}>
                {provider.serviceArea || `${provider.region ? `${provider.region}, ` : ''}${provider.city}`}
              </div>
            </div>

            <div className="ha-callout">
              Os valores são uma referência. O preço final pode variar conforme escopo, materiais e deslocamento.
            </div>

            {isAuthenticated && !isOwnProfile && (
              <button
                type="button"
                onClick={() => {
                  setReportStatus(null);
                  setShowReportModal(true);
                }}
                style={{ border: 'none', background: 'none', color: 'var(--ha-text-muted)', fontSize: '0.82rem', textDecoration: 'underline', textAlign: 'left', padding: 0, cursor: 'pointer' }}
              >
                Denunciar informações falsas ou conduta inadequada
              </button>
            )}
          </aside>
        </div>

        {/* Portfólio Real */}
        <section style={{ marginBottom: 56 }}>
          <h2 className="ha-section-title">Portfólio</h2>
          {provider.portfolio.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 22 }}>
              {provider.portfolio.map((item, idx) => (
                <Reveal key={item.id} delay={idx * 75}>
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="ha-img-frame"
                    style={{
                      border: 'none',
                      padding: 0,
                      width: '100%',
                      borderRadius: 16,
                      aspectRatio: '1.55 / 1',
                      cursor: 'pointer',
                      boxShadow: 'var(--ha-shadow-sm)',
                      marginBottom: 10,
                      display: 'block',
                      backgroundColor: 'var(--ha-sand-200)',
                    }}
                  >
                    <img
                      src={resolveMediaUrl(item.fileUrl) ?? ''}
                      alt={item.caption || 'Foto de portfólio'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                  <div style={{ fontSize: '0.9rem', color: 'var(--ha-text-secondary)' }}>{item.caption}</div>
                </Reveal>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--ha-text-secondary)' }}>Este profissional ainda não publicou fotos no portfólio.</p>
          )}
        </section>

        {/* Avaliações Reais */}
        <section>
          <h2 className="ha-section-title">Avaliações</h2>
          {provider.reviewCount > 0 ? (
            <div className="ha-reviews-grid">
              <div>
                <div style={{ fontSize: '3.6rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em' }}>
                  {provider.averageRating.toFixed(1).replace('.', ',')}
                </div>
                <div style={{ color: 'var(--ha-star)', fontSize: '1.15rem', marginTop: 10, letterSpacing: '0.06em' }}>★★★★★</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--ha-text-secondary)', marginTop: 4 }}>
                  {provider.reviewCount} {provider.reviewCount === 1 ? 'avaliação' : 'avaliações'}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, paddingTop: 6 }}>
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = provider.ratingDistribution?.[String(star)] ?? 0;
                  const pct = Math.round((count / totalDist) * 100);
                  return (
                    <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.85rem', color: 'var(--ha-text-secondary)' }}>
                      <span style={{ width: 12, textAlign: 'right', fontWeight: 600 }}>{star}</span>
                      <div style={{ flex: 1, height: 7, borderRadius: 99, backgroundColor: 'var(--ha-sand-200)', overflow: 'hidden' }}>
                        <div className="ha-bar-fill" style={{ width: `${pct}%`, height: '100%', backgroundColor: 'var(--ha-forest-800)', borderRadius: 99 }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                {provider.reviews.map((rev) => (
                  <div key={rev.id} style={{ paddingBottom: 20, borderBottom: '1px solid var(--ha-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
                      <strong style={{ fontSize: '1rem' }}>{rev.clientName}</strong>
                      <span style={{ fontSize: '0.84rem', color: 'var(--ha-text-muted)' }}>{formatRelativeDate(rev.createdAt)}</span>
                    </div>
                    <div style={{ color: 'var(--ha-star)', fontSize: '0.9rem', marginBottom: 8 }}>{'★'.repeat(rev.rating)}</div>
                    {rev.comment && <p style={{ margin: 0, lineHeight: 1.58, color: 'var(--ha-text-primary)', fontSize: '0.94rem' }}>{rev.comment}</p>}
                    {rev.providerReply && (
                      <div className="ha-callout" style={{ marginTop: 12 }}>
                        <strong style={{ display: 'block', marginBottom: 3, color: 'var(--ha-forest-800)' }}>Resposta do profissional:</strong>
                        {rev.providerReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p style={{ color: 'var(--ha-text-secondary)' }}>
              Este profissional ainda não recebeu avaliações. Somente clientes que concluírem um atendimento pelo chat podem avaliar.
            </p>
          )}
        </section>
      </main>

      {lightboxItem && (
        <div className="ha-modal-backdrop" onClick={() => setLightboxItem(null)}>
          <div className="ha-modal-card" style={{ padding: 18, maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ borderRadius: 12, overflow: 'hidden', maxHeight: '72vh' }}>
              <img
                src={resolveMediaUrl(lightboxItem.fileUrl) ?? ''}
                alt={lightboxItem.caption || 'Foto de portfólio'}
                style={{ width: '100%', height: '100%', maxHeight: '70vh', objectFit: 'contain', backgroundColor: '#111' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
              <strong>{lightboxItem.caption || 'Portfólio'}</strong>
              <button type="button" onClick={() => setLightboxItem(null)} className="ha-btn ha-btn-sand ha-btn-xs">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="ha-modal-backdrop" onClick={() => setShowReportModal(false)}>
          <div className="ha-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 10px' }}>Denunciar perfil</h2>
            {reportStatus ? (
              <div>
                <p style={{ color: 'var(--ha-text-secondary)', lineHeight: 1.6 }}>{reportStatus}</p>
                <button type="button" onClick={() => setShowReportModal(false)} className="ha-btn ha-btn-primary ha-btn-sm">
                  Fechar
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit}>
                <div className="ha-field">
                  <label className="ha-label">Motivo</label>
                  <select className="ha-select" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                    <option>Informações falsas no perfil</option>
                    <option>Comportamento inadequado ou assédio</option>
                    <option>Imagem sem autorização no portfólio</option>
                    <option>Perfil duplicado</option>
                  </select>
                </div>
                <div className="ha-field">
                  <label className="ha-label">Detalhes (opcional)</label>
                  <textarea className="ha-textarea" rows={3} value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="ha-btn ha-btn-primary ha-btn-sm">
                    Enviar denúncia
                  </button>
                  <button type="button" onClick={() => setShowReportModal(false)} className="ha-btn ha-btn-sand ha-btn-sm">
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};
