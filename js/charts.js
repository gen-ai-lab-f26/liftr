// Hand-drawn SVG charts in the LIFTR palette.
const P = '#6650B0';
const PD = '#513F90';
const B = '#2E7AD2';
const LAV = '#EAE6F4';
const LAV3 = '#D4CEE9';
const INK = '#0A0E24';
const MUTED = '#5B5F73';
const CORAL = '#E0674F';

function grad(id, a = P, b = B, vertical = false) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
}

/* Semicircle score gauge, 0 to 100 */
export function gauge(score, id = 'g') {
  const min = 0; const max = 100;
  const f = Math.max(0, Math.min(1, (score - min) / (max - min)));
  const cx = 150; const cy = 150; const r = 118;
  const pt = (t) => [cx + r * Math.cos(Math.PI - t * Math.PI), cy - r * Math.sin(Math.PI - t * Math.PI)];
  const [x0, y0] = pt(0); const [x1, y1] = pt(1); const [xv, yv] = pt(f);
  return `<svg class="chart" viewBox="0 0 300 176" role="img" aria-label="LIFTR Score ${score} out of 100">
  <defs>${grad(`${id}a`)}</defs>
  <path d="M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="${LAV}" stroke-width="22" stroke-linecap="round"/>
  ${f > 0.001 ? `<path d="M${x0} ${y0} A${r} ${r} 0 0 1 ${xv.toFixed(2)} ${yv.toFixed(2)}" fill="none" stroke="url(#${id}a)" stroke-width="22" stroke-linecap="round"/>` : ''}
  <circle cx="${xv.toFixed(2)}" cy="${yv.toFixed(2)}" r="13" fill="#FFFFFF" stroke="${PD}" stroke-width="4"/>
  <text x="${x0}" y="174" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}">0</text>
  <text x="${x1}" y="174" text-anchor="middle" font-size="12" font-weight="600" fill="${MUTED}">100</text>
</svg>`;
}

/* Line chart for weekly scores */
export function lineChart(points, id = 'l') {
  const W = 320; const H = 160; const L = 36; const R = 14; const T = 26; const Bt = 26;
  if (!points.length) return '';
  const vals = points.map((p) => p.value);
  let lo = Math.min(...vals) - 10; let hi = Math.max(...vals) + 10;
  lo = Math.max(0, Math.floor(lo / 10) * 10); hi = Math.min(100, Math.ceil(hi / 10) * 10);
  if (hi - lo < 20) { if (lo + 20 <= 100) hi = lo + 20; else lo = hi - 20; }
  const x = (i) => L + (i * (W - L - R)) / Math.max(1, points.length - 1);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - Bt);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1).toFixed(1)} ${H - Bt} L${x(0).toFixed(1)} ${H - Bt} Z`;
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  let dipIdx = -1; let dip = 0;
  points.forEach((p, i) => { if (i && p.value - points[i - 1].value < dip) { dip = p.value - points[i - 1].value; dipIdx = i; } });
  const last = points.length - 1;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Score by week, now ${vals[last]}">
  <defs>${grad(`${id}s`)}<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P}" stop-opacity=".26"/><stop offset="1" stop-color="${P}" stop-opacity="0"/></linearGradient></defs>
  ${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="${LAV3}" stroke-dasharray="3 5"/><text x="${L - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="${MUTED}">${t}</text>`).join('')}
  <path d="${area}" fill="url(#${id}f)"/>
  <path d="${line}" fill="none" stroke="url(#${id}s)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  ${points.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="${i === last ? 6.5 : 4.5}" fill="#FFFFFF" stroke="${i === last ? PD : P}" stroke-width="3"/>`).join('')}
  <text x="${x(last).toFixed(1)}" y="${(y(vals[last]) - 13).toFixed(1)}" text-anchor="end" font-size="13" font-weight="700" fill="${INK}">${vals[last]}</text>
  ${dipIdx > 0 && dip <= -8 ? `<text x="${x(dipIdx).toFixed(1)}" y="${(y(points[dipIdx].value) + 20).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#9A5B12">Slip week, ${dip}</text>` : ''}
  ${points.map((p, i) => `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="11" font-weight="${i === last ? 700 : 500}" fill="${i === last ? INK : MUTED}">${p.label}</text>`).join('')}
</svg>`;
}

/* Vertical bars by time of day */
export function bucketBars(buckets, id = 'b') {
  const W = 320; const H = 150; const T = 22; const Bt = 24; const gap = 8;
  const n = buckets.length;
  const bw = (W - gap * (n - 1)) / n;
  const max = Math.max(1, ...buckets.map((b) => b.n));
  const topN = Math.max(...buckets.map((b) => b.n));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="When cravings hit">
  <defs>${grad(`${id}t`, P, B, true)}</defs>
  ${buckets.map((b, i) => {
    const h = Math.max(6, ((H - T - Bt) * b.n) / max);
    const xx = i * (bw + gap);
    const yy = H - Bt - h;
    const top = b.n === topN && b.n > 0;
    return `<rect x="${xx.toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="9" fill="${top ? `url(#${id}t)` : (b.n ? LAV3 : LAV)}"/>
    ${b.n ? `<text x="${(xx + bw / 2).toFixed(1)}" y="${(yy - 7).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="${top ? PD : MUTED}">${b.n}</text>` : ''}
    <text x="${(xx + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10.5" font-weight="${top ? 700 : 500}" fill="${top ? INK : MUTED}">${b.label}</text>`;
  }).join('')}
</svg>`;
}

/* Last 7 days against the daily limit */
export function dayBars(days, id = 'd') {
  const W = 320; const H = 150; const T = 22; const Bt = 24; const gap = 12;
  const n = days.length;
  const bw = (W - gap * (n - 1)) / n;
  const max = Math.max(1, ...days.filter((d) => !d.before).map((d) => Math.max(d.value, d.limit)));
  const yv = (v) => H - Bt - ((H - T - Bt) * v) / max;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Last 7 days against your limit">
  <defs>${grad(`${id}t`, P, B, true)}</defs>
  ${days.map((d, i) => {
    const xx = i * (bw + gap);
    const over = d.value > d.limit;
    const h = d.value ? Math.max(6, H - Bt - yv(d.value)) : 6;
    const fill = !d.tracked ? LAV : over ? CORAL : (d.today ? `url(#${id}t)` : P);
    const ly = yv(d.limit);
    if (d.before) return `<rect x="${xx.toFixed(1)}" y="${(H - Bt - 6).toFixed(1)}" width="${bw.toFixed(1)}" height="6" rx="3" fill="${LAV}"/>
    <text x="${(xx + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="11" font-weight="500" fill="${MUTED}" opacity=".6">${d.label}</text>`;
    return `<rect x="${xx.toFixed(1)}" y="${(H - Bt - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="9" fill="${fill}" opacity="${d.tracked ? 1 : .8}"/>
    <line x1="${(xx - 3).toFixed(1)}" x2="${(xx + bw + 3).toFixed(1)}" y1="${ly.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3" opacity=".55"/>
    ${d.tracked ? `<text x="${(xx + bw / 2).toFixed(1)}" y="${(H - Bt - h - 7).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="${over ? '#9A3A26' : INK}">${d.value}</text>` : ''}
    <text x="${(xx + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="11" font-weight="${d.today ? 700 : 500}" fill="${d.today ? INK : MUTED}">${d.label}</text>`;
  }).join('')}
</svg>`;
}

/* Small progress ring */
export function ring(frac, label, id = 'r') {
  const r = 34; const c = 2 * Math.PI * r; const f = Math.max(0, Math.min(1, frac));
  return `<svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label="${label}">
  <defs>${grad(`${id}r`)}</defs>
  <circle cx="44" cy="44" r="${r}" fill="none" stroke="${LAV}" stroke-width="9"/>
  <circle cx="44" cy="44" r="${r}" fill="none" stroke="url(#${id}r)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 44 44)"/>
  <text x="44" y="50" text-anchor="middle" font-size="17" font-weight="700" fill="${INK}">${label}</text>
</svg>`;
}
