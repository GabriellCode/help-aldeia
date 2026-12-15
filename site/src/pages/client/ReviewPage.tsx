import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ClientNavbar } from '../../components/ClientNavbar';
import { Avatar } from '../../components/Avatar';
import { api } from '../../services/api';
import { ReviewRecordInfo } from '../../types/domain';

const RATING_LABELS: Record<number, string> = {
  1: 'Precisa melhorar',
  2: 'Regular',
  3: 'Bom',
  4: 'Muito bom',
  5: 'Excelente',
};

export const ReviewPage: React.FC = () => {
  const { serviceRecordId } = useParams();
  const navigate = useNavigate();

  const [record, setRecord] = useState<ReviewRecordInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Informações falsas no perfil');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    if (!serviceRecordId) return;
    api
      .getReviewRecord(serviceRecordId)
      .then((res) => setRecord(res.data))
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Atendimento não encontrado.'))
      .finally(() => setLoading(false));
  }, [serviceRecordId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceRecordId) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.submitReview(serviceRecordId, rating, comment.trim());
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Não foi possível enviar a avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;
    try {
      await api.createReport({
        targetType: 'PROFILE',
        targetId: record.providerId,
        reason: reportReason,
        details: reportDetails,
      });
      setReportSent(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao enviar denúncia.');
    }
  };

  if (loading) {
    return (
      <div>
        <ClientNavbar />
        <main className="ha-container" style={{ padding: '72px 24px', textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Validando atendimento...
        </main>
      </div>
    );
  }

  if (loadError || !record) {
    return (
      <div>
        <ClientNavbar />
        <main className="ha-container" style={{ padding: '64px 24px' }}>
          <div className="ha-card" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: 36 }}>
            <h2 style={{ margin: '0 0 10px' }}>Atendimento não disponível para avaliação</h2>
            <p style={{ color: 'var(--ha-text-secondary)', marginBottom: 22 }}>{loadError}</p>
            <Link to="/mensagens" className="ha-btn ha-btn-primary ha-btn-sm">
              Voltar às conversas
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div>
      <ClientNavbar />

      <main className="ha-container" style={{ paddingTop: 42, paddingBottom: 72 }}>
        <div className="ha-review-layout">
          <div>
            <div style={{ borderRadius: 20, overflow: 'hidden', aspectRatio: '1.15 / 1', marginBottom: 18, boxShadow: 'var(--ha-shadow-sm)' }}>
              <Avatar src={record.providerAvatarUrl} name={record.providerName} size="100%" height="100%" radius={20} fontSize="3.2rem" />
            </div>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 800 }}>{record.providerName}</h2>
            <p style={{ margin: '0 0 22px', color: 'var(--ha-text-secondary)', fontSize: '0.94rem', lineHeight: 1.5 }}>
              {record.serviceTitle || 'Atendimento concluído'}
              {record.completedAt && (
                <span style={{ display: 'block', fontSize: '0.84rem', marginTop: 4 }}>
                  Concluído em {new Date(record.completedAt).toLocaleDateString('pt-BR')}
                </span>
              )}
            </p>
            <div className="ha-callout">
              Só quem concluiu um atendimento pode avaliar, e cada atendimento recebe uma avaliação.
            </div>
          </div>

          <section className="ha-card" style={{ padding: 38 }}>
            {record.alreadyReviewed || submitted ? (
              <div>
                <h1 className="ha-page-title" style={{ marginBottom: 12 }}>
                  {submitted ? 'Avaliação enviada!' : 'Atendimento já avaliado'}
                </h1>
                <p style={{ color: 'var(--ha-text-secondary)', marginBottom: 26, lineHeight: 1.6 }}>
                  {submitted
                    ? `Sua nota (${rating} estrelas) foi vinculada ao atendimento concluído com ${record.providerName}.`
                    : 'Cada atendimento concluído recebe exatamente uma avaliação.'}
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <Link to={`/profissional/${record.providerId}`} className="ha-btn ha-btn-primary">
                    Ver perfil do prestador
                  </Link>
                  <Link to="/cliente" className="ha-btn ha-btn-sand">
                    Voltar ao início
                  </Link>
                </div>
              </div>
            ) : record.status !== 'COMPLETED' ? (
              <div>
                <h1 className="ha-page-title" style={{ marginBottom: 12 }}>Aguardando conclusão</h1>
                <p style={{ color: 'var(--ha-text-secondary)', marginBottom: 22 }}>
                  A avaliação só é liberada depois que cliente e prestador confirmam a conclusão do atendimento no chat.
                </p>
                <Link to="/mensagens" className="ha-btn ha-btn-primary">
                  Voltar ao chat
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <h1 className="ha-page-title" style={{ marginBottom: 22 }}>
                  Como foi o atendimento?
                </h1>

                {submitError && (
                  <div style={{ backgroundColor: '#FDECEC', color: '#8E2424', padding: '12px 14px', borderRadius: 10, marginBottom: 18, fontSize: '0.9rem' }}>
                    {submitError}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} estrelas`}
                      className="ha-star-btn"
                      style={{
                        border: 'none',
                        background: 'none',
                        fontSize: '3.2rem',
                        lineHeight: 1,
                        cursor: 'pointer',
                        color: star <= rating ? '#C6952B' : '#DAD6C0',
                        padding: 0,
                      }}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <div style={{ fontWeight: 800, fontSize: '1.08rem', marginBottom: 24 }}>{RATING_LABELS[rating]}</div>

                <div className="ha-field">
                  <label className="ha-label">Comentário (opcional)</label>
                  <textarea
                    className="ha-textarea"
                    rows={5}
                    placeholder="Conte como foi o serviço para ajudar outros clientes."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: 14, marginTop: 24, flexWrap: 'wrap' }}>
                  <button type="submit" disabled={submitting} className="ha-btn ha-btn-primary">
                    {submitting ? 'Enviando...' : 'Enviar avaliação'}
                  </button>
                  <button type="button" onClick={() => navigate('/mensagens')} className="ha-btn ha-btn-sand">
                    Agora não
                  </button>
                </div>

                <p style={{ marginTop: 26, fontSize: '0.86rem', color: 'var(--ha-text-secondary)' }}>
                  Algo errado com este profissional?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setReportSent(false);
                      setShowReportModal(true);
                    }}
                    style={{ border: 'none', background: 'none', color: 'var(--ha-text-primary)', textDecoration: 'underline', cursor: 'pointer', padding: 0, fontWeight: 600 }}
                  >
                    Denunciar
                  </button>
                </p>
              </form>
            )}
          </section>
        </div>
      </main>

      {showReportModal && (
        <div className="ha-modal-backdrop" onClick={() => setShowReportModal(false)}>
          <div className="ha-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 8px' }}>Denunciar profissional</h2>
            {reportSent ? (
              <div>
                <p style={{ color: 'var(--ha-text-secondary)', lineHeight: 1.6 }}>
                  Sua denúncia foi registrada para análise confidencial da Equipe Help.
                </p>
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
                    <option>Outro motivo</option>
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
    </div>
  );
};
