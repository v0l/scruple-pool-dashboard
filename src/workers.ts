import type { WorkerSummary, WorkerTotals } from './api';

export interface WorkerRow {
  name: string;
  online: boolean;
  sessions: number;
  hashrate: number;
  shareDifficulty: number;
  bestDifficulty: number;
  agent: string;
  connectedSecs: number;
  accepted: number;
  rejected: number;
  lastShareAt: number;
}

export function rejectRate(accepted: number, rejected: number): number {
  const total = accepted + rejected;
  return total === 0 ? 0 : (rejected / total) * 100;
}

export function formatRejectRate(accepted: number, rejected: number): string {
  if (accepted + rejected === 0) return 'n/a';
  const pct = rejectRate(accepted, rejected);
  if (pct === 0) return '0%';
  return pct < 0.1 ? '<0.1%' : `${pct.toFixed(pct < 10 ? 1 : 0)}%`;
}

export function mergeWorkers(live: WorkerSummary[], totals: WorkerTotals[]): WorkerRow[] {
  const rows = new Map<string, WorkerRow>();

  for (const t of totals) {
    rows.set(t.worker_name, {
      name: t.worker_name,
      online: false,
      sessions: 0,
      hashrate: 0,
      shareDifficulty: 0,
      bestDifficulty: 0,
      agent: '',
      connectedSecs: 0,
      accepted: t.accepted_shares,
      rejected: t.rejected_shares,
      lastShareAt: t.last_share_at,
    });
  }

  for (const w of live) {
    const name = (w.worker_name || w.worker_id).trim();
    const row = rows.get(name) ?? {
      name,
      online: false,
      sessions: 0,
      hashrate: 0,
      shareDifficulty: 0,
      bestDifficulty: 0,
      agent: '',
      connectedSecs: 0,
      accepted: 0,
      rejected: 0,
      lastShareAt: 0,
    };
    row.online = true;
    row.sessions += 1;
    row.hashrate += w.reported_hps;
    row.shareDifficulty = Math.max(row.shareDifficulty, w.share_difficulty);
    row.bestDifficulty = Math.max(row.bestDifficulty, w.best_difficulty);
    row.agent = row.agent || w.agent;
    row.connectedSecs = row.sessions === 1 ? w.connected_secs : Math.min(row.connectedSecs, w.connected_secs);
    rows.set(name, row);
  }

  return [...rows.values()].sort(
    (a, b) => Number(b.online) - Number(a.online) || b.accepted - a.accepted || a.name.localeCompare(b.name),
  );
}
