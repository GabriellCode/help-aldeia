import React from 'react';
import { DashboardShell } from '../../components/DashboardShell';
import { PROVIDER_NAV } from './ProviderOverviewPage';
import { ChatPage } from '../client/ChatPage';
import { useAuth } from '../../contexts/AuthContext';

export const ProviderMessagesPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <DashboardShell items={PROVIDER_NAV} footerLink={{ to: `/profissional/${user?.profileId ?? ''}`, label: 'Ver perfil público' }}>
      <h1 className="ha-page-title" style={{ marginBottom: 20 }}>
        Mensagens
      </h1>
      <ChatPage embedded />
    </DashboardShell>
  );
};
