import type { HashratePoint } from './api';
import { formatHashrate } from './format';

const W = 640;
const H = 180;
const PAD_L = 8;
const PAD_R = 8;
const PAD_T = 10;
const PAD_B = 22;

export function HashrateChart({ points }: { points: HashratePoint[] }) {
  if (points.length < 2) {
    return <div class="empty">Collecting hashrate history…</div>;
  }
  const maxV = Math.max(1, ...points.map((p) => p.hashrate_hps));
  const t0 = points[0]!.timestamp;
  const t1 = points[points.length - 1]!.timestamp;
  const span = Math.max(1, t1 - t0);
  const x = (t: number) => PAD_L + ((t - t0) / span) * (W - PAD_L - PAD_R);
  const y = (v: number) => PAD_T + (1 - v / maxV) * (H - PAD_T - PAD_B);
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.timestamp).toFixed(1)},${y(p.hashrate_hps).toFixed(1)}`).join(' ');
  const area = `${line} L${x(t1).toFixed(1)},${H - PAD_B} L${x(t0).toFixed(1)},${H - PAD_B} Z`;
  const hours = Math.round(span / 3600);

  return (
    <figure class="chart" aria-label="Pool hashrate history">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img">
        <path d={area} class="chart-area" />
        <path d={line} class="chart-line" />
        <line x1={PAD_L} x2={W - PAD_R} y1={H - PAD_B} y2={H - PAD_B} class="chart-axis" />
      </svg>
      <figcaption>
        <span>{hours > 0 ? `${hours}h ago` : 'start'}</span>
        <span>peak {formatHashrate(maxV)}</span>
        <span>now</span>
      </figcaption>
    </figure>
  );
}
