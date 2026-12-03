import bcrypt from 'bcryptjs';
import { getDb, queryAll, queryOne, runQuery, saveDb } from './db.js';

export async function checkAndInitSystem() {
  await getDb();
  
  const settings = queryOne('SELECT * FROM settings WHERE id = ?', ['1']);
  if (!settings) {
    // Initial default setting
    runQuery(`
      INSERT INTO settings (
        id, building_name, address, total_units, initial_balance, monthly_due,
        due_day, late_fee_percent, bank_name, iban, account_holder,
        voting_rule, doc_permissions, theme, initialized
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      '1',
      'Aydınlık Apartmanı',
      'Atatürk Cad. No: 42, Kadıköy / İstanbul',
      12,
      12450,
      350,
      5,
      5,
      'Ziraat Bankası',
      'TR42 0001 0002 0003 0004 0005 06',
      'Aydınlık Apartmanı Yönetimi',
      'one_per_unit',
      'all_public_except_personal',
      'light',
      1 // marked initialized by default so user can log in immediately with admin account
    ]);

    // Create default Admin user
    const adminPasswordHash = bcrypt.hashSync('admin123', 10);
    runQuery(`
      INSERT INTO users (id, username, phone, email, full_name, password_hash, role, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      'user-admin',
      'yonetici',
      '05551234567',
      'yonetici@aydinlik.com',
      'Ahmet Yılmaz (Yönetici)',
      adminPasswordHash,
      'admin',
      1,
      new Date().toISOString()
    ]);

    // Seed realistic sample data
    await seedSampleDataInternal();
  }
}

export async function seedSampleDataInternal() {
  await getDb();

  // Clear existing non-admin data
  runQuery("DELETE FROM units");
  runQuery("DELETE FROM unit_users");
  runQuery("DELETE FROM monthly_dues");
  runQuery("DELETE FROM payments");
  runQuery("DELETE FROM cash_transactions");
  runQuery("DELETE FROM expenses");
  runQuery("DELETE FROM requests");
  runQuery("DELETE FROM request_offers");
  runQuery("DELETE FROM request_comments");
  runQuery("DELETE FROM polls");
  runQuery("DELETE FROM poll_options");
  runQuery("DELETE FROM poll_votes");
  runQuery("DELETE FROM announcements");
  runQuery("DELETE FROM notifications");
  runQuery("DELETE FROM documents");
  runQuery("DELETE FROM savings_goals");
  runQuery("DELETE FROM recurring_expenses");
  runQuery("DELETE FROM suggestions");
  runQuery("DELETE FROM suggestion_votes");
  runQuery("DELETE FROM rule_agreements");
  runQuery("DELETE FROM users WHERE role = 'resident'");

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  // Create 12 units
  const residentPasswordHash = bcrypt.hashSync('123456', 10);
  
  const sampleResidents = [
    { num: 1, floor: 1, type: 'owner', owner: 'Mehmet Demir', phone: '05321000001', emName: 'Ahmet Demir', emPhone: '05332221101', emRel: 'Oğlu' },
    { num: 2, floor: 1, type: 'tenant', owner: 'Fatma Kaya', tenant: 'Caner Şahin', phone: '05321000002', emName: 'Ayşe Şahin', emPhone: '05332221102', emRel: 'Eşi' },
    { num: 3, floor: 2, type: 'owner', owner: 'Ali Öztürk', phone: '05321000003', emName: 'Merve Öztürk', emPhone: '05332221103', emRel: 'Kızı' },
    { num: 4, floor: 2, type: 'tenant', owner: 'Ayşe Yıldız', tenant: 'Zeynep Arslan', phone: '05321000004', emName: 'Hakan Arslan', emPhone: '05332221104', emRel: 'Kardeşi' },
    { num: 5, floor: 3, type: 'owner', owner: 'Mustafa Çelik', phone: '05321000005', emName: 'Selim Çelik', emPhone: '05332221105', emRel: 'Oğlu' },
    { num: 6, floor: 3, type: 'owner', owner: 'Emine Aydın', phone: '05321000006', emName: 'Murat Aydın', emPhone: '05332221106', emRel: 'Eşi' },
    { num: 7, floor: 4, type: 'tenant', owner: 'Hasan Yılmaz', tenant: 'Burak Efe', phone: '05321000007', emName: 'Cem Efe', emPhone: '05332221107', emRel: 'Babası' },
    { num: 8, floor: 4, type: 'owner', owner: 'Selin Doğan', phone: '05321000008', emName: 'Eda Doğan', emPhone: '05332221108', emRel: 'Ablası' },
    { num: 9, floor: 5, type: 'owner', owner: 'Kemal Koç', phone: '05321000009', emName: 'Rıza Koç', emPhone: '05332221109', emRel: 'Kardeşi' },
    { num: 10, floor: 5, type: 'tenant', owner: 'Gül Sönmez', tenant: 'Deniz Polat', phone: '05321000010', emName: 'Engin Polat', emPhone: '05332221110', emRel: 'Eşi' },
    { num: 11, floor: 6, type: 'owner', owner: 'Ömer Kaan', phone: '05321000011', emName: 'Tarkan Kaan', emPhone: '05332221111', emRel: 'Kardeşi' },
    { num: 12, floor: 6, type: 'empty', owner: 'Serkan Acar', phone: '05321000012', emName: 'Sibel Acar', emPhone: '05332221112', emRel: 'Eşi' }
  ];

  for (const r of sampleResidents) {
    const unitId = `unit-${r.num}`;
    const userId = `user-daire${r.num}`;
    const residentName = r.tenant ? `${r.tenant} (Kiracı)` : `${r.owner} (Malik)`;

    runQuery(`
      INSERT INTO units (id, unit_number, floor, resident_type, owner_name, owner_phone, tenant_name, tenant_phone, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, resident_count, custom_due, active, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      unitId, r.num, r.floor, r.type, r.owner, r.phone, r.tenant || '', r.tenant ? r.phone : '', r.emName, r.emPhone, r.emRel, r.type === 'empty' ? 0 : 2, null, 1, `Daire ${r.num} genel kayıt`
    ]);

    if (r.type !== 'empty') {
      runQuery(`
        INSERT INTO users (id, username, phone, email, full_name, password_hash, role, active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        userId, `daire${r.num}`, r.phone, `daire${r.num}@aydinlik.com`, residentName, residentPasswordHash, 'resident', 1, now.toISOString()
      ]);

      runQuery(`
        INSERT INTO unit_users (id, unit_id, user_id) VALUES (?, ?, ?)
      `, [`uu-${r.num}`, unitId, userId]);
    }

    // Assign current month dues
    // Status mix: 1-4 Paid, 5-6 Pending Receipt, 7-8 Overdue, 9-11 Unpaid
    let status = 'unpaid';
    let paidAmt = 0;
    let remAmt = 350;

    if (r.num <= 4) {
      status = 'paid';
      paidAmt = 350;
      remAmt = 0;
    } else if (r.num <= 6) {
      status = 'pending';
      paidAmt = 0;
      remAmt = 350;
    } else if (r.num <= 8) {
      status = 'overdue';
      paidAmt = 0;
      remAmt = 350;
    }

    const dueId = `due-${currentMonth}-${r.num}`;
    const dueDate = `${currentMonth}-05`;

    runQuery(`
      INSERT INTO monthly_dues (id, month_year, unit_id, amount, due_date, status, paid_amount, remaining_amount, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      dueId, currentMonth, unitId, 350, dueDate, status, paidAmt, remAmt, now.toISOString()
    ]);

    // Create payment or receipt records for paid/pending
    if (status === 'paid') {
      const payId = `pay-${r.num}`;
      runQuery(`
        INSERT INTO payments (id, due_id, unit_id, user_id, amount, payment_type, payment_date, note, receipt_url, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        payId, dueId, unitId, `user-daire${r.num}`, 350, 'banka_transferi', `${currentMonth}-03`, 'Mobil bankacılık ile ödendi', '/uploads/dekont-ornek.pdf', 'approved', now.toISOString()
      ]);

      runQuery(`
        INSERT INTO cash_transactions (id, transaction_type, category, title, description, amount, transaction_date, added_by_user_id, status, balance_after, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        `cash-inc-${r.num}`, 'income', 'Aidat', `Daire ${r.num} ${currentMonth} Aidat Tahsilatı`, 'Otomatik onaylanmış aidat ödemesi', 350, `${currentMonth}-03`, 'user-admin', 'active', 12450 + (r.num * 350), now.toISOString()
      ]);
    } else if (status === 'pending') {
      runQuery(`
        INSERT INTO payments (id, due_id, unit_id, user_id, amount, payment_type, payment_date, note, receipt_url, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        `pay-pending-${r.num}`, dueId, unitId, `user-daire${r.num}`, 350, 'banka_transferi', `${currentMonth}-04`, 'Açıklamaya Daire No yazıldı', '/uploads/dekont-ornek.pdf', 'pending', now.toISOString()
      ]);
    }
  }

  // Expenses
  const expensesList = [
    { title: 'Ortak Alan Elektrik Faturası', cat: 'Elektrik faturası', amt: 840, vendor: 'CK Boğaziçi Elektrik', date: `${currentMonth}-02` },
    { title: 'Apartman Temizlik & Görevli Ödemesi', cat: 'Kapıcı / görevli ödemesi', amt: 2500, vendor: 'Hasan Bey', date: `${currentMonth}-01` },
    { title: 'Asansör Periyodik Bakımı', cat: 'Asansör bakım', amt: 950, vendor: 'Schindler Asansör Servisi', date: `${currentMonth}-04` }
  ];

  let currentVault = 12450;
  for (let i = 0; i < expensesList.length; i++) {
    const e = expensesList[i];
    const expId = `exp-${i + 1}`;
    currentVault -= e.amt;

    runQuery(`
      INSERT INTO expenses (id, category, title, description, amount, payment_method, vendor, transaction_date, receipt_url, is_recurring, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      expId, e.cat, e.title, `${e.title} dekontu ektedir.`, e.amt, 'banka_transferi', e.vendor, e.date, '/uploads/fatura-ornek.pdf', 1, 'active', now.toISOString()
    ]);

    runQuery(`
      INSERT INTO cash_transactions (id, transaction_type, category, title, description, amount, transaction_date, added_by_user_id, status, balance_after, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      `cash-exp-${i + 1}`, 'expense', e.cat, e.title, `${e.vendor} - Fatura Ödemesi`, e.amt, e.date, 'user-admin', 'active', currentVault, now.toISOString()
    ]);

    runQuery(`
      INSERT INTO documents (id, title, document_type, month_year, file_path, file_name, is_public, uploaded_by_user_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      `doc-exp-${i + 1}`, `${e.title} Faturası`, 'fatura', currentMonth, '/uploads/fatura-ornek.pdf', `${e.cat}-fatura.pdf`, 1, 'user-admin', now.toISOString()
    ]);
  }

  // Recurring Expenses Setup
  runQuery(`INSERT INTO recurring_expenses (id, title, category, expected_amount, due_day_of_month, is_active) VALUES (?, ?, ?, ?, ?, ?)`, ['rec-1', 'Ortak Elektrik', 'Elektrik faturası', 850, 5, 1]);
  runQuery(`INSERT INTO recurring_expenses (id, title, category, expected_amount, due_day_of_month, is_active) VALUES (?, ?, ?, ?, ?, ?)`, ['rec-2', 'Görevli Maaşı', 'Kapıcı / görevli ödemesi', 2500, 1, 1]);
  runQuery(`INSERT INTO recurring_expenses (id, title, category, expected_amount, due_day_of_month, is_active) VALUES (?, ?, ?, ?, ?, ?)`, ['rec-3', 'Asansör Bakım', 'Asansör bakım', 950, 10, 1]);

  // Requests & Offers
  const req1Id = 'req-1';
  runQuery(`
    INSERT INTO requests (id, unit_id, user_id, title, description, category, priority, status, estimated_cost, attachment_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    req1Id, 'unit-3', 'user-daire3', 'Apartman Dış Cephe Yalıtımı ve Boyası', 'Binamızın kuzey cephesi su almaktadır. Yalıtımlı dış cephe boyası yapılması gerekmektedir.', 'Boya / tadilat', 'high', 'offers_collecting', 45000, '/uploads/ornek-gorsel.jpg', now.toISOString()
  ]);

  runQuery(`
    INSERT INTO request_offers (id, request_id, unit_id, company_name, offer_amount, document_url, note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'offer-1', req1Id, 'unit-3', 'Yılmaz İnşaat & Yalıtım', 42000, '/uploads/teklif-1.pdf', '3 yıl garantili silikonlu boya + iskele kurulumu dahil teklif.', now.toISOString()
  ]);

  runQuery(`
    INSERT INTO request_offers (id, request_id, unit_id, company_name, offer_amount, document_url, note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'offer-2', req1Id, 'unit-5', 'Kale Yapı Dekorasyon', 38500, '/uploads/teklif-2.pdf', 'Dış cephe izolasyon ve Jotun boya uygulaması.', now.toISOString()
  ]);

  runQuery(`
    INSERT INTO request_comments (id, request_id, user_id, comment, created_at)
    VALUES (?, ?, ?, ?, ?)
  `, [
    'comm-1', req1Id, 'user-daire3', 'Fiyatlar uygun görünüyor, oylamaya sunabiliriz.', now.toISOString()
  ]);

  // Polls
  const poll1Id = 'poll-1';
  runQuery(`
    INSERT INTO polls (id, request_id, title, description, estimated_total_cost, per_unit_cost, end_date, status, decision_note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    poll1Id, req1Id, 'Dış Cephe Yalıtımı Yapılsın Mı?', 'Kale Yapı firmasının 38.500 TL teklifi ile dış cephe izolasyon çalışması başlatılsın mı? Daire başı maliyet 3.208 TL olmaktadır.', 38500, 3208, `${currentMonth}-25`, 'active', '', now.toISOString()
  ]);

  runQuery(`INSERT INTO poll_options (id, poll_id, option_text) VALUES (?, ?, ?)`, ['opt-1', poll1Id, 'Evet, Uygun (Onaylıyorum)']);
  runQuery(`INSERT INTO poll_options (id, poll_id, option_text) VALUES (?, ?, ?)`, ['opt-2', poll1Id, 'Hayır, Ertelensin']);
  runQuery(`INSERT INTO poll_options (id, poll_id, option_text) VALUES (?, ?, ?)`, ['opt-3', poll1Id, 'Farklı Teklif Toplansın']);

  // Cast sample votes
  runQuery(`INSERT INTO poll_votes (id, poll_id, unit_id, user_id, option_id, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['vote-1', poll1Id, 'unit-1', 'user-daire1', 'opt-1', now.toISOString()]);
  runQuery(`INSERT INTO poll_votes (id, poll_id, unit_id, user_id, option_id, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['vote-2', poll1Id, 'unit-3', 'user-daire3', 'opt-1', now.toISOString()]);
  runQuery(`INSERT INTO poll_votes (id, poll_id, unit_id, user_id, option_id, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['vote-3', poll1Id, 'unit-5', 'user-daire5', 'opt-2', now.toISOString()]);

  // Announcements
  runQuery(`
    INSERT INTO announcements (id, title, content, priority, target_audience, publish_date, end_date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'ann-1', 'Aylık Olağan Apartman Toplantısı', 'Sayın Kat Malikleri ve Sakinleri, Eylül ayı olağan toplantımız bu pazar saat 14:00\'te bina sığınağında yapılacaktır. Katılımınız önemle rica olunur.', 'high', 'all', `${currentMonth}-01`, `${currentMonth}-20`, now.toISOString()
  ]);

  runQuery(`
    INSERT INTO announcements (id, title, content, priority, target_audience, publish_date, end_date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'ann-2', 'Asansör Periyodik Bakımı Tamamlandı', 'Binamızın asansör yeşil etiket bakımı yapılmış ve güvenlik belgeleri yenilenmiştir.', 'normal', 'all', `${currentMonth}-04`, `${currentMonth}-30`, now.toISOString()
  ]);

  // Savings Goals
  runQuery(`
    INSERT INTO savings_goals (id, title, description, target_amount, priority, target_date, offer_amount, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sg-1', 'Güvenlik Kamera Sistemi Yenileme', '16 kanallı gece görüşlü IP kamera sistemi kurulumu.', 18000, 'high', '2026-12-31', 17500, now.toISOString()
  ]);

  runQuery(`
    INSERT INTO savings_goals (id, title, description, target_amount, priority, target_date, offer_amount, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sg-2', 'Bina Girişi ve Şifreli Kapı Yenileme', 'Paslanmaz çelik şifreli ve kartlı giriş kapısı yapılması.', 12000, 'medium', '2027-03-31', 11000, now.toISOString()
  ]);

  // Notifications
  for (let i = 1; i <= 12; i++) {
    runQuery(`
      INSERT INTO notifications (id, user_id, unit_id, title, message, type, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      `notif-${i}`, `user-daire${i}`, `unit-${i}`, `${currentMonth} Dönemi Aidat Tahakkuku`, 'Eylül ayı aidatınız 350 TL olarak hesabınıza tanımlanmıştır. Son ödeme tarihi ayın 5\'idir.', 'due_reminder', 0, now.toISOString()
    ]);
  }

  // Sample Suggestions for Fikir Kutusu / Öneriler
  runQuery(`
    INSERT INTO suggestions (id, user_id, user_name, unit_number, title, content, category, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sug-1', 'user-daire3', 'Ali Öztürk', 3, 'Bina Bahçesine Zaman Ayarlı Sulama Sistemi Kurulması', 'Yaz aylarında çimlerin ve diktiğimiz fidanların kurumaması için bahçeye zaman ayarlı otomatik sulama hortum sistemi kurulmasını teklif ediyorum.', 'Ortak Alan', 'active', now.toISOString()
  ]);

  runQuery(`
    INSERT INTO suggestions (id, user_id, user_name, unit_number, title, content, category, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sug-2', 'user-daire4', 'Zeynep Arslan', 4, 'Bina Girişine Geri Dönüşüm Kutuları Yerleştirilmesi', 'Kağıt, cam ve plastik atıkların ayrıştırılması için belediyemizden ücretsiz geri dönüşüm kutuları talep edip bina giriş sığınağı yanına koyalım.', 'Çevre & Temizlik', 'active', now.toISOString()
  ]);

  runQuery(`
    INSERT INTO suggestions (id, user_id, user_name, unit_number, title, content, category, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'sug-3', 'user-daire1', 'Mehmet Demir', 1, 'Çatı Arasına Isı Yalıtım Süngeri Döşenmesi', 'Kış ayları gelmeden önce çatı katındaki dairelerin ısınma maliyetini düşürmek için ortak bütçeyle serfer izolasyon süngeri serelim.', 'Enerji Tasarrufu', 'active', now.toISOString()
  ]);

  // Suggestion Votes
  runQuery(`INSERT INTO suggestion_votes (id, suggestion_id, user_id, unit_id, vote_type, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['sv-1', 'sug-1', 'user-daire1', 'unit-1', 'support', now.toISOString()]);
  runQuery(`INSERT INTO suggestion_votes (id, suggestion_id, user_id, unit_id, vote_type, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['sv-2', 'sug-1', 'user-daire3', 'unit-3', 'support', now.toISOString()]);
  runQuery(`INSERT INTO suggestion_votes (id, suggestion_id, user_id, unit_id, vote_type, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['sv-3', 'sug-1', 'user-daire5', 'unit-5', 'reject', now.toISOString()]);
  runQuery(`INSERT INTO suggestion_votes (id, suggestion_id, user_id, unit_id, vote_type, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['sv-4', 'sug-1', 'user-daire7', 'unit-7', 'support', now.toISOString()]);

  runQuery(`INSERT INTO suggestion_votes (id, suggestion_id, user_id, unit_id, vote_type, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['sv-5', 'sug-2', 'user-daire2', 'unit-2', 'support', now.toISOString()]);
  runQuery(`INSERT INTO suggestion_votes (id, suggestion_id, user_id, unit_id, vote_type, voted_at) VALUES (?, ?, ?, ?, ?, ?)`, ['sv-6', 'sug-2', 'user-daire4', 'unit-4', 'support', now.toISOString()]);

  // Sample Rule Agreements for Apartman Kuralları Taahhütnamesi
  const agreedUnits = [
    { uNum: 1, name: 'Mehmet Demir' },
    { uNum: 2, name: 'Caner Şahin' },
    { uNum: 3, name: 'Ali Öztürk' },
    { uNum: 6, name: 'Emine Aydın' },
    { uNum: 8, name: 'Selin Doğan' }
  ];

  for (const ag of agreedUnits) {
    runQuery(`
      INSERT INTO rule_agreements (id, unit_id, unit_number, user_id, user_name, agreed_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [`ra-${ag.uNum}`, `unit-${ag.uNum}`, ag.uNum, `user-daire${ag.uNum}`, ag.name, now.toISOString()]);
  }

  // Update vault initial balance in settings
  runQuery("UPDATE settings SET initial_balance = ? WHERE id = '1'", [currentVault]);

  saveDb();
}
