const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');
const cron = require('node-cron');

const DB_PATH = path.join(__dirname, 'db', 'tasks.json');

function readDB() {
  if (!fs.existsSync(DB_PATH)) return { courses: [], tasks: [] };
  const raw = fs.readFileSync(DB_PATH);
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// default recipient (user provided). Can be overridden by TM_RECIPIENTS env var
const DEFAULT_RECIPIENT = process.env.TM_RECIPIENTS || '6281319133271';

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { headless: true }
});

client.on('qr', qr => {
  console.log('Scan this QR with your WhatsApp app:');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('WA Client ready!');
});

client.initialize();

async function sendReminder(toNumber, message) {
  try {
    const chatId = toNumber.includes('@') ? toNumber : `${toNumber}@c.us`;
    await client.sendMessage(chatId, message);
    console.log('Sent reminder to', chatId);
  } catch (err) {
    console.error('Failed to send reminder', err?.message || err);
  }
}

// Scheduler: check every 10 minutes for higher reactivity
cron.schedule('*/10 * * * *', async () => {
  console.log('[cron] Checking tasks...', new Date().toISOString());
  const db = readDB();
  const now = new Date();

  for (const task of db.tasks) {
    const deadline = new Date(task.deadline);
    const diffMs = deadline - now;
    const diffDaysFloat = diffMs / (1000 * 60 * 60 * 24);
    const diffHours = Math.ceil(diffMs / (1000*60*60));
    // remindDays is array in days (e.g. [2,1]) but we also allow hour-based small testing like remindDays: [0.04]
    for (const d of (task.remindDays || [2,1])) {
      // allow fractional days (hours)
      const targetMs = d * 24 * 60 * 60 * 1000;
      // if difference is within this hour window ±10 minutes (600000 ms)
      if (Math.abs(diffMs - targetMs) < 600000 && !(task.notified||[]).includes(d)) {
        const course = (db.courses||[]).find(c=>c.id===task.courseId);
        const msg = `📚 *Reminder TaskMate*\nMata Kuliah: ${course?course.name:'(Unknown)'}\nTugas: ${task.title}\nDeadline: ${deadline.toLocaleString()} (H-${d})\n\nJangan lupa kerjain ya!`;
        const recipients = (process.env.TM_RECIPIENTS || DEFAULT_RECIPIENT).split(',').map(s=>s.trim()).filter(Boolean);
        for (const r of recipients) {
          await sendReminder(r, msg);
        }
        task.notified = task.notified || [];
        task.notified.push(d);
      }
    }
  }
  writeDB(db);
});

client.on('message', async msg => {
  const body = msg.body?.toLowerCase()||'';
  if (body === 'taskmate status') {
    const db = readDB();
    await msg.reply(`TaskMate: ${db.courses.length} courses, ${db.tasks.length} tasks`);
  }
});
