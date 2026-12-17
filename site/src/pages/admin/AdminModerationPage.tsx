import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DashboardShell, SidebarNavItem } from '../../components/DashboardShell';
import { useAuth } from '../../contexts/AuthContext';
import { api, formatRelativeDate } from '../../services/api';
import {
  AdminAccessLogItem,
  AdminCreateUserPayload,
  AdminOverview,
  AdminReport,
  AdminSubscriptionRow,
  AdminUpdateSubscriptionPayload,
  AdminUpdateUserPayload,
  BillingCycle,
  Category,
  PaymentMethod,
  SubscriptionStatus,
  UserRole,
} from '../../types/domain';

type AdminSection =
  | 'visao-geral'
  | 'assinaturas'
  | 'acessos'
  | 'contas'
  | 'denuncias'
  | 'categorias'
  | 'conteudo';

interface AdminModerationPageProps {
  section?: AdminSection;
}

const ADMIN_NAV: SidebarNavItem[] = [
  { to: '/admin', label: 'Visão geral', end: true },
  { to: '/admin/assinaturas', label: 'Assinaturas' },
  { to: '/admin/acessos', label: 'Acessos' },
  { to: '/admin/contas', label: 'Contas' },
  { to: '/admin/denuncias', label: 'Denúncias' },
  { to: '/admin/categorias', label: 'Categorias' },
];

const TARGET_LABEL: Record<AdminReport['targetType'], string> = {
  PROFILE: 'Perfil',
  REVIEW: 'Avaliação',
  MESSAGE: 'Mensagem',
  PORTFOLIO: 'Portfólio',
};

const REPORT_STATUS_LABEL: Record<AdminReport['status'], string> = {
  OPEN: 'Aberta',
  IN_REVIEW: 'Em análise',
  RESOLVED: 'Resolvida',
  DISMISSED: 'Arquivada',
};

const SUB_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  ACTIVE: 'Ativa',
  OVERDUE: 'Em atraso',
  INACTIVE: 'Inativa',
  CANCELED: 'Cancelada',
  NONE: 'Sem assinatura',
};

const SUB_STATUS_BADGE: Record<SubscriptionStatus, string> = {
  ACTIVE: 'ha-badge ha-badge-sub-active',
  OVERDUE: 'ha-badge ha-badge-sub-overdue',
  INACTIVE: 'ha-badge ha-badge-sub-inactive',
  CANCELED: 'ha-badge ha-badge-sub-canceled',
  NONE: 'ha-badge ha-badge-sub-none',
};

const ROLE_LABEL: Record<UserRole, string> = {
  CLIENT: 'Cliente',
  PROVIDER: 'Prestador',
  ADMIN: 'Admin',
};

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  NONE: 'Não informado',
  PIX: 'PIX',
  CREDIT_CARD: 'Cartão de crédito',
  DEBIT_CARD: 'Cartão de débito',
  BOLETO: 'Boleto bancário',
  BANK_TRANSFER: 'Transferência',
  CASH: 'Dinheiro',
};

const CYCLE_LABEL: Record<BillingCycle, string> = {
  NONE: 'Sem ciclo',
  MONTHLY: 'Mensal',
  QUARTERLY: 'Trimestral',
  SEMIANNUAL: 'Semestral',
  ANNUAL: 'Anual',
};

const EVENT_LABEL: Record<string, string> = {
  PAGE_VIEW: 'Visualização',
  LOGIN: 'Login',
  SOCIAL_LOGIN: 'Login social',
  REGISTER: 'Cadastro',
  SUBSCRIPTION_UPDATED: 'Assinatura',
  ADMIN_ACTION: 'Ação admin',
};

const DEVICE_LABEL: Record<string, string> = {
  DESKTOP: 'Desktop',
  MOBILE: 'Celular',
  TABLET: 'Tablet',
  BOT: 'Robô',
  UNKNOWN: 'Outro',
};

const PLAN_PRESETS: Array<{ code: string; name: string; price: number }> = [
  { code: 'NONE', name: 'Sem assinatura', price: 0 },
  { code: 'STARTER', name: 'Plano Essencial', price: 29.9 },
  { code: 'PRO', name: 'Plano Profissional', price: 59.9 },
  { code: 'PREMIUM', name: 'Plano Destaque Aldeia', price: 99.9 },
  { code: 'ENTERPRISE', name: 'Plano Empresarial', price: 199.9 },
];

const SECTION_META: Record<AdminSection, { title: string; subtitle: string }> = {
  'visao-geral': {
    title: 'Visão geral da Equipe Help',
    subtitle: 'Indicadores em tempo real de contas, receita de assinaturas, acessos e atividade na comunidade.',
  },
  assinaturas: {
    title: 'Assinaturas e planos',
    subtitle: 'Gerencie status de pagamento, planos ativos, inadimplência e localização dos assinantes.',
  },
  acessos: {
    title: 'Acessos e telemetria',
    subtitle: 'Acompanhe navegações, logins, dispositivos, IPs e ações administrativas registradas.',
  },
  contas: {
    title: 'Contas e permissões',
    subtitle: 'Crie contas manualmente, ajuste papéis (Cliente, Prestador ou Admin) e controle acessos.',
  },
  denuncias: {
    title: 'Moderação e denúncias',
    subtitle: 'Analise reportes da comunidade e registre decisões de moderação com transparência.',
  },
  conteudo: {
    title: 'Moderação e conteúdo',
    subtitle: 'Analise reportes da comunidade e registre decisões de moderação com transparência.',
  },
  categorias: {
    title: 'Categorias de serviços',
    subtitle: 'Ative, pause ou cadastre novas categorias exibidas na busca pública do Help Aldeia.',
  },
};

function formatCurrency(value: number | null | undefined): string {
  return Number(value ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatDateBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR');
}

function formatDateTimeBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isoToDateInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function dateInputToIso(dateStr: string): string | null {
  if (!dateStr.trim()) return null;
  return `${dateStr.trim()}T12:00:00.000Z`;
}

function getEventBadgeClass(eventType: string): string {
  switch (eventType) {
    case 'LOGIN':
    case 'SOCIAL_LOGIN':
      return 'ha-badge ha-badge-sub-active';
    case 'REGISTER':
      return 'ha-badge ha-badge-active';
    case 'SUBSCRIPTION_UPDATED':
      return 'ha-badge ha-badge-sub-overdue';
    case 'ADMIN_ACTION':
      return 'ha-badge ha-badge-sub-canceled';
    default:
      return 'ha-badge ha-badge-sub-inactive';
  }
}

interface SubscriptionFormState {
  status: SubscriptionStatus;
  planCode: string;
  planName: string;
  monthlyPrice: string;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethod;
  billingLocation: string;
  providerCity: string;
  providerRegion: string;
  providerServiceArea: string;
  startedAt: string;
  nextBillingAt: string;
  lastPaymentAt: string;
  notes: string;
}

interface NewAccountFormState {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  city: string;
  region: string;
  serviceArea: string;
  specialty: string;
  subscriptionStatus: SubscriptionStatus;
  planCode: string;
  planName: string;
  monthlyPrice: string;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethod;
  billingLocation: string;
}

interface EditAccountFormState {
  name: string;
  email: string;
  phone: string;
  newPassword: string;
  role: UserRole;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  city: string;
  region: string;
  serviceArea: string;
  specialty: string;
  published: boolean;
}

const INITIAL_NEW_ACCOUNT: NewAccountFormState = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'PROVIDER',
  city: 'Camaragibe, PE',
  region: 'Aldeia dos Camarás',
  serviceArea: '',
  specialty: '',
  subscriptionStatus: 'NONE',
  planCode: 'STARTER',
  planName: 'Plano Essencial',
  monthlyPrice: '29.90',
  billingCycle: 'MONTHLY',
  paymentMethod: 'PIX',
  billingLocation: '',
};

export const AdminModerationPage: React.FC<AdminModerationPageProps> = ({ section = 'visao-geral' }) => {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Core data
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [subscriptions, setSubscriptions] = useState<AdminSubscriptionRow[]>([]);
  const [accessLogs, setAccessLogs] = useState<AdminAccessLogItem[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [inReviewCount, setInReviewCount] = useState(0);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // UI feedback
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters: Assinaturas
  const [subStatusFilter, setSubStatusFilter] = useState<'ALL' | SubscriptionStatus>(() => {
    const param = searchParams.get('status') as SubscriptionStatus | null;
    if (param && param in SUB_STATUS_LABEL) return param;
    return 'ALL';
  });
  const [subQuery, setSubQuery] = useState('');
  const [subRoleFilter, setSubRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [subPaymentFilter, setSubPaymentFilter] = useState<'ALL' | PaymentMethod>('ALL');
  const [subLocationFilter, setSubLocationFilter] = useState('');

  // Filters: Acessos
  const [logEventFilter, setLogEventFilter] = useState<string>('ALL');
  const [logQuery, setLogQuery] = useState('');
  const [logLimit, setLogLimit] = useState<number>(100);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Filters: Contas
  const [accountQuery, setAccountQuery] = useState('');
  const [accountRoleFilter, setAccountRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [accountStatusFilter, setAccountStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');

  // Filters: Denúncias
  const [reportFilter, setReportFilter] = useState<'ALL' | AdminReport['status']>('ALL');

  // Modals & forms
  const [editingSub, setEditingSub] = useState<AdminSubscriptionRow | null>(null);
  const [subForm, setSubForm] = useState<SubscriptionFormState | null>(null);
  const [savingSub, setSavingSub] = useState(false);

  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newAccountForm, setNewAccountForm] = useState<NewAccountFormState>(INITIAL_NEW_ACCOUNT);
  const [creatingAccount, setCreatingAccount] = useState(false);

  const [editingAccount, setEditingAccount] = useState<AdminSubscriptionRow | null>(null);
  const [editAccountForm, setEditAccountForm] = useState<EditAccountFormState | null>(null);
  const [savingAccount, setSavingAccount] = useState(false);

  const [selectedReport, setSelectedReport] = useState<AdminReport | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [savingReport, setSavingReport] = useState(false);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Sync status query param when navigating to /admin/assinaturas?status=...
  useEffect(() => {
    if (section !== 'assinaturas') return;
    const param = searchParams.get('status') as SubscriptionStatus | null;
    if (param && param in SUB_STATUS_LABEL) {
      setSubStatusFilter(param);
    }
  }, [section, searchParams]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setError(null);
  };

  const loadAccessLogs = useCallback(
    async (eventType = logEventFilter, q = logQuery, limit = logLimit) => {
      setLoadingLogs(true);
      try {
        const params = new URLSearchParams();
        params.set('limit', String(limit));
        if (eventType && eventType !== 'ALL') params.set('eventType', eventType);
        if (q.trim()) params.set('q', q.trim());
        const res = await api.adminListAccessLogs(params);
        setAccessLogs(res.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar logs de acesso.');
      } finally {
        setLoadingLogs(false);
      }
    },
    [logEventFilter, logQuery, logLimit]
  );

  const loadAll = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const logParams = new URLSearchParams();
        logParams.set('limit', String(logLimit));
        if (logEventFilter !== 'ALL') logParams.set('eventType', logEventFilter);
        if (logQuery.trim()) logParams.set('q', logQuery.trim());

        const [overviewRes, subsRes, logsRes, modRes, catRes] = await Promise.all([
          api.adminOverview(),
          api.adminListSubscriptions(),
          api.adminListAccessLogs(logParams),
          api.adminModerationSummary(),
          api.adminListCategories(),
        ]);

        setOverview(overviewRes.data);
        setSubscriptions(subsRes.data);
        setAccessLogs(logsRes.data);
        setOpenCount(modRes.data.openCount);
        setInReviewCount(modRes.data.inReviewCount);
        setResolvedCount(modRes.data.resolvedCount);
        setReports(modRes.data.reports);
        setCategories(catRes.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Não foi possível carregar os dados administrativos.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [logEventFilter, logLimit, logQuery]
  );

  useEffect(() => {
    void loadAll(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload logs when event filter or limit changes on Acessos tab
  useEffect(() => {
    if (section === 'acessos' && !loading) {
      void loadAccessLogs(logEventFilter, logQuery, logLimit);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logEventFilter, logLimit]);

  // Derived data: Subscriptions
  const subscriptionStatusCounts = useMemo(() => {
    const counts: Record<'ALL' | SubscriptionStatus, number> = {
      ALL: subscriptions.length,
      ACTIVE: 0,
      OVERDUE: 0,
      INACTIVE: 0,
      CANCELED: 0,
      NONE: 0,
    };
    for (const row of subscriptions) {
      counts[row.subscriptionStatus] = (counts[row.subscriptionStatus] || 0) + 1;
    }
    return counts;
  }, [subscriptions]);

  const filteredSubscriptions = useMemo(() => {
    const q = subQuery.trim().toLowerCase();
    const loc = subLocationFilter.trim().toLowerCase();

    return subscriptions.filter((row) => {
      if (subStatusFilter !== 'ALL' && row.subscriptionStatus !== subStatusFilter) return false;
      if (subRoleFilter !== 'ALL' && row.role !== subRoleFilter) return false;
      if (subPaymentFilter !== 'ALL' && row.paymentMethod !== subPaymentFilter) return false;
      if (loc) {
        const locHaystack = [row.city, row.region, row.serviceArea, row.billingLocation]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!locHaystack.includes(loc)) return false;
      }
      if (q) {
        const haystack = [
          row.name,
          row.displayName,
          row.email,
          row.phone,
          row.specialty,
          row.planName,
          row.planCode,
          row.city,
          row.region,
          row.billingLocation,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [subscriptions, subStatusFilter, subRoleFilter, subPaymentFilter, subLocationFilter, subQuery]);

  const filteredSubMetrics = useMemo(() => {
    let activeMrr = 0;
    let overdueAmount = 0;
    for (const row of filteredSubscriptions) {
      const price = Number(row.monthlyPrice || 0);
      if (row.subscriptionStatus === 'ACTIVE') activeMrr += price;
      else if (row.subscriptionStatus === 'OVERDUE') overdueAmount += price;
    }
    return { activeMrr, overdueAmount };
  }, [filteredSubscriptions]);

  // Derived data: Accounts
  const filteredAccounts = useMemo(() => {
    const q = accountQuery.trim().toLowerCase();
    return subscriptions.filter((row) => {
      if (accountRoleFilter !== 'ALL' && row.role !== accountRoleFilter) return false;
      if (accountStatusFilter !== 'ALL' && row.accountStatus !== accountStatusFilter) return false;
      if (q) {
        const haystack = [row.name, row.displayName, row.email, row.phone, row.city, row.region, row.specialty]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [subscriptions, accountQuery, accountRoleFilter, accountStatusFilter]);

  // Derived data: Reports
  const filteredReports = useMemo(() => {
    if (reportFilter === 'ALL') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  // Actions: Subscription modal
  const openSubscriptionModal = (row: AdminSubscriptionRow) => {
    setEditingSub(row);
    setSubForm({
      status: row.subscriptionStatus,
      planCode: row.planCode || 'NONE',
      planName: row.planName || 'Sem assinatura',
      monthlyPrice: String(Number(row.monthlyPrice ?? 0).toFixed(2)),
      billingCycle: row.billingCycle || 'NONE',
      paymentMethod: row.paymentMethod || 'NONE',
      billingLocation: row.billingLocation || [row.region, row.city].filter(Boolean).join(' • '),
      providerCity: row.city || '',
      providerRegion: row.region || '',
      providerServiceArea: row.serviceArea || '',
      startedAt: isoToDateInput(row.startedAt),
      nextBillingAt: isoToDateInput(row.nextBillingAt),
      lastPaymentAt: isoToDateInput(row.lastPaymentAt),
      notes: row.notes || '',
    });
  };

  const handleSubPlanPresetChange = (code: string) => {
    if (!subForm) return;
    const preset = PLAN_PRESETS.find((p) => p.code === code);
    if (!preset) {
      setSubForm({ ...subForm, planCode: code });
      return;
    }
    setSubForm({
      ...subForm,
      planCode: preset.code,
      planName: preset.name,
      monthlyPrice: preset.price.toFixed(2),
      status: code === 'NONE' ? 'NONE' : subForm.status === 'NONE' ? 'ACTIVE' : subForm.status,
      billingCycle: code === 'NONE' ? 'NONE' : subForm.billingCycle === 'NONE' ? 'MONTHLY' : subForm.billingCycle,
      paymentMethod: code === 'NONE' ? 'NONE' : subForm.paymentMethod === 'NONE' ? 'PIX' : subForm.paymentMethod,
    });
  };

  const handleSaveSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSub || !subForm) return;
    setSavingSub(true);
    setError(null);
    try {
      const parsedPrice = Number.parseFloat(subForm.monthlyPrice.replace(',', '.'));
      const payload: AdminUpdateSubscriptionPayload = {
        status: subForm.status,
        planCode: subForm.status === 'NONE' ? 'NONE' : subForm.planCode.trim() || 'STARTER',
        planName: subForm.status === 'NONE' ? 'Sem assinatura' : subForm.planName.trim(),
        monthlyPrice: subForm.status === 'NONE' ? 0 : Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0,
        billingCycle: subForm.status === 'NONE' ? 'NONE' : subForm.billingCycle,
        paymentMethod: subForm.status === 'NONE' ? 'NONE' : subForm.paymentMethod,
        billingLocation: subForm.billingLocation.trim() || undefined,
        providerCity: subForm.providerCity.trim() || undefined,
        providerRegion: subForm.providerRegion.trim(),
        providerServiceArea: subForm.providerServiceArea.trim(),
        startedAt: subForm.status === 'NONE' ? null : dateInputToIso(subForm.startedAt),
        nextBillingAt: subForm.status === 'NONE' ? null : dateInputToIso(subForm.nextBillingAt),
        lastPaymentAt: subForm.status === 'NONE' ? null : dateInputToIso(subForm.lastPaymentAt),
        notes: subForm.notes.trim(),
      };

      await api.adminUpdateSubscription(editingSub.userId, payload);
      setEditingSub(null);
      setSubForm(null);
      showToast(`Assinatura de ${editingSub.name} atualizada com sucesso.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar assinatura.');
    } finally {
      setSavingSub(false);
    }
  };

  // Actions: Create user
  const handleNewAccountPlanChange = (code: string) => {
    const preset = PLAN_PRESETS.find((p) => p.code === code);
    if (!preset) {
      setNewAccountForm((prev) => ({ ...prev, planCode: code }));
      return;
    }
    setNewAccountForm((prev) => ({
      ...prev,
      planCode: preset.code,
      planName: preset.name,
      monthlyPrice: preset.price.toFixed(2),
    }));
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAccount(true);
    setError(null);
    try {
      const parsedPrice = Number.parseFloat(newAccountForm.monthlyPrice.replace(',', '.'));
      const payload: AdminCreateUserPayload = {
        name: newAccountForm.name.trim(),
        email: newAccountForm.email.trim(),
        phone: newAccountForm.phone.trim() || undefined,
        password: newAccountForm.password,
        role: newAccountForm.role,
        city: newAccountForm.city.trim() || undefined,
        region: newAccountForm.region.trim() || undefined,
        serviceArea: newAccountForm.serviceArea.trim() || undefined,
        specialty: newAccountForm.specialty.trim() || undefined,
        subscriptionStatus: newAccountForm.subscriptionStatus,
        ...(newAccountForm.subscriptionStatus !== 'NONE'
          ? {
              planCode: newAccountForm.planCode,
              planName: newAccountForm.planName.trim(),
              monthlyPrice: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0,
              billingCycle: newAccountForm.billingCycle,
              paymentMethod: newAccountForm.paymentMethod,
              billingLocation: newAccountForm.billingLocation.trim() || undefined,
            }
          : {}),
      };

      await api.adminCreateUser(payload);
      setShowCreateUserModal(false);
      setNewAccountForm(INITIAL_NEW_ACCOUNT);
      showToast(`Conta de ${payload.name} criada com sucesso.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setCreatingAccount(false);
    }
  };

  // Actions: Account edit, status, role & delete
  const openEditAccountModal = (row: AdminSubscriptionRow) => {
    setEditingAccount(row);
    setEditAccountForm({
      name: row.name,
      email: row.email || '',
      phone: row.phone || '',
      newPassword: '',
      role: row.role,
      accountStatus: row.accountStatus,
      city: row.city || 'Camaragibe, PE',
      region: row.region || '',
      serviceArea: row.serviceArea || '',
      specialty: row.specialty || '',
      published: row.published,
    });
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !editAccountForm) return;
    setSavingAccount(true);
    setError(null);
    try {
      const payload: AdminUpdateUserPayload = {
        name: editAccountForm.name.trim(),
        email: editAccountForm.email.trim() || undefined,
        phone: editAccountForm.phone.trim() || undefined,
        newPassword: editAccountForm.newPassword.trim() || undefined,
        role: editAccountForm.role,
        accountStatus: editAccountForm.accountStatus,
        city: editAccountForm.city.trim() || undefined,
        region: editAccountForm.region.trim(),
        serviceArea: editAccountForm.serviceArea.trim(),
        specialty: editAccountForm.specialty.trim(),
        published: editAccountForm.published,
      };
      await api.adminUpdateUser(editingAccount.userId, payload);
      setEditingAccount(null);
      setEditAccountForm(null);
      showToast(`Conta de ${payload.name} atualizada com sucesso.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar conta.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleDeleteUser = async (row: AdminSubscriptionRow) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir permanentemente a conta de "${row.name}" (${row.email || row.phone || 'sem contato'})? Esta ação não pode ser desfeita.`
    );
    if (!confirmed) return;
    setError(null);
    try {
      await api.adminDeleteUser(row.userId);
      showToast(`Conta de ${row.name} excluída permanentemente.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir conta.');
    }
  };

  const handleToggleUserStatus = async (row: AdminSubscriptionRow) => {
    const next = row.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setError(null);
    try {
      await api.adminUpdateUserStatus(row.userId, next);
      showToast(`Conta de ${row.name} ${next === 'ACTIVE' ? 'reativada' : 'suspensa'}.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar status da conta.');
    }
  };

  const handleChangeUserRole = async (row: AdminSubscriptionRow, nextRole: UserRole) => {
    if (nextRole === row.role) return;
    setError(null);
    try {
      await api.adminUpdateUserRole(row.userId, nextRole);
      showToast(`Papel de ${row.name} alterado para ${ROLE_LABEL[nextRole]}.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar papel da conta.');
    }
  };

  // Actions: Reports
  const handleUpdateReport = async (status: AdminReport['status']) => {
    if (!selectedReport) return;
    setSavingReport(true);
    setError(null);
    try {
      await api.adminUpdateReport(selectedReport.id, status, resolutionNotes);
      setSelectedReport(null);
      setResolutionNotes('');
      showToast(`Denúncia marcada como "${REPORT_STATUS_LABEL[status]}".`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar denúncia.');
    } finally {
      setSavingReport(false);
    }
  };

  // Actions: Categories
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    setSavingCat(true);
    setError(null);
    try {
      await api.adminCreateCategory(newCategory.trim(), newSubtitle.trim());
      setNewCategory('');
      setNewSubtitle('');
      setShowNewCat(false);
      showToast('Categoria criada com sucesso.');
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar categoria.');
    } finally {
      setSavingCat(false);
    }
  };

  const handleToggleCategory = async (cat: Category) => {
    setError(null);
    try {
      await api.adminToggleCategory(cat.id);
      showToast(`Categoria "${cat.name}" ${cat.active === false ? 'ativada' : 'desativada'}.`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar categoria.');
    }
  };

  const goToSubscriptionsWithStatus = (status: SubscriptionStatus) => {
    setSubStatusFilter(status);
    navigate(`/admin/assinaturas?status=${status}`);
  };

  const meta = SECTION_META[section] ?? SECTION_META['visao-geral'];

  return (
    <DashboardShell items={ADMIN_NAV} footerLink={{ to: '/', label: 'Ver site público' }}>
      {/* Cabeçalho da seção */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <h1 className="ha-page-title">{meta.title}</h1>
          <p style={{ margin: 0, color: 'var(--ha-text-secondary)', fontSize: '0.95rem', maxWidth: 680 }}>
            {meta.subtitle}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {(section === 'visao-geral' || section === 'assinaturas' || section === 'contas') && (
            <button
              type="button"
              onClick={() => setShowCreateUserModal(true)}
              className="ha-btn ha-btn-primary ha-btn-sm"
            >
              <Plus size={16} />
              Nova conta
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadAll(true)}
            disabled={refreshing}
            className="ha-btn ha-btn-sand ha-btn-sm"
          >
            <RefreshCw size={15} />
            {refreshing ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>
      </div>

      {/* Banners de feedback / erro */}
      {error && (
        <div
          style={{
            backgroundColor: '#FDECEC',
            color: '#8E2424',
            border: '1px solid #F5C2C2',
            borderRadius: 12,
            padding: '12px 16px',
            fontSize: '0.9rem',
            fontWeight: 600,
            marginBottom: 18,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            style={{ border: 'none', background: 'none', color: '#8E2424', fontWeight: 700, cursor: 'pointer' }}
          >
            Fechar
          </button>
        </div>
      )}

      {feedback && (
        <div
          style={{
            backgroundColor: '#DCEFD8',
            color: '#165229',
            border: '1px solid #B6DFB0',
            borderRadius: 12,
            padding: '12px 16px',
            fontSize: '0.9rem',
            fontWeight: 600,
            marginBottom: 18,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={{ border: 'none', background: 'none', color: '#165229', fontWeight: 700, cursor: 'pointer' }}
          >
            Fechar
          </button>
        </div>
      )}

      {loading ? (
        <div className="ha-card" style={{ padding: 48, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
          Carregando indicadores e registros administrativos...
        </div>
      ) : section === 'visao-geral' && overview ? (
        /* ================================================================
           SEÇÃO 1: VISÃO GERAL
           ================================================================ */
        <>
          <div className="ha-admin-kpi-grid">
            <div className="ha-card" style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>
                  Contas cadastradas
                </span>
                <Users size={18} color="var(--ha-forest-700)" />
              </div>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                {overview.users.totalUsers}
              </div>
              <div style={{ marginTop: 10, fontSize: '0.83rem', color: 'var(--ha-text-secondary)', lineHeight: 1.5 }}>
                <strong>{overview.users.providers}</strong> prestadores ({overview.users.publishedProviders} publicados)
                {' • '}
                <strong>{overview.users.clients}</strong> clientes
              </div>
              <div style={{ marginTop: 4, fontSize: '0.8rem', color: 'var(--ha-forest-600)', fontWeight: 600 }}>
                +{overview.users.newToday} hoje • +{overview.users.newLast7d} em 7d
              </div>
            </div>

            <div className="ha-card" style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>
                  Receita recorrente (MRR)
                </span>
                <CreditCard size={18} color="var(--ha-forest-700)" />
              </div>
              <div style={{ fontSize: '2.05rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                {formatCurrency(overview.subscriptions.monthlyRecurringRevenue)}
              </div>
              <div style={{ marginTop: 10, fontSize: '0.83rem', color: 'var(--ha-text-secondary)', lineHeight: 1.5 }}>
                <strong>{overview.subscriptions.active}</strong> ativas •{' '}
                <strong style={{ color: overview.subscriptions.overdue > 0 ? '#9a5508' : undefined }}>
                  {overview.subscriptions.overdue} em atraso
                </strong>
              </div>
              <div style={{ marginTop: 4, fontSize: '0.8rem', color: '#9a5508', fontWeight: 600 }}>
                Inadimplência: {formatCurrency(overview.subscriptions.overdueRevenue)}
              </div>
            </div>

            <div className="ha-card" style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>
                  Acessos hoje
                </span>
                <Activity size={18} color="var(--ha-forest-700)" />
              </div>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                {overview.access.accessesToday}
              </div>
              <div style={{ marginTop: 10, fontSize: '0.83rem', color: 'var(--ha-text-secondary)', lineHeight: 1.5 }}>
                <strong>{overview.access.accessesLast7d}</strong> em 7 dias •{' '}
                <strong>{overview.access.loginsToday}</strong> logins hoje
              </div>
              <div style={{ marginTop: 4, fontSize: '0.8rem', color: 'var(--ha-forest-600)', fontWeight: 600 }}>
                {overview.access.activeUsersLast24h} usuários ativos nas últimas 24h
              </div>
            </div>

            <div className="ha-card" style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>
                  Plataforma & Moderação
                </span>
                <ShieldCheck size={18} color="var(--ha-forest-700)" />
              </div>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                {overview.platform.totalProfileViews}
              </div>
              <div style={{ marginTop: 10, fontSize: '0.83rem', color: 'var(--ha-text-secondary)', lineHeight: 1.5 }}>
                visitas a perfis • <strong>{overview.platform.totalContactClicks}</strong> contatos
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontSize: '0.8rem',
                  color: overview.platform.openReports > 0 ? '#9e2121' : 'var(--ha-forest-600)',
                  fontWeight: 600,
                }}
              >
                {overview.platform.openReports > 0
                  ? `${overview.platform.openReports} denúncia(s) aberta(s)`
                  : 'Nenhuma denúncia em aberto'}
              </div>
            </div>
          </div>

          {/* Linha 1: Série de acessos + Saúde das assinaturas */}
          <div className="ha-admin-two-col">
            <section className="ha-card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>Acessos nos últimos 7 dias</h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ha-text-secondary)' }}>
                    Eventos registrados no banco ({overview.access.totalAccesses} no total • {overview.access.totalLogins} logins)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/admin/acessos')}
                  className="ha-btn ha-btn-sand ha-btn-sm"
                >
                  Ver logs
                </button>
              </div>

              {(() => {
                const series = overview.access.dailySeries || [];
                const maxVal = Math.max(1, ...series.map((d) => d.count));
                return (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${Math.max(1, series.length)}, minmax(0, 1fr))`,
                      gap: 10,
                      alignItems: 'end',
                      height: 165,
                      paddingTop: 14,
                    }}
                  >
                    {series.map((day) => {
                      const pct = Math.max(6, Math.round((day.count / maxVal) * 100));
                      return (
                        <div
                          key={day.date}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            height: '100%',
                            justifyContent: 'flex-end',
                            gap: 6,
                          }}
                        >
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ha-text-primary)' }}>
                            {day.count}
                          </span>
                          <div
                            style={{
                              width: '100%',
                              maxWidth: 38,
                              height: `${pct}%`,
                              backgroundColor: day.count > 0 ? 'var(--ha-forest-700)' : 'var(--ha-sand-200)',
                              borderRadius: '8px 8px 4px 4px',
                              transition: 'height 0.35s ease',
                            }}
                            title={`${day.label}: ${day.count} acessos`}
                          />
                          <span style={{ fontSize: '0.76rem', color: 'var(--ha-text-muted)', fontWeight: 600 }}>
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </section>

            <section className="ha-card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>Saúde das assinaturas</h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ha-text-secondary)' }}>
                    Clique em um status para filtrar na gestão de assinaturas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/admin/assinaturas')}
                  className="ha-btn ha-btn-sand ha-btn-sm"
                >
                  Gerenciar
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
                {(
                  [
                    ['ACTIVE', overview.subscriptions.active],
                    ['OVERDUE', overview.subscriptions.overdue],
                    ['INACTIVE', overview.subscriptions.inactive],
                    ['CANCELED', overview.subscriptions.canceled],
                    ['NONE', overview.subscriptions.none],
                  ] as Array<[SubscriptionStatus, number]>
                ).map(([st, count]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => goToSubscriptionsWithStatus(st)}
                    className={SUB_STATUS_BADGE[st]}
                    style={{
                      border: 'none',
                      cursor: 'pointer',
                      padding: '8px 14px',
                      fontSize: '0.84rem',
                      gap: 6,
                    }}
                  >
                    <span>{SUB_STATUS_LABEL[st]}</span>
                    <strong>{count}</strong>
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, borderTop: '1px solid var(--ha-border)', paddingTop: 14 }}>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ha-text-muted)', marginBottom: 8 }}>
                    POR PLANO
                  </div>
                  {Object.entries(overview.subscriptions.byPlan || {}).map(([plan, count]) => (
                    <div
                      key={plan}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.86rem',
                        padding: '4px 0',
                      }}
                    >
                      <span style={{ color: 'var(--ha-text-secondary)' }}>{plan}</span>
                      <strong>{count}</strong>
                    </div>
                  ))}
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ha-text-muted)', marginBottom: 8 }}>
                    FORMA DE PAGAMENTO
                  </div>
                  {Object.entries(overview.subscriptions.byPaymentMethod || {}).map(([method, count]) => (
                    <div
                      key={method}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.86rem',
                        padding: '4px 0',
                      }}
                    >
                      <span style={{ color: 'var(--ha-text-secondary)' }}>
                        {PAYMENT_LABEL[method as PaymentMethod] || method}
                      </span>
                      <strong>{count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Linha 2: Principais regiões + Dispositivos & Páginas */}
          <div className="ha-admin-two-col">
            <section className="ha-card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <MapPin size={18} color="var(--ha-forest-700)" />
                <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>Principais localidades</h2>
              </div>

              {overview.topLocations.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ha-text-secondary)', fontSize: '0.9rem' }}>
                  Nenhuma localidade cadastrada ainda.
                </p>
              ) : (
                (() => {
                  const maxLoc = Math.max(1, ...overview.topLocations.map((l) => l.count));
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {overview.topLocations.map((loc) => (
                        <div key={loc.location}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: 4 }}>
                            <span style={{ fontWeight: 600 }}>{loc.location}</span>
                            <span style={{ color: 'var(--ha-text-secondary)' }}>{loc.count} perfis</span>
                          </div>
                          <div style={{ height: 7, backgroundColor: 'var(--ha-sand-200)', borderRadius: 99, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.max(8, Math.round((loc.count / maxLoc) * 100))}%`,
                                height: '100%',
                                backgroundColor: 'var(--ha-forest-600)',
                                borderRadius: 99,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()
              )}
            </section>

            <section className="ha-card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Globe size={18} color="var(--ha-forest-700)" />
                <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>Dispositivos e páginas mais vistas</h2>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {Object.entries(overview.access.byDevice || {})
                  .filter(([, count]) => count > 0)
                  .map(([device, count]) => (
                    <span key={device} className="ha-badge ha-badge-sub-none">
                      {DEVICE_LABEL[device] || device}: {count}
                    </span>
                  ))}
              </div>

              {overview.access.topPages.length === 0 ? (
                <p style={{ margin: '0 0 16px', color: 'var(--ha-text-secondary)', fontSize: '0.88rem' }}>
                  Ainda sem visualizações registradas nos últimos 7 dias.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
                  {overview.access.topPages.slice(0, 6).map((p) => (
                    <div
                      key={p.path}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.87rem',
                        padding: '6px 10px',
                        borderRadius: 8,
                        backgroundColor: 'var(--ha-cream-50)',
                      }}
                    >
                      <code style={{ fontSize: '0.84rem', color: 'var(--ha-forest-800)', fontWeight: 600 }}>{p.path}</code>
                      <strong>{p.count}</strong>
                    </div>
                  ))}
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 10,
                  borderTop: '1px solid var(--ha-border)',
                  paddingTop: 14,
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{overview.platform.totalServices}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-secondary)' }}>Serviços</div>
                </div>
                <div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{overview.platform.totalConversations}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-secondary)' }}>Conversas</div>
                </div>
                <div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                    {overview.platform.totalReviews}
                    {overview.platform.averageRating > 0 ? ` (${overview.platform.averageRating}★)` : ''}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-secondary)' }}>Avaliações</div>
                </div>
              </div>
            </section>
          </div>
        </>
      ) : section === 'assinaturas' ? (
        /* ================================================================
           SEÇÃO 2: ASSINATURAS E PLANOS
           ================================================================ */
        <>
          <div className="ha-admin-pill-row">
            {(
              [
                ['ALL', 'Todas'],
                ['ACTIVE', 'Ativas'],
                ['OVERDUE', 'Em atraso'],
                ['INACTIVE', 'Inativas'],
                ['CANCELED', 'Canceladas'],
                ['NONE', 'Sem assinatura'],
              ] as Array<['ALL' | SubscriptionStatus, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`ha-admin-pill${subStatusFilter === key ? ' active' : ''}`}
                onClick={() => {
                  setSubStatusFilter(key);
                  if (key === 'ALL') setSearchParams({});
                  else setSearchParams({ status: key });
                }}
              >
                <span>{label}</span>
                <span style={{ opacity: 0.78 }}>({subscriptionStatusCounts[key]})</span>
              </button>
            ))}
          </div>

          <div className="ha-admin-filter-bar">
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                color="var(--ha-text-muted)"
                style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                className="ha-input"
                style={{ paddingLeft: 38 }}
                placeholder="Buscar nome, e-mail, plano ou especialidade..."
                value={subQuery}
                onChange={(e) => setSubQuery(e.target.value)}
              />
            </div>

            <select
              className="ha-select"
              value={subRoleFilter}
              onChange={(e) => setSubRoleFilter(e.target.value as 'ALL' | UserRole)}
            >
              <option value="ALL">Todos os perfis</option>
              <option value="PROVIDER">Apenas prestadores</option>
              <option value="CLIENT">Apenas clientes</option>
              <option value="ADMIN">Administradores</option>
            </select>

            <select
              className="ha-select"
              value={subPaymentFilter}
              onChange={(e) => setSubPaymentFilter(e.target.value as 'ALL' | PaymentMethod)}
            >
              <option value="ALL">Todos pagamentos</option>
              {(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((pm) => (
                <option key={pm} value={pm}>
                  {PAYMENT_LABEL[pm]}
                </option>
              ))}
            </select>

            <input
              className="ha-input"
              placeholder="Localidade (ex.: Aldeia)"
              value={subLocationFilter}
              onChange={(e) => setSubLocationFilter(e.target.value)}
            />
          </div>

          <div
            className="ha-card"
            style={{
              padding: '14px 20px',
              marginBottom: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
              fontSize: '0.9rem',
            }}
          >
            <span>
              Exibindo <strong>{filteredSubscriptions.length}</strong> de <strong>{subscriptions.length}</strong> contas
            </span>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <span>
                MRR filtrado:{' '}
                <strong style={{ color: '#165229' }}>{formatCurrency(filteredSubMetrics.activeMrr)}</strong>
              </span>
              <span>
                Em atraso:{' '}
                <strong style={{ color: '#9a5508' }}>{formatCurrency(filteredSubMetrics.overdueAmount)}</strong>
              </span>
            </div>
          </div>

          <div style={{ backgroundColor: 'var(--ha-white)', borderRadius: 12, overflowX: 'auto', boxShadow: 'var(--ha-shadow-sm)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.89rem', minWidth: 900 }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--ha-forest-800)', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px' }}>Conta / Perfil</th>
                  <th style={{ padding: '14px 16px' }}>Localização</th>
                  <th style={{ padding: '14px 16px' }}>Assinatura</th>
                  <th style={{ padding: '14px 16px' }}>Valor & Pagamento</th>
                  <th style={{ padding: '14px 16px' }}>Próxima cobrança</th>
                  <th style={{ padding: '14px 16px' }}>Atividade</th>
                  <th style={{ padding: '14px 16px' }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: 32, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
                      Nenhuma conta encontrada com os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filteredSubscriptions.map((row) => (
                    <tr key={row.userId} className="ha-list-row" style={{ borderBottom: '1px solid var(--ha-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700 }}>{row.name}</div>
                        <div style={{ fontSize: '0.81rem', color: 'var(--ha-text-secondary)' }}>
                          {row.email || row.phone || 'Sem contato'}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                          <span className="ha-badge ha-badge-sub-none" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
                            {ROLE_LABEL[row.role]}
                          </span>
                          {row.specialty && (
                            <span style={{ fontSize: '0.76rem', color: 'var(--ha-forest-700)', fontWeight: 600 }}>
                              {row.specialty}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', color: 'var(--ha-text-secondary)', fontSize: '0.84rem' }}>
                        <div>{row.region || row.city || 'Não informada'}</div>
                        {row.region && row.city && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-muted)' }}>{row.city}</div>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span className={SUB_STATUS_BADGE[row.subscriptionStatus]}>
                          {SUB_STATUS_LABEL[row.subscriptionStatus]}
                        </span>
                        <div style={{ fontSize: '0.82rem', fontWeight: 600, marginTop: 5 }}>{row.planName}</div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700 }}>
                          {row.subscriptionStatus === 'NONE' ? '—' : formatCurrency(row.monthlyPrice)}
                        </div>
                        <div style={{ fontSize: '0.79rem', color: 'var(--ha-text-secondary)' }}>
                          {PAYMENT_LABEL[row.paymentMethod]}
                          {row.billingCycle !== 'NONE' ? ` • ${CYCLE_LABEL[row.billingCycle]}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '0.84rem' }}>
                        <div>{formatDateBr(row.nextBillingAt)}</div>
                        {row.lastPaymentAt && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--ha-text-muted)' }}>
                            Últ. pgto: {formatDateBr(row.lastPaymentAt)}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '0.82rem', color: 'var(--ha-text-secondary)' }}>
                        <div>{row.loginCount} login(s)</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ha-text-muted)' }}>
                          {row.lastAccessAt ? `Visto ${formatRelativeDate(row.lastAccessAt)}` : 'Sem acesso registrado'}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <button
                          type="button"
                          onClick={() => openSubscriptionModal(row)}
                          className="ha-btn ha-btn-sand ha-btn-sm"
                          style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                        >
                          Gerenciar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : section === 'acessos' ? (
        /* ================================================================
           SEÇÃO 3: ACESSOS E TELEMETRIA
           ================================================================ */
        <>
          {overview && (
            <div className="ha-admin-kpi-grid">
              <div className="ha-card" style={{ padding: '20px 22px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Acessos hoje</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>{overview.access.accessesToday}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ha-text-muted)', marginTop: 4 }}>
                  {overview.access.totalAccesses} eventos acumulados
                </div>
              </div>
              <div className="ha-card" style={{ padding: '20px 22px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Últimos 7 / 30 dias</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>
                  {overview.access.accessesLast7d}{' '}
                  <span style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--ha-text-muted)' }}>
                    / {overview.access.accessesLast30d}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ha-text-muted)', marginTop: 4 }}>
                  navegações e autenticações
                </div>
              </div>
              <div className="ha-card" style={{ padding: '20px 22px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Logins hoje</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>{overview.access.loginsToday}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ha-text-muted)', marginTop: 4 }}>
                  {overview.access.totalLogins} logins no histórico
                </div>
              </div>
              <div className="ha-card" style={{ padding: '20px 22px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Usuários ativos</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>{overview.access.activeUsersLast24h}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ha-text-muted)', marginTop: 4 }}>
                  24h • {overview.access.activeUsersLast7d} nos últimos 7 dias
                </div>
              </div>
            </div>
          )}

          <div className="ha-admin-pill-row">
            {[
              ['ALL', 'Todos os eventos'],
              ['PAGE_VIEW', 'Visualizações'],
              ['LOGIN', 'Logins'],
              ['SOCIAL_LOGIN', 'Login social'],
              ['REGISTER', 'Cadastros'],
              ['SUBSCRIPTION_UPDATED', 'Assinaturas'],
              ['ADMIN_ACTION', 'Ações admin'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`ha-admin-pill${logEventFilter === key ? ' active' : ''}`}
                onClick={() => setLogEventFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadAccessLogs(logEventFilter, logQuery, logLimit);
            }}
            style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}
          >
            <input
              className="ha-input"
              style={{ flex: '1 1 280px' }}
              placeholder="Filtrar por usuário, e-mail, rota, IP, localização ou detalhe..."
              value={logQuery}
              onChange={(e) => setLogQuery(e.target.value)}
            />
            <select
              className="ha-select"
              style={{ width: 160 }}
              value={logLimit}
              onChange={(e) => setLogLimit(Number(e.target.value))}
            >
              <option value={50}>Últimos 50</option>
              <option value={100}>Últimos 100</option>
              <option value={200}>Últimos 200</option>
              <option value={300}>Últimos 300</option>
            </select>
            <button type="submit" disabled={loadingLogs} className="ha-btn ha-btn-primary ha-btn-sm">
              {loadingLogs ? 'Buscando...' : 'Filtrar logs'}
            </button>
          </form>

          <div style={{ backgroundColor: 'var(--ha-white)', borderRadius: 12, overflowX: 'auto', boxShadow: 'var(--ha-shadow-sm)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', minWidth: 860 }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--ha-forest-800)', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px' }}>Data / Hora</th>
                  <th style={{ padding: '14px 16px' }}>Evento</th>
                  <th style={{ padding: '14px 16px' }}>Usuário</th>
                  <th style={{ padding: '14px 16px' }}>Rota / Detalhes</th>
                  <th style={{ padding: '14px 16px' }}>Dispositivo & Origem</th>
                </tr>
              </thead>
              <tbody>
                {accessLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 32, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
                      Nenhum evento de acesso encontrado para os filtros informados.
                    </td>
                  </tr>
                ) : (
                  accessLogs.map((log) => (
                    <tr key={log.id} className="ha-list-row" style={{ borderBottom: '1px solid var(--ha-border)' }}>
                      <td style={{ padding: '13px 16px', whiteSpace: 'nowrap', fontSize: '0.83rem' }}>
                        <div style={{ fontWeight: 600 }}>{formatDateTimeBr(log.createdAt)}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--ha-text-muted)' }}>
                          {formatRelativeDate(log.createdAt)}
                        </div>
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <span className={getEventBadgeClass(log.eventType)}>
                          {EVENT_LABEL[log.eventType] || log.eventType}
                        </span>
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        {log.userName ? (
                          <>
                            <div style={{ fontWeight: 600 }}>{log.userName}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-secondary)' }}>
                              {log.userEmail || '—'} {log.userRole ? `• ${ROLE_LABEL[log.userRole as UserRole] || log.userRole}` : ''}
                            </div>
                          </>
                        ) : (
                          <span style={{ color: 'var(--ha-text-muted)', fontStyle: 'italic' }}>Visitante público</span>
                        )}
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        {log.path && (
                          <code style={{ fontSize: '0.82rem', color: 'var(--ha-forest-800)', fontWeight: 600 }}>
                            {log.path}
                          </code>
                        )}
                        {log.details && (
                          <div style={{ fontSize: '0.81rem', color: 'var(--ha-text-secondary)', marginTop: 3 }}>
                            {log.details}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '13px 16px', fontSize: '0.81rem', color: 'var(--ha-text-secondary)' }}>
                        <div>
                          <strong>{DEVICE_LABEL[log.deviceType] || log.deviceType}</strong>
                          {log.ipAddress ? ` • ${log.ipAddress}` : ''}
                        </div>
                        {log.locationHint && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--ha-text-muted)' }}>{log.locationHint}</div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : section === 'contas' ? (
        /* ================================================================
           SEÇÃO 4: CONTAS E PERMISSÕES
           ================================================================ */
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 1.5fr) minmax(160px, 0.8fr) minmax(160px, 0.8fr)',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <input
              className="ha-input"
              placeholder="Buscar por nome, e-mail, telefone ou cidade..."
              value={accountQuery}
              onChange={(e) => setAccountQuery(e.target.value)}
            />
            <select
              className="ha-select"
              value={accountRoleFilter}
              onChange={(e) => setAccountRoleFilter(e.target.value as 'ALL' | UserRole)}
            >
              <option value="ALL">Todos os papéis</option>
              <option value="PROVIDER">Prestador</option>
              <option value="CLIENT">Cliente</option>
              <option value="ADMIN">Admin</option>
            </select>
            <select
              className="ha-select"
              value={accountStatusFilter}
              onChange={(e) => setAccountStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'SUSPENDED')}
            >
              <option value="ALL">Todos os status</option>
              <option value="ACTIVE">Contas ativas</option>
              <option value="SUSPENDED">Contas suspensas</option>
            </select>
          </div>

          <div style={{ backgroundColor: 'var(--ha-white)', borderRadius: 12, overflowX: 'auto', boxShadow: 'var(--ha-shadow-sm)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', minWidth: 860 }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--ha-forest-800)', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px' }}>Usuário</th>
                  <th style={{ padding: '14px 16px' }}>Contato & Local</th>
                  <th style={{ padding: '14px 16px' }}>Papel</th>
                  <th style={{ padding: '14px 16px' }}>Assinatura</th>
                  <th style={{ padding: '14px 16px' }}>Status & Acesso</th>
                  <th style={{ padding: '14px 16px' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
                      Nenhuma conta encontrada com os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((u) => {
                    const isSelf = currentUser?.id === u.userId;
                    const isProtected = Boolean(u.masterAdmin);
                    return (
                      <tr key={u.userId} className="ha-list-row" style={{ borderBottom: '1px solid var(--ha-border)' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontWeight: 700 }}>
                            <span>{u.name}</span>
                            {isProtected && (
                              <span
                                className="ha-badge ha-badge-sub-active"
                                style={{ fontSize: '0.7rem', padding: '2px 8px' }}
                              >
                                Admin Principal
                              </span>
                            )}
                            {isSelf && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--ha-forest-600)', fontWeight: 700 }}>
                                (você)
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-muted)' }}>
                            Cadastro: {formatDateBr(u.createdAt)} • Auth: {u.authProvider}
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px', fontSize: '0.84rem' }}>
                          <div>{u.email || u.phone || '—'}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-secondary)' }}>
                            {[u.region, u.city].filter(Boolean).join(' • ') || 'Local não informado'}
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <select
                            className="ha-select"
                            style={{ padding: '6px 10px', fontSize: '0.83rem', minWidth: 120 }}
                            value={u.role}
                            disabled={isSelf || isProtected}
                            title={
                              isProtected
                                ? 'O administrador principal tem poder total protegido'
                                : isSelf
                                  ? 'Você não pode alterar seu próprio papel'
                                  : 'Alterar papel da conta'
                            }
                            onChange={(e) => void handleChangeUserRole(u, e.target.value as UserRole)}
                          >
                            <option value="CLIENT">Cliente</option>
                            <option value="PROVIDER">Prestador</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span className={SUB_STATUS_BADGE[u.subscriptionStatus]}>
                            {SUB_STATUS_LABEL[u.subscriptionStatus]}
                          </span>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ha-text-secondary)', marginTop: 4 }}>
                            {u.planName}
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px', fontSize: '0.83rem' }}>
                          <span className={u.accountStatus === 'ACTIVE' ? 'ha-badge ha-badge-active' : 'ha-badge ha-badge-sub-canceled'}>
                            {u.accountStatus === 'ACTIVE' ? 'Ativa' : 'Suspensa'}
                          </span>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ha-text-muted)', marginTop: 4 }}>
                            {u.lastAccessAt ? `Visto ${formatRelativeDate(u.lastAccessAt)}` : `${u.loginCount} login(s)`}
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => openEditAccountModal(u)}
                              style={{
                                border: 'none',
                                background: 'none',
                                color: 'var(--ha-forest-800)',
                                fontWeight: 700,
                                cursor: 'pointer',
                                padding: 0,
                                fontSize: '0.84rem',
                              }}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => openSubscriptionModal(u)}
                              style={{
                                border: 'none',
                                background: 'none',
                                color: 'var(--ha-forest-700)',
                                fontWeight: 700,
                                cursor: 'pointer',
                                padding: 0,
                                fontSize: '0.84rem',
                              }}
                            >
                              Plano
                            </button>
                            {!isProtected && !isSelf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleUserStatus(u)}
                                  style={{
                                    border: 'none',
                                    background: 'none',
                                    color: u.accountStatus === 'ACTIVE' ? '#9a5508' : 'var(--ha-forest-600)',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    padding: 0,
                                    fontSize: '0.84rem',
                                  }}
                                >
                                  {u.accountStatus === 'ACTIVE' ? 'Suspender' : 'Reativar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteUser(u)}
                                  style={{
                                    border: 'none',
                                    background: 'none',
                                    color: '#9e2121',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    padding: 0,
                                    fontSize: '0.84rem',
                                  }}
                                >
                                  Excluir
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : section === 'categorias' ? (
        /* ================================================================
           SEÇÃO 5: CATEGORIAS
           ================================================================ */
        <>
          <div className="ha-admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="ha-card" style={{ padding: '20px 22px' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Total cadastradas</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>{categories.length}</div>
            </div>
            <div className="ha-card" style={{ padding: '20px 22px' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Ativas na busca</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6, color: '#165229' }}>
                {categories.filter((c) => c.active !== false).length}
              </div>
            </div>
            <div className="ha-card" style={{ padding: '20px 22px' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Pausadas</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6, color: 'var(--ha-text-muted)' }}>
                {categories.filter((c) => c.active === false).length}
              </div>
            </div>
          </div>

          <section className="ha-card" style={{ padding: 26 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Gerenciar categorias</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--ha-text-secondary)' }}>
                  Clique em uma categoria para alternar entre ativa e pausada.
                </p>
              </div>
              {!showNewCat && (
                <button type="button" onClick={() => setShowNewCat(true)} className="ha-btn ha-btn-primary ha-btn-sm">
                  <Plus size={15} />
                  Nova categoria
                </button>
              )}
            </div>

            {showNewCat && (
              <form
                onSubmit={handleAddCategory}
                style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  padding: 16,
                  borderRadius: 12,
                  backgroundColor: 'var(--ha-cream-50)',
                  border: '1px solid var(--ha-border)',
                  marginBottom: 20,
                }}
              >
                <input
                  className="ha-input"
                  style={{ flex: '1 1 200px' }}
                  placeholder="Nome (ex.: Pedreiro)"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  required
                  autoFocus
                />
                <input
                  className="ha-input"
                  style={{ flex: '1 1 240px' }}
                  placeholder="Subtítulo (ex.: Obras, reformas e alvenaria)"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                />
                <button type="submit" disabled={savingCat} className="ha-btn ha-btn-primary ha-btn-sm">
                  {savingCat ? 'Salvando...' : 'Salvar categoria'}
                </button>
                <button type="button" onClick={() => setShowNewCat(false)} className="ha-btn ha-btn-sand ha-btn-sm">
                  Cancelar
                </button>
              </form>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 12 }}>
              {categories.map((cat) => {
                const isActive = cat.active !== false;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => void handleToggleCategory(cat)}
                    className="ha-card-hover"
                    style={{
                      textAlign: 'left',
                      border: '1px solid var(--ha-border)',
                      backgroundColor: isActive ? 'var(--ha-white)' : 'var(--ha-sand-200)',
                      opacity: isActive ? 1 : 0.72,
                      padding: '14px 16px',
                      borderRadius: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.96rem', color: 'var(--ha-text-primary)' }}>{cat.name}</strong>
                      <span className={isActive ? 'ha-badge ha-badge-active' : 'ha-badge ha-badge-paused'}>
                        {isActive ? 'Ativa' : 'Inativa'}
                      </span>
                    </div>
                    {cat.subtitle && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--ha-text-secondary)', marginTop: 6 }}>
                        {cat.subtitle}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* ================================================================
           SEÇÃO 6: DENÚNCIAS & MODERAÇÃO
           ================================================================ */
        <>
          <div className="ha-admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="ha-card" style={{ padding: '20px 22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>
                  Denúncias abertas
                </span>
                <AlertTriangle size={17} color="#9e2121" />
              </div>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: 6 }}>{openCount}</div>
            </div>
            <div className="ha-card" style={{ padding: '20px 22px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Em análise</div>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: 6, color: '#9a5508' }}>{inReviewCount}</div>
            </div>
            <div className="ha-card" style={{ padding: '20px 22px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ha-text-secondary)' }}>Resolvidas</div>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: 6, color: '#165229' }}>{resolvedCount}</div>
            </div>
          </div>

          <div className="ha-admin-pill-row">
            {(
              [
                ['ALL', 'Todas'],
                ['OPEN', 'Abertas'],
                ['IN_REVIEW', 'Em análise'],
                ['RESOLVED', 'Resolvidas'],
                ['DISMISSED', 'Arquivadas'],
              ] as Array<['ALL' | AdminReport['status'], string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`ha-admin-pill${reportFilter === key ? ' active' : ''}`}
                onClick={() => setReportFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ backgroundColor: 'var(--ha-white)', borderRadius: 12, overflowX: 'auto', boxShadow: 'var(--ha-shadow-sm)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem', minWidth: 680 }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--ha-forest-800)', color: '#fff', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px' }}>Tipo</th>
                  <th style={{ padding: '14px 16px' }}>Denunciante</th>
                  <th style={{ padding: '14px 16px' }}>Motivo</th>
                  <th style={{ padding: '14px 16px' }}>Data</th>
                  <th style={{ padding: '14px 16px' }}>Status</th>
                  <th style={{ padding: '14px 16px' }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: 'var(--ha-text-secondary)' }}>
                      Nenhuma denúncia registrada para este filtro.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((rep) => (
                    <tr key={rep.id} className="ha-list-row" style={{ borderBottom: '1px solid var(--ha-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <span className="ha-badge ha-badge-sub-none">{TARGET_LABEL[rep.targetType]}</span>
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 600 }}>{rep.reporterName}</td>
                      <td style={{ padding: '14px 16px' }}>{rep.reason}</td>
                      <td style={{ padding: '14px 16px', fontSize: '0.85rem' }}>{formatDateBr(rep.createdAt)}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          className={
                            rep.status === 'RESOLVED'
                              ? 'ha-badge ha-badge-sub-active'
                              : rep.status === 'OPEN'
                                ? 'ha-badge ha-badge-sub-canceled'
                                : rep.status === 'IN_REVIEW'
                                  ? 'ha-badge ha-badge-sub-overdue'
                                  : 'ha-badge ha-badge-sub-inactive'
                          }
                        >
                          {REPORT_STATUS_LABEL[rep.status]}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReport(rep);
                            setResolutionNotes(rep.resolutionNotes || '');
                          }}
                          style={{
                            border: 'none',
                            background: 'none',
                            color: 'var(--ha-forest-600)',
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          {rep.status === 'RESOLVED' || rep.status === 'DISMISSED' ? 'Ver detalhes' : 'Analisar'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ================================================================
          MODAL: GERENCIAR ASSINATURA E LOCALIZAÇÃO
          ================================================================ */}
      {editingSub && subForm && (
        <div
          className="ha-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Gerenciar assinatura"
          onClick={() => !savingSub && setEditingSub(null)}
        >
          <div className="ha-modal-card ha-admin-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 18 }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', fontWeight: 800 }}>
                  Gerenciar assinatura — {editingSub.name}
                </h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ha-text-secondary)' }}>
                  {editingSub.email || editingSub.phone} • {ROLE_LABEL[editingSub.role]}
                  {editingSub.specialty ? ` • ${editingSub.specialty}` : ''}
                </p>
              </div>
              <span className={SUB_STATUS_BADGE[subForm.status]}>{SUB_STATUS_LABEL[subForm.status]}</span>
            </div>

            <form onSubmit={handleSaveSubscription}>
              <div className="ha-admin-form-grid">
                <div className="ha-field">
                  <label className="ha-label">Status da assinatura</label>
                  <select
                    className="ha-select"
                    value={subForm.status}
                    onChange={(e) => setSubForm({ ...subForm, status: e.target.value as SubscriptionStatus })}
                  >
                    {(Object.keys(SUB_STATUS_LABEL) as SubscriptionStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {SUB_STATUS_LABEL[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ha-field">
                  <label className="ha-label">Plano base</label>
                  <select
                    className="ha-select"
                    value={PLAN_PRESETS.some((p) => p.code === subForm.planCode) ? subForm.planCode : 'CUSTOM'}
                    onChange={(e) => handleSubPlanPresetChange(e.target.value)}
                  >
                    {PLAN_PRESETS.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} {p.price > 0 ? `(${formatCurrency(p.price)}/mês)` : ''}
                      </option>
                    ))}
                    <option value="CUSTOM">Plano personalizado</option>
                  </select>
                </div>

                {subForm.status !== 'NONE' && (
                  <>
                    <div className="ha-field">
                      <label className="ha-label">Nome exibido do plano</label>
                      <input
                        className="ha-input"
                        value={subForm.planName}
                        onChange={(e) => setSubForm({ ...subForm, planName: e.target.value })}
                        required
                      />
                    </div>

                    <div className="ha-field">
                      <label className="ha-label">Valor mensal (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="ha-input"
                        value={subForm.monthlyPrice}
                        onChange={(e) => setSubForm({ ...subForm, monthlyPrice: e.target.value })}
                        required
                      />
                    </div>

                    <div className="ha-field">
                      <label className="ha-label">Ciclo de cobrança</label>
                      <select
                        className="ha-select"
                        value={subForm.billingCycle}
                        onChange={(e) => setSubForm({ ...subForm, billingCycle: e.target.value as BillingCycle })}
                      >
                        {(Object.keys(CYCLE_LABEL) as BillingCycle[]).map((cy) => (
                          <option key={cy} value={cy}>
                            {CYCLE_LABEL[cy]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="ha-field">
                      <label className="ha-label">Forma de pagamento</label>
                      <select
                        className="ha-select"
                        value={subForm.paymentMethod}
                        onChange={(e) => setSubForm({ ...subForm, paymentMethod: e.target.value as PaymentMethod })}
                      >
                        {(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((pm) => (
                          <option key={pm} value={pm}>
                            {PAYMENT_LABEL[pm]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="ha-field">
                      <label className="ha-label">Início da assinatura</label>
                      <input
                        type="date"
                        className="ha-input"
                        value={subForm.startedAt}
                        onChange={(e) => setSubForm({ ...subForm, startedAt: e.target.value })}
                      />
                    </div>

                    <div className="ha-field">
                      <label className="ha-label">Próxima cobrança</label>
                      <input
                        type="date"
                        className="ha-input"
                        value={subForm.nextBillingAt}
                        onChange={(e) => setSubForm({ ...subForm, nextBillingAt: e.target.value })}
                      />
                    </div>

                    <div className="ha-field">
                      <label className="ha-label">Último pagamento</label>
                      <input
                        type="date"
                        className="ha-input"
                        value={subForm.lastPaymentAt}
                        onChange={(e) => setSubForm({ ...subForm, lastPaymentAt: e.target.value })}
                      />
                    </div>

                    <div className="ha-field">
                      <label className="ha-label">Local de cobrança</label>
                      <input
                        className="ha-input"
                        placeholder="Ex.: Aldeia dos Camarás • Camaragibe, PE"
                        value={subForm.billingLocation}
                        onChange={(e) => setSubForm({ ...subForm, billingLocation: e.target.value })}
                      />
                    </div>
                  </>
                )}
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--ha-border)',
                  marginTop: 8,
                  paddingTop: 16,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, fontWeight: 700, fontSize: '0.9rem' }}>
                  <Building2 size={16} color="var(--ha-forest-700)" />
                  Localização do perfil
                </div>
                <div className="ha-admin-form-grid">
                  <div className="ha-field">
                    <label className="ha-label">Cidade</label>
                    <input
                      className="ha-input"
                      placeholder="Camaragibe, PE"
                      value={subForm.providerCity}
                      onChange={(e) => setSubForm({ ...subForm, providerCity: e.target.value })}
                    />
                  </div>
                  <div className="ha-field">
                    <label className="ha-label">Região / Bairro</label>
                    <input
                      className="ha-input"
                      placeholder="Aldeia dos Camarás"
                      value={subForm.providerRegion}
                      onChange={(e) => setSubForm({ ...subForm, providerRegion: e.target.value })}
                    />
                  </div>
                </div>
                <div className="ha-field">
                  <label className="ha-label">Área de atendimento</label>
                  <input
                    className="ha-input"
                    placeholder="Ex.: Km 0 ao Km 16 da Estrada de Aldeia, Camaragibe e Paulista"
                    value={subForm.providerServiceArea}
                    onChange={(e) => setSubForm({ ...subForm, providerServiceArea: e.target.value })}
                  />
                </div>
              </div>

              <div className="ha-field">
                <label className="ha-label">Observações internas</label>
                <textarea
                  className="ha-textarea"
                  rows={3}
                  placeholder="Comprovante PIX, acordo de desconto, histórico de contato..."
                  value={subForm.notes}
                  onChange={(e) => setSubForm({ ...subForm, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  disabled={savingSub}
                  onClick={() => setEditingSub(null)}
                  className="ha-btn ha-btn-sand ha-btn-sm"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={savingSub} className="ha-btn ha-btn-primary ha-btn-sm">
                  {savingSub ? 'Salvando...' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL: CRIAR NOVA CONTA
          ================================================================ */}
      {showCreateUserModal && (
        <div
          className="ha-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Criar nova conta"
          onClick={() => !creatingAccount && setShowCreateUserModal(false)}
        >
          <div className="ha-modal-card ha-admin-modal-wide" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 800 }}>Criar nova conta</h2>
            <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: 'var(--ha-text-secondary)' }}>
              Cadastre um prestador, cliente ou membro da Equipe Help com assinatura opcional.
            </p>

            <form onSubmit={handleCreateAccount}>
              <div className="ha-admin-form-grid">
                <div className="ha-field">
                  <label className="ha-label">Nome completo *</label>
                  <input
                    className="ha-input"
                    required
                    minLength={2}
                    placeholder="Nome do usuário"
                    value={newAccountForm.name}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, name: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">E-mail *</label>
                  <input
                    type="email"
                    className="ha-input"
                    required
                    placeholder="contato@exemplo.com"
                    value={newAccountForm.email}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, email: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Telefone / WhatsApp</label>
                  <input
                    className="ha-input"
                    placeholder="(81) 99999-9999"
                    value={newAccountForm.phone}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, phone: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Senha inicial * (mín. 6)</label>
                  <input
                    type="password"
                    className="ha-input"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={newAccountForm.password}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, password: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Papel da conta *</label>
                  <select
                    className="ha-select"
                    value={newAccountForm.role}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, role: e.target.value as UserRole })}
                  >
                    <option value="PROVIDER">Prestador de serviços</option>
                    <option value="CLIENT">Cliente</option>
                    <option value="ADMIN">Administrador (Equipe Help)</option>
                  </select>
                </div>
                <div className="ha-field">
                  <label className="ha-label">Especialidade (se prestador)</label>
                  <input
                    className="ha-input"
                    placeholder="Ex.: Eletricista residencial"
                    value={newAccountForm.specialty}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, specialty: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Cidade</label>
                  <input
                    className="ha-input"
                    value={newAccountForm.city}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, city: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Região / Bairro</label>
                  <input
                    className="ha-input"
                    value={newAccountForm.region}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, region: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--ha-border)', marginTop: 8, paddingTop: 16 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 12 }}>
                  Assinatura inicial (opcional)
                </div>
                <div className="ha-admin-form-grid">
                  <div className="ha-field">
                    <label className="ha-label">Status inicial</label>
                    <select
                      className="ha-select"
                      value={newAccountForm.subscriptionStatus}
                      onChange={(e) =>
                        setNewAccountForm({
                          ...newAccountForm,
                          subscriptionStatus: e.target.value as SubscriptionStatus,
                        })
                      }
                    >
                      {(Object.keys(SUB_STATUS_LABEL) as SubscriptionStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {SUB_STATUS_LABEL[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {newAccountForm.subscriptionStatus !== 'NONE' && (
                    <>
                      <div className="ha-field">
                        <label className="ha-label">Plano</label>
                        <select
                          className="ha-select"
                          value={newAccountForm.planCode}
                          onChange={(e) => handleNewAccountPlanChange(e.target.value)}
                        >
                          {PLAN_PRESETS.filter((p) => p.code !== 'NONE').map((p) => (
                            <option key={p.code} value={p.code}>
                              {p.name} ({formatCurrency(p.price)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="ha-field">
                        <label className="ha-label">Valor mensal (R$)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="ha-input"
                          value={newAccountForm.monthlyPrice}
                          onChange={(e) => setNewAccountForm({ ...newAccountForm, monthlyPrice: e.target.value })}
                        />
                      </div>
                      <div className="ha-field">
                        <label className="ha-label">Forma de pagamento</label>
                        <select
                          className="ha-select"
                          value={newAccountForm.paymentMethod}
                          onChange={(e) =>
                            setNewAccountForm({
                              ...newAccountForm,
                              paymentMethod: e.target.value as PaymentMethod,
                            })
                          }
                        >
                          {(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((pm) => (
                            <option key={pm} value={pm}>
                              {PAYMENT_LABEL[pm]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  disabled={creatingAccount}
                  onClick={() => setShowCreateUserModal(false)}
                  className="ha-btn ha-btn-sand ha-btn-sm"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={creatingAccount} className="ha-btn ha-btn-primary ha-btn-sm">
                  {creatingAccount ? 'Criando...' : 'Criar conta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL: EDITAR CONTA (PODER TOTAL ADMIN)
          ================================================================ */}
      {editingAccount && editAccountForm && (
        <div
          className="ha-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Editar conta"
          onClick={() => !savingAccount && setEditingAccount(null)}
        >
          <div className="ha-modal-card ha-admin-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', fontWeight: 800 }}>
                  Editar conta — {editingAccount.name}
                </h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ha-text-secondary)' }}>
                  Altere dados cadastrais, papel, status, publicação do perfil ou redefina a senha.
                </p>
              </div>
              {editingAccount.masterAdmin && (
                <span className="ha-badge ha-badge-sub-active">Admin Principal</span>
              )}
            </div>

            <form onSubmit={handleSaveAccount}>
              <div className="ha-admin-form-grid">
                <div className="ha-field">
                  <label className="ha-label">Nome completo *</label>
                  <input
                    className="ha-input"
                    required
                    minLength={2}
                    value={editAccountForm.name}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, name: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">E-mail</label>
                  <input
                    type="email"
                    className="ha-input"
                    disabled={Boolean(editingAccount.masterAdmin)}
                    value={editAccountForm.email}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, email: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Telefone / WhatsApp</label>
                  <input
                    className="ha-input"
                    placeholder="(81) 99999-9999"
                    value={editAccountForm.phone}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, phone: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Nova senha (opcional — mín. 6)</label>
                  <input
                    type="password"
                    className="ha-input"
                    minLength={6}
                    placeholder="Deixe vazio para manter a atual"
                    value={editAccountForm.newPassword}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, newPassword: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Papel</label>
                  <select
                    className="ha-select"
                    disabled={Boolean(editingAccount.masterAdmin) || currentUser?.id === editingAccount.userId}
                    value={editAccountForm.role}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, role: e.target.value as UserRole })}
                  >
                    <option value="CLIENT">Cliente</option>
                    <option value="PROVIDER">Prestador</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div className="ha-field">
                  <label className="ha-label">Status da conta</label>
                  <select
                    className="ha-select"
                    disabled={Boolean(editingAccount.masterAdmin) || currentUser?.id === editingAccount.userId}
                    value={editAccountForm.accountStatus}
                    onChange={(e) =>
                      setEditAccountForm({
                        ...editAccountForm,
                        accountStatus: e.target.value as 'ACTIVE' | 'SUSPENDED' | 'DELETED',
                      })
                    }
                  >
                    <option value="ACTIVE">Ativa</option>
                    <option value="SUSPENDED">Suspensa</option>
                  </select>
                </div>
                <div className="ha-field">
                  <label className="ha-label">Cidade</label>
                  <input
                    className="ha-input"
                    value={editAccountForm.city}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, city: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Região / Bairro</label>
                  <input
                    className="ha-input"
                    value={editAccountForm.region}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, region: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Especialidade</label>
                  <input
                    className="ha-input"
                    placeholder="Ex.: Eletricista residencial"
                    value={editAccountForm.specialty}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, specialty: e.target.value })}
                  />
                </div>
                <div className="ha-field">
                  <label className="ha-label">Área de atendimento</label>
                  <input
                    className="ha-input"
                    placeholder="Ex.: Estrada de Aldeia, Camaragibe"
                    value={editAccountForm.serviceArea}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, serviceArea: e.target.value })}
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  marginTop: 6,
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={editAccountForm.published}
                  onChange={(e) => setEditAccountForm({ ...editAccountForm, published: e.target.checked })}
                />
                Perfil publicado e visível na busca pública
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  disabled={savingAccount}
                  onClick={() => setEditingAccount(null)}
                  className="ha-btn ha-btn-sand ha-btn-sm"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={savingAccount} className="ha-btn ha-btn-primary ha-btn-sm">
                  {savingAccount ? 'Salvando...' : 'Salvar conta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL: ANALISAR DENÚNCIA
          ================================================================ */}
      {selectedReport && (
        <div
          className="ha-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Analisar denúncia"
          onClick={() => !savingReport && setSelectedReport(null)}
        >
          <div className="ha-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span className="ha-badge ha-badge-paused">{TARGET_LABEL[selectedReport.targetType]}</span>
              <span style={{ fontSize: '0.84rem', color: 'var(--ha-text-muted)' }}>
                {formatDateTimeBr(selectedReport.createdAt)}
              </span>
            </div>
            <h2 style={{ margin: '0 0 6px' }}>{selectedReport.reason}</h2>
            <p style={{ margin: '0 0 12px', color: 'var(--ha-text-secondary)', fontSize: '0.9rem' }}>
              Denunciante: <strong>{selectedReport.reporterName}</strong>
            </p>
            {selectedReport.details && (
              <div className="ha-callout" style={{ marginBottom: 18 }}>
                {selectedReport.details}
              </div>
            )}
            <div className="ha-field">
              <label className="ha-label">Notas da moderação</label>
              <textarea
                className="ha-textarea"
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={savingReport}
                onClick={() => void handleUpdateReport('IN_REVIEW')}
                className="ha-btn ha-btn-sand ha-btn-sm"
              >
                Em análise
              </button>
              <button
                type="button"
                disabled={savingReport}
                onClick={() => void handleUpdateReport('RESOLVED')}
                className="ha-btn ha-btn-primary ha-btn-sm"
              >
                Resolver
              </button>
              <button
                type="button"
                disabled={savingReport}
                onClick={() => void handleUpdateReport('DISMISSED')}
                className="ha-btn ha-btn-sand ha-btn-sm"
              >
                Arquivar
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
