// iFrank — visitor counter (Vercel Serverless Function)
//
// POST /api/visits  → count one visit (the shop sends this at most once per device per day)
// GET  /api/visits  → { total, today, days: [{ date, n }] } for the last 14 days
//
// Counts are kept in Redis: a running total plus one counter per Bangkok day
// (day counters expire after 60 days). Without Redis it answers with zeros.

const crypto = require('crypto');
const { kv, HAS_KV } = require('./_lib');

const TOTAL = 'ifrank:visits:total';
const DAY = (d) => `ifrank:visits:day:${d}`;
const SEEN = (d, who) => `ifrank:visits:seen:${d}:${who}`; // one count per IP per Bangkok day

const bkkDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
const lastDays = (n) => Array.from({ length: n }, (_, i) => bkkDate(new Date(Date.now() - i * 864e5)));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      if (!HAS_KV) return res.status(200).json({ ok: false });
      const today = bkkDate();
      // count each IP once per day, so calling the endpoint directly can't inflate the numbers
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
      const who = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
      const fresh = await kv(['SET', SEEN(today, who), '1', 'NX', 'EX', 2 * 86400]);
      if (!fresh) return res.status(200).json({ ok: false, counted: false });
      const total = await kv(['INCR', TOTAL]);
      const n = await kv(['INCR', DAY(today)]);
      if (n === 1) await kv(['EXPIRE', DAY(today), 60 * 86400]);
      return res.status(200).json({ ok: true, total, today: n });
    }
    if (req.method === 'GET') {
      if (!HAS_KV) return res.status(200).json({ total: 0, today: 0, days: [] });
      const dates = lastDays(14);
      const [total, ...counts] = await Promise.all([kv(['GET', TOTAL]), ...dates.map((d) => kv(['GET', DAY(d)]))]);
      const days = dates.map((date, i) => ({ date, n: Number(counts[i]) || 0 }));
      return res.status(200).json({ total: Number(total) || 0, today: days[0].n, days });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
};
