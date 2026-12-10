import { useEffect, useState } from 'preact/hooks';
import { fetchMiner, type MinerLookup } from './api';
import { formatCount, formatDuration, formatHashrate, formatXsl, looksLikeAddress, timeAgo } from './format';
import { Stat } from './dashboard';
import { navigate } from './hooks';
import { Link } from './link';

const STORAGE_KEY = 'scruple-pool-address';

function addressFromRoute(): string {
  const m = window.location.pathname.match(/^\/miner\/(.+?)\/?$/);
  return m ? decodeURIComponent(m[1]!) : '';
}

export function Miner() {
  const [input, setInput] = useState(() => addressFromRoute() || localStorage.getItem(STORAGE_KEY) || '');
  const [address, setAddress] = useState(() => addressFromRoute());
  const [result, setResult] = useState<MinerLookup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    const load = async () => {
      setBusy(true);
      try {
        const r = await fetchMiner(address);
        if (!cancelled) {
          setResult(r);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setBusy(false);
      }
    };
    void load();
    const id = setInterval(() => void load(), 15_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [address]);

  const submit = (e: Event) => {
    e.preventDefault();
    const v = input.trim();
    if (!looksLikeAddress(v)) {
      setError('That does not look like a Scruple address.');
      setResult(null);
      return;
    }
    localStorage.setItem(STORAGE_KEY, v);
    setError(null);
    setResult(null);
    setAddress(v);
    navigate(`/miner/${encodeURIComponent(v)}`, true);
  };

  const hashrate = result ? result.active_workers.reduce((sum, w) => sum + w.reported_hps, 0) : 0;
  const rejectPct =
    result && result.account.accepted_shares + result.account.rejected_shares > 0
      ? (result.account.rejected_shares / (result.account.accepted_shares + result.account.rejected_shares)) * 100
      : 0;

  return (
    <>
      <section class="card">
        <h2>Miner lookup</h2>
        <form class="lookup" onSubmit={submit}>
          <label class="field grow">
            <span>Your payout address</span>
            <input
              type="text"
              autocomplete="off"
              autocapitalize="off"
              spellcheck={false}
              placeholder="xsl1p…"
              value={input}
              onInput={(e) => setInput((e.target as HTMLInputElement).value)}
            />
          </label>
          <button type="submit" class="primary" disabled={busy}>
            {busy ? 'Looking up…' : 'Look up'}
          </button>
        </form>
        <p class="hint">The full address is required. Worker stats are private to whoever knows it.</p>
        {error ? <div class="error">{error}</div> : null}
      </section>

      {result && !result.found ? (
        <section class="card">
          <div class="empty">
            No shares from this address yet. Start mining with the <Link href="/connect">connect steps</Link> and check again in a minute.
          </div>
        </section>
      ) : null}

      {result && result.found ? (
        <>
          <section class="stats">
            <Stat label="Hashrate (reported)" value={formatHashrate(hashrate)} sub={`${result.active_workers.length} active workers`} />
            <Stat label="Pending balance" value={`${formatXsl(result.account.pending_grains)} XSL`} />
            <Stat label="Total paid" value={`${formatXsl(result.account.paid_grains)} XSL`} />
            <Stat
              label="Next block share"
              value={`${result.estimated_pplns_share_pct.toFixed(2)}%`}
              sub={`about ${formatXsl(result.estimated_next_block_grains)} XSL`}
            />
            <Stat label="Accepted shares" value={result.account.accepted_shares.toLocaleString('en')} sub={`${rejectPct.toFixed(1)}% rejected`} />
            <Stat
              label="Best share"
              value={formatCount(result.account.best_difficulty)}
              sub={result.account.best_difficulty_agent || undefined}
            />
            <Stat label="Blocks found" value={`${result.account.blocks_found}`} />
            <Stat label="Last seen" value={timeAgo(result.account.last_seen)} />
          </section>

          <section class="card">
            <h2>Workers</h2>
            {result.active_workers.length === 0 ? (
              <div class="empty">No workers connected right now.</div>
            ) : (
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Worker</th>
                      <th class="num">Hashrate</th>
                      <th class="num">Share diff</th>
                      <th class="num hide-narrow">Best</th>
                      <th class="hide-narrow">Client</th>
                      <th class="num">Online</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.active_workers.map((w) => (
                      <tr key={w.worker_id}>
                        <td>{w.worker_name || w.worker_id}</td>
                        <td class="num">{formatHashrate(w.reported_hps)}</td>
                        <td class="num">{formatCount(w.share_difficulty)}</td>
                        <td class="num hide-narrow">{formatCount(w.best_difficulty)}</td>
                        <td class="hide-narrow">{w.agent}</td>
                        <td class="num">{formatDuration(w.connected_secs)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </>
  );
}
