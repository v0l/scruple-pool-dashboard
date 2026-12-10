import { useState } from 'preact/hooks';
import {
  fetchBlocks,
  fetchPayouts,
  fetchStats,
  type PoolBlock,
  type PoolPayout,
  type PoolStats,
} from './api';
import { HashrateChart } from './chart';
import {
  formatBps,
  formatCount,
  formatDuration,
  formatHashrate,
  formatXsl,
  formatXslShort,
  shortHash,
  timeAgo,
} from './format';
import { usePoll } from './hooks';

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div class="stat">
      <div class="stat-label">{label}</div>
      <div class="stat-value">{value}</div>
      {sub ? <div class="stat-sub">{sub}</div> : null}
    </div>
  );
}

function Stats({ s }: { s: PoolStats }) {
  const eta = s.expected_block_eta_secs > 0 ? formatDuration(s.expected_block_eta_secs) : 'n/a';
  return (
    <section class="stats">
      <Stat label="Pool hashrate" value={formatHashrate(s.pool_hashrate_hps)} sub={`1h avg ${formatHashrate(s.pool_hashrate_1h_hps)}`} />
      <Stat label="Network hashrate" value={formatHashrate(s.network_hashrate_hps)} sub={`pool share ${s.pool_network_share_pct.toFixed(1)}%`} />
      <Stat label="Miners / workers" value={`${s.unique_miners_connected} / ${s.active_workers}`} />
      <Stat label="Height" value={s.height.toLocaleString('en')} sub={`last block ${timeAgo(s.last_block_timestamp)}`} />
      <Stat label="Round effort" value={`${s.current_effort_pct.toFixed(0)}%`} sub={`next block about ${eta}`} />
      <Stat label="Blocks found" value={`${s.blocks_found}`} sub={`${s.blocks_confirmed} confirmed`} />
      <Stat label="Pool fee" value={formatBps(s.fee_bps)} sub={`min payout ${formatXsl(s.min_payout_grains)} XSL`} />
      <Stat label="Total paid" value={`${formatXslShort(s.total_paid_grains)} XSL`} sub={`block reward ${formatXsl(s.block_reward_grains)} XSL`} />
    </section>
  );
}

function Blocks({ blocks }: { blocks: PoolBlock[] }) {
  if (blocks.length === 0) return <div class="empty">No blocks found yet.</div>;
  return (
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Height</th>
            <th>Status</th>
            <th class="num">Reward</th>
            <th class="num hide-narrow">Effort</th>
            <th>Found</th>
            <th class="hide-narrow">Hash</th>
          </tr>
        </thead>
        <tbody>
          {blocks.slice(0, 15).map((b) => (
            <tr key={`${b.height}-${b.hash_hex}`}>
              <td>{b.height.toLocaleString('en')}</td>
              <td>
                <span class={`badge ${b.status}`}>{b.status}</span>
              </td>
              <td class="num">{formatXsl(b.reward_grains)}</td>
              <td class="num hide-narrow">{b.effort_pct.toFixed(0)}%</td>
              <td>{timeAgo(b.timestamp)}</td>
              <td class="mono hide-narrow">{shortHash(b.hash_hex, 6)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Payouts({ payouts }: { payouts: PoolPayout[] }) {
  if (payouts.length === 0) return <div class="empty">No payouts sent yet.</div>;
  return (
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Sent</th>
            <th class="num">Total</th>
            <th class="num">Miners</th>
            <th class="hide-narrow">Txid</th>
          </tr>
        </thead>
        <tbody>
          {payouts.slice(0, 10).map((p) => (
            <tr key={p.id}>
              <td>{timeAgo(p.timestamp)}</td>
              <td class="num">{formatXsl(p.total_grains)}</td>
              <td class="num">{p.recipient_count}</td>
              <td class="mono hide-narrow">{shortHash(p.txid_hex, 6)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Agents({ s }: { s: PoolStats }) {
  if (s.client_agents.length === 0) return <div class="empty">No miners connected.</div>;
  return (
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Client</th>
            <th class="num">Workers</th>
            <th class="num">Hashrate</th>
            <th class="num">Best share</th>
          </tr>
        </thead>
        <tbody>
          {s.client_agents.map((a) => (
            <tr key={a.agent}>
              <td>{a.agent}</td>
              <td class="num">{a.workers}</td>
              <td class="num">{formatHashrate(a.hashrate_hps)}</td>
              <td class="num">{formatCount(a.best_difficulty)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HighScores({ s }: { s: PoolStats }) {
  if (s.high_scores.length === 0) return <div class="empty">No shares yet.</div>;
  return (
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th class="num">Difficulty</th>
            <th>Client</th>
            <th>When</th>
          </tr>
        </thead>
        <tbody>
          {s.high_scores.slice(0, 10).map((h) => (
            <tr key={h.rank}>
              <td>{h.rank}</td>
              <td class="num">{formatCount(h.best_difficulty)}</td>
              <td>{h.agent}</td>
              <td>{timeAgo(h.timestamp)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Dashboard() {
  const stats = usePoll(fetchStats, 10_000);
  const blocks = usePoll(fetchBlocks, 30_000);
  const payouts = usePoll(fetchPayouts, 30_000);
  const [tab, setTab] = useState<'blocks' | 'payouts' | 'clients' | 'scores'>('blocks');

  if (stats.loading) return <div class="empty">Loading pool stats…</div>;
  if (!stats.data) return <div class="error">Pool API unreachable: {stats.error}</div>;
  const s = stats.data;

  return (
    <>
      {stats.error ? <div class="error">Showing the last stats received. Refresh failed: {stats.error}</div> : null}
      <Stats s={s} />
      <section class="card">
        <h2>Pool hashrate</h2>
        <HashrateChart points={s.hashrate_history} />
      </section>
      <section class="card">
        <div class="tabs" role="tablist">
          {(
            [
              ['blocks', 'Blocks'],
              ['payouts', 'Payouts'],
              ['clients', 'Clients'],
              ['scores', 'Best shares'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} class={tab === id ? 'tab active' : 'tab'} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        {tab === 'blocks' ? <Blocks blocks={blocks.data ?? []} /> : null}
        {tab === 'payouts' ? <Payouts payouts={payouts.data ?? []} /> : null}
        {tab === 'clients' ? <Agents s={s} /> : null}
        {tab === 'scores' ? <HighScores s={s} /> : null}
      </section>
    </>
  );
}
