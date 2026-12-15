import React, { useCallback, useEffect, useState } from 'react';
import { DashboardShell, SidebarNavItem } from '../../components/DashboardShell';
import { api } from '../../services/api';
import { AdminReport, AdminUser, Category } from '../../types/domain';

const ADMIN_NAV: SidebarNavItem[] = [
  { to: '/admin', label: 'Denúncias', end: true },
  { to: '/admin/contas', label: 'Contas' },
  { to: '/admin/categorias', label: 'Categorias' },
  { to: '/admin/conteudo', label: 'Conteúdo' },
];

const TARGET_LABEL: Record<AdminReport['targetType'], string> = {
  PROFILE: 'Perfil',
  REVIEW: 'Avaliação',
  MESSAGE: 'Mensagem',
  PORTFOLIO: 'Portfólio',
};

const STATUS_LABEL: Record<AdminReport['status'], string> = {
  OPEN: 'Aberta',
  IN_REVIEW: 'Em análise',
  RESOLVED: 'Resolvida',
  DISMISSED: 'Arquivada',
};

interface AdminModerationPageProps {
  section?: 'denuncias' | 'contas' | 'categorias' | 'conteudo';
}

export const AdminModerationPage: React.FC<AdminModerationPageProps> = ({ section = 'denuncias' }) => {
  const [openCount, setOpenCount] = useState(0);
  const [inReviewCount, setInReviewCount] = useState(0);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [selectedReport, setSelectedReport] = useState<AdminReport | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [modRes, catRes, usersRes] = await Promise.all([
        api.adminModerationSummary(),
        api.adminListCategories(),
        api.adminListUsers(),
      ]);
      setOpenCount(modRes.data.openCount);
      setInReviewCount(modRes.data.inReviewCount);
      setResolvedCount(modRes.data.resolvedCount);
      setReports(modRes.data.reports);
      setCategories(catRes.data);
      setUsers(usersRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleUpdateReport = async (status: AdminReport['status']) => {
    if (!selectedReport) return;
    await api.adminUpdateReport(selectedReport.id, status, resolutionNotes);
    setSelectedReport(null);
    setResolutionNotes('');
    await loadAll();
  };

  const handleToggleUserStatus = async (u: AdminUser) => {
    const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    await api.adminUpdateUserStatus(u.id, next);
    await loadAll();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await api.adminCreateCategory(newCategory.trim(), newSubtitle.trim());
    setNewCategory('');
    setNewSubtitle('');
    setShowNewCat(false);
    await loadAll();
  };

  const handleToggleCategory = async (id: string) => {
    await api.adminToggleCategory(id);
    await loadAll();
  };

  return (
    <DashboardShell items={ADMIN_NAV} footerLink={{ to: '/', label: 'Ver site' }}>
      <h1 className="ha-page-title">Moderação</h1>
      <p style={{ margin: '0 0 28px', color: 'var(--ha-text-secondary)', fontSize: '0.96rem' }}>
        Gerencie denúncias, contas cadastradas e categorias ativas em tempo real no PostgreSQL.
      </p>

      {loading ? (
        <div className="ha-card" style={{ padding: 40, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Carregando dados administrativos...
        </div>
      ) : section === 'contas' ? (
        <div style={{ backgroundColor: 'var(--ha-white)', borderRadius: 12, overflowX: 'auto', boxShadow: 'var(--ha-shadow-sm)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem', minWidth: 640 }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--ha-forest-800)', color: '#fff', textAlign: 'left' }}>
                <th style={{ padding: '14px 16px' }}>Nome</th>
                <th style={{ padding: '14px 16px' }}>Contato</th>
                <th style={{ padding: '14px 16px' }}>Perfil</th>
                <th style={{ padding: '14px 16px' }}>Status</th>
                <th style={{ padding: '14px 16px' }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="ha-list-row" style={{ borderBottom: '1px solid var(--ha-border)' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 600 }}>{u.name}</td>
                  <td style={{ padding: '14px 16px' }}>{u.email || u.phone}</td>
                  <td style={{ padding: '14px 16px' }}>{u.role}</td>
                  <td style={{ padding: '14px 16px' }}>{u.status}</td>
                  <td style={{ padding: '14px 16px' }}>
                    {u.role !== 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => void handleToggleUserStatus(u)}
                        style={{ border: 'none', background: 'none', color: 'var(--ha-forest-600)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        {u.status === 'ACTIVE' ? 'Suspender' : 'Reativar'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 56, flexWrap: 'wrap', marginBottom: 28 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <strong style={{ fontSize: '2.5rem', letterSpacing: '-0.03em' }}>{openCount}</strong>
              <span style={{ color: 'var(--ha-text-secondary)', fontSize: '0.96rem' }}>denúncias abertas</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <strong style={{ fontSize: '2.5rem', letterSpacing: '-0.03em' }}>{inReviewCount}</strong>
              <span style={{ color: 'var(--ha-text-secondary)', fontSize: '0.96rem' }}>em análise</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <strong style={{ fontSize: '2.5rem', letterSpacing: '-0.03em' }}>{resolvedCount}</strong>
              <span style={{ color: 'var(--ha-text-secondary)', fontSize: '0.96rem' }}>resolvidas</span>
            </div>
          </div>

          {section !== 'categorias' && (
            <div style={{ backgroundColor: 'var(--ha-white)', borderRadius: 12, overflowX: 'auto', boxShadow: 'var(--ha-shadow-sm)', marginBottom: 38 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.93rem', minWidth: 660 }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--ha-forest-800)', color: '#fff', textAlign: 'left' }}>
                    <th style={{ padding: '15px 18px' }}>Tipo</th>
                    <th style={{ padding: '15px 18px' }}>Autor</th>
                    <th style={{ padding: '15px 18px' }}>Motivo</th>
                    <th style={{ padding: '15px 18px' }}>Data</th>
                    <th style={{ padding: '15px 18px' }}>Status</th>
                    <th style={{ padding: '15px 18px' }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: 28, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
                        Nenhuma denúncia registrada até o momento.
                      </td>
                    </tr>
                  ) : (
                    reports.map((rep) => (
                      <tr key={rep.id} className="ha-list-row" style={{ borderBottom: '1px solid var(--ha-border)' }}>
                        <td style={{ padding: '15px 18px' }}>{TARGET_LABEL[rep.targetType]}</td>
                        <td style={{ padding: '15px 18px', fontWeight: 600 }}>{rep.reporterName}</td>
                        <td style={{ padding: '15px 18px' }}>{rep.reason}</td>
                        <td style={{ padding: '15px 18px' }}>{new Date(rep.createdAt).toLocaleDateString('pt-BR')}</td>
                        <td style={{ padding: '15px 18px' }}>{STATUS_LABEL[rep.status]}</td>
                        <td style={{ padding: '15px 18px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReport(rep);
                              setResolutionNotes(rep.resolutionNotes || '');
                            }}
                            style={{ border: 'none', background: 'none', color: 'var(--ha-forest-600)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                          >
                            {rep.status === 'RESOLVED' ? 'Ver' : 'Analisar'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <section>
            <h2 style={{ margin: '0 0 16px', fontSize: '1.25rem', fontWeight: 800 }}>Categorias cadastradas</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => void handleToggleCategory(cat.id)}
                  title="Clique para ativar/desativar"
                  className="ha-card-hover"
                  style={{
                    border: 'none',
                    backgroundColor: cat.active === false ? 'var(--ha-sand-200)' : 'var(--ha-white)',
                    opacity: cat.active === false ? 0.65 : 1,
                    padding: '10px 22px',
                    borderRadius: 'var(--ha-radius-pill)',
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    boxShadow: 'var(--ha-shadow-sm)',
                    cursor: 'pointer',
                  }}
                >
                  {cat.name} {cat.active === false ? '(inativa)' : ''}
                </button>
              ))}

              {showNewCat ? (
                <form onSubmit={handleAddCategory} style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    className="ha-input"
                    style={{ width: 170, padding: '9px 14px', borderRadius: 'var(--ha-radius-pill)' }}
                    placeholder="Nome (ex.: Pedreiro)"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    autoFocus
                  />
                  <input
                    className="ha-input"
                    style={{ width: 190, padding: '9px 14px', borderRadius: 'var(--ha-radius-pill)' }}
                    placeholder="Subtítulo (ex.: Obras e reparos)"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                  />
                  <button type="submit" className="ha-btn ha-btn-primary ha-btn-sm">
                    Salvar
                  </button>
                  <button type="button" onClick={() => setShowNewCat(false)} className="ha-btn ha-btn-sand ha-btn-sm">
                    Cancelar
                  </button>
                </form>
              ) : (
                <button type="button" onClick={() => setShowNewCat(true)} className="ha-btn ha-btn-primary ha-btn-sm">
                  + Nova categoria
                </button>
              )}
            </div>
          </section>
        </>
      )}

      {selectedReport && (
        <div className="ha-modal-backdrop" onClick={() => setSelectedReport(null)}>
          <div className="ha-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span className="ha-badge ha-badge-paused">{TARGET_LABEL[selectedReport.targetType]}</span>
              <span style={{ fontSize: '0.84rem', color: 'var(--ha-text-muted)' }}>
                {new Date(selectedReport.createdAt).toLocaleString('pt-BR')}
              </span>
            </div>
            <h2 style={{ margin: '0 0 6px' }}>{selectedReport.reason}</h2>
            <p style={{ margin: '0 0 12px', color: 'var(--ha-text-secondary)', fontSize: '0.9rem' }}>
              Denunciante: <strong>{selectedReport.reporterName}</strong>
            </p>
            {selectedReport.details && (
              <div className="ha-callout" style={{ marginBottom: 18 }}>
                {selectedReport.details}
              </div>
            )}
            <div className="ha-field">
              <label className="ha-label">Notas da moderação</label>
              <textarea
                className="ha-textarea"
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => void handleUpdateReport('IN_REVIEW')} className="ha-btn ha-btn-sand ha-btn-sm">
                Em análise
              </button>
              <button type="button" onClick={() => void handleUpdateReport('RESOLVED')} className="ha-btn ha-btn-primary ha-btn-sm">
                Resolver
              </button>
              <button type="button" onClick={() => void handleUpdateReport('DISMISSED')} className="ha-btn ha-btn-sand ha-btn-sm">
                Arquivar
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
