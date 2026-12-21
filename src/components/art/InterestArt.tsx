// From portfolio_v2 (src/components/art/InterestArt.tsx), with its single dark theme.
import { useEffect, useRef } from 'react';

export type InterestKey = 'ml_systems' | 'harness_engineering' | 'agentic_programming' | 'dp' | 'model_engineering';

interface Palette {
  ink: string;
  accent: string;
  muted: string;
  paper: string;
  font: string;
}

/** Draws one frame of a scene, `t` seconds after it started, on a W x H canvas in CSS pixels. */
type Scene = (ctx: CanvasRenderingContext2D, W: number, H: number, t: number, c: Palette) => void;

const TAU = Math.PI * 2;
/** Size the scenes are drawn for, in CSS pixels; bigger canvases scale them up. */
const REFERENCE = [480, 240] as const;
/** Stable pseudo-random number in [0, 1) for an integer. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const label = (ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, align: CanvasTextAlign = 'left', color = c.muted) => {
  ctx.font = c.font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
};

const box = (ctx: CanvasRenderingContext2D, c: Palette, x: number, y: number, w: number, h: number, text: string, lit = 0) => {
  ctx.fillStyle = c.paper;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  if (lit > 0) {
    ctx.globalAlpha = lit;
    ctx.fillStyle = c.accent;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 1;
  ctx.strokeRect(x - w / 2 + 0.5, y - h / 2 + 0.5, w - 1, h - 1);
  label(ctx, c, text, x, y + 0.5, 'center', c.ink);
};

/** ML systems: a signal quantised to fewer and fewer bits. */
const quantize: Scene = (ctx, W, H, t, c) => {
  const BITS = [8, 4, 3, 2];
  const bits = BITS[Math.floor(t / 1.8) % BITS.length]!;
  const levels = 2 ** bits;
  const x0 = 20;
  const x1 = W - 20;
  const top = 34;
  const bottom = H - 22;
  const yOf = (v: number) => bottom - ((v + 1) / 2) * (bottom - top);
  const signal = (u: number) =>
    0.55 * Math.sin(u * TAU * 1.2 + t * 1.1) + 0.3 * Math.sin(u * TAU * 2.9 - t * 0.7) + 0.12 * Math.sin(u * TAU * 6.5 + t * 1.9);

  // Quantisation levels.
  if (levels <= 16) {
    ctx.strokeStyle = c.muted;
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([2, 4]);
    for (let k = 0; k < levels; k++) {
      const y = yOf((k / (levels - 1)) * 2 - 1);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // The full-precision signal...
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    const y = yOf(signal(u) / 1.05);
    if (i) ctx.lineTo(x0 + u * (x1 - x0), y);
    else ctx.moveTo(x0, y);
  }
  ctx.stroke();

  // ...and what is left of it at this width.
  const steps = 44;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < steps; i++) {
    const u = (i + 0.5) / steps;
    const v = signal(u) / 1.05;
    const q = (Math.round(((v + 1) / 2) * (levels - 1)) / (levels - 1)) * 2 - 1;
    const xa = x0 + (i / steps) * (x1 - x0);
    const xb = x0 + ((i + 1) / steps) * (x1 - x0);
    if (i) ctx.lineTo(xa, yOf(q));
    else ctx.moveTo(xa, yOf(q));
    ctx.lineTo(xb, yOf(q));
  }
  ctx.stroke();
  ctx.lineWidth = 1;

  label(ctx, c, 'FP32', x0, 16, 'left', c.ink);
  label(ctx, c, `INT${bits}  ·  ${levels} LEVELS`, x1, 16, 'right', c.accent);
};

/** One step of an agent run, on the run's own clock (0 to about 0.85). */
interface Span {
  name: string;
  kind: 'llm' | 'tool' | 'check';
  start: number;
  end: number;
  ok?: boolean;
  note?: string;
}

/** Seconds of animation for one unit of the run's clock. */
const RUN_SECONDS = 4.6;
/** Pause on a finished run before the next one. */
const RUN_HOLD = 1;
const FIRST_RUN = 41;

/** Run `n` of the eval suite: plan, read, edit, check, and fix when the tests fail. */
function runOf(n: number) {
  const jitter = (k: number) => (hash(n * 13 + k) - 0.5) * 0.03;
  // The first run shown always goes through a failure and its fix.
  const retry = n === FIRST_RUN || hash(n * 7 + 1) < 0.55;
  const resolved = n === FIRST_RUN || hash(n * 7 + 2) > 0.18;
  const failing = 1 + Math.floor(hash(n * 7 + 3) * 4);
  const spans: Span[] = [];
  let at = 0.03;
  const add = (name: string, kind: Span['kind'], length: number, more: Partial<Span> = {}) => {
    spans.push({ name, kind, start: at, end: at + length, ...more });
    at += length + 0.012;
  };
  add('llm.plan', 'llm', 0.09 + jitter(1));
  add('tool.grep', 'tool', 0.035);
  add('tool.read_file', 'tool', 0.05 + jitter(2));
  add('llm.edit', 'llm', 0.11 + jitter(3));
  add('tool.apply_patch', 'tool', 0.035);
  add('check.typecheck', 'check', 0.06, { ok: true });
  if (retry) {
    add('check.tests', 'check', 0.09, { ok: false, note: `${failing} failed` });
    add('llm.fix', 'llm', 0.1 + jitter(4));
    add('tool.apply_patch', 'tool', 0.035);
  }
  add('check.tests', 'check', 0.09, resolved ? { ok: true, note: 'passed' } : { ok: false, note: '1 failed' });
  return { spans, end: at, resolved };
}

const runSeconds = (n: number) => runOf(n).end * RUN_SECONDS + RUN_HOLD;

/** Harness engineering: the trace of an agent run, checks gating each change, evals underneath. */
const harness: Scene = (ctx, W, H, t, c) => {
  let n = FIRST_RUN;
  let local = t;
  while (local >= runSeconds(n)) {
    local -= runSeconds(n);
    n++;
  }
  const { spans, end, resolved } = runOf(n);
  const now = Math.min(local / RUN_SECONDS, end);
  const done = now >= end;

  const left = 14;
  const right = W - 14;
  const top = 30;
  const rows = 11;
  const rh = (H - top - 34) / rows;
  const x0 = left + 112;
  const x1 = right - 62;
  const tx = (u: number) => x0 + (u / 0.86) * (x1 - x0);
  const rowY = (i: number) => top + i * rh + rh / 2;

  label(ctx, c, `TRACE  run_${String(n).padStart(4, '0')}`, left, 14, 'left', c.ink);
  if (done) label(ctx, c, resolved ? 'RESOLVED \u2713' : 'UNRESOLVED \u2717', right, 14, 'right', resolved ? c.accent : c.ink);
  else label(ctx, c, `STEP ${spans.filter((s) => s.start <= now).length}/40`, right, 14, 'right');

  // Root span: the whole run.
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 1;
  const y0 = rowY(0);
  label(ctx, c, 'agent.run', left, y0, 'left', c.ink);
  ctx.beginPath();
  ctx.moveTo(tx(0), y0 - 4);
  ctx.lineTo(tx(0), y0 + 4);
  ctx.moveTo(tx(0), y0);
  ctx.lineTo(tx(now), y0);
  if (done) {
    ctx.moveTo(tx(now), y0 - 4);
    ctx.lineTo(tx(now), y0 + 4);
  }
  ctx.stroke();
  if (done) label(ctx, c, `${(now * 48).toFixed(1)}s`, tx(now) + 6, y0);

  spans.forEach((s, i) => {
    if (s.start > now) return;
    const y = rowY(i + 1);
    const running = now < s.end;
    const xa = tx(s.start);
    const xb = Math.max(xa + 2, tx(Math.min(now, s.end)));
    const bh = Math.max(5, rh * 0.55);
    label(ctx, c, s.name, left + 10, y, 'left', running ? c.ink : c.muted);

    if (running) {
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 9);
      ctx.fillRect(xa, y - bh / 2, xb - xa, bh);
      ctx.globalAlpha = 1;
    } else if (s.kind === 'llm') {
      ctx.fillStyle = c.ink;
      ctx.fillRect(xa, y - bh / 2, xb - xa, bh);
    } else if (s.kind === 'check' && s.ok) {
      ctx.fillStyle = c.accent;
      ctx.fillRect(xa, y - bh / 2, xb - xa, bh);
    } else if (s.kind === 'check') {
      // A failed check, hatched.
      ctx.save();
      ctx.beginPath();
      ctx.rect(xa, y - bh / 2, xb - xa, bh);
      ctx.clip();
      ctx.strokeStyle = c.ink;
      ctx.beginPath();
      for (let x = xa - bh; x < xb; x += 3.5) {
        ctx.moveTo(x, y + bh / 2);
        ctx.lineTo(x + bh, y - bh / 2);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = c.ink;
    ctx.strokeRect(xa + 0.5, y - bh / 2 + 0.5, xb - xa - 1, bh - 1);

    if (!running) {
      const text =
        s.kind === 'check'
          ? `${s.ok ? '\u2713' : '\u2717'} ${s.note ?? ''}`.trim()
          : `${((s.end - s.start) * 48).toFixed(1)}s`;
      label(ctx, c, text, xb + 5, y, 'left', s.kind === 'check' ? c.ink : c.muted);
    }
  });

  // Where the run is now.
  if (!done) {
    ctx.strokeStyle = c.muted;
    ctx.globalAlpha = 0.6;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(tx(now), top - 4);
    ctx.lineTo(tx(now), rowY(rows - 1) + rh / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // Context window: what the run has put in it so far, out of 200k tokens.
  const yb = H - 14;
  const COST = { llm: 9, tool: 6, check: 4 } as const;
  const used = spans.reduce(
    (sum, s) => sum + COST[s.kind] * Math.max(0, Math.min(1, (now - s.start) / (s.end - s.start))),
    14,
  );
  const barW = Math.min(96, W * 0.2);
  label(ctx, c, 'CTX', left, yb);
  ctx.strokeStyle = c.ink;
  ctx.strokeRect(left + 26.5, yb - 3.5, barW, 7);
  ctx.fillStyle = c.ink;
  ctx.fillRect(left + 27, yb - 3, (barW - 1) * (used / 200), 6);
  label(ctx, c, `${Math.round(used)}k/200k`, left + 32 + barW, yb);

  // Eval suite: the last runs, filled when resolved.
  const shown = W > 420 ? 14 : 8;
  const size = 7;
  const gap = 3;
  let passed = 0;
  const xs = right - 34 - shown * (size + gap);
  for (let i = 0; i < shown; i++) {
    const k = n - shown + i + (done ? 1 : 0);
    const ok = k === n ? resolved : k < FIRST_RUN ? hash(k * 7 + 2) > 0.18 : runOf(k).resolved;
    if (ok) passed++;
    const x = xs + i * (size + gap);
    if (ok) {
      ctx.fillStyle = c.accent;
      ctx.fillRect(x, yb - size / 2, size, size);
    }
    ctx.strokeStyle = c.ink;
    ctx.strokeRect(x + 0.5, yb - size / 2 + 0.5, size - 1, size - 1);
  }
  label(ctx, c, 'EVALS', xs - 6, yb, 'right');
  label(ctx, c, `${passed}/${shown}`, right, yb, 'right', c.ink);
};

const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
/** Smoothstep on [0, 1], clamped. */
const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
type Point = readonly [number, number];

const CREWS: { title: string; pr: number; agents: { role: string; calls: string[]; result: string }[] }[] = [
  {
    title: 'migrate auth to OAuth',
    pr: 212,
    agents: [
      { role: 'EXPLORE', calls: ['grep', 'read', 'read', 'read'], result: '9 files' },
      { role: 'CODE', calls: ['read', 'edit', 'edit', 'edit', 'bash'], result: '+212 \u221240' },
      { role: 'TEST', calls: ['write', 'bash', 'edit', 'bash'], result: '38 pass' },
      { role: 'DOCS', calls: ['read', 'edit'], result: '+31' },
    ],
  },
  {
    title: 'audit dependencies',
    pr: 215,
    agents: [
      { role: 'NPM', calls: ['read', 'bash', 'web'], result: '2 CVEs' },
      { role: 'PIP', calls: ['read', 'bash', 'web', 'web'], result: '1 CVE' },
      { role: 'DOCKER', calls: ['read', 'bash'], result: 'clean' },
    ],
  },
  {
    title: 'port the API to v2',
    pr: 219,
    agents: [
      { role: 'USERS', calls: ['read', 'edit', 'edit', 'bash'], result: '+84 \u221261' },
      { role: 'BILLING', calls: ['read', 'read', 'edit', 'edit', 'bash'], result: '+120 \u221297' },
      { role: 'HOOKS', calls: ['read', 'edit', 'bash'], result: '+45 \u221230' },
      { role: 'SDK', calls: ['bash', 'read', 'edit'], result: 'regen' },
    ],
  },
];

const CREW_LEAD = 0.7;
/** When each subagent of crew k starts, makes its calls, finishes and is merged back. */
const crewPlan = (k: number) => {
  const crew = CREWS[k]!;
  const spawn = crew.agents.map((_, i) => CREW_LEAD + i * 0.25);
  const calls = crew.agents.map((a, i) => {
    let s = spawn[i]! + 0.55;
    return a.calls.map((_, j) => {
      const span = [s, s + 0.35 + 0.45 * hash(k * 101 + i * 17 + j)] as const;
      s = span[1] + 0.06;
      return span;
    });
  });
  const finish = calls.map((cs) => cs[cs.length - 1]![1]);
  const merge = Math.max(...finish) + 0.5;
  return { crew, spawn, calls, finish, merge, end: merge + 2 };
};

/** Agentic programming: a lead agent splits a task between subagents, each with its own tool calls. */
const orchestra: Scene = (ctx, W, H, t, c) => {
  let k = 0;
  let u = t;
  while (u >= crewPlan(k % CREWS.length).end) {
    u -= crewPlan(k % CREWS.length).end;
    k++;
  }
  const { crew, spawn, calls, finish, merge, end } = crewPlan(k % CREWS.length);
  const fade = 1 - smooth((u - (end - 0.45)) / 0.45);
  const n = crew.agents.length;

  const left = 14;
  const right = W - 14;
  const top = 40;
  const bottom = H - 28;
  const LW = 52;
  const LH = 24;
  const lead: Point = [left + LW / 2, (top + bottom) / 2];
  const SW = 60;
  const SH = 18;
  const subL = Math.max(left + LW + 44, W * 0.25);
  const RESULT = 66;
  const chip0 = subL + SW + 12;
  const most = Math.max(...crew.agents.map((a) => a.calls.length));
  const pitch = Math.min(44, (right - RESULT - chip0) / most);
  const named = pitch >= 34;
  const CW = named ? pitch - 6 : 8;
  const CH = named ? 15 : 8;
  const yOf = (i: number) => top + ((i + 0.5) * (bottom - top)) / n;

  /** Point at s on the curve from the lead to subagent i. */
  const curve = (i: number, s: number): Point => {
    const x0 = left + LW;
    const x3 = subL;
    const y0 = lead[1];
    const y3 = yOf(i);
    const dx = (x3 - x0) * 0.55;
    const m = 1 - s;
    return [
      m * m * m * x0 + 3 * m * m * s * (x0 + dx) + 3 * m * s * s * (x3 - dx) + s * s * s * x3,
      m * m * m * y0 + 3 * m * m * s * y0 + 3 * m * s * s * y3 + s * s * s * y3,
    ];
  };
  const alpha = (a: number) => (ctx.globalAlpha = a * fade);

  let started = 0;
  let running = 0;
  crew.agents.forEach((agent, i) => {
    if (u < spawn[i]!) return;
    const y = yOf(i);
    const grown = smooth((u - spawn[i]!) / 0.35);
    const back = u >= merge - 0.5 && u >= finish[i]! + 0.5;
    const finished = u >= finish[i]!;
    if (!finished) running++;

    // The branch from the lead, drawn out, accent once its result is back.
    ctx.strokeStyle = back ? c.accent : c.ink;
    ctx.lineWidth = back ? 1.5 : 1;
    alpha(back ? 1 : 0.6);
    ctx.beginPath();
    for (let q = 0; q <= 24; q++) {
      const [x, yy] = curve(i, (q / 24) * grown);
      if (q) ctx.lineTo(x, yy);
      else ctx.moveTo(x, yy);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    alpha(1);
    ctx.fillStyle = c.accent;
    if (grown < 1) {
      const [x, yy] = curve(i, grown);
      ctx.fillRect(x - 3, yy - 3, 6, 6);
    }
    if (finished && u < finish[i]! + 0.5) {
      const [x, yy] = curve(i, 1 - smooth((u - finish[i]!) / 0.5));
      ctx.fillRect(x - 3, yy - 3, 6, 6);
    }
    if (grown < 1) return;

    // Its tool calls, one after the other.
    let x = subL + SW;
    calls[i]!.forEach(([s, e], j) => {
      if (u < s) return;
      started++;
      const cx = chip0 + j * pitch;
      const live = u < e;
      ctx.strokeStyle = c.ink;
      alpha(finished ? 0.4 : 0.7);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(cx, y);
      ctx.stroke();
      x = cx + CW;
      alpha(finished ? 0.55 : 1);
      ctx.fillStyle = c.paper;
      ctx.fillRect(cx, y - CH / 2, CW, CH);
      if (live) {
        ctx.fillStyle = c.accent;
        alpha(0.45 + 0.3 * Math.sin(t * 10));
        ctx.fillRect(cx, y - CH / 2, CW, CH);
        alpha(1);
      }
      ctx.strokeStyle = live ? c.ink : c.muted;
      ctx.strokeRect(cx + 0.5, y - CH / 2 + 0.5, CW - 1, CH - 1);
      if (named) label(ctx, c, agent.calls[j]!, cx + CW / 2, y + 0.5, 'center', live ? c.ink : c.muted);
    });

    alpha(1);
    box(ctx, c, subL + SW / 2, y, SW, SH, agent.role, finished ? 0 : 0.2 + 0.12 * Math.sin(t * 5 + i));
    if (finished) {
      ctx.globalAlpha = fade * clamp01((u - finish[i]!) / 0.25);
      label(ctx, c, `\u2713 ${agent.result}`, right, y, 'right', c.accent);
    }
  });

  alpha(1);
  const flash = u >= merge ? 0.6 * (1 - clamp01((u - merge) / 0.8)) : 0;
  box(ctx, c, lead[0], lead[1], LW, LH, 'LEAD', 0.15 + 0.08 * Math.sin(t * 3) + flash);

  const typed = Math.floor(clamp01(u / (CREW_LEAD * 0.75)) * crew.title.length);
  label(ctx, c, `TASK  ${crew.title.slice(0, typed)}`, left, 14, 'left', c.ink);
  if (u >= merge) label(ctx, c, `\u2713 MERGED  PR #${crew.pr}`, right, 14, 'right', c.accent);
  else if (u >= spawn[0]!) label(ctx, c, `SUBAGENTS ${running}/${n} RUNNING`, right, 14, 'right');
  else label(ctx, c, 'PLANNING', right, 14, 'right');
  label(ctx, c, `TOOL CALLS ${started}`, left, H - 12);
  const secs = Math.round(Math.min(u, merge) * 9);
  label(ctx, c, `T+${Math.floor(secs / 60)}m${String(secs % 60).padStart(2, '0')}s`, right, H - 12, 'right');
  ctx.globalAlpha = 1;
};

const TOKENS = ['<s>', 'neural', 'nets', 'learn', 'from', 'data', ',', 'neural', 'nets', 'learn'];

/** Attention heads with the patterns found in trained models, as raw scores before the softmax. */
const HEADS: { name: string; score: (i: number, j: number) => number }[] = [
  { name: 'L0.H3 \u00b7 PREV TOKEN', score: (i, j) => (j === i - 1 ? 4 : j === i ? 1.3 : j === 0 ? 0.9 : 0) },
  {
    // Finds the earlier copy of the current token and looks at what came after it.
    name: 'L2.H5 \u00b7 INDUCTION',
    score: (i, j) => {
      const p = TOKENS.lastIndexOf(TOKENS[i]!, i - 1);
      if (p >= 0) return j === p + 1 ? 5 : j === 0 ? 1.2 : 0;
      return j === 0 ? 3 : 0;
    },
  },
  { name: 'L1.H1 \u00b7 RECENCY', score: (i, j) => (j === 0 ? 1.4 : 0) - 0.5 * (i - j) },
];

/** Softmax over the keys a query may see (the causal mask hides the rest). */
const ATTENTION = HEADS.map(({ score }, h) =>
  TOKENS.map((_, i) => {
    const e = TOKENS.map((__, j) => (j > i ? 0 : Math.exp(score(i, j) + (hash(h * 997 + i * 31 + j) - 0.5) * 0.7)));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / sum);
  }),
);

/** Deep learning: causal self-attention, one head after another, computed query by query. */
const attention: Scene = (ctx, W, H, t, c) => {
  const T = TOKENS.length;
  const ROW = 0.32;
  const PER_HEAD = T * ROW + 0.9;
  const head = Math.floor(t / PER_HEAD) % HEADS.length;
  const local = t % PER_HEAD;
  const q = Math.min(T - 1, Math.floor(local / ROW));
  const ease = Math.min(1, (local - q * ROW) / (ROW * 0.6));
  const A = ATTENTION[head]!;

  const top = 30;
  const cell = Math.floor(Math.min((H - top - 16) / T, (W * 0.42) / T));
  const side = cell * T;
  const gx = 58;
  const gy = top;
  const small = cell < 15;
  const font = c.font;
  if (small) c = { ...c, font: font.replace(/^\d+px/, '9px') };

  label(ctx, c, HEADS[head]!.name, gx, 14, 'left', c.ink);
  label(ctx, c, 'softmax(QK\u1d40/\u221ad + M)\u00b7V', W - 14, 14, 'right');

  for (let i = 0; i < T; i++) {
    const y = gy + i * cell;
    label(ctx, c, TOKENS[i]!, gx - 6, y + cell / 2, 'right', i === q ? c.ink : c.muted);
    for (let j = 0; j < T; j++) {
      const x = gx + j * cell;
      if (j > i) {
        // Masked: a future token the query may not look at.
        ctx.strokeStyle = c.muted;
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + cell - 3);
        ctx.lineTo(x + cell - 3, y + 3);
        ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      // Rows not computed yet are ghosts.
      const shown = i < q ? 1 : i === q ? ease : 0.12;
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = Math.pow(A[i]![j]!, 0.6) * shown;
      ctx.fillRect(x, y, cell, cell);
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = c.ink;
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      ctx.globalAlpha = 1;
    }
  }
  ctx.strokeStyle = c.ink;
  ctx.globalAlpha = 0.6;
  ctx.strokeRect(gx + 0.5, gy + 0.5, side - 1, side - 1);
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gx + 0.75, gy + q * cell + 0.75, (q + 1) * cell - 1.5, cell - 1.5);
  ctx.lineWidth = 1;
  if (H - (gy + side) >= 14) label(ctx, c, 'KEYS \u2192', gx, gy + side + 9);

  // The current query's weights over the keys, one bar per key.
  const bx = gx + side + 18;
  const barX = bx + 42;
  const barMax = Math.max(20, W - 14 - 30 - barX);
  const prev = q > 0 ? A[q - 1]! : A[q]!.map(() => 0);
  const best = A[q]!.indexOf(Math.max(...A[q]!));
  for (let j = 0; j < T; j++) {
    const y = gy + j * cell + cell / 2;
    const masked = j > q;
    ctx.globalAlpha = masked ? 0.35 : 1;
    label(ctx, c, TOKENS[j]!, bx, y, 'left', j === best ? c.ink : c.muted);
    ctx.globalAlpha = 1;
    if (masked) continue;
    const w = prev[j]! + (A[q]![j]! - prev[j]!) * ease;
    ctx.fillStyle = c.accent;
    ctx.fillRect(barX, y - cell * 0.28, Math.max(1, w * barMax), cell * 0.56);
    ctx.strokeStyle = c.ink;
    ctx.beginPath();
    ctx.moveTo(barX + 0.5, y - cell * 0.32);
    ctx.lineTo(barX + 0.5, y + cell * 0.32);
    ctx.stroke();
    if (w >= 0.08) label(ctx, c, w.toFixed(2), barX + w * barMax + 5, y, 'left', j === best ? c.ink : c.muted);
  }
};

/** Model engineering: a training run, loss going down, validation flattening out. */
const training: Scene = (ctx, W, H, t, c) => {
  const x0 = 40;
  const x1 = W - 18;
  const y0 = 30;
  const y1 = H - 28;
  const RUN = 5;
  const progress = Math.min(1, (t % (RUN + 1.5)) / RUN);
  const noise = (i: number) => hash(i) - 0.5;
  const train = (e: number, i: number) => 0.1 + 0.85 * Math.exp(-4.2 * e) + noise(i) * 0.06 * (1 - 0.6 * e);
  const val = (e: number, i: number) => 0.2 + 0.75 * Math.exp(-3.4 * e) + 0.18 * Math.max(0, e - 0.65) ** 2 + noise(i + 999) * 0.025;
  const px = (e: number) => x0 + e * (x1 - x0);
  const py = (v: number) => y1 - v * (y1 - y0);

  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - 6);
  ctx.lineTo(x0, y1);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  label(ctx, c, 'LOSS', x0, 14);
  label(ctx, c, 'EPOCH', x1, y1 + 14, 'right');
  label(ctx, c, `${Math.round(progress * 100)} / 100`, x1, 14, 'right', c.ink);

  const N = 100;
  const upto = Math.max(1, Math.floor(progress * N));
  const curve = (f: (e: number, i: number) => number) => {
    ctx.beginPath();
    for (let i = 0; i <= upto; i++) {
      const e = i / N;
      if (i) ctx.lineTo(px(e), py(f(e, i)));
      else ctx.moveTo(px(e), py(f(e, i)));
    }
    ctx.stroke();
  };
  ctx.strokeStyle = c.muted;
  ctx.setLineDash([3, 3]);
  curve(val);
  ctx.setLineDash([]);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2;
  curve(train);
  ctx.lineWidth = 1;

  const e = upto / N;
  ctx.fillStyle = c.accent;
  ctx.fillRect(px(e) - 3.5, py(train(e, upto)) - 3.5, 7, 7);
  label(ctx, c, 'TRAIN', x0 + 10, py(0.1) - 10, 'left', c.accent);
  label(ctx, c, 'VAL', x0 + 64, py(0.1) - 10, 'left');
};

const SCENES: Record<InterestKey, Scene> = {
  ml_systems: quantize,
  harness_engineering: harness,
  agentic_programming: orchestra,
  dp: attention,
  model_engineering: training,
};

/** Animated line drawing for one interest, in the theme's colours. Restarts when `active` changes. */
const InterestArt = ({ active }: { active: InterestKey }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const restartRef = useRef<() => void>(() => {});

  useEffect(() => {
    activeRef.current = active;
    restartRef.current();
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cs = getComputedStyle(canvas);
    const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    const palette: Palette = {
      ink: v('--art-stroke', '#1e1e1e'),
      accent: v('--globe-mark', '#7c3aed'),
      muted: v('--muted', '#8d8d8d'),
      paper: v('--art-bg', '#efefef'),
      font: `10px ${v('--mono', 'monospace')}`,
    };

    let W = 0;
    let H = 0;
    let raf = 0;
    let visible = false;
    let start = performance.now();

    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Scenes are laid out for about 480 x 240; a larger figure scales them up, text and strokes
      // included, so they fill it instead of sitting small in the middle.
      const k = Math.max(1, Math.min(W / REFERENCE[0], H / REFERENCE[1]));
      ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
      ctx.clearRect(0, 0, W / k, H / k);
      // A still frame when motion is reduced: far enough in to show the idea. The first frame's
      // timestamp can be a little before the restart, hence the floor at 0.
      const t = reduced ? 3.3 : Math.max(0, (now - start) / 1000);
      SCENES[activeRef.current](ctx, W / k, H / k, t, palette);
    };

    const frame = (now: number) => {
      draw(now);
      raf = visible && !reduced ? requestAnimationFrame(frame) : 0;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      draw(performance.now());
    };

    restartRef.current = () => {
      start = performance.now();
      if (W) draw(start);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);

    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      restartRef.current = () => {};
    };
  }, []);

  return <canvas ref={canvasRef} className="interest-art" aria-hidden />;
};

export default InterestArt;
