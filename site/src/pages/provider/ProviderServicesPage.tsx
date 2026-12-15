import React, { useEffect, useState } from 'react';
import { DashboardShell } from '../../components/DashboardShell';
import { PROVIDER_NAV } from './ProviderOverviewPage';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatPrice } from '../../services/api';
import { Category, ServiceOffering } from '../../types/domain';

export const ProviderServicesPage: React.FC = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [averagePrice, setAveragePrice] = useState('');
  const [priceUnit, setPriceUnit] = useState('serviço');
  const [duration, setDuration] = useState('');

  useEffect(() => {
    Promise.all([
      api.listCategories().then((res) => {
        setCategories(res.data);
        if (res.data.length > 0) setCategoryId(res.data[0].id);
      }),
      api.listMyServices().then((res) => setServices(res.data)),
    ])
      .catch(() => setError('Não foi possível carregar seus serviços.'))
      .finally(() => setLoading(false));
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setAveragePrice('');
    setPriceUnit('serviço');
    setDuration('');
    if (categories.length > 0) setCategoryId(categories[0].id);
  };

  const handleEdit = (srv: ServiceOffering) => {
    setEditingId(srv.id);
    setTitle(srv.title);
    setCategoryId(srv.categoryId);
    setDescription(srv.description || '');
    setAveragePrice(String(srv.averagePrice));
    setPriceUnit(srv.priceUnit || 'serviço');
    setDuration(srv.estimatedDuration || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !categoryId || !averagePrice.trim()) return;
    const numeric = Number(averagePrice.replace(',', '.'));
    if (Number.isNaN(numeric) || numeric < 0) {
      setError('Informe um preço médio numérico válido (ex.: 90 ou 25.50).');
      return;
    }

    setSaving(true);
    setError(null);
    const payload = {
      categoryId,
      title: title.trim(),
      description: description.trim(),
      averagePrice: numeric,
      priceUnit: priceUnit.trim() || 'serviço',
      estimatedDuration: duration.trim(),
    };

    try {
      if (editingId) {
        const res = await api.updateService(editingId, payload);
        setServices((prev) => prev.map((s) => (s.id === editingId ? res.data : s)));
      } else {
        const res = await api.createService(payload);
        setServices((prev) => [res.data, ...prev]);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar serviço.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (srv: ServiceOffering) => {
    const nextStatus = srv.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      const res = await api.updateServiceStatus(srv.id, nextStatus);
      setServices((prev) => prev.map((s) => (s.id === srv.id ? res.data : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar status.');
    }
  };

  const removeService = async (id: string) => {
    try {
      await api.deleteService(id);
      setServices((prev) => prev.filter((s) => s.id !== id));
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir serviço.');
    }
  };

  return (
    <DashboardShell items={PROVIDER_NAV} footerLink={{ to: `/profissional/${user?.profileId ?? ''}`, label: 'Ver perfil público' }}>
      <div className="ha-provider-services-grid">
        <div>
          <h1 className="ha-page-title" style={{ marginBottom: 22 }}>
            {editingId ? 'Editar serviço' : 'Novo serviço'}
          </h1>

          {error && (
            <div style={{ backgroundColor: '#FDECEC', color: '#8E2424', padding: '12px 14px', borderRadius: 10, marginBottom: 16, fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSave} className="ha-card" style={{ padding: 28 }}>
            <div className="ha-field">
              <label className="ha-label">Nome do serviço</label>
              <input
                className="ha-input"
                placeholder="Ex.: Pintura de parede interna"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="ha-field">
              <label className="ha-label">Categoria</label>
              <select className="ha-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="ha-field">
              <label className="ha-label">Descrição</label>
              <textarea
                className="ha-textarea"
                rows={4}
                placeholder="Descreva o que está incluso no serviço."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="ha-field">
                <label className="ha-label">Preço médio (R$)</label>
                <input
                  className="ha-input"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Ex.: 90"
                  value={averagePrice}
                  onChange={(e) => setAveragePrice(e.target.value)}
                  required
                />
              </div>
              <div className="ha-field">
                <label className="ha-label">Unidade</label>
                <select className="ha-select" value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)}>
                  <option value="serviço">por serviço</option>
                  <option value="m²">por m²</option>
                  <option value="hora">por hora</option>
                  <option value="diária">por diária</option>
                </select>
              </div>
            </div>

            <div className="ha-field">
              <label className="ha-label">Duração estimada (opcional)</label>
              <input
                className="ha-input"
                placeholder="Ex.: 2 horas, 1 dia"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--ha-text-secondary)', marginTop: 0, marginBottom: 24, lineHeight: 1.5 }}>
              O valor é uma referência. O preço final pode variar conforme escopo, materiais e deslocamento.
            </p>

            <div style={{ display: 'flex', gap: 12 }}>
              <button type="submit" disabled={saving} className="ha-btn ha-btn-primary">
                {saving ? 'Salvando...' : 'Salvar serviço'}
              </button>
              <button type="button" onClick={resetForm} className="ha-btn ha-btn-sand">
                Cancelar
              </button>
            </div>
          </form>
        </div>

        <div>
          <h2 style={{ margin: '8px 0 24px', fontSize: '1.3rem', fontWeight: 800 }}>Seus serviços</h2>

          {loading ? (
            <div className="ha-card" style={{ padding: 30, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
              Carregando serviços...
            </div>
          ) : services.length === 0 ? (
            <div className="ha-card" style={{ padding: 30, color: 'var(--ha-text-secondary)' }}>
              Nenhum serviço cadastrado ainda. Preencha o formulário ao lado para publicar seu catálogo.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {services.map((srv) => (
                <article key={srv.id} className="ha-card ha-card-hover" style={{ padding: 22 }}>
                  <strong style={{ display: 'block', fontSize: '1.08rem', marginBottom: 4 }}>{srv.title}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ha-text-muted)', marginBottom: 4 }}>{srv.categoryName}</div>
                  <div style={{ fontSize: '0.92rem', color: 'var(--ha-text-secondary)', marginBottom: 16 }}>
                    Preço médio {formatPrice(srv.averagePrice, srv.priceUnit)}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span className={`ha-badge ${srv.status === 'ACTIVE' ? 'ha-badge-active' : 'ha-badge-paused'}`}>
                      {srv.status === 'ACTIVE' ? 'Ativo' : 'Pausado'}
                    </span>
                    <div style={{ display: 'flex', gap: 14, fontSize: '0.86rem', fontWeight: 700, color: 'var(--ha-forest-600)' }}>
                      <button
                        type="button"
                        onClick={() => handleEdit(srv)}
                        style={{ border: 'none', background: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStatus(srv)}
                        style={{ border: 'none', background: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        {srv.status === 'ACTIVE' ? 'Pausar' : 'Ativar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeService(srv.id)}
                        style={{ border: 'none', background: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
};
