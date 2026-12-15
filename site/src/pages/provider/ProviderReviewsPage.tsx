import React, { useEffect, useState } from 'react';
import { DashboardShell } from '../../components/DashboardShell';
import { StarRating } from '../../components/StarRating';
import { PROVIDER_NAV } from './ProviderOverviewPage';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatRelativeDate } from '../../services/api';
import { ProviderDetail } from '../../types/domain';

export const ProviderReviewsPage: React.FC = () => {
  const { user } = useAuth();
  const [detail, setDetail] = useState<ProviderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    api
      .getMyReviews()
      .then((res) => setDetail(res.data))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, []);

  const submitReply = async (reviewId: string) => {
    if (!replyText.trim() || !detail) return;
    try {
      const res = await api.replyReview(reviewId, replyText.trim());
      setDetail({
        ...detail,
        reviews: detail.reviews.map((r) =>
          r.id === reviewId ? { ...r, providerReply: res.data.providerReply } : r
        ),
      });
      setReplyingId(null);
      setReplyText('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao responder avaliação.');
    }
  };

  const totalDist = detail
    ? Object.values(detail.ratingDistribution || {}).reduce((acc, v) => acc + v, 0) || 1
    : 1;

  return (
    <DashboardShell items={PROVIDER_NAV} footerLink={{ to: `/profissional/${user?.profileId ?? ''}`, label: 'Ver perfil público' }}>
      <h1 className="ha-page-title">Avaliações</h1>
      <p style={{ margin: '0 0 26px', color: 'var(--ha-text-secondary)', fontSize: '0.96rem' }}>
        Acompanhe sua reputação e responda publicamente aos clientes. Avaliações só vêm de atendimentos concluídos.
      </p>

      {loading ? (
        <div className="ha-card" style={{ padding: 36, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Carregando avaliações...
        </div>
      ) : !detail || detail.reviewCount === 0 ? (
        <div className="ha-card" style={{ padding: 40, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Você ainda não recebeu avaliações. Elas aparecerão aqui assim que um atendimento for concluído no chat e avaliado pelo cliente.
        </div>
      ) : (
        <>
          <div className="ha-card" style={{ marginBottom: 26, padding: 28 }}>
            <div className="ha-reviews-grid" style={{ gridTemplateColumns: '160px 1fr' }}>
              <div>
                <div style={{ fontSize: '3.2rem', fontWeight: 800, lineHeight: 1 }}>
                  {detail.averageRating.toFixed(1).replace('.', ',')}
                </div>
                <div style={{ marginTop: 10 }}>
                  <StarRating rating={detail.averageRating} count={detail.reviewCount} size={14} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 360 }}>
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = detail.ratingDistribution?.[String(star)] ?? 0;
                  const pct = Math.round((count / totalDist) * 100);
                  return (
                    <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.86rem', color: 'var(--ha-text-secondary)' }}>
                      <span style={{ width: 12, textAlign: 'right', fontWeight: 600 }}>{star}</span>
                      <div style={{ flex: 1, height: 7, borderRadius: 99, backgroundColor: 'var(--ha-sand-200)', overflow: 'hidden' }}>
                        <div className="ha-bar-fill" style={{ width: `${pct}%`, height: '100%', backgroundColor: 'var(--ha-forest-800)', borderRadius: 99 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {detail.reviews.map((rev) => (
              <article key={rev.id} className="ha-card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong style={{ fontSize: '1.02rem' }}>{rev.clientName}</strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--ha-text-muted)' }}>{formatRelativeDate(rev.createdAt)}</span>
                </div>
                <StarRating rating={rev.rating} size={13} />
                {rev.comment && <p style={{ margin: '10px 0 14px', color: 'var(--ha-text-primary)', lineHeight: 1.58 }}>{rev.comment}</p>}

                {rev.providerReply ? (
                  <div className="ha-callout">
                    <strong style={{ display: 'block', marginBottom: 4, color: 'var(--ha-forest-800)' }}>Sua resposta:</strong>
                    {rev.providerReply}
                  </div>
                ) : replyingId === rev.id ? (
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <input
                      className="ha-input"
                      style={{ flex: 1, minWidth: 220 }}
                      placeholder="Escreva uma resposta respeitosa ao cliente..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <button type="button" onClick={() => void submitReply(rev.id)} className="ha-btn ha-btn-primary ha-btn-sm">
                      Publicar resposta
                    </button>
                    <button type="button" onClick={() => setReplyingId(null)} className="ha-btn ha-btn-sand ha-btn-sm">
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingId(rev.id);
                      setReplyText('');
                    }}
                    style={{ border: 'none', background: 'none', color: 'var(--ha-forest-600)', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', padding: 0 }}
                  >
                    Responder publicamente
                  </button>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </DashboardShell>
  );
};
