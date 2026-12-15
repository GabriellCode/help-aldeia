import React, { useEffect, useState } from 'react';
import { DashboardShell } from '../../components/DashboardShell';
import { Avatar } from '../../components/Avatar';
import { PROVIDER_NAV } from './ProviderOverviewPage';
import { useAuth } from '../../contexts/AuthContext';
import { api, resolveMediaUrl } from '../../services/api';

export const ProviderProfileEditPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [profileId, setProfileId] = useState(user?.profileId ?? '');
  const [displayName, setDisplayName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Camaragibe, PE');
  const [region, setRegion] = useState('Aldeia dos Camarás');
  const [workingHours, setWorkingHours] = useState('');
  const [serviceArea, setServiceArea] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [published, setPublished] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'avatar' | 'cover' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    api
      .getProviderProfile()
      .then((res) => {
        const p = res.data;
        setProfileId(p.profileId);
        setDisplayName(p.displayName || '');
        setSpecialty(p.specialty || '');
        setDescription(p.description || '');
        setCity(p.city || 'Camaragibe, PE');
        setRegion(p.region || '');
        setWorkingHours(p.workingHours || '');
        setServiceArea(p.serviceArea || '');
        setAvatarUrl(p.avatarUrl);
        setCoverUrl(p.coverUrl);
        setPublished(p.published);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleImageUpload = async (kind: 'avatar' | 'cover', file: File | undefined) => {
    if (!file) return;
    setUploading(kind);
    setFeedback(null);
    try {
      const res = await api.uploadMedia(file);
      if (kind === 'avatar') setAvatarUrl(res.data.url);
      else setCoverUrl(res.data.url);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await api.updateProviderProfile({
        displayName,
        specialty,
        description,
        city,
        region,
        workingHours,
        serviceArea,
        avatarUrl: avatarUrl ?? '',
        coverUrl: coverUrl ?? '',
        published,
      });
      await refreshUser();
      setFeedback('Perfil salvo no banco de dados!');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao salvar perfil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell items={PROVIDER_NAV} footerLink={{ to: `/profissional/${profileId}`, label: 'Ver perfil público' }}>
      <h1 className="ha-page-title">Meu perfil</h1>
      <p style={{ margin: '0 0 26px', color: 'var(--ha-text-secondary)', fontSize: '0.96rem' }}>
        Mantenha sua vitrine atualizada. Seu endereço residencial exato nunca é exibido publicamente.
      </p>

      {loading ? (
        <div className="ha-card" style={{ padding: 40, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Carregando dados do perfil...
        </div>
      ) : (
        <div className="ha-card" style={{ maxWidth: 760, padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              height: 165,
              overflow: 'hidden',
              position: 'relative',
              background: 'linear-gradient(125deg, #1F4D2E 0%, #2E6A3E 60%, #D4B051 100%)',
            }}
          >
            {resolveMediaUrl(coverUrl) && (
              <img
                src={resolveMediaUrl(coverUrl) ?? ''}
                alt="Capa do perfil"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 42%' }}
              />
            )}
            <label
              className="ha-btn ha-btn-sand ha-btn-xs"
              style={{ position: 'absolute', right: 16, bottom: 14, cursor: 'pointer' }}
            >
              {uploading === 'cover' ? 'Enviando...' : 'Alterar capa'}
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleImageUpload('cover', e.target.files?.[0])}
              />
            </label>
          </div>

          <form onSubmit={handleSave} style={{ padding: '0 30px 30px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginTop: -46, marginBottom: 26, position: 'relative', zIndex: 2 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
                <div style={{ width: 96, height: 96, borderRadius: 18, border: '4px solid #fff', overflow: 'hidden', boxShadow: 'var(--ha-shadow-sm)' }}>
                  <Avatar src={avatarUrl} name={displayName || 'Perfil'} size={88} radius={14} fontSize="1.8rem" />
                </div>
                <label className="ha-btn ha-btn-sand ha-btn-xs" style={{ marginBottom: 4, cursor: 'pointer' }}>
                  {uploading === 'avatar' ? 'Enviando...' : 'Alterar foto'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleImageUpload('avatar', e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div className="ha-field">
                <label className="ha-label">Nome profissional ou comercial</label>
                <input className="ha-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
              </div>
              <div className="ha-field">
                <label className="ha-label">Especialidade principal</label>
                <input
                  className="ha-input"
                  placeholder="Ex.: Pintor residencial, Eletricista..."
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                />
              </div>
            </div>

            <div className="ha-field">
              <label className="ha-label">Descrição profissional</label>
              <textarea
                className="ha-textarea"
                rows={4}
                placeholder="Conte sua experiência, diferenciais e como trabalha."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div className="ha-field">
                <label className="ha-label">Cidade</label>
                <input className="ha-input" value={city} onChange={(e) => setCity(e.target.value)} required />
              </div>
              <div className="ha-field">
                <label className="ha-label">Bairro / Região</label>
                <input className="ha-input" placeholder="Ex.: Aldeia dos Camarás" value={region} onChange={(e) => setRegion(e.target.value)} />
              </div>
            </div>

            <div className="ha-field">
              <label className="ha-label">Horários de atendimento</label>
              <input
                className="ha-input"
                placeholder="Ex.: Seg a sex, 8h às 18h | Sáb, 8h às 12h"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
              />
            </div>

            <div className="ha-field">
              <label className="ha-label">Área atendida</label>
              <input
                className="ha-input"
                placeholder="Ex.: Aldeia dos Camarás, Camaragibe e arredores"
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24, fontWeight: 600, fontSize: '0.94rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              Publicar perfil nas buscas do Help Aldeia
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <button type="submit" disabled={saving} className="ha-btn ha-btn-primary">
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </button>
              {feedback && <span style={{ color: 'var(--ha-forest-600)', fontWeight: 700, fontSize: '0.92rem' }}>{feedback}</span>}
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
};
