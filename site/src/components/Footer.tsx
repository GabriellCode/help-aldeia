import React from 'react';
import { Link } from 'react-router-dom';
import { HelpAldeiaLogo } from './HelpAldeiaLogo';

export const Footer: React.FC = () => {
  return (
    <footer style={{ backgroundColor: 'var(--ha-forest-950)', color: 'var(--ha-text-on-dark)', padding: '52px 0 36px' }}>
      <div className="ha-container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 36,
            paddingBottom: 36,
            borderBottom: '1px solid rgba(244, 241, 230, 0.12)',
          }}
        >
          <div>
            <HelpAldeiaLogo variant="light" compact />
            <p style={{ marginTop: 14, fontSize: '0.88rem', lineHeight: 1.6, opacity: 0.78, maxWidth: 280 }}>
              Conectando quem precisa a quem faz em Aldeia dos Camarás e Camaragibe (PE).
            </p>
          </div>

          <div>
            <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--ha-gold-400)', fontSize: '0.85rem', letterSpacing: '0.06em' }}>
              PARA CLIENTES
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem', opacity: 0.85 }}>
              <Link to="/buscar">Buscar profissionais</Link>
              <Link to="/cliente">Início do cliente</Link>
              <Link to="/favoritos">Meus favoritos</Link>
              <Link to="/mensagens">Mensagens</Link>
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--ha-gold-400)', fontSize: '0.85rem', letterSpacing: '0.06em' }}>
              PARA PRESTADORES
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem', opacity: 0.85 }}>
              <Link to="/escolher-perfil">Divulgar meu trabalho</Link>
              <Link to="/prestador">Painel do prestador</Link>
              <Link to="/prestador/servicos">Cadastrar serviços</Link>
              <Link to="/prestador/portfolio">Gerenciar portfólio</Link>
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--ha-gold-400)', fontSize: '0.85rem', letterSpacing: '0.06em' }}>
              CONFIANÇA & PRIVACIDADE
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.86rem', opacity: 0.78, lineHeight: 1.5 }}>
              <span>Seu telefone e endereço nunca são compartilhados automaticamente.</span>
              <span>Avaliações válidas apenas após atendimento concluído.</span>
              <Link to="/admin" style={{ color: 'var(--ha-gold-400)', fontWeight: 600, marginTop: 4 }}>
                Painel da Equipe Help →
              </Link>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            paddingTop: 22,
            fontSize: '0.8rem',
            opacity: 0.65,
          }}
        >
          <span>© 2026 Help Aldeia • Aldeia dos Camarás, Camaragibe — PE</span>
          <span>Plataforma de descoberta e conexão local • Em conformidade com a LGPD</span>
        </div>
      </div>
    </footer>
  );
};
