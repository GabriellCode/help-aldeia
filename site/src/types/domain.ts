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
