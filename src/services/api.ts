import {
  User,
  Unit,
  MonthlyDue,
  Payment,
  CashTransaction,
  Expense,
  Income,
  RequestItem,
  RequestOffer,
  RequestComment,
  Poll,
  Announcement,
  NotificationItem,
  DocumentItem,
  SavingsGoal,
  Settings,
  DashboardStats,
  ResidentDashboardData,
  Suggestion,
  RuleDocument
} from '../types';

const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('apartman_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('apartman_token', token);
}

export function removeAuthToken() {
  localStorage.removeItem('apartman_token');
}

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'İşlem sırasında bir hata oluştu.');
  }

  return data;
}

export const api = {
  request,

  login: (usernameOrPhone: string, password: string) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usernameOrPhone, password })
    }),

  getMe: () => request<{ user: User; units: Unit[] }>('/auth/me'),

  seedSampleData: () => request('/auth/seed-sample-data', { method: 'POST' }),

  seedData: () => request('/auth/seed-sample-data', { method: 'POST' }),

  runSetupWizard: (data: any) =>
    request('/auth/wizard', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  uploadFile: async (file: File): Promise<{ file_url: string; file_name: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/upload', {
      method: 'POST',
      body: formData
    });
  },

  getOverview: () => request<DashboardStats | ResidentDashboardData>('/overview'),

  getUnits: () => request<Unit[]>('/units'),

  createUnit: (data: Partial<Unit>) =>
    request('/units', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateUnit: (id: string, data: Partial<Unit>) =>
    request(`/units/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),

  getUnitDetail: (id: string) => request<{ unit: Unit; dues: MonthlyDue[]; payments: Payment[]; requests: RequestItem[]; votes: any[] }>(`/units/${id}/detail`),

  getDues: (month_year?: string, status?: string) => {
    const params = new URLSearchParams();
    if (month_year) params.append('month_year', month_year);
    if (status) params.append('status', status);
    return request<MonthlyDue[]>(`/dues?${params.toString()}`);
  },

  generateDues: (month_year: string, amount: number, due_date: string) =>
    request('/dues/generate', {
      method: 'POST',
      body: JSON.stringify({ month_year, amount, due_date })
    }),

  recordPayment: (data: { due_id: string; unit_id?: string; amount: number; payment_type: string; payment_date?: string; note?: string; receipt_url: string }) =>
    request('/dues/payment', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  approveReceipt: (payment_id: string) =>
    request('/dues/approve-receipt', {
      method: 'POST',
      body: JSON.stringify({ payment_id })
    }),

  rejectReceipt: (payment_id: string, reason: string) =>
    request('/dues/reject-receipt', {
      method: 'POST',
      body: JSON.stringify({ payment_id, reason })
    }),

  getCashVault: () =>
    request<{
      current_balance: number;
      total_income: number;
      total_expense: number;
      pending_receipts_total: number;
      upcoming_expenses_total: number;
      estimated_month_end_balance: number;
      transactions: CashTransaction[];
    }>('/cash'),

  getIncomes: () => request<Income[]>('/incomes'),

  getExpenses: () => request<Expense[]>('/expenses'),

  addExpense: (data: Partial<Expense>) =>
    request('/expenses', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  createExpense: (data: Partial<Expense>) =>
    request('/expenses', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getRequests: () => request<RequestItem[]>('/requests'),

  createRequest: (data: Partial<RequestItem>) =>
    request('/requests', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getRequestDetail: (id: string) =>
    request<{ request: RequestItem; offers: RequestOffer[]; comments: RequestComment[] }>(`/requests/${id}`),

  addOffer: (requestId: string, data: Partial<RequestOffer>) =>
    request(`/requests/${requestId}/offers`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  addRequestOffer: (requestId: string, data: Partial<RequestOffer>) =>
    request(`/requests/${requestId}/offers`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  addComment: (requestId: string, comment: string) =>
    request(`/requests/${requestId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ comment })
    }),

  addRequestComment: (requestId: string, comment: string) =>
    request(`/requests/${requestId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ comment })
    }),

  updateRequestStatus: (requestId: string, status: string) =>
    request(`/requests/${requestId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    }),

  getPolls: () => request<Poll[]>('/polls'),

  createPoll: (data: Partial<Poll>) =>
    request('/polls', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  castVote: (pollId: string, unit_id: string, choice: string) =>
    request(`/polls/${pollId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ unit_id, choice })
    }),

  closePoll: (pollId: string, decision: string) =>
    request(`/polls/${pollId}/close`, {
      method: 'PUT',
      body: JSON.stringify({ decision })
    }),

  getSavings: () =>
    request<{
      monthly_due_per_unit: number;
      total_units: number;
      total_monthly_dues_income: number;
      monthly_recurring_expenses: number;
      net_monthly_surplus: number;
      goals: (SavingsGoal & { months_needed_current: number; months_needed_plus100: number; months_saved_with_100tl: number })[];
    }>('/savings'),

  createSavingsGoal: (data: Partial<SavingsGoal>) =>
    request('/savings', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getAnnouncements: () => request<Announcement[]>('/announcements'),

  createAnnouncement: (data: Partial<Announcement>) =>
    request('/announcements', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getNotifications: () => request<NotificationItem[]>('/notifications'),

  markNotificationsRead: () => request('/notifications/mark-read', { method: 'PUT' }),

  getDocuments: (document_type?: string) => {
    const url = document_type ? `/documents?document_type=${document_type}` : '/documents';
    return request<DocumentItem[]>(url);
  },

  createDocument: (data: Partial<DocumentItem>) =>
    request('/documents', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getReportsDues: () => request<MonthlyDue[]>('/reports/dues'),

  getReportsCashFlow: () => request<CashTransaction[]>('/reports/cash-flow'),

  getSettings: () => request<Settings>('/settings'),

  updateSettings: (data: Partial<Settings>) =>
    request('/settings', {
      method: 'PUT',
      body: JSON.stringify(data)
    }),

  getSuggestions: () => request<Suggestion[]>('/suggestions'),

  createSuggestion: (data: { title: string; content: string; category?: string }) =>
    request('/suggestions', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  voteSuggestion: (id: string, vote_type: 'support' | 'reject') =>
    request(`/suggestions/${id}/vote`, {
      method: 'POST',
      body: JSON.stringify({ vote_type })
    }),

  getRuleDocument: () => request<RuleDocument>('/rules'),

  agreeRuleDocument: () => request('/rules/agree', { method: 'POST' }),

  getPendingApprovals: () => request<any>('/pending-approvals'),

  getUsers: () => request<User[]>('/users'),

  delegateAuthority: (target_user_id: string) =>
    request('/auth/delegate-authority', {
      method: 'POST',
      body: JSON.stringify({ target_user_id })
    })
};
