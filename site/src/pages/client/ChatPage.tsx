import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ClientNavbar } from '../../components/ClientNavbar';
import { Avatar } from '../../components/Avatar';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatRelativeDate } from '../../services/api';
import { ChatMessage, ConversationItem } from '../../types/domain';

interface ChatPageProps {
  embedded?: boolean;
}

export const ChatPage: React.FC<ChatPageProps> = ({ embedded = false }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedConvId = searchParams.get('conversa');

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(requestedConvId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [sending, setSending] = useState(false);
  const [completionNotice, setCompletionNotice] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.listConversations();
      setConversations(res.data);
      setActiveId((prev) => {
        if (requestedConvId && res.data.some((c) => c.conversationId === requestedConvId)) {
          return requestedConvId;
        }
        if (prev && res.data.some((c) => c.conversationId === prev)) return prev;
        return res.data[0]?.conversationId ?? null;
      });
    } catch {
      setConversations([]);
    } finally {
      setLoadingList(false);
    }
  }, [requestedConvId]);

  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      const res = await api.getMessages(conversationId);
      setMessages(res.data);
    } catch {
      setMessages([]);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    void loadMessages(activeId);
    const interval = window.setInterval(() => {
      void loadMessages(activeId);
      void loadConversations();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [activeId, loadMessages, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeId, messages.length]);

  const activeConv = conversations.find((c) => c.conversationId === activeId) ?? null;

  const handleSelectConversation = (convId: string) => {
    setActiveId(convId);
    setCompletionNotice(null);
    if (!embedded) setSearchParams({ conversa: convId });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await api.sendMessage(activeConv.conversationId, draft.trim());
      setMessages((prev) => [...prev, res.data]);
      setDraft('');
      void loadConversations();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao enviar mensagem.');
    } finally {
      setSending(false);
    }
  };

  const handleConfirmCompletion = async () => {
    if (!activeConv) return;
    setCompletionNotice(null);
    try {
      const res = await api.confirmCompletion(activeConv.conversationId);
      setCompletionNotice(res.message);
      await loadConversations();
      if (res.data.status === 'COMPLETED' && activeConv.myRole === 'CLIENT') {
        navigate(`/avaliar/${res.data.serviceRecordId}`);
      }
    } catch (err) {
      setCompletionNotice(err instanceof Error ? err.message : 'Erro ao confirmar conclusão.');
    }
  };

  const renderCompletionAction = (conv: ConversationItem) => {
    const sr = conv.serviceRecord;
    const iConfirmed = sr ? (conv.myRole === 'CLIENT' ? sr.clientConfirmed : sr.providerConfirmed) : false;

    if (sr && sr.status === 'COMPLETED') {
      if (conv.myRole === 'CLIENT' && !sr.alreadyReviewed) {
        return (
          <Link to={`/avaliar/${sr.id}`} className="ha-btn ha-btn-gold ha-btn-sm">
            Avaliar profissional ★
          </Link>
        );
      }
      return <span className="ha-badge ha-badge-active">Atendimento concluído ✓</span>;
    }

    if (sr && sr.status === 'PENDING_CONFIRMATION' && iConfirmed) {
      return (
        <span className="ha-badge ha-badge-paused">
          Aguardando confirmação {conv.myRole === 'CLIENT' ? 'do prestador' : 'do cliente'}
        </span>
      );
    }

    return (
      <button type="button" onClick={handleConfirmCompletion} className="ha-btn ha-btn-sand ha-btn-sm">
        {sr && sr.status === 'PENDING_CONFIRMATION' ? 'Confirmar conclusão' : 'Marcar como concluído'}
      </button>
    );
  };

  const content = loadingList ? (
    <div className="ha-card" style={{ textAlign: 'center', padding: 48, color: 'var(--ha-text-secondary)' }}>
      Carregando suas conversas...
    </div>
  ) : conversations.length === 0 ? (
    <div className="ha-card" style={{ textAlign: 'center', padding: 56 }}>
      <h2 style={{ margin: '0 0 10px' }}>Nenhuma conversa ainda</h2>
      <p style={{ color: 'var(--ha-text-secondary)', margin: '0 0 24px', maxWidth: 460, marginInline: 'auto' }}>
        {embedded
          ? 'Quando clientes entrarem em contato com seu perfil publicado, as mensagens aparecerão aqui em tempo real.'
          : 'Encontre um profissional e clique em Conversar para tirar dúvidas e combinar os detalhes do serviço.'}
      </p>
      {!embedded && (
        <Link to="/buscar" className="ha-btn ha-btn-primary">
          Buscar profissionais
        </Link>
      )}
    </div>
  ) : (
    <div className="ha-chat-layout">
      <aside className="ha-card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 18px', fontSize: '1.25rem', fontWeight: 800 }}>Conversas</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {conversations.map((conv) => {
            const isSelected = conv.conversationId === activeConv?.conversationId;
            return (
              <button
                key={conv.conversationId}
                type="button"
                onClick={() => handleSelectConversation(conv.conversationId)}
                className="ha-list-row"
                style={{
                  border: 'none',
                  textAlign: 'left',
                  padding: '12px 12px',
                  borderRadius: 14,
                  backgroundColor: isSelected ? 'var(--ha-sand-200)' : 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <Avatar src={conv.otherPartyAvatarUrl} name={conv.otherPartyName} size={46} radius={12} fontSize="0.95rem" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 3 }}>
                    <strong style={{ fontSize: '0.94rem' }}>{conv.otherPartyName}</strong>
                    <span style={{ fontSize: '0.76rem', color: 'var(--ha-text-muted)' }}>
                      {formatRelativeDate(conv.lastMessageAt)}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ha-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {conv.lastMessage}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {activeConv && (
        <section className="ha-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '16px 24px',
              borderBottom: '1px solid var(--ha-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar src={activeConv.otherPartyAvatarUrl} name={activeConv.otherPartyName} size={42} radius={10} fontSize="0.9rem" />
              <div>
                <strong style={{ fontSize: '1.05rem', display: 'block' }}>{activeConv.otherPartyName}</strong>
                <span style={{ fontSize: '0.84rem', color: 'var(--ha-text-secondary)' }}>
                  {activeConv.otherPartySubtitle}
                </span>
              </div>
            </div>

            {renderCompletionAction(activeConv)}
          </div>

          {completionNotice && (
            <div style={{ padding: '10px 24px', backgroundColor: 'var(--ha-sage-200)', color: 'var(--ha-forest-950)', fontSize: '0.88rem', fontWeight: 600 }}>
              {completionNotice}
            </div>
          )}

          <div style={{ padding: '24px 26px', flex: 1, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', minHeight: 320 }}>
            {messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--ha-text-muted)', fontSize: '0.92rem' }}>
                Inicie a conversa enviando a primeira mensagem abaixo.
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.senderId === user?.id;
                return (
                  <div key={msg.id} className="ha-msg-bubble" style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', maxWidth: '72%' }}>
                    <div
                      style={{
                        backgroundColor: isMine ? 'var(--ha-forest-800)' : 'var(--ha-sand-200)',
                        color: isMine ? '#fff' : 'var(--ha-text-primary)',
                        padding: '13px 18px',
                        borderRadius: 18,
                        fontSize: '0.94rem',
                        lineHeight: 1.48,
                      }}
                    >
                      {msg.content}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ha-text-muted)', marginTop: 5, textAlign: isMine ? 'right' : 'left' }}>
                      {formatRelativeDate(msg.sentAt)}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <div style={{ padding: '14px 24px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="ha-callout" style={{ textAlign: 'center', padding: '11px 16px' }}>
              Seu telefone e endereço não são compartilhados automaticamente.
            </div>

            <form onSubmit={handleSend} style={{ display: 'flex', gap: 12 }}>
              <input
                className="ha-input"
                style={{ borderRadius: 'var(--ha-radius-pill)', backgroundColor: 'var(--ha-cream-100)', padding: '13px 20px' }}
                placeholder="Escreva uma mensagem"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="submit" disabled={sending} className="ha-btn ha-btn-primary">
                {sending ? '...' : 'Enviar'}
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div>
      <ClientNavbar />
      <main className="ha-container" style={{ paddingTop: 28, paddingBottom: 48 }}>
        {content}
      </main>
    </div>
  );
};
