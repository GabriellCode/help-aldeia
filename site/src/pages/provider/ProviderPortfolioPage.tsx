import React, { useEffect, useRef, useState } from 'react';
import { DashboardShell } from '../../components/DashboardShell';
import { PROVIDER_NAV } from './ProviderOverviewPage';
import { useAuth } from '../../contexts/AuthContext';
import { api, resolveMediaUrl } from '../../services/api';
import { PortfolioItem } from '../../types/domain';

export const ProviderPortfolioPage: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    api
      .listMyPortfolio()
      .then((res) => setItems(res.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!authorized) {
      setError('Confirme abaixo que você possui autorização para publicar as imagens.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        const uploaded = await api.uploadMedia(file);
        const created = await api.addPortfolioItem({
          fileUrl: uploaded.data.url,
          mediaType: uploaded.data.mediaType,
          caption: file.name.replace(/\.[^.]+$/, ''),
          beforeAfter: false,
          authorizedByClient: true,
        });
        setItems((prev) => [created.data, ...prev]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar arquivo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerUpload = () => fileInputRef.current?.click();

  const startEdit = (item: PortfolioItem) => {
    setEditingId(item.id);
    setCaptionDraft(item.caption || '');
  };

  const saveEdit = async (id: string) => {
    if (!captionDraft.trim()) {
      setEditingId(null);
      return;
    }
    try {
      const res = await api.updatePortfolioCaption(id, captionDraft.trim());
      setItems((prev) => prev.map((i) => (i.id === id ? res.data : i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar legenda.');
    } finally {
      setEditingId(null);
    }
  };

  const removeItem = async (id: string) => {
    try {
      await api.deletePortfolioItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover item.');
    }
  };

  return (
    <DashboardShell items={PROVIDER_NAV} footerLink={{ to: `/profissional/${user?.profileId ?? ''}`, label: 'Ver perfil público' }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => handleFilesSelected(e.target.files)}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <h1 className="ha-page-title" style={{ margin: 0 }}>
          Portfólio
        </h1>
        <button type="button" disabled={uploading} onClick={triggerUpload} className="ha-btn ha-btn-primary">
          {uploading ? 'Enviando...' : 'Enviar arquivos'}
        </button>
      </div>

      {error && (
        <div style={{ backgroundColor: '#FDECEC', color: '#8E2424', padding: '12px 14px', borderRadius: 10, marginBottom: 18, fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      <div
        onClick={triggerUpload}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFilesSelected(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && triggerUpload()}
        style={{
          border: '1.5px dashed var(--ha-forest-600)',
          borderRadius: 14,
          padding: '32px 24px',
          textAlign: 'center',
          marginBottom: 20,
          cursor: 'pointer',
          backgroundColor: 'rgba(255, 255, 255, 0.35)',
        }}
      >
        <strong style={{ display: 'block', fontSize: '1.1rem', marginBottom: 6 }}>
          {uploading ? 'Enviando seus arquivos para o servidor...' : 'Arraste fotos e vídeos aqui'}
        </strong>
        <span style={{ fontSize: '0.92rem', color: 'var(--ha-text-secondary)' }}>
          Mostre trabalhos que você realizou, incluindo antes e depois (JPG, PNG, WebP ou MP4 até 10 MB).
        </span>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28, fontSize: '0.88rem', color: 'var(--ha-text-secondary)', cursor: 'pointer' }}>
        <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} />
        Confirmo que possuo autorização dos clientes/proprietários para publicar estas imagens.
      </label>

      {loading ? (
        <div className="ha-card" style={{ padding: 36, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Carregando portfólio...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 22, marginBottom: 32 }}>
          {items.map((item) => (
            <div key={item.id}>
              <div
                className="ha-img-frame"
                style={{
                  borderRadius: 14,
                  aspectRatio: '1.55 / 1',
                  marginBottom: 10,
                  boxShadow: 'var(--ha-shadow-sm)',
                  backgroundColor: 'var(--ha-sand-200)',
                }}
              >
                {item.mediaType === 'VIDEO' ? (
                  <video src={resolveMediaUrl(item.fileUrl) ?? ''} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <img
                    src={resolveMediaUrl(item.fileUrl) ?? ''}
                    alt={item.caption || 'Trabalho'}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 25%' }}
                  />
                )}
              </div>

              {editingId === item.id ? (
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <input
                    className="ha-input"
                    style={{ padding: '6px 10px', fontSize: '0.86rem' }}
                    value={captionDraft}
                    onChange={(e) => setCaptionDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && void saveEdit(item.id)}
                    autoFocus
                  />
                  <button type="button" onClick={() => void saveEdit(item.id)} className="ha-btn ha-btn-primary ha-btn-xs">
                    OK
                  </button>
                </div>
              ) : (
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>{item.caption || 'Sem legenda'}</div>
              )}

              <div style={{ display: 'flex', gap: 14, fontSize: '0.83rem', color: 'var(--ha-forest-600)', fontWeight: 600 }}>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  style={{ border: 'none', background: 'none', color: 'inherit', padding: 0, cursor: 'pointer', fontWeight: 600 }}
                >
                  Editar legenda
                </button>
                <button
                  type="button"
                  onClick={() => void removeItem(item.id)}
                  style={{ border: 'none', background: 'none', color: 'inherit', padding: 0, cursor: 'pointer', fontWeight: 600 }}
                >
                  Remover
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            disabled={uploading}
            onClick={triggerUpload}
            className="ha-card-hover"
            style={{
              aspectRatio: '1.55 / 1',
              borderRadius: 14,
              border: 'none',
              backgroundColor: 'var(--ha-sand-200)',
              fontWeight: 700,
              fontSize: '1rem',
              color: 'var(--ha-text-primary)',
              cursor: 'pointer',
            }}
          >
            + Adicionar
          </button>
        </div>
      )}
    </DashboardShell>
  );
};
