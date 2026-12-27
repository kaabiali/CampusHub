import { isDbUp } from '../db.js';
import { config } from '../config.js';
import { mlStats } from '../lib/pricing.js';

async function pingMl() {
  try {
    const res = await fetch(`${config.mlUrl}/health`, { signal: AbortSignal.timeout(1000) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getHealth(req, res) {
  const db = isDbUp();
  const ml = await pingMl();
  res.status(db ? 200 : 503).json({ ok: db, db, ml, mlFallbackCount: mlStats.fallbackCount, uptime: Math.round(process.uptime()) });
}
