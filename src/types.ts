export type UserRole = 'admin' | 'resident';

export interface User {
  id: string;
  username: string;
  phone: string;
  email: string;
  full_name: string;
  role: UserRole;
  active: boolean;
  created_at?: string;
  unit_ids?: string[];
}

export interface Unit {
  id: string;
  unit_number: number;
  floor: number;
  resident_type: 'owner' | 'tenant' | 'empty';
  owner_name: string;
  owner_phone: string;
  tenant_name?: string;
  tenant_phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
  resident_count: number;
  custom_due?: number | null;
  active: boolean;
  notes?: string;
  total_debt?: number;
  total_paid?: number;
  current_due_status?: 'paid' | 'pending' | 'overdue' | 'unpaid' | 'partially_paid';
}

export interface MonthlyDue {
  id: string;
  month_year: string; // e.g. "2026-09"
  unit_id: string;
  amount: number;
  due_date: string;
  status: 'paid' | 'pending' | 'overdue' | 'unpaid' | 'partially_paid';
  paid_amount: number;
  remaining_amount: number;
  created_at: string;
  unit_number?: number;
  owner_name?: string;
  tenant_name?: string;
}

export interface Payment {
  id: string;
  due_id: string;
  unit_id: string;
  user_id: string;
  amount: number;
  payment_type: 'nakit' | 'banka_transferi' | 'kart' | 'elden';
  payment_date: string;
  note?: string;
  receipt_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  processed_by?: string;
  created_at: string;
  unit_number?: number;
  user_name?: string;
}

export interface CashTransaction {
  id: string;
  transaction_type: 'income' | 'expense';
  category: string;
  title: string;
  description?: string;
  amount: number;
  transaction_date: string;
  receipt_url?: string;
  added_by_user_id: string;
  added_by_name?: string;
  status: 'active' | 'cancelled';
  cancellation_reason?: string;
  balance_after: number;
  created_at: string;
}

export interface Income {
  id: string;
  category: 'Aidat' | 'Gecikme bedeli' | 'Ek ödeme' | 'Bağış' | 'Diğer';
  title: string;
  description?: string;
  amount: number;
  payment_method: string;
  transaction_date: string;
  receipt_url?: string;
  unit_id?: string;
  created_at: string;
}

export interface Expense {
  id: string;
  category: string; // e.g., 'Elektrik faturası', 'Su faturası', 'Kapıcı / görevli ödemesi', 'Temizlik malzemesi', 'Asansör bakım', 'Güvenlik', 'Tamirat', 'Boya / tadilat', 'Ortak alan gideri', 'Sigorta', 'Diğer'
  title: string;
  description?: string;
  amount: number;
  payment_method: string;
  vendor?: string;
  transaction_date: string;
  receipt_url?: string;
  is_recurring?: boolean;
  status: 'active' | 'cancelled';
  created_at: string;
}

export interface RequestItem {
  id: string;
  unit_id: string;
  user_id: string;
  user_name?: string;
  unit_number?: number;
  title: string;
  description: string;
  category: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'open' | 'offers_collecting' | 'polling' | 'approved' | 'rejected' | 'completed';
  estimated_cost?: number;
  attachment_url?: string;
  created_at: string;
  offers_count?: number;
  poll_id?: string;
}

export interface RequestOffer {
  id: string;
  request_id: string;
  unit_id: string;
  unit_number?: number;
  user_name?: string;
  company_name: string;
  offer_amount: number;
  document_url?: string;
  note?: string;
  created_at: string;
}

export interface RequestComment {
  id: string;
  request_id: string;
  user_id: string;
  user_name: string;
  comment: string;
  created_at: string;
}

export interface PollOption {
  id: string;
  poll_id: string;
  option_text: string;
  votes_count?: number;
}

export interface Poll {
  id: string;
  request_id?: string;
  title: string;
  description: string;
  estimated_total_cost?: number;
  per_unit_cost?: number;
  end_date: string;
  status: 'active' | 'closed' | 'applied' | 'postponed' | 'rejected';
  decision_note?: string;
  created_at: string;
  options: PollOption[];
  total_votes?: number;
  user_voted_option_id?: string;
  user_unit_id?: string;
  voted_units?: { unit_number: number; option_text: string; voted_at: string }[];
  unvoted_units?: { id: string; unit_number: number }[];
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'low' | 'normal' | 'urgent';
  target_audience: 'all' | 'selected_units';
  target_units?: string[]; // Array of unit ids
  attachment_url?: string;
  publish_date: string;
  end_date?: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id?: string; // If undefined, for all
  unit_id?: string;
  title: string;
  message: string;
  type: 'due_reminder' | 'overdue' | 'receipt_approved' | 'receipt_rejected' | 'expense' | 'offer' | 'poll' | 'announcement' | 'request';
  is_read: boolean;
  created_at: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  document_type: 'dekont' | 'fatura' | 'fis' | 'teklif' | 'karar' | 'diger';
  month_year?: string;
  unit_id?: string;
  unit_number?: number;
  file_path: string;
  file_name: string;
  is_public: boolean;
  uploaded_by_name?: string;
  created_at: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  description?: string;
  target_amount: number;
  priority: 'high' | 'medium' | 'low';
  target_date?: string;
  offer_amount?: number;
  created_at: string;
}

export interface RecurringExpense {
  id: string;
  title: string;
  category: string;
  expected_amount: number;
  due_day_of_month: number;
  is_active: boolean;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_name?: string;
  action: string;
  target_type: string;
  target_id?: string;
  details?: string;
  created_at: string;
}

export interface Settings {
  building_name: string;
  address: string;
  total_units: number;
  initial_balance: number;
  monthly_due: number;
  due_day: number;
  late_fee_percent: number;
  bank_name: string;
  iban: string;
  account_holder: string;
  logo_url?: string;
  voting_rule: 'one_per_unit' | 'one_per_person';
  doc_permissions: 'all_public_except_personal' | 'strict';
  theme: 'light' | 'dark' | 'system';
  initialized: boolean;
}

export interface DashboardStats {
  total_units: number;
  occupied_units: number;
  empty_units: number;
  current_month_due_accrual: number;
  collected_dues_total: number;
  pending_dues_total: number;
  overdue_units_count: number;
  overdue_dues_total: number;
  current_cash_balance: number;
  monthly_expense_total: number;
  upcoming_payments_total: number;
  pending_receipts_count: number;
  open_requests_count: number;
  ongoing_polls_count: number;
  recent_cash_transactions: CashTransaction[];
  recent_announcements: Announcement[];
  dues_collection_rate: number;
  last_6_months_financials: { month: string; income: number; expense: number }[];
  unit_payment_statuses: { unit_number: number; status: string; amount: number; due_date: string; owner_tenant?: string }[];
}

export interface Suggestion {
  id: string;
  user_id: string;
  user_name: string;
  unit_number?: number;
  title: string;
  content: string;
  category?: string;
  support_count: number;
  reject_count: number;
  total_votes: number;
  support_percent: number;
  reject_percent: number;
  user_vote?: 'support' | 'reject';
  status: 'active' | 'considered' | 'rejected' | 'approved';
  created_at: string;
}

export interface RuleItem {
  id: string;
  title: string;
  content: string;
}

export interface RuleAgreement {
  unit_id: string;
  unit_number: number;
  user_name: string;
  agreed_at: string;
}

export interface RuleDocument {
  id: string;
  title: string;
  building_name: string;
  description: string;
  items: RuleItem[];
  agreed_units_count: number;
  total_units_count: number;
  agreed_percent: number;
  user_agreed: boolean;
  agreed_list: RuleAgreement[];
  unagreed_list: { id: string; unit_number: number; resident_name: string }[];
}

export interface ResidentDashboardData {
  unit: Unit;
  current_due?: MonthlyDue;
  pending_receipt?: Payment;
  payment_history: MonthlyDue[];
  current_cash_balance: number;
  recent_announcements: Announcement[];
  open_polls: Poll[];
  active_requests: RequestItem[];
}
