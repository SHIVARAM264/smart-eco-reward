/**
 * ============================================================
 *  EcoReward — Backend Server
 *  WhatsApp Integration via UltraMsg API
 *  - POST /api/booking  → saves booking, sends WA messages
 *  - GET  /api/stats    → returns today/month/all-time counts
 *  - Daily 7 PM cron    → sends summary report to admins
 * ============================================================
 */

const express    = require('express');
const cors       = require('cors');
const fs         = require('fs');
const path       = require('path');
const cron       = require('node-cron');
const fetch      = (...args) => import('node-fetch').then(({default: f}) => f(...args));

const app  = express();
const PORT = process.env.PORT || 3000;

// ── CONFIG ────────────────────────────────────────────────────
const CONFIG = {
  // ✅ ADMIN WHATSAPP NUMBERS (with country code, no +)
  adminNumbers: ['919035636616', '919535975999'],

  // ✅ UltraMsg credentials — sign up free at ultramsg.com
  //    After signup, copy your Instance ID and Token from the dashboard
  ultraMsg: {
    instanceId: 'YOUR_INSTANCE_ID',   // ✏️ PASTE your UltraMsg Instance ID here  (e.g. 'instance12345')
    token:      'YOUR_TOKEN_HERE',    // ✏️ PASTE your UltraMsg Token here        (e.g. 'abc123xyz...')
  },

  // ✅ Booking data storage file
  dbPath: path.join(__dirname, 'bookings.json'),
};
// ─────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));   // serve index.html and static files

// ── HELPERS ───────────────────────────────────────────────────

function loadDB() {
  if (!fs.existsSync(CONFIG.dbPath)) {
    fs.writeFileSync(CONFIG.dbPath, JSON.stringify({ bookings: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(CONFIG.dbPath, 'utf8'));
}

function saveDB(data) {
  fs.writeFileSync(CONFIG.dbPath, JSON.stringify(data, null, 2));
}

function generateBookingId() {
  const ts  = Date.now().toString().slice(-6);
  const rnd = Math.floor(Math.random() * 900 + 100);
  return `ECO-${ts}${rnd}`;
}

function formatDatetime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getTodayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function getMonthIST() {
  const now = new Date();
  const y   = now.toLocaleString('en-IN', { year: 'numeric', timeZone: 'Asia/Kolkata' });
  const m   = now.toLocaleString('en-IN', { month: '2-digit', timeZone: 'Asia/Kolkata' });
  return `${y}-${m}`;
}

function getStats(bookings) {
  const today = getTodayIST();
  const month = getMonthIST();

  const todayList = bookings.filter(b => b.createdAt.startsWith(today));
  const monthList = bookings.filter(b => b.createdAt.startsWith(month));

  const countByType = (list) => ({
    partner:  list.filter(b => b.bookingType === 'Partner').length,
    pilot:    list.filter(b => b.bookingType === 'Pilot Programme').length,
    deck:     list.filter(b => b.bookingType === 'Request Deck').length,
    investor: list.filter(b => b.bookingType === 'Investor').length,
  });

  return {
    total_today:     todayList.length,
    total_month:     monthList.length,
    total_all_time:  bookings.length,
    today_breakdown: countByType(todayList),
    pending_count:   bookings.filter(b => b.status === 'pending').length,
  };
}

// ── WHATSAPP SENDER ───────────────────────────────────────────

async function sendWhatsApp(to, message) {
  const { instanceId, token } = CONFIG.ultraMsg;

  // If not configured yet, log to console instead
  if (instanceId === 'YOUR_INSTANCE_ID') {
    console.log('\n📱 [WHATSAPP SIMULATION]');
    console.log(`   To: +${to}`);
    console.log(`   Message:\n${message}\n`);
    return { success: true, simulated: true };
  }

  try {
    const url  = `https://api.ultramsg.com/${instanceId}/messages/chat`;
    const body = new URLSearchParams({
      token,
      to:   `+${to}`,
      body: message,
    });

    const res  = await fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    const data = await res.json();
    console.log(`✅ WA sent to +${to}:`, data);
    return { success: true, data };
  } catch (err) {
    console.error(`❌ WA failed to +${to}:`, err.message);
    return { success: false, error: err.message };
  }
}

// ── MESSAGE TEMPLATES ─────────────────────────────────────────

function adminMessage(booking, stats) {
  return `🌿 *EcoReward – New Booking Alert!*

📋 *Booking Details:*
👤 Name: ${booking.userName}
📞 Phone: +91${booking.userPhone}
📧 Email: ${booking.userEmail}
🏢 Organisation: ${booking.orgName}
📍 Location: ${booking.city}
🗂️ Booking Type: *${booking.bookingType}*
   _(Partner / Pilot Programme / Request Deck / Investor)_
📅 Date & Time: ${formatDatetime(booking.createdAt)}
🔢 Booking ID: #${booking.bookingId}

📊 *Tracker Update:*
✅ Total Bookings Today: ${stats.total_today}
✅ Total Bookings This Month: ${stats.total_month}
✅ All-Time Bookings: ${stats.total_all_time}

━━━━━━━━━━━━━━━━━━━
🔔 Please follow up within 24 hours.`;
}

function userConfirmationMessage(booking) {
  return `🌿 *Welcome to EcoReward!*

Hi ${booking.userName}, your booking is confirmed! ✅

🔢 Booking ID: #${booking.bookingId}
📅 Date: ${formatDatetime(booking.createdAt)}
🏢 Type: ${booking.bookingType}

We're excited to have you onboard India's first smart waste reward network!

Our team will reach you within 24 hours.

📞 For queries, contact us:
👉 9035636616 | 9535975999

♻️ *Together, let's make waste worthwhile!*
— Team EcoReward`;
}

function dailySummaryMessage(stats, date) {
  return `📊 *EcoReward – Daily Booking Summary*
📅 Date: ${date}

━━━━━━━━━━━━━━━━━━━
📥 *New Bookings Today:* ${stats.total_today}
🤝 Partners: ${stats.today_breakdown.partner}
🏫 Pilot Programmes: ${stats.today_breakdown.pilot}
📊 Deck Requests: ${stats.today_breakdown.deck}
💼 Investor Enquiries: ${stats.today_breakdown.investor}

━━━━━━━━━━━━━━━━━━━
📈 *This Month Total:* ${stats.total_month}
🏆 *All-Time Total:* ${stats.total_all_time}

━━━━━━━━━━━━━━━━━━━
🕐 *Pending Follow-ups:* ${stats.pending_count}
⚠️ Please clear all pending follow-ups by tomorrow.

— EcoReward Auto Report 🌿`;
}

// ── API ROUTES ────────────────────────────────────────────────

// POST /api/booking — submit new booking
app.post('/api/booking', async (req, res) => {
  const { userName, userPhone, userEmail, orgName, city, bookingType, preferredDate, userMessage } = req.body;

  // Validation
  if (!userName || !userPhone || !userEmail || !orgName || !city || !bookingType) {
    return res.status(400).json({ success: false, error: 'Missing required fields.' });
  }
  if (!/^\d{10}$/.test(userPhone)) {
    return res.status(400).json({ success: false, error: 'Invalid phone number.' });
  }

  // Save booking
  const db      = loadDB();
  const bookingId = generateBookingId();
  const booking = {
    bookingId,
    userName:    userName.trim(),
    userPhone:   userPhone.trim(),
    userEmail:   userEmail.trim().toLowerCase(),
    orgName:     orgName.trim(),
    city:        city.trim(),
    bookingType: bookingType.trim(),
    preferredDate: preferredDate || null,
    userMessage:   userMessage?.trim() || '',
    status:        'pending',
    createdAt:     new Date().toISOString(),
  };

  db.bookings.push(booking);
  saveDB(db);

  const stats = getStats(db.bookings);

  console.log(`\n📋 New Booking: #${bookingId} — ${userName} (${bookingType})`);

  // Send WhatsApp messages (non-blocking)
  const waJobs = [
    // Admin 1
    sendWhatsApp(CONFIG.adminNumbers[0], adminMessage(booking, stats)),
    // Admin 2
    sendWhatsApp(CONFIG.adminNumbers[1], adminMessage(booking, stats)),
    // User confirmation
    sendWhatsApp(`91${userPhone}`, userConfirmationMessage(booking)),
  ];
  Promise.allSettled(waJobs).then(results => {
    results.forEach((r, i) => {
      if (r.status === 'rejected') console.error(`WA job ${i} failed:`, r.reason);
    });
  });

  return res.json({
    success: true,
    bookingId,
    message: 'Booking confirmed! WhatsApp messages are being sent.',
    booking,
    stats,
  });
});

// GET /api/stats — get current stats
app.get('/api/stats', (req, res) => {
  const db    = loadDB();
  const stats = getStats(db.bookings);
  res.json({ success: true, stats });
});

// GET /api/bookings — list all bookings (admin)
app.get('/api/bookings', (req, res) => {
  const db = loadDB();
  res.json({ success: true, total: db.bookings.length, bookings: db.bookings });
});

// PATCH /api/booking/:id/status — mark as followed up
app.patch('/api/booking/:id/status', (req, res) => {
  const { id }     = req.params;
  const { status } = req.body;
  const db         = loadDB();
  const booking    = db.bookings.find(b => b.bookingId === id);
  if (!booking) return res.status(404).json({ success: false, error: 'Booking not found.' });
  booking.status = status || 'followed_up';
  saveDB(db);
  res.json({ success: true, booking });
});

// ── DAILY 7 PM SCHEDULED REPORT ───────────────────────────────
// Cron: "0 19 * * *" = every day at 7:00 PM IST
cron.schedule('0 19 * * *', async () => {
  console.log('\n🕖 [CRON] Sending daily 7 PM summary report...');
  const db    = loadDB();
  const stats = getStats(db.bookings);
  const today = new Date().toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'long',
  });

  const msg = dailySummaryMessage(stats, today);

  for (const number of CONFIG.adminNumbers) {
    await sendWhatsApp(number, msg);
  }
  console.log('✅ Daily report sent.\n');
}, { timezone: 'Asia/Kolkata' });

// ── START SERVER ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║   🌿 EcoReward Backend Server — ONLINE       ║');
  console.log(`║   📡 Listening on http://localhost:${PORT}      ║`);
  console.log('║   📲 WhatsApp: UltraMsg integration ready    ║');
  console.log('║   🕖 Daily 7 PM report cron scheduled        ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  if (CONFIG.ultraMsg.instanceId === 'YOUR_INSTANCE_ID') {
    console.log('⚠️  WhatsApp is in SIMULATION mode.');
    console.log('   Configure your UltraMsg Instance ID and Token in server.js');
    console.log('   Sign up free at: https://ultramsg.com\n');
  }
});
