import {
  AdminAccessLogItem,
  AdminCreateUserPayload,
  AdminOverview,
  AdminReport,
  AdminSubscriptionRow,
  AdminUpdateSubscriptionPayload,
  AdminUpdateUserPayload,
  AdminUser,
  AuthUser,
  Category,
  ChatMessage,
  ConversationItem,
  PortfolioItem,
  ProviderDetail,
  ProviderOverview,
  ProviderProfileEditable,
  ProviderSummary,
  ReviewRecordInfo,
  ServiceOffering,
  UserRole,
} from '../types/domain';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');
const API_ORIGIN = /^https?:\/\//i.test(API_BASE_URL) ? new URL(API_BASE_URL).origin : '';

export interface ApiEnvelope<T> {
  success: boolean;
  message: string | null;
  data: T;
  timestamp: string;
}

export function getStoredToken(): string | null {
  return localStorage.getItem('help_aldeia_token');
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem('help_aldeia_token', token);
  else localStorage.removeItem('help_aldeia_token');
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  if (API_ORIGIN && normalized.startsWith('/api/')) {
    return `${API_ORIGIN}${normalized}`;
  }
  return normalized;
}

export function formatPrice(price: number | null | undefined, unit?: string | null): string {
  if (price === null || price === undefined) return 'A combinar';
  const formatted = Number(price).toLocaleString('pt-BR', {
    minimumFractionDigits: Number(price) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  if (!unit || unit.toLowerCase() === 'serviço' || unit.toLowerCase() === 'servico') {
    return `R$ ${formatted}`;
  }
  return `R$ ${formatted}/${unit}`;
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 7) return `há ${diffDays} dias`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiEnvelope<T>> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    throw new Error(payload?.message || `Erro na requisição (HTTP ${response.status})`);
  }

  return payload as ApiEnvelope<T>;
}

export const api = {
  // Auth
  register: (body: { name: string; email?: string; phone?: string; password: string; role?: UserRole }) =>
    request<{ accessToken: string; user: AuthUser; newUser?: boolean }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (identifier: string, password: string) =>
    request<{ accessToken: string; user: AuthUser; newUser?: boolean }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  getSocialProviders: () =>
    request<{
      googleEnabled: boolean;
      googleClientId: string | null;
      appleEnabled: boolean;
      appleClientId: string | null;
    }>('/auth/social/providers'),
  socialLogin: (body: { provider: 'GOOGLE' | 'APPLE'; idToken: string; name?: string; role?: UserRole }) =>
    request<{ accessToken: string; user: AuthUser; newUser?: boolean }>('/auth/social', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  me: () => request<AuthUser>('/auth/me'),
  chooseRole: (role: UserRole) =>
    request<{ accessToken: string; user: AuthUser }>('/auth/role', {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  // Categorias & Descoberta Pública
  listCategories: () => request<Category[]>('/categories'),
  searchProviders: (params: URLSearchParams) =>
    request<ProviderSummary[]>(`/providers?${params.toString()}`),
  getProviderDetail: (profileId: string) => request<ProviderDetail>(`/providers/${profileId}`),

  // Mídia
  uploadMedia: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ url: string; mediaType: 'IMAGE' | 'VIDEO' }>('/media/upload', {
      method: 'POST',
      body: form,
    });
  },

  // Favoritos
  listFavorites: () => request<ProviderSummary[]>('/favorites'),
  addFavorite: (providerId: string) =>
    request<{ providerId: string }>(`/favorites/${providerId}`, { method: 'POST' }),
  removeFavorite: (providerId: string) =>
    request<void>(`/favorites/${providerId}`, { method: 'DELETE' }),

  // Conversas & Chat
  startConversation: (providerProfileId: string) =>
    request<{ conversationId: string; providerId: string }>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ providerProfileId }),
    }),
  listConversations: () => request<ConversationItem[]>('/conversations'),
  getMessages: (conversationId: string) =>
    request<ChatMessage[]>(`/conversations/${conversationId}/messages`),
  sendMessage: (conversationId: string, content: string) =>
    request<ChatMessage>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  confirmCompletion: (conversationId: string, serviceTitle?: string) =>
    request<{
      serviceRecordId: string;
      status: 'PENDING_CONFIRMATION' | 'COMPLETED' | 'CANCELLED';
      clientConfirmed: boolean;
      providerConfirmed: boolean;
    }>(`/conversations/${conversationId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ serviceTitle: serviceTitle ?? '' }),
    }),

  // Avaliações
  getReviewRecord: (serviceRecordId: string) =>
    request<ReviewRecordInfo>(`/reviews/record/${serviceRecordId}`),
  submitReview: (serviceRecordId: string, rating: number, comment: string) =>
    request<{ reviewId: string; providerId: string }>('/reviews', {
      method: 'POST',
      body: JSON.stringify({ serviceRecordId, rating, comment }),
    }),
  replyReview: (reviewId: string, reply: string) =>
    request<{ reviewId: string; providerReply: string }>(`/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply }),
    }),

  // Denúncias
  createReport: (body: { targetType: 'PROFILE' | 'REVIEW' | 'MESSAGE' | 'PORTFOLIO'; targetId: string; reason: string; details?: string }) =>
    request<{ reportId: string }>('/reports', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Painel do Prestador
  providerOverview: () => request<ProviderOverview>('/provider/overview'),
  getProviderProfile: () => request<ProviderProfileEditable>('/provider/profile'),
  updateProviderProfile: (body: Partial<ProviderProfileEditable>) =>
    request<{ profileId: string; published: boolean }>('/provider/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  listMyServices: () => request<ServiceOffering[]>('/provider/services'),
  createService: (body: {
    categoryId: string;
    title: string;
    description: string;
    averagePrice: number;
    priceUnit: string;
    estimatedDuration: string;
  }) =>
    request<ServiceOffering>('/provider/services', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateService: (
    serviceId: string,
    body: {
      categoryId: string;
      title: string;
      description: string;
      averagePrice: number;
      priceUnit: string;
      estimatedDuration: string;
    }
  ) =>
    request<ServiceOffering>(`/provider/services/${serviceId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  updateServiceStatus: (serviceId: string, status: 'ACTIVE' | 'PAUSED') =>
    request<ServiceOffering>(`/provider/services/${serviceId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteService: (serviceId: string) =>
    request<void>(`/provider/services/${serviceId}`, { method: 'DELETE' }),

  listMyPortfolio: () => request<PortfolioItem[]>('/provider/portfolio'),
  addPortfolioItem: (body: {
    fileUrl: string;
    mediaType: 'IMAGE' | 'VIDEO';
    caption: string;
    beforeAfter: boolean;
    authorizedByClient: boolean;
  }) =>
    request<PortfolioItem>('/provider/portfolio', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updatePortfolioCaption: (itemId: string, caption: string) =>
    request<PortfolioItem>(`/provider/portfolio/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ caption }),
    }),
  deletePortfolioItem: (itemId: string) =>
    request<void>(`/provider/portfolio/${itemId}`, { method: 'DELETE' }),
  getMyReviews: () => request<ProviderDetail>('/provider/reviews'),

  // Telemetria de acessos (leve, não bloqueante)
  trackPageView: (path: string) =>
    request<{ tracked: boolean }>('/analytics/pageview', {
      method: 'POST',
      body: JSON.stringify({ path }),
    }),

  // Administração (Equipe Help)
  adminOverview: () => request<AdminOverview>('/admin/overview'),
  adminListSubscriptions: (params?: URLSearchParams) =>
    request<AdminSubscriptionRow[]>(
      params && params.toString() ? `/admin/subscriptions?${params.toString()}` : '/admin/subscriptions'
    ),
  adminUpdateSubscription: (userId: string, body: AdminUpdateSubscriptionPayload) =>
    request<AdminSubscriptionRow>(`/admin/subscriptions/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  adminListAccessLogs: (params?: URLSearchParams) =>
    request<AdminAccessLogItem[]>(
      params && params.toString() ? `/admin/access-logs?${params.toString()}` : '/admin/access-logs'
    ),
  adminCreateUser: (body: AdminCreateUserPayload) =>
    request<AdminSubscriptionRow>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  adminUpdateUserRole: (userId: string, role: UserRole) =>
    request<{ id: string; role: UserRole }>(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  adminUpdateUser: (userId: string, body: AdminUpdateUserPayload) =>
    request<AdminSubscriptionRow>(`/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  adminDeleteUser: (userId: string) =>
    request<{ id: string; deleted: boolean }>(`/admin/users/${userId}`, {
      method: 'DELETE',
    }),
  adminModerationSummary: () =>
    request<{
      openCount: number;
      inReviewCount: number;
      resolvedCount: number;
      reports: AdminReport[];
    }>('/admin/moderation/summary'),
  adminUpdateReport: (reportId: string, status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED', resolutionNotes?: string) =>
    request<{ id: string; status: string }>(`/admin/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolutionNotes: resolutionNotes ?? '' }),
    }),
  adminListUsers: () => request<AdminUser[]>('/admin/users'),
  adminUpdateUserStatus: (userId: string, status: 'ACTIVE' | 'SUSPENDED') =>
    request<{ id: string; status: string }>(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  adminListCategories: () => request<Category[]>('/admin/categories'),
  adminCreateCategory: (name: string, subtitle?: string) =>
    request<Category>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name, subtitle: subtitle ?? '' }),
    }),
  adminToggleCategory: (categoryId: string) =>
    request<{ id: string; active: boolean }>(`/admin/categories/${categoryId}/toggle`, {
      method: 'PATCH',
    }),
};
