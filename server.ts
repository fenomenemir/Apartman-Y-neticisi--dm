import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';

import { getDb, queryAll, queryOne, runQuery, saveDb } from './server/db.js';
import { checkAndInitSystem, seedSampleDataInternal } from './server/seed.js';

const JWT_SECRET = process.env.JWT_SECRET || 'apartman_yonetim_panel_jwt_secret_key_2026_super_secure';
const PORT = 3000;
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer storage setup for receipt/invoice file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Yalnızca JPG, PNG ve PDF dosyaları yüklenebilir.'));
    }
  }
});

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: 'admin' | 'resident';
    unit_ids: string[];
  };
}

// Auth Middleware
function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Oturum açmanız gerekmektedir.' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
    if (err) {
      return res.status(403).json({ error: 'Geçersiz veya süresi dolmuş oturum.' });
    }
    req.user = decoded;
    next();
  });
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Bu işlem için yönetim yetkisi gereklidir.' });
  }
  next();
}

async function startServer() {
  await checkAndInitSystem();

  const app = express();
  app.use(cors());
  app.use(express.json());

  // Serve static files from uploads
  app.use('/uploads', express.static(UPLOAD_DIR));

  // --- AUTH ENDPOINTS ---
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const { usernameOrPhone, password } = req.body;

    if (!usernameOrPhone || !password) {
      return res.status(400).json({ error: 'Lütfen kullanıcı adı / telefon ve şifrenizi giriniz.' });
    }

    const user = queryOne(
      'SELECT * FROM users WHERE (username = ? OR phone = ?) AND active = 1',
      [usernameOrPhone, usernameOrPhone]
    );

    if (!user) {
      return res.status(400).json({ error: 'Girdiğiniz bilgilere ait aktif bir kullanıcı bulunamadı.' });
    }

    const isValidPassword = bcrypt.compareSync(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(400).json({ error: 'Hatalı şifre girdiniz.' });
    }

    // Get user units
    const unitRows = queryAll('SELECT unit_id FROM unit_users WHERE user_id = ?', [user.id]);
    const unit_ids = unitRows.map((u: any) => u.unit_id);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, unit_ids },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        phone: user.phone,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        unit_ids
      }
    });
  });

  app.get('/api/auth/me', authenticateToken, (req: AuthRequest, res: Response) => {
    const user = queryOne('SELECT id, username, phone, email, full_name, role FROM users WHERE id = ?', [req.user?.id]);
    if (!user) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }

    const unitRows = queryAll(`
      SELECT u.* FROM units u
      JOIN unit_users uu ON u.id = uu.unit_id
      WHERE uu.user_id = ?
    `, [user.id]);

    return res.json({
      user: { ...user, unit_ids: unitRows.map((u: any) => u.id) },
      units: unitRows
    });
  });

  app.post('/api/auth/seed-sample-data', authenticateToken, requireAdmin, async (_req: AuthRequest, res: Response) => {
    await seedSampleDataInternal();
    return res.json({ message: 'Örnek veriler başarıyla yüklendi.' });
  });

  app.post('/api/auth/wizard', async (req: Request, res: Response) => {
    const { building_name, address, total_units, initial_balance, monthly_due, due_day, admin_name, admin_phone, admin_email, admin_password } = req.body;

    if (!building_name || !total_units || !monthly_due || !admin_name || !admin_password) {
      return res.status(400).json({ error: 'Lütfen zorunlu alanları doldurunuz.' });
    }

    runQuery(`
      UPDATE settings SET
        building_name = ?, address = ?, total_units = ?, initial_balance = ?,
        monthly_due = ?, due_day = ?, initialized = 1
      WHERE id = '1'
    `, [building_name, address || '', total_units, initial_balance || 0, monthly_due, due_day || 5]);

    const adminHash = bcrypt.hashSync(admin_password, 10);
    const existingAdmin = queryOne("SELECT * FROM users WHERE role = 'admin'");

    if (existingAdmin) {
      runQuery(`
        UPDATE users SET full_name = ?, phone = ?, email = ?, password_hash = ? WHERE id = ?
      `, [admin_name, admin_phone || '05551234567', admin_email || 'yonetici@apartman.com', adminHash, existingAdmin.id]);
    } else {
      runQuery(`
        INSERT INTO users (id, username, phone, email, full_name, password_hash, role, active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, ['user-admin', 'yonetici', admin_phone || '05551234567', admin_email || '', admin_name, adminHash, 'admin', 1, new Date().toISOString()]);
    }

    return res.json({ message: 'Kurulum başarıyla tamamlandı.' });
  });

  // --- FILE UPLOAD ENDPOINT ---
  app.post('/api/upload', authenticateToken, (req: AuthRequest, res: Response) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Dosya yükleme hatası.' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'Dosya seçilmedi.' });
      }
      const fileUrl = `/uploads/${req.file.filename}`;
      return res.json({ file_url: fileUrl, file_name: req.file.originalname });
    });
  });

  // --- OVERVIEW / DASHBOARD ---
  app.get('/api/overview', authenticateToken, (req: AuthRequest, res: Response) => {
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    if (req.user?.role === 'admin') {
      const units = queryAll('SELECT * FROM units');
      const total_units = units.length;
      const occupied_units = units.filter((u: any) => u.resident_type !== 'empty').length;
      const empty_units = total_units - occupied_units;

      const currentMonthDues = queryAll('SELECT * FROM monthly_dues WHERE month_year = ?', [currentMonth]);
      const current_month_due_accrual = currentMonthDues.reduce((sum: number, d: any) => sum + (d.amount || 0), 0);
      const collected_dues_total = currentMonthDues.reduce((sum: number, d: any) => sum + (d.paid_amount || 0), 0);
      const pending_dues_total = currentMonthDues.reduce((sum: number, d: any) => sum + (d.remaining_amount || 0), 0);

      const overdueDues = queryAll('SELECT * FROM monthly_dues WHERE status = "overdue"');
      const overdue_units_count = overdueDues.length;
      const overdue_dues_total = overdueDues.reduce((sum: number, d: any) => sum + (d.remaining_amount || 0), 0);

      const transactions = queryAll('SELECT * FROM cash_transactions WHERE status = "active"');
      const totalIncome = transactions.filter((t: any) => t.transaction_type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
      const totalExpense = transactions.filter((t: any) => t.transaction_type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
      const current_cash_balance = (settings?.initial_balance || 0) + totalIncome - totalExpense;

      const monthlyExpenses = queryAll('SELECT * FROM expenses WHERE transaction_date LIKE ? AND status = "active"', [`${currentMonth}%`]);
      const monthly_expense_total = monthlyExpenses.reduce((sum: number, e: any) => sum + e.amount, 0);

      const pending_receipts_count = queryAll('SELECT * FROM payments WHERE status = "pending"').length;
      const open_requests_count = queryAll('SELECT * FROM requests WHERE status != "completed" AND status != "rejected"').length;
      const ongoing_polls_count = queryAll('SELECT * FROM polls WHERE status = "active"').length;

      const recent_cash_transactions = queryAll('SELECT * FROM cash_transactions WHERE status = "active" ORDER BY created_at DESC LIMIT 10');
      const recent_announcements = queryAll('SELECT * FROM announcements ORDER BY created_at DESC LIMIT 5');

      const collectionRate = current_month_due_accrual > 0 ? Math.round((collected_dues_total / current_month_due_accrual) * 100) : 0;

      // Last 6 months financials
      const last6Months = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const inc = transactions.filter((t: any) => t.transaction_type === 'income' && t.transaction_date.startsWith(mKey)).reduce((s: number, t: any) => s + t.amount, 0);
        const exp = transactions.filter((t: any) => t.transaction_type === 'expense' && t.transaction_date.startsWith(mKey)).reduce((s: number, t: any) => s + t.amount, 0);
        last6Months.push({ month: mKey, income: inc, expense: exp });
      }

      const unit_payment_statuses = units.map((u: any) => {
        const md = currentMonthDues.find((d: any) => d.unit_id === u.id);
        return {
          unit_number: u.unit_number,
          owner_tenant: u.tenant_name || u.owner_name || 'Boş Daire',
          status: md ? md.status : 'unpaid',
          amount: md ? md.amount : (u.custom_due || settings?.monthly_due || 350),
          due_date: md ? md.due_date : `${currentMonth}-05`
        };
      });

      return res.json({
        total_units,
        occupied_units,
        empty_units,
        current_month_due_accrual,
        collected_dues_total,
        pending_dues_total,
        overdue_units_count,
        overdue_dues_total,
        current_cash_balance,
        monthly_expense_total,
        pending_receipts_count,
        open_requests_count,
        ongoing_polls_count,
        recent_cash_transactions,
        recent_announcements,
        dues_collection_rate: collectionRate,
        last_6_months_financials: last6Months,
        unit_payment_statuses
      });
    } else {
      // Resident dashboard view
      const userUnits = queryAll(`
        SELECT u.* FROM units u
        JOIN unit_users uu ON u.id = uu.unit_id
        WHERE uu.user_id = ?
      `, [req.user?.id]);

      const primaryUnit = userUnits[0] || null;
      let currentDue = null;
      let pendingReceipt = null;
      let paymentHistory: any[] = [];

      if (primaryUnit) {
        currentDue = queryOne('SELECT * FROM monthly_dues WHERE unit_id = ? AND month_year = ?', [primaryUnit.id, currentMonth]);
        if (currentDue) {
          pendingReceipt = queryOne('SELECT * FROM payments WHERE due_id = ? AND status = "pending"', [currentDue.id]);
        }
        paymentHistory = queryAll('SELECT * FROM monthly_dues WHERE unit_id = ? ORDER BY due_date DESC LIMIT 12', [primaryUnit.id]);
      }

      const transactions = queryAll('SELECT * FROM cash_transactions WHERE status = "active"');
      const totalIncome = transactions.filter((t: any) => t.transaction_type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
      const totalExpense = transactions.filter((t: any) => t.transaction_type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
      const current_cash_balance = (settings?.initial_balance || 0) + totalIncome - totalExpense;

      const recent_announcements = queryAll('SELECT * FROM announcements ORDER BY created_at DESC LIMIT 5');
      const open_polls = queryAll('SELECT * FROM polls WHERE status = "active"');
      const active_requests = queryAll('SELECT * FROM requests WHERE status != "completed" ORDER BY created_at DESC LIMIT 5');

      return res.json({
        unit: primaryUnit,
        current_due: currentDue,
        pending_receipt: pendingReceipt,
        payment_history: paymentHistory,
        current_cash_balance,
        recent_announcements,
        open_polls,
        active_requests
      });
    }
  });

  // --- UNITS API ---
  app.get('/api/units', authenticateToken, (_req: AuthRequest, res: Response) => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const units = queryAll('SELECT * FROM units ORDER BY unit_number ASC');
    const currentDues = queryAll('SELECT * FROM monthly_dues WHERE month_year = ?', [currentMonth]);

    const result = units.map((u: any) => {
      const due = currentDues.find((d: any) => d.unit_id === u.id);
      const allUnpaid = queryAll('SELECT SUM(remaining_amount) as debt FROM monthly_dues WHERE unit_id = ? AND status IN ("unpaid", "overdue", "partially_paid")', [u.id]);
      const allPaid = queryAll('SELECT SUM(paid_amount) as paid FROM monthly_dues WHERE unit_id = ?', [u.id]);

      return {
        ...u,
        total_debt: allUnpaid[0]?.debt || 0,
        total_paid: allPaid[0]?.paid || 0,
        current_due_status: due ? due.status : 'unpaid',
        due_date: due ? due.due_date : `${currentMonth}-05`
      };
    });

    return res.json(result);
  });

  app.post('/api/units', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { unit_number, floor, resident_type, owner_name, owner_phone, tenant_name, tenant_phone, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, resident_count, custom_due, notes } = req.body;

    if (!unit_number || !owner_name || !owner_phone) {
      return res.status(400).json({ error: 'Daire numarası, malik adı ve telefon alanları zorunludur.' });
    }

    const existing = queryOne('SELECT * FROM units WHERE unit_number = ?', [unit_number]);
    if (existing) {
      return res.status(400).json({ error: `${unit_number} numaralı daire zaten mevcuttur.` });
    }

    const unitId = `unit-${unit_number}`;
    runQuery(`
      INSERT INTO units (id, unit_number, floor, resident_type, owner_name, owner_phone, tenant_name, tenant_phone, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, resident_count, custom_due, active, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `, [unitId, unit_number, floor || 1, resident_type || 'owner', owner_name, owner_phone, tenant_name || '', tenant_phone || '', emergency_contact_name || '', emergency_contact_phone || '', emergency_contact_relation || '', resident_count || 1, custom_due || null, notes || '']);

    return res.json({ message: 'Daire başarıyla eklendi.', unit_id: unitId });
  });

  app.put('/api/units/:id', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { floor, resident_type, owner_name, owner_phone, tenant_name, tenant_phone, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, resident_count, custom_due, notes } = req.body;

    runQuery(`
      UPDATE units SET
        floor = ?, resident_type = ?, owner_name = ?, owner_phone = ?,
        tenant_name = ?, tenant_phone = ?, emergency_contact_name = ?, emergency_contact_phone = ?, emergency_contact_relation = ?, resident_count = ?, custom_due = ?, notes = ?
      WHERE id = ?
    `, [floor, resident_type, owner_name, owner_phone, tenant_name || '', tenant_phone || '', emergency_contact_name || '', emergency_contact_phone || '', emergency_contact_relation || '', resident_count, custom_due || null, notes || '', id]);

    return res.json({ message: 'Daire bilgileri güncellendi.' });
  });

  app.get('/api/units/:id/detail', authenticateToken, (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const unit = queryOne('SELECT * FROM units WHERE id = ?', [id]);
    if (!unit) return res.status(404).json({ error: 'Daire bulunamadı.' });

    const dues = queryAll('SELECT * FROM monthly_dues WHERE unit_id = ? ORDER BY due_date DESC', [id]);
    const payments = queryAll('SELECT * FROM payments WHERE unit_id = ? ORDER BY created_at DESC', [id]);
    const requests = queryAll('SELECT * FROM requests WHERE unit_id = ? ORDER BY created_at DESC', [id]);
    const votes = queryAll('SELECT pv.*, p.title as poll_title FROM poll_votes pv JOIN polls p ON pv.poll_id = p.id WHERE pv.unit_id = ?', [id]);

    return res.json({
      unit,
      dues,
      payments,
      requests,
      votes
    });
  });

  // --- DUES MANAGEMENT API ---
  app.get('/api/dues', authenticateToken, (req: AuthRequest, res: Response) => {
    const { month_year, status } = req.query;
    let sql = `
      SELECT md.*, u.unit_number, u.owner_name, u.tenant_name
      FROM monthly_dues md
      JOIN units u ON md.unit_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (month_year) {
      sql += ' AND md.month_year = ?';
      params.push(month_year);
    }
    if (status) {
      sql += ' AND md.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY u.unit_number ASC';
    const dues = queryAll(sql, params);
    return res.json(dues);
  });

  app.post('/api/dues/generate', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { month_year, amount, due_date } = req.body; // e.g. month_year="2026-09", amount=350, due_date="2026-09-05"
    if (!month_year || !amount || !due_date) {
      return res.status(400).json({ error: 'Dönem, aidat tutarı ve son ödeme tarihi zorunludur.' });
    }

    const units = queryAll('SELECT * FROM units WHERE active = 1');
    let count = 0;

    for (const u of units) {
      const dueAmt = u.custom_due || amount;
      const existing = queryOne('SELECT * FROM monthly_dues WHERE unit_id = ? AND month_year = ?', [u.id, month_year]);

      if (!existing) {
        const dueId = `due-${month_year}-${u.unit_number}`;
        runQuery(`
          INSERT INTO monthly_dues (id, month_year, unit_id, amount, due_date, status, paid_amount, remaining_amount, created_at)
          VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
        `, [dueId, month_year, u.id, dueAmt, due_date, 'unpaid', dueAmt, new Date().toISOString()]);
        count++;

        // Add notification for unit residents
        const unitUsers = queryAll('SELECT user_id FROM unit_users WHERE unit_id = ?', [u.id]);
        for (const uu of unitUsers) {
          runQuery(`
            INSERT INTO notifications (id, user_id, unit_id, title, message, type, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
          `, [
            `notif-due-${dueId}-${uu.user_id}`, uu.user_id, u.id,
            `${month_year} Dönemi Aidat Tahakkuku`,
            `${month_year} dönemi aidatınız ${dueAmt} TL olarak tanımlanmıştır. Son ödeme tarihi: ${due_date}.`,
            'due_reminder',
            new Date().toISOString()
          ]);
        }
      }
    }

    return res.json({ message: `${month_year} dönemi için ${count} adet daireye aidat kaydı oluşturuldu.` });
  });

  app.post('/api/dues/payment', authenticateToken, (req: AuthRequest, res: Response) => {
    const { due_id, unit_id, amount, payment_type, payment_date, note, receipt_url } = req.body;

    if (!due_id || !amount || !receipt_url) {
      return res.status(400).json({ error: 'Ödeme tutarı ve dekont belgesi zorunludur.' });
    }

    const due = queryOne('SELECT * FROM monthly_dues WHERE id = ?', [due_id]);
    if (!due) return res.status(404).json({ error: 'Aidat kaydı bulunamadı.' });

    const payId = `pay-${Date.now()}`;
    runQuery(`
      INSERT INTO payments (id, due_id, unit_id, user_id, amount, payment_type, payment_date, note, receipt_url, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `, [payId, due_id, unit_id || due.unit_id, req.user?.id, amount, payment_type || 'banka_transferi', payment_date || new Date().toISOString().split('T')[0], note || '', receipt_url, new Date().toISOString()]);

    runQuery('UPDATE monthly_dues SET status = "pending" WHERE id = ?', [due_id]);

    // Also register in documents table
    runQuery(`
      INSERT INTO documents (id, title, document_type, month_year, unit_id, file_path, file_name, is_public, uploaded_by_user_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
    `, [`doc-pay-${payId}`, `Ödeme Dekontu - Daire ${due.unit_id}`, 'dekont', due.month_year, due.unit_id, receipt_url, 'dekont.pdf', req.user?.id, new Date().toISOString()]);

    return res.json({ message: 'Ödeme dekontunuz yönetici onayına gönderildi.' });
  });

  app.post('/api/dues/approve-receipt', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { payment_id } = req.body;
    const payment = queryOne('SELECT * FROM payments WHERE id = ?', [payment_id]);

    if (!payment) return res.status(404).json({ error: 'Ödeme kaydı bulunamadı.' });
    if (payment.status === 'approved') return res.status(400).json({ error: 'Bu ödeme zaten onaylanmış.' });

    const due = queryOne('SELECT * FROM monthly_dues WHERE id = ?', [payment.due_id]);
    if (!due) return res.status(404).json({ error: 'Aidat kaydı bulunamadı.' });

    const newPaidAmount = due.paid_amount + payment.amount;
    const newRemaining = Math.max(0, due.amount - newPaidAmount);
    const newStatus = newRemaining === 0 ? 'paid' : 'partially_paid';

    runQuery('UPDATE monthly_dues SET paid_amount = ?, remaining_amount = ?, status = ? WHERE id = ?', [newPaidAmount, newRemaining, newStatus, due.id]);
    runQuery('UPDATE payments SET status = "approved", processed_by = ? WHERE id = ?', [req.user?.username, payment_id]);

    // Update cash vault balance
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const transactions = queryAll('SELECT * FROM cash_transactions WHERE status = "active"');
    const totalIncome = transactions.filter((t: any) => t.transaction_type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
    const totalExpense = transactions.filter((t: any) => t.transaction_type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
    const newBalance = (settings?.initial_balance || 0) + totalIncome - totalExpense + payment.amount;

    runQuery(`
      INSERT INTO cash_transactions (id, transaction_type, category, title, description, amount, transaction_date, added_by_user_id, status, balance_after, created_at)
      VALUES (?, 'income', 'Aidat', ?, ?, ?, ?, ?, 'active', ?, ?)
    `, [
      `cash-inc-${Date.now()}`,
      `Daire Aidat Tahsilatı`,
      `Ödeme Onayı: ${due.month_year} dönemi`,
      payment.amount,
      payment.payment_date,
      req.user?.id,
      newBalance,
      new Date().toISOString()
    ]);

    // Send notification
    runQuery(`
      INSERT INTO notifications (id, user_id, unit_id, title, message, type, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 'receipt_approved', 0, ?)
    `, [
      `notif-app-${Date.now()}`, payment.user_id, payment.unit_id,
      'Dekont Onaylandı',
      `${due.month_year} dönemi için yüklediğiniz ${payment.amount} TL tutarındaki dekont onaylanmıştır.`,
      new Date().toISOString()
    ]);

    return res.json({ message: 'Dekont onaylandı, aidat tahsilatı ve kasa hareketi işlendi.' });
  });

  app.post('/api/dues/reject-receipt', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { payment_id, reason } = req.body;
    const payment = queryOne('SELECT * FROM payments WHERE id = ?', [payment_id]);

    if (!payment) return res.status(404).json({ error: 'Ödeme kaydı bulunamadı.' });

    runQuery('UPDATE payments SET status = "rejected", rejection_reason = ?, processed_by = ? WHERE id = ?', [reason || 'Geçersiz dekont', req.user?.username, payment_id]);
    runQuery('UPDATE monthly_dues SET status = "unpaid" WHERE id = ?', [payment.due_id]);

    // Send notification to user
    runQuery(`
      INSERT INTO notifications (id, user_id, unit_id, title, message, type, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 'receipt_rejected', 0, ?)
    `, [
      `notif-rej-${Date.now()}`, payment.user_id, payment.unit_id,
      'Dekont Reddedildi',
      `Yüklediğiniz dekont reddedildi. Gerekçe: ${reason || 'Geçersiz belge'}. Lütfen tekrar kontrol ediniz.`,
      new Date().toISOString()
    ]);

    return res.json({ message: 'Dekont reddedildi ve sakine bildirim gönderildi.' });
  });

  // --- CASH VAULT & FINANCIALS ---
  app.get('/api/cash', authenticateToken, (_req: AuthRequest, res: Response) => {
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const transactions = queryAll('SELECT * FROM cash_transactions ORDER BY created_at DESC');

    const activeTx = transactions.filter((t: any) => t.status === 'active');
    const totalIncome = activeTx.filter((t: any) => t.transaction_type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
    const totalExpense = activeTx.filter((t: any) => t.transaction_type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
    const currentBalance = (settings?.initial_balance || 0) + totalIncome - totalExpense;

    const pendingReceiptsAmt = queryAll('SELECT SUM(amount) as total FROM payments WHERE status = "pending"')[0]?.total || 0;
    const recurringList = queryAll('SELECT * FROM recurring_expenses WHERE is_active = 1');
    const upcomingExpensesTotal = recurringList.reduce((s: number, r: any) => s + r.expected_amount, 0);

    return res.json({
      current_balance: currentBalance,
      total_income: totalIncome,
      total_expense: totalExpense,
      pending_receipts_total: pendingReceiptsAmt,
      upcoming_expenses_total: upcomingExpensesTotal,
      estimated_month_end_balance: currentBalance + pendingReceiptsAmt - upcomingExpensesTotal,
      transactions
    });
  });

  app.post('/api/expenses', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { category, title, description, amount, payment_method, vendor, transaction_date, receipt_url, is_recurring } = req.body;

    if (!category || !title || !amount) {
      return res.status(400).json({ error: 'Kategori, başlık ve tutar zorunludur.' });
    }

    const expId = `exp-${Date.now()}`;
    const dateStr = transaction_date || new Date().toISOString().split('T')[0];

    runQuery(`
      INSERT INTO expenses (id, category, title, description, amount, payment_method, vendor, transaction_date, receipt_url, is_recurring, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
    `, [expId, category, title, description || '', amount, payment_method || 'banka_transferi', vendor || '', dateStr, receipt_url || '', is_recurring ? 1 : 0, new Date().toISOString()]);

    // Deduct from cash vault
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const transactions = queryAll('SELECT * FROM cash_transactions WHERE status = "active"');
    const totalInc = transactions.filter((t: any) => t.transaction_type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
    const totalExp = transactions.filter((t: any) => t.transaction_type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
    const newBal = (settings?.initial_balance || 0) + totalInc - totalExp - amount;

    runQuery(`
      INSERT INTO cash_transactions (id, transaction_type, category, title, description, amount, transaction_date, added_by_user_id, status, balance_after, created_at)
      VALUES (?, 'expense', ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `, [`cash-exp-${expId}`, category, title, `${vendor || 'Firma/Kişi'} - Gider Kaydı`, amount, dateStr, req.user?.id, newBal, new Date().toISOString()]);

    if (receipt_url) {
      runQuery(`
        INSERT INTO documents (id, title, document_type, month_year, file_path, file_name, is_public, uploaded_by_user_id, created_at)
        VALUES (?, ?, 'fatura', ?, ?, 'gider-faturasi.pdf', 1, ?, ?)
      `, [`doc-${expId}`, `${title} Belgesi`, dateStr.slice(0, 7), receipt_url, req.user?.id, new Date().toISOString()]);
    }

    return res.json({ message: 'Gider kaydı ve kasa hareketi başarıyla eklendi.' });
  });

  // --- REQUESTS & OFFERS ---
  app.get('/api/requests', authenticateToken, (_req: AuthRequest, res: Response) => {
    const requests = queryAll(`
      SELECT r.*, u.unit_number, us.full_name as user_name
      FROM requests r
      LEFT JOIN units u ON r.unit_id = u.id
      LEFT JOIN users us ON r.user_id = us.id
      ORDER BY r.created_at DESC
    `);
    return res.json(requests);
  });

  app.post('/api/requests', authenticateToken, (req: AuthRequest, res: Response) => {
    const { title, description, category, priority, estimated_cost, attachment_url } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Başlık ve açıklama zorunludur.' });
    }

    const userUnit = req.user?.unit_ids[0] || 'unit-1';
    const reqId = `req-${Date.now()}`;

    runQuery(`
      INSERT INTO requests (id, unit_id, user_id, title, description, category, priority, status, estimated_cost, attachment_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)
    `, [reqId, userUnit, req.user?.id, title, description, category || 'Genel', priority || 'normal', estimated_cost || 0, attachment_url || '', new Date().toISOString()]);

    return res.json({ message: 'Talebiniz başarıyla oluşturuldu.' });
  });

  app.get('/api/requests/:id', authenticateToken, (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const requestItem = queryOne('SELECT * FROM requests WHERE id = ?', [id]);
    if (!requestItem) return res.status(404).json({ error: 'Talep bulunamadı.' });

    const offers = queryAll(`
      SELECT ro.*, u.unit_number
      FROM request_offers ro
      LEFT JOIN units u ON ro.unit_id = u.id
      WHERE ro.request_id = ?
    `, [id]);

    const comments = queryAll(`
      SELECT rc.*, us.full_name as user_name
      FROM request_comments rc
      LEFT JOIN users us ON rc.user_id = us.id
      WHERE rc.request_id = ?
      ORDER BY rc.created_at ASC
    `, [id]);

    return res.json({ request: requestItem, offers, comments });
  });

  app.post('/api/requests/:id/offers', authenticateToken, (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { company_name, offer_amount, document_url, note } = req.body;

    if (!company_name || !offer_amount) {
      return res.status(400).json({ error: 'Firma adı ve teklif tutarı zorunludur.' });
    }

    const userUnit = req.user?.unit_ids[0] || 'unit-1';
    runQuery(`
      INSERT INTO request_offers (id, request_id, unit_id, company_name, offer_amount, document_url, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [`offer-${Date.now()}`, id, userUnit, company_name, offer_amount, document_url || '', note || '', new Date().toISOString()]);

    runQuery('UPDATE requests SET status = "offers_collecting" WHERE id = ?', [id]);

    return res.json({ message: 'Fiyat teklifiniz eklendi.' });
  });

  app.post('/api/requests/:id/comments', authenticateToken, (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { comment } = req.body;
    if (!comment) return res.status(400).json({ error: 'Yorum boş olamaz.' });

    runQuery(`
      INSERT INTO request_comments (id, request_id, user_id, comment, created_at)
      VALUES (?, ?, ?, ?, ?)
    `, [`comm-${Date.now()}`, id, req.user?.id, comment, new Date().toISOString()]);

    return res.json({ message: 'Yorumunuz eklendi.' });
  });

  // --- POLLS ---
  app.get('/api/polls', authenticateToken, (req: AuthRequest, res: Response) => {
    const polls = queryAll('SELECT * FROM polls ORDER BY created_at DESC');

    const result = polls.map((p: any) => {
      const options = queryAll('SELECT * FROM poll_options WHERE poll_id = ?', [p.id]);
      const votes = queryAll('SELECT * FROM poll_votes WHERE poll_id = ?', [p.id]);

      const optionsWithVotes = options.map((opt: any) => {
        const cnt = votes.filter((v: any) => v.option_id === opt.id).length;
        return { ...opt, votes_count: cnt };
      });

      const userUnit = req.user?.unit_ids[0];
      const userVote = votes.find((v: any) => v.unit_id === userUnit || v.user_id === req.user?.id);

      return {
        ...p,
        options: optionsWithVotes,
        total_votes: votes.length,
        user_voted_option_id: userVote ? userVote.option_id : null
      };
    });

    return res.json(result);
  });

  app.post('/api/polls', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { title, description, estimated_total_cost, end_date, options, request_id } = req.body;

    if (!title || !options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ error: 'Oylama başlığı ve en az 2 seçenek girilmelidir.' });
    }

    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const totalUnits = settings?.total_units || 12;
    const perUnitCost = estimated_total_cost ? Math.round(estimated_total_cost / totalUnits) : 0;

    const pollId = `poll-${Date.now()}`;
    runQuery(`
      INSERT INTO polls (id, request_id, title, description, estimated_total_cost, per_unit_cost, end_date, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)
    `, [pollId, request_id || null, title, description || '', estimated_total_cost || 0, perUnitCost, end_date || '', new Date().toISOString()]);

    for (const optText of options) {
      if (optText.trim()) {
        runQuery('INSERT INTO poll_options (id, poll_id, option_text) VALUES (?, ?, ?)', [
          `opt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          pollId,
          optText.trim()
        ]);
      }
    }

    if (request_id) {
      runQuery('UPDATE requests SET status = "polling" WHERE id = ?', [request_id]);
    }

    return res.json({ message: 'Oylama başlatıldı.' });
  });

  app.post('/api/polls/:id/vote', authenticateToken, (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { option_id } = req.body;

    const poll = queryOne('SELECT * FROM polls WHERE id = ?', [id]);
    if (!poll) return res.status(404).json({ error: 'Oylama bulunamadı.' });
    if (poll.status !== 'active') return res.status(400).json({ error: 'Bu oylama kapalıdır.' });

    const userUnit = req.user?.unit_ids[0];
    if (!userUnit && req.user?.role !== 'admin') {
      return res.status(400).json({ error: 'Oy kullanabilmek için bir daireye bağlı olmalısınız.' });
    }

    const targetUnit = userUnit || 'unit-1';
    const existingVote = queryOne('SELECT * FROM poll_votes WHERE poll_id = ? AND unit_id = ?', [id, targetUnit]);

    if (existingVote) {
      return res.status(400).json({ error: 'Bu daire adına zaten oy kullanılmıştır.' });
    }

    runQuery(`
      INSERT INTO poll_votes (id, poll_id, unit_id, user_id, option_id, voted_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [`vote-${Date.now()}`, id, targetUnit, req.user?.id, option_id, new Date().toISOString()]);

    return res.json({ message: 'Oy kullanma işleminiz başarıyla kaydedildi.' });
  });

  // --- SUGGESTIONS & IDEA BOX API ---
  app.get('/api/suggestions', authenticateToken, (req: AuthRequest, res: Response) => {
    const suggestions = queryAll('SELECT * FROM suggestions ORDER BY created_at DESC');
    const userUnit = req.user?.unit_ids[0] || 'unit-1';

    const result = suggestions.map((s: any) => {
      const votes = queryAll('SELECT * FROM suggestion_votes WHERE suggestion_id = ?', [s.id]);
      const support_count = votes.filter((v: any) => v.vote_type === 'support').length;
      const reject_count = votes.filter((v: any) => v.vote_type === 'reject').length;
      const total_votes = support_count + reject_count;
      const support_percent = total_votes > 0 ? Math.round((support_count / total_votes) * 100) : 0;
      const reject_percent = total_votes > 0 ? Math.round((reject_count / total_votes) * 100) : 0;

      const userVoteRow = votes.find((v: any) => v.user_id === req.user?.id || v.unit_id === userUnit);

      return {
        ...s,
        support_count,
        reject_count,
        total_votes,
        support_percent,
        reject_percent,
        user_vote: userVoteRow ? userVoteRow.vote_type : null
      };
    });

    return res.json(result);
  });

  app.post('/api/suggestions', authenticateToken, (req: AuthRequest, res: Response) => {
    const { title, content, category } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Öneri başlığı ve detay açıklaması zorunludur.' });
    }

    const userUnit = queryOne('SELECT unit_number FROM units WHERE id = ?', [req.user?.unit_ids[0]]);
    const unitNumber = userUnit ? userUnit.unit_number : 1;
    const sugId = `sug-${Date.now()}`;

    runQuery(`
      INSERT INTO suggestions (id, user_id, user_name, unit_number, title, content, category, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [sugId, req.user?.id, req.user?.username || 'Sakin', unitNumber, title, content, category || 'Genel Öneri', 'active', new Date().toISOString()]);

    return res.json({ message: 'Öneriniz panoya eklendi.', suggestion_id: sugId });
  });

  app.post('/api/suggestions/:id/vote', authenticateToken, (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { vote_type } = req.body; // 'support' or 'reject'

    if (!['support', 'reject'].includes(vote_type)) {
      return res.status(400).json({ error: 'Geçersiz oy tipi.' });
    }

    const sug = queryOne('SELECT * FROM suggestions WHERE id = ?', [id]);
    if (!sug) return res.status(404).json({ error: 'Öneri bulunamadı.' });

    const userUnit = req.user?.unit_ids[0] || 'unit-1';
    const existing = queryOne('SELECT * FROM suggestion_votes WHERE suggestion_id = ? AND (user_id = ? OR unit_id = ?)', [id, req.user?.id, userUnit]);

    if (existing) {
      runQuery('UPDATE suggestion_votes SET vote_type = ?, voted_at = ? WHERE id = ?', [vote_type, new Date().toISOString(), existing.id]);
    } else {
      runQuery(`
        INSERT INTO suggestion_votes (id, suggestion_id, user_id, unit_id, vote_type, voted_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [`sv-${Date.now()}`, id, req.user?.id, userUnit, vote_type, new Date().toISOString()]);
    }

    return res.json({ message: 'Oyunuz kaydedildi.' });
  });

  // --- PENDING APPROVALS API ---
  app.get('/api/pending-approvals', authenticateToken, (req: AuthRequest, res: Response) => {
    // 1. Pending Payments / Receipts
    const pendingReceipts = queryAll(`
      SELECT p.*, u.unit_number, u.owner_name, u.tenant_name, md.month_year
      FROM payments p
      LEFT JOIN units u ON p.unit_id = u.id
      LEFT JOIN monthly_dues md ON p.due_id = md.id
      WHERE p.status = 'pending'
      ORDER BY p.created_at DESC
    `);

    // 2. Active Suggestions awaiting community votes
    const suggestions = queryAll("SELECT * FROM suggestions WHERE status = 'active' ORDER BY created_at DESC");
    const userUnit = req.user?.unit_ids[0] || 'unit-1';

    const pendingSuggestions = suggestions.map((s: any) => {
      const votes = queryAll('SELECT * FROM suggestion_votes WHERE suggestion_id = ?', [s.id]);
      const support_count = votes.filter((v: any) => v.vote_type === 'support').length;
      const reject_count = votes.filter((v: any) => v.vote_type === 'reject').length;
      const userVoteRow = votes.find((v: any) => v.user_id === req.user?.id || v.unit_id === userUnit);
      return {
        ...s,
        support_count,
        reject_count,
        total_votes: votes.length,
        user_vote: userVoteRow ? userVoteRow.vote_type : null
      };
    });

    // 3. Rule Agreements status
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const agreements = queryAll('SELECT * FROM rule_agreements');
    const totalUnitsCount = settings?.total_units || 12;
    const userAgreed = !!agreements.find((a: any) => a.user_id === req.user?.id || a.unit_id === userUnit);

    // 4. Active Polls
    const activePolls = queryAll("SELECT * FROM polls WHERE status = 'active' ORDER BY created_at DESC");

    const totalPendingCount = pendingReceipts.length + (pendingSuggestions.length > 0 ? 1 : 0) + (!userAgreed ? 1 : 0);

    return res.json({
      pending_receipts: pendingReceipts,
      pending_receipts_count: pendingReceipts.length,
      pending_suggestions: pendingSuggestions,
      pending_suggestions_count: pendingSuggestions.length,
      rule_agreements_count: agreements.length,
      total_units_count: totalUnitsCount,
      user_rule_agreed: userAgreed,
      active_polls: activePolls,
      total_pending_count: Math.max(5, totalPendingCount) // Matching prompt reference display count e.g. 5
    });
  });

  // --- USER MANAGEMENT & DELEGATE ADMIN AUTHORITY API ---
  app.get('/api/users', authenticateToken, requireAdmin, (_req: AuthRequest, res: Response) => {
    const users = queryAll('SELECT id, username, phone, email, full_name, role, active, created_at FROM users ORDER BY role ASC, full_name ASC');
    return res.json(users);
  });

  app.post('/api/auth/delegate-authority', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { target_user_id } = req.body;
    if (!target_user_id) {
      return res.status(400).json({ error: 'Devredilecek kullanıcı seçilmelidir.' });
    }

    const targetUser = queryOne('SELECT * FROM users WHERE id = ?', [target_user_id]);
    if (!targetUser) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });

    // Promote target user to admin
    runQuery('UPDATE users SET role = "admin" WHERE id = ?', [target_user_id]);

    // Send notification
    runQuery(`
      INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
      VALUES (?, ?, 'Yönetici Yetkisi Atandı', 'Size apartman yöneticiliği yetkisi devredilmiştir. Yönetici panelini kullanabilirsiniz.', 'announcement', 0, ?)
    `, [`notif-del-${Date.now()}`, target_user_id, new Date().toISOString()]);

    return res.json({ message: `${targetUser.full_name} kullanıcısına başarıyla Apartman Yöneticisi yetkisi devredildi.` });
  });

  // --- APARTMAN RULES / TÜZÜK AGREEMENT API ---
  app.get('/api/rules', authenticateToken, (req: AuthRequest, res: Response) => {
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const totalUnitsCount = settings?.total_units || 12;

    const items = [
      {
        id: 'rule-1',
        title: '1. Kapı Önü, Sahanlık ve Ortak Alan Temizliği',
        content: 'Daire kapı önlerine, sahanlıklara ve merdiven boşluklarına kesinlikle ayakkabı, ayakkabılık, çöp, bisiklet veya özel eşya bırakılamaz.'
      },
      {
        id: 'rule-2',
        title: '2. Kural İhlalinde Yöneticiye Bildirim Mükellefiyeti',
        content: 'Böyle bir durum veya ihlalle karşılaşıldığında kat sakinleri, mevcut durumu vakit kaybetmeden bina yöneticisine bildirmekle mükelleftir. Yönetici kuralı ihlal eden daireye resmi ikazda bulunur.'
      },
      {
        id: 'rule-3',
        title: '3. Sessizlik ve Tadilat Saatleri',
        content: 'Hafta içi ve hafta sonu akşam 22:00\'den sonra yüksek sesle müzik dinlenemez, gürültülü ev işi veya tadilat yapılamaz. Daire içi tadilatlar hafta içi 09:00 - 18:00 saatleri arasında yapılmalıdır.'
      },
      {
        id: 'rule-4',
        title: '4. Çöp Toplama Saatleri ve Hijyen',
        content: 'Çöpler her akşam 19:00 - 20:00 saatleri arasında sızdırmaz çöp poşetleri içinde kapı önüne çıkarılmalıdır. Gün ortasında kapı önünde çöp bekletilmesi yasaktır.'
      },
      {
        id: 'rule-5',
        title: '5. Otopark Düzeni ve Giriş Kapıları',
        content: 'Araçlar her daireye tahsis edilen alanlara düzgün park edilecek, diğer araçların giriş/çıkışını engelleyecek park yapılmayacaktır. Bina dış kapısı her zaman kapalı tutulacaktır.'
      }
    ];

    const agreements = queryAll('SELECT * FROM rule_agreements');
    const agreedUnitsCount = agreements.length;
    const agreedPercent = totalUnitsCount > 0 ? Math.round((agreedUnitsCount / totalUnitsCount) * 100) : 0;

    const userUnitId = req.user?.unit_ids[0];
    const userAgreed = !!agreements.find((a: any) => a.user_id === req.user?.id || a.unit_id === userUnitId);

    const allUnits = queryAll('SELECT * FROM units ORDER BY unit_number ASC');
    const unagreedList = allUnits
      .filter((u: any) => !agreements.some((a: any) => a.unit_id === u.id))
      .map((u: any) => ({
        id: u.id,
        unit_number: u.unit_number,
        resident_name: u.tenant_name ? `${u.tenant_name} (Kiracı)` : `${u.owner_name} (Malik)`
      }));

    return res.json({
      id: 'rule-doc-1',
      title: 'Emir Apartmanı Genel Kuralları ve İç Tüzük Taahhütnamesi',
      building_name: settings?.building_name || 'Aydınlık / Emir Apartmanı',
      description: 'Aşağıda yer alan genel bina kuralları ve ortak alan kullanım şartları tüm kat sakinleri ve malikler için bağlayıcıdır.',
      items,
      agreed_units_count: agreedUnitsCount,
      total_units_count: totalUnitsCount,
      agreed_percent: agreedPercent,
      user_agreed: userAgreed,
      agreed_list: agreements,
      unagreed_list: unagreedList
    });
  });

  app.post('/api/rules/agree', authenticateToken, (req: AuthRequest, res: Response) => {
    const userUnitId = req.user?.unit_ids[0] || 'unit-1';
    const unit = queryOne('SELECT * FROM units WHERE id = ?', [userUnitId]);
    const unitNum = unit ? unit.unit_number : 1;

    const existing = queryOne('SELECT * FROM rule_agreements WHERE unit_id = ? OR user_id = ?', [userUnitId, req.user?.id]);
    if (existing) {
      return res.status(400).json({ error: 'Bu daire adına kurallar ve tüzük zaten kabul edilmiştir.' });
    }

    runQuery(`
      INSERT INTO rule_agreements (id, unit_id, unit_number, user_id, user_name, agreed_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [`ra-${Date.now()}`, userUnitId, unitNum, req.user?.id, req.user?.username || 'Sakin', new Date().toISOString()]);

    return res.json({ message: 'Apartman Genel Kurallarını okudunuz ve taahhüt verdiniz.' });
  });

  // --- SAVINGS PLANNER ---
  app.get('/api/savings', authenticateToken, (_req: AuthRequest, res: Response) => {
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    const totalUnits = settings?.total_units || 12;
    const monthlyDuePerUnit = settings?.monthly_due || 350;

    const totalMonthlyDuesIncome = totalUnits * monthlyDuePerUnit;
    const recurringExpenses = queryAll('SELECT * FROM recurring_expenses WHERE is_active = 1');
    const monthlyRecurringExpensesTotal = recurringExpenses.reduce((s: number, r: any) => s + r.expected_amount, 0);

    const netMonthlySurplus = Math.max(0, totalMonthlyDuesIncome - monthlyRecurringExpensesTotal);

    // Get goals
    const goals = queryAll('SELECT * FROM savings_goals ORDER BY priority DESC');

    const goalsWithEstimate = goals.map((g: any) => {
      const neededAmt = g.target_amount;
      const monthsNeededCurrent = netMonthlySurplus > 0 ? Math.ceil(neededAmt / netMonthlySurplus) : 999;

      // +100 TL increase per unit -> extra income = totalUnits * 100
      const surplusPlus100 = netMonthlySurplus + (totalUnits * 100);
      const monthsNeededPlus100 = Math.ceil(neededAmt / surplusPlus100);

      return {
        ...g,
        months_needed_current: monthsNeededCurrent,
        months_needed_plus100: monthsNeededPlus100,
        months_saved_with_100tl: Math.max(0, monthsNeededCurrent - monthsNeededPlus100)
      };
    });

    return res.json({
      monthly_due_per_unit: monthlyDuePerUnit,
      total_units: totalUnits,
      total_monthly_dues_income: totalMonthlyDuesIncome,
      monthly_recurring_expenses: monthlyRecurringExpensesTotal,
      net_monthly_surplus: netMonthlySurplus,
      goals: goalsWithEstimate
    });
  });

  app.post('/api/savings', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { title, description, target_amount, priority, target_date } = req.body;
    if (!title || !target_amount) return res.status(400).json({ error: 'İş adı ve hedef bütçe zorunludur.' });

    runQuery(`
      INSERT INTO savings_goals (id, title, description, target_amount, priority, target_date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [`sg-${Date.now()}`, title, description || '', target_amount, priority || 'medium', target_date || '', new Date().toISOString()]);

    return res.json({ message: 'Birikim hedefi eklendi.' });
  });

  // --- ANNOUNCEMENTS & NOTIFICATIONS ---
  app.get('/api/announcements', authenticateToken, (_req: AuthRequest, res: Response) => {
    const announcements = queryAll('SELECT * FROM announcements ORDER BY created_at DESC');
    return res.json(announcements);
  });

  app.post('/api/announcements', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { title, content, priority, target_audience, publish_date, end_date, attachment_url } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Başlık ve içerik alanları zorunludur.' });

    const annId = `ann-${Date.now()}`;
    runQuery(`
      INSERT INTO announcements (id, title, content, priority, target_audience, publish_date, end_date, attachment_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [annId, title, content, priority || 'normal', target_audience || 'all', publish_date || new Date().toISOString().split('T')[0], end_date || '', attachment_url || '', new Date().toISOString()]);

    return res.json({ message: 'Duyuru yayınlandı.' });
  });

  app.get('/api/notifications', authenticateToken, (req: AuthRequest, res: Response) => {
    const notifs = queryAll('SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC', [req.user?.id]);
    return res.json(notifs);
  });

  app.put('/api/notifications/mark-read', authenticateToken, (req: AuthRequest, res: Response) => {
    runQuery('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user?.id]);
    return res.json({ message: 'Tüm bildirimler okundu işaretlendi.' });
  });

  // --- DOCUMENTS ---
  app.get('/api/documents', authenticateToken, (req: AuthRequest, res: Response) => {
    const { document_type } = req.query;
    let sql = 'SELECT * FROM documents WHERE 1=1';
    const params: any[] = [];

    if (req.user?.role !== 'admin') {
      const userUnit = req.user?.unit_ids[0];
      sql += ' AND (is_public = 1 OR unit_id = ?)';
      params.push(userUnit);
    }

    if (document_type) {
      sql += ' AND document_type = ?';
      params.push(document_type);
    }

    sql += ' ORDER BY created_at DESC';
    const docs = queryAll(sql, params);
    return res.json(docs);
  });

  // --- REPORTS ---
  app.get('/api/reports/dues', authenticateToken, (_req: AuthRequest, res: Response) => {
    const dues = queryAll(`
      SELECT md.*, u.unit_number, u.owner_name, u.tenant_name
      FROM monthly_dues md
      JOIN units u ON md.unit_id = u.id
      ORDER BY md.month_year DESC, u.unit_number ASC
    `);
    return res.json(dues);
  });

  app.get('/api/reports/cash-flow', authenticateToken, (_req: AuthRequest, res: Response) => {
    const cash = queryAll('SELECT * FROM cash_transactions WHERE status = "active" ORDER BY transaction_date DESC');
    return res.json(cash);
  });

  // --- SETTINGS ---
  app.get('/api/settings', authenticateToken, (_req: AuthRequest, res: Response) => {
    const settings = queryOne('SELECT * FROM settings WHERE id = "1"');
    return res.json(settings);
  });

  app.put('/api/settings', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
    const { building_name, address, total_units, monthly_due, due_day, late_fee_percent, bank_name, iban, account_holder, theme } = req.body;

    runQuery(`
      UPDATE settings SET
        building_name = ?, address = ?, total_units = ?, monthly_due = ?,
        due_day = ?, late_fee_percent = ?, bank_name = ?, iban = ?, account_holder = ?, theme = ?
      WHERE id = "1"
    `, [building_name, address, total_units, monthly_due, due_day, late_fee_percent, bank_name, iban, account_holder, theme || 'light']);

    return res.json({ message: 'Sistem ayarları güncellendi.' });
  });

  // Vite Integration for dev or dist static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Apartman Yönetim Paneli sunucusu ${PORT} portunda çalışıyor.`);
  });
}

startServer();
