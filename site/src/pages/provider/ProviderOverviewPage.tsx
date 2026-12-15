import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardShell, SidebarNavItem } from '../../components/DashboardShell';
import { Avatar } from '../../components/Avatar';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatRelativeDate } from '../../services/api';
import { ProviderOverview } from '../../types/domain';

export const PROVIDER_NAV: SidebarNavItem[] = [
  { to: '/prestador', label: 'Visão geral', end: true },
  { to: '/prestador/perfil', label: 'Meu perfil' },
  { to: '/prestador/servicos', label: 'Serviços' },
  { to: '/prestador/portfolio', label: 'Portfólio' },
  { to: '/prestador/mensagens', label: 'Mensagens' },
  { to: '/prestador/avaliacoes', label: 'Avaliações' },
];

export const ProviderOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState<ProviderOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .providerOverview()
      .then((res) => setOverview(res.data))
      .catch(() => setOverview(null))
      .finally(() => setLoading(false));
  }, []);

  const firstName = (overview?.displayName || user?.name || 'Prestador').split(' ')[0];
  const publicUrl = `/profissional/${overview?.profileId || user?.profileId || ''}`;

  return (
    <DashboardShell items={PROVIDER_NAV} footerLink={{ to: publicUrl, label: 'Ver perfil público' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
        <div>
          <h1 className="ha-page-title">Olá, {firstName}</h1>
          <p style={{ margin: 0, color: 'var(--ha-text-secondary)', fontSize: '0.96rem' }}>
            Acompanhe o desempenho real do seu perfil e seus contatos recebidos.
          </p>
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, fontWeight: 600, fontSize: '0.95rem' }}>
          <span
            className={overview?.published ? 'ha-status-dot' : ''}
            style={overview?.published ? undefined : { width: 10, height: 10, borderRadius: '50%', backgroundColor: 'var(--ha-warning-600)' }}
          />
          {overview?.published ? 'Perfil publicado' : 'Perfil em rascunho (não visível na busca)'}
        </span>
      </div>

      {loading ? (
        <div className="ha-card" style={{ padding: 40, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Carregando indicadores...
        </div>
      ) : overview ? (
        <>
          <div
            className="ha-card"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 24,
              marginBottom: 26,
              padding: '28px 32px',
            }}
          >
            <div>
              <div style={{ fontSize: '2.7rem', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em' }}>
                {overview.profileViews}
              </div>
              <div style={{ color: 'var(--ha-text-secondary)', fontSize: '0.94rem', marginTop: 6 }}>visualizações do perfil</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--ha-border)', paddingLeft: 24 }}>
              <div style={{ fontSize: '2.7rem', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em' }}>
                {overview.contactClicks}
              </div>
              <div style={{ color: 'var(--ha-text-secondary)', fontSize: '0.94rem', marginTop: 6 }}>contatos iniciados</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--ha-border)', paddingLeft: 24 }}>
              <div style={{ fontSize: '2.7rem', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em' }}>
                {overview.reviewCount}
              </div>
              <div style={{ color: 'var(--ha-text-secondary)', fontSize: '0.94rem', marginTop: 6 }}>avaliações recebidas</div>
            </div>
          </div>

          <div className="ha-provider-overview-grid">
            <section className="ha-card" style={{ padding: 26 }}>
              <h2 style={{ margin: '0 0 18px', fontSize: '1.22rem', fontWeight: 800 }}>Mensagens recentes</h2>
              {overview.recentMessages.length > 0 ? (
                overview.recentMessages.map((item) => (
                  <Link
                    key={item.conversationId}
                    to={`/prestador/mensagens?conversa=${item.conversationId}`}
                    className="ha-list-row"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 14,
                      padding: '14px 10px',
                      margin: '0 -10px',
                      borderRadius: 12,
                      borderTop: '1px solid var(--ha-border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                      <Avatar name={item.clientName} size={44} radius={12} fontSize="0.92rem" />
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block', fontSize: '0.98rem', marginBottom: 2 }}>{item.clientName}</strong>
                        <span style={{ fontSize: '0.88rem', color: 'var(--ha-text-secondary)' }}>{item.lastMessage}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ha-text-muted)', flexShrink: 0 }}>
                      {formatRelativeDate(item.lastMessageAt)}
                    </span>
                  </Link>
                ))
              ) : (
                <p style={{ color: 'var(--ha-text-secondary)', margin: 0, lineHeight: 1.6 }}>
                  Você ainda não recebeu mensagens de clientes. Complete seu perfil e marque-o como publicado para aparecer nas buscas.
                </p>
              )}
            </section>

            <section className="ha-card" style={{ padding: 26 }}>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.22rem', fontWeight: 800 }}>Complete seu perfil</h2>
              <div style={{ fontSize: '0.9rem', color: 'var(--ha-text-secondary)', marginBottom: 12 }}>
                {overview.completionPercent}% completo
              </div>
              <div style={{ height: 8, borderRadius: 99, backgroundColor: 'var(--ha-sand-200)', overflow: 'hidden', marginBottom: 22 }}>
                <div
                  className="ha-bar-fill"
                  style={{ width: `${overview.completionPercent}%`, height: '100%', backgroundColor: 'var(--ha-forest-800)', borderRadius: 99 }}
                />
              </div>

              {[
                { label: 'Foto de perfil', done: overview.checklist.hasMedia, to: '/prestador/perfil' },
                { label: 'Descrição', done: overview.checklist.hasDescription, to: '/prestador/perfil' },
                { label: 'Serviços e preços', done: overview.checklist.hasServices, to: '/prestador/servicos' },
                { label: 'Horários e área', done: overview.checklist.hasHoursAndArea, to: '/prestador/perfil' },
                { label: 'Portfólio', done: overview.checklist.hasPortfolio, to: '/prestador/portfolio' },
              ].map((step) => (
                <Link key={step.label} to={step.to} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontSize: '0.95rem' }}>
                  <span>{step.label}</span>
                  <strong style={{ color: step.done ? 'var(--ha-forest-600)' : 'var(--ha-warning-600)' }}>
                    {step.done ? 'Feito' : 'Falta'}
                  </strong>
                </Link>
              ))}

              <Link
                to={!overview.published ? '/prestador/perfil' : !overview.checklist.hasServices ? '/prestador/servicos' : '/prestador/portfolio'}
                className="ha-btn ha-btn-primary"
                style={{ width: '100%', marginTop: 22 }}
              >
                {!overview.published ? 'Configurar e publicar perfil' : !overview.checklist.hasServices ? 'Cadastrar serviços' : 'Adicionar fotos'}
              </Link>
            </section>
          </div>
        </>
      ) : (
        <div className="ha-card" style={{ padding: 36, color: '#8E2424' }}>
          Não foi possível carregar os dados do painel.
        </div>
      )}
    </DashboardShell>
  );
};
