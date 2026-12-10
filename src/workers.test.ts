import { describe, expect, test } from 'bun:test';
import type { WorkerSummary, WorkerTotals } from './api';
import { formatRejectRate, mergeWorkers, rejectRate } from './workers';

const live = (name: string, hps: number, secs = 60, id = name): WorkerSummary => ({
  worker_id: id,
  address_short: 'xsl1p…',
  worker_name: name,
  agent: 'scruple/0.0.6',
  reported_hps: hps,
  share_difficulty: 1000,
  best_difficulty: 5000,
  connected_secs: secs,
});

const total = (name: string, accepted: number, rejected: number, last = 100): WorkerTotals => ({
  worker_name: name,
  accepted_shares: accepted,
  rejected_shares: rejected,
  accepted_work: accepted * 1000,
  last_share_at: last,
  online: false,
});

describe('workers', () => {
  test('rejectRate handles zero shares and plain ratios', () => {
    expect(rejectRate(0, 0)).toBe(0);
    expect(rejectRate(90, 10)).toBe(10);
  });

  test('formatRejectRate is readable at the extremes', () => {
    expect(formatRejectRate(0, 0)).toBe('n/a');
    expect(formatRejectRate(500, 0)).toBe('0%');
    expect(formatRejectRate(100000, 1)).toBe('<0.1%');
    expect(formatRejectRate(98, 2)).toBe('2.0%');
    expect(formatRejectRate(50, 50)).toBe('50%');
  });

  test('a live worker is joined with its stored totals', () => {
    const rows = mergeWorkers([live('rig-1', 5000)], [total('rig-1', 120, 3)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'rig-1', online: true, accepted: 120, rejected: 3, hashrate: 5000 });
  });

  test('two live sessions with one name become one row with summed hashrate', () => {
    const rows = mergeWorkers([live('ripper', 11000, 800, 'a'), live('ripper', 9800, 250, 'b')], [total('ripper', 400, 0)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sessions: 2, hashrate: 20800, accepted: 400, connectedSecs: 250 });
  });

  test('offline workers stay listed with their history', () => {
    const rows = mergeWorkers([live('on', 1)], [total('on', 1, 0), total('gone', 50, 5, 90)]);
    expect(rows.map((r) => [r.name, r.online])).toEqual([
      ['on', true],
      ['gone', false],
    ]);
    expect(rows[1]).toMatchObject({ accepted: 50, rejected: 5, hashrate: 0, lastShareAt: 90 });
  });

  test('a live worker with no stored totals yet shows zero shares', () => {
    const rows = mergeWorkers([live('new', 10)], []);
    expect(rows[0]).toMatchObject({ online: true, accepted: 0, rejected: 0 });
  });

  test('online workers sort first, then by accepted shares', () => {
    const rows = mergeWorkers([live('b', 1), live('a', 1)], [total('a', 5, 0), total('b', 9, 0), total('c', 99, 0)]);
    expect(rows.map((r) => r.name)).toEqual(['b', 'a', 'c']);
  });
});
