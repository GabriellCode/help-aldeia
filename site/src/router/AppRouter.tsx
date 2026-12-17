import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { UserRole } from '../types/domain';
import { WelcomePage } from '../pages/public/WelcomePage';
import { AuthPage } from '../pages/public/AuthPage';
import { ProfileChoicePage } from '../pages/public/ProfileChoicePage';
import { ClientHomePage } from '../pages/client/ClientHomePage';
import { SearchResultsPage } from '../pages/client/SearchResultsPage';
import { ProviderProfilePage } from '../pages/client/ProviderProfilePage';
import { FavoritesPage } from '../pages/client/FavoritesPage';
import { ChatPage } from '../pages/client/ChatPage';
import { ReviewPage } from '../pages/client/ReviewPage';
import { ProviderOverviewPage } from '../pages/provider/ProviderOverviewPage';
import { ProviderProfileEditPage } from '../pages/provider/ProviderProfileEditPage';
import { ProviderServicesPage } from '../pages/provider/ProviderServicesPage';
import { ProviderPortfolioPage } from '../pages/provider/ProviderPortfolioPage';
import { ProviderMessagesPage } from '../pages/provider/ProviderMessagesPage';
import { ProviderReviewsPage } from '../pages/provider/ProviderReviewsPage';
import { AdminModerationPage } from '../pages/admin/AdminModerationPage';

const RequireAuth: React.FC<{ children: React.ReactElement; allowedRoles?: UserRole[] }> = ({
  children,
  allowedRoles,
}) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ha-text-secondary)' }}>
        Carregando sua sessão...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
    if (user.role === 'PROVIDER') return <Navigate to="/prestador" replace />;
    return <Navigate to="/escolher-perfil" replace />;
  }

  return children;
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    api.trackPageView(location.pathname).catch(() => {
      // telemetria silenciosa
    });
  }, [location.pathname]);

  return (
    <div key={location.pathname} className="ha-page-transition">
      <Routes location={location}>
        {/* Públicas */}
        <Route path="/" element={<WelcomePage />} />
        <Route path="/entrar" element={<AuthPage initialMode="login" />} />
        <Route path="/criar-conta" element={<AuthPage initialMode="register" />} />
        <Route path="/buscar" element={<SearchResultsPage />} />
        <Route path="/profissional/:id" element={<ProviderProfilePage />} />

        {/* Autenticadas — Escolha de Perfil e Cliente */}
        <Route path="/escolher-perfil" element={<RequireAuth><ProfileChoicePage /></RequireAuth>} />
        <Route path="/cliente" element={<RequireAuth><ClientHomePage /></RequireAuth>} />
        <Route path="/favoritos" element={<RequireAuth><FavoritesPage /></RequireAuth>} />
        <Route path="/mensagens" element={<RequireAuth><ChatPage /></RequireAuth>} />
        <Route path="/avaliar/:serviceRecordId" element={<RequireAuth><ReviewPage /></RequireAuth>} />

        {/* Painel do Prestador */}
        <Route path="/prestador" element={<RequireAuth allowedRoles={['PROVIDER', 'ADMIN']}><ProviderOverviewPage /></RequireAuth>} />
        <Route path="/prestador/perfil" element={<RequireAuth allowedRoles={['PROVIDER', 'ADMIN']}><ProviderProfileEditPage /></RequireAuth>} />
        <Route path="/prestador/servicos" element={<RequireAuth allowedRoles={['PROVIDER', 'ADMIN']}><ProviderServicesPage /></RequireAuth>} />
        <Route path="/prestador/portfolio" element={<RequireAuth allowedRoles={['PROVIDER', 'ADMIN']}><ProviderPortfolioPage /></RequireAuth>} />
        <Route path="/prestador/mensagens" element={<RequireAuth allowedRoles={['PROVIDER', 'ADMIN']}><ProviderMessagesPage /></RequireAuth>} />
        <Route path="/prestador/avaliacoes" element={<RequireAuth allowedRoles={['PROVIDER', 'ADMIN']}><ProviderReviewsPage /></RequireAuth>} />

        {/* Equipe Help (Administração, Assinaturas, Acessos e Moderação) */}
        <Route path="/admin" element={<RequireAuth allowedRoles={['ADMIN']}><AdminModerationPage section="visao-geral" /></RequireAuth>} />
        <Route path="/admin/assinaturas" element={<RequireAuth allowedRoles={['ADMIN']}><AdminModerationPage section="assinaturas" /></RequireAuth>} />
        <Route path="/admin/acessos" element={<RequireAuth allowedRoles={['ADMIN']}><AdminModerationPage section="acessos" /></RequireAuth>} />
        <Route path="/admin/contas" element={<RequireAuth allowedRoles={['ADMIN']}><AdminModerationPage section="contas" /></RequireAuth>} />
        <Route path="/admin/denuncias" element={<RequireAuth allowedRoles={['ADMIN']}><AdminModerationPage section="denuncias" /></RequireAuth>} />
        <Route path="/admin/categorias" element={<RequireAuth allowedRoles={['ADMIN']}><AdminModerationPage section="categorias" /></RequireAuth>} />
        <Route path="/admin/conteudo" element={<RequireAuth allowedRoles={['ADMIN']}><AdminModerationPage section="denuncias" /></RequireAuth>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <AnimatedRoutes />
    </BrowserRouter>
  );
};
