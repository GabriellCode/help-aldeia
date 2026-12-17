export type UserRole = 'CLIENT' | 'PROVIDER' | 'ADMIN';

export interface AuthUser {
  id: string;
  profileId: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  city: string;
  avatarUrl: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  active?: boolean;
}

export interface ProviderSummary {
  profileId: string;
  displayName: string;
  specialty: string | null;
  primaryCategory: string;
  primaryCategorySlug: string;
  city: string;
  region: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  shortDescription: string | null;
  averageRating: number;
  reviewCount: number;
  startingPrice: number | null;
  priceUnit: string | null;
  distanceKm: number | null;
}

export interface ServiceOffering {
  id: string;
  categoryId: string;
  categoryName: string;
  title: string;
  description: string | null;
  averagePrice: number;
  priceUnit: string | null;
  estimatedDuration: string | null;
  status: 'ACTIVE' | 'PAUSED' | 'DELETED';
}

export interface PortfolioItem {
  id: string;
  fileUrl: string;
  mediaType: 'IMAGE' | 'VIDEO';
  caption: string | null;
  beforeAfter: boolean;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  clientName: string;
  rating: number;
  comment: string | null;
  providerReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface ProviderDetail {
  profileId: string;
  displayName: string;
  specialty: string | null;
  primaryCategory: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  description: string | null;
  city: string;
  region: string | null;
  serviceArea: string | null;
  workingHours: string | null;
  published: boolean;
  averageRating: number;
  reviewCount: number;
  ratingDistribution: Record<string, number>;
  services: ServiceOffering[];
  portfolio: PortfolioItem[];
  reviews: ReviewItem[];
}

export interface ProviderProfileEditable {
  profileId: string;
  displayName: string;
  specialty: string | null;
  description: string | null;
  city: string;
  region: string | null;
  serviceArea: string | null;
  workingHours: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  published: boolean;
  latitude: number | null;
  longitude: number | null;
}

export interface ProviderOverview {
  profileId: string;
  displayName: string;
  published: boolean;
  profileViews: number;
  contactClicks: number;
  reviewCount: number;
  completionPercent: number;
  checklist: {
    hasMedia: boolean;
    hasDescription: boolean;
    hasServices: boolean;
    hasHoursAndArea: boolean;
    hasPortfolio: boolean;
  };
  recentMessages: Array<{
    conversationId: string;
    clientName: string;
    lastMessage: string;
    lastMessageAt: string;
  }>;
}

export interface ServiceRecordBrief {
  id: string;
  status: 'PENDING_CONFIRMATION' | 'COMPLETED' | 'CANCELLED';
  clientConfirmed: boolean;
  providerConfirmed: boolean;
  alreadyReviewed: boolean;
}

export interface ConversationItem {
  conversationId: string;
  providerId: string;
  otherPartyName: string;
  otherPartySubtitle: string;
  otherPartyAvatarUrl: string | null;
  myRole: 'CLIENT' | 'PROVIDER';
  lastMessage: string;
  lastMessageAt: string;
  serviceRecord: ServiceRecordBrief | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  sentAt: string;
}

export interface ReviewRecordInfo {
  serviceRecordId: string;
  providerId: string;
  providerName: string;
  providerAvatarUrl: string | null;
  serviceTitle: string | null;
  status: 'PENDING_CONFIRMATION' | 'COMPLETED' | 'CANCELLED';
  completedAt: string | null;
  alreadyReviewed: boolean;
}

export interface AdminReport {
  id: string;
  targetType: 'PROFILE' | 'REVIEW' | 'MESSAGE' | 'PORTFOLIO';
  targetId: string;
  reporterName: string;
  reason: string;
  details: string | null;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';
  resolutionNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  createdAt: string;
}

export type SubscriptionStatus = 'ACTIVE' | 'INACTIVE' | 'CANCELED' | 'OVERDUE' | 'NONE';

export type PaymentMethod =
  | 'NONE'
  | 'PIX'
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'BOLETO'
  | 'BANK_TRANSFER'
  | 'CASH';

export type BillingCycle = 'NONE' | 'MONTHLY' | 'QUARTERLY' | 'SEMIANNUAL' | 'ANNUAL';

export interface AdminOverview {
  users: {
    totalUsers: number;
    totalProfiles: number;
    clients: number;
    providers: number;
    admins: number;
    activeAccounts: number;
    suspendedAccounts: number;
    publishedProviders: number;
    newToday: number;
    newLast7d: number;
    newLast30d: number;
  };
  subscriptions: {
    active: number;
    inactive: number;
    canceled: number;
    overdue: number;
    none: number;
    monthlyRecurringRevenue: number;
    overdueRevenue: number;
    byPlan: Record<string, number>;
    byPaymentMethod: Record<string, number>;
  };
  access: {
    totalAccesses: number;
    accessesToday: number;
    accessesLast7d: number;
    accessesLast30d: number;
    loginsToday: number;
    totalLogins: number;
    activeUsersLast24h: number;
    activeUsersLast7d: number;
    dailySeries: Array<{ date: string; label: string; count: number }>;
    byDevice: Record<string, number>;
    topPages: Array<{ path: string; count: number }>;
  };
  platform: {
    totalServices: number;
    totalConversations: number;
    totalMessages: number;
    totalReviews: number;
    averageRating: number;
    openReports: number;
    totalProfileViews: number;
    totalContactClicks: number;
  };
  topLocations: Array<{ location: string; count: number }>;
}

export interface AdminSubscriptionRow {
  userId: string;
  profileId: string | null;
  subscriptionId: string | null;
  name: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  authProvider: 'LOCAL' | 'GOOGLE' | 'APPLE';
  specialty: string | null;
  published: boolean;
  profileViews: number;
  contactClicks: number;
  city: string | null;
  region: string | null;
  serviceArea: string | null;
  latitude: number | null;
  longitude: number | null;
  subscriptionStatus: SubscriptionStatus;
  planCode: string;
  planName: string;
  monthlyPrice: number;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethod;
  billingLocation: string | null;
  startedAt: string | null;
  nextBillingAt: string | null;
  lastPaymentAt: string | null;
  canceledAt: string | null;
  notes: string | null;
  lastLoginAt: string | null;
  lastAccessAt: string | null;
  loginCount: number;
  lastIp: string | null;
  createdAt: string;
  subscriptionUpdatedAt: string | null;
  masterAdmin?: boolean;
}

export interface AdminAccessLogItem {
  id: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  userRole: string | null;
  eventType: string;
  path: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  deviceType: string;
  locationHint: string | null;
  details: string | null;
  createdAt: string;
}

export interface AdminUpdateSubscriptionPayload {
  status: SubscriptionStatus;
  planCode?: string;
  planName?: string;
  monthlyPrice?: number;
  billingCycle?: BillingCycle;
  paymentMethod?: PaymentMethod;
  billingLocation?: string;
  providerCity?: string;
  providerRegion?: string;
  providerServiceArea?: string;
  startedAt?: string | null;
  nextBillingAt?: string | null;
  lastPaymentAt?: string | null;
  notes?: string;
}

export interface AdminCreateUserPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  city?: string;
  region?: string;
  serviceArea?: string;
  specialty?: string;
  subscriptionStatus?: SubscriptionStatus;
  planCode?: string;
  planName?: string;
  monthlyPrice?: number;
  billingCycle?: BillingCycle;
  paymentMethod?: PaymentMethod;
  billingLocation?: string;
}

export interface AdminUpdateUserPayload {
  name: string;
  email?: string;
  phone?: string;
  newPassword?: string;
  role: UserRole;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  city?: string;
  region?: string;
  serviceArea?: string;
  specialty?: string;
  published?: boolean;
}
