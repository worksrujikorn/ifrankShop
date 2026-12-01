#!/usr/bin/env node
// Keep data/products.json and the live menu in step.
//
//   node scripts/menu.mjs status   where the live menu comes from, and what differs from the file
//   node scripts/menu.mjs pull     copy the live menu into data/products.json (run before editing)
//   node scripts/menu.mjs push     publish data/products.json to the live menu (needs the admin password)
//
// The shop serves the menu saved from /admin (Redis) when there is one, and falls back to
// data/products.json otherwise. While nothing has been saved from /admin, a git push is enough;
// once something has, `push` is what makes file edits show up.
//
// Env: IFRANK_URL (default https://ifrank-shop.vercel.app), IFRANK_ADMIN_PASSWORD (else asked for).
import { readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';

const BASE = (process.env.IFRANK_URL || 'https://ifrank-shop.vercel.app').replace(/\/$/, '');
const FILE = new URL('../data/products.json', import.meta.url);

async function live() {
  const r = await fetch(`${BASE}/api/products`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`GET /api/products → ${r.status}`);
  return r.json(); // { storage, updatedAt, data }
}
const local = async () => JSON.parse(await readFile(FILE, 'utf8'));

function diff(from, to) {
  const out = [];
  const byId = (d) => new Map((d.products || []).map((p) => [p.id, p]));
  const a = byId(from), b = byId(to);
  for (const [id, p] of b) if (!a.has(id)) out.push(`+ ${p.name}`);
  for (const [id, p] of a) if (!b.has(id)) out.push(`- ${p.name}`);
  for (const [id, p] of b) {
    const q = a.get(id);
    if (!q) continue;
    const keys = [...new Set([...Object.keys(p), ...Object.keys(q)])].filter((k) => JSON.stringify(p[k]) !== JSON.stringify(q[k]));
    if (keys.length) out.push(`~ ${p.name}: ${keys.join(', ')}`);
  }
  for (const k of ['settings', 'categories']) if (JSON.stringify(from[k]) !== JSON.stringify(to[k])) out.push(`~ ${k}`);
  return out;
}

async function ask(q, hidden = false) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  if (hidden) rl._writeToOutput = (s) => { if (s.includes(q)) rl.output.write(s); };
  const a = await rl.question(q);
  rl.close();
  if (hidden) process.stdout.write('\n');
  return a.trim();
}

const cmd = process.argv[2];
const L = await live();
const fromAdmin = Boolean(L.updatedAt);
console.log(`${BASE}: menu comes from ${fromAdmin ? `/admin (saved ${L.updatedAt})` : 'data/products.json (nothing saved from /admin)'}`);

if (cmd === 'status' || !cmd) {
  const d = diff(L.data, await local());
  console.log(d.length ? `file differs from live:\n  ${d.join('\n  ')}` : 'file matches live.');
} else if (cmd === 'pull') {
  await writeFile(FILE, JSON.stringify(L.data, null, 2) + '\n');
  console.log('data/products.json ← live menu');
} else if (cmd === 'push') {
  const data = await local();
  const d = diff(L.data, data);
  if (!d.length) { console.log('nothing to publish — live already matches the file.'); process.exit(0); }
  console.log(`will change on the live shop:\n  ${d.join('\n  ')}`);
  if (!fromAdmin) console.log('note: nothing is saved from /admin yet, so `git push` alone would also publish this.');
  if ((await ask('publish? [y/N] ')).toLowerCase() !== 'y') process.exit(1);
  const pw = process.env.IFRANK_ADMIN_PASSWORD || await ask('admin password: ', true);
  const r = await fetch(`${BASE}/api/products`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': pw }, body: JSON.stringify({ data }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error(`failed: ${j.error || r.status}`); process.exit(1); }
  console.log(`published ✓ (${j.updatedAt})`);
} else {
  console.error('usage: node scripts/menu.mjs status | pull | push');
  process.exit(2);
}
