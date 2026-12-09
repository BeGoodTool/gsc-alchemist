#!/usr/bin/env node
// Zero-dependency GSC calculator: brand filtering, position-bucket Benchmark CTR,
// Opportunity Score ranking (with small-site fallback), cannibalization alerts,
// and CJK/Latin weighted visual-width measurement.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const WIDE_RE = /[\u1100-\u115F\u2E80-\u303E\u3040-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]|\p{Extended_Pictographic}/u;
const BUCKETS = [
  ['1-3', 3.5], ['4-6', 6.5], ['7-10', 10.5],
  ['11-15', 15.5], ['16-20', 20.5], ['21+', Infinity],
];

export function measureVisualUnits(text = '') {
  let chars = 0, visualUnits = 0;
  for (const ch of text) {
    chars += 1;
    visualUnits += WIDE_RE.test(ch) ? 2 : 1;
  }
  return { chars, visualUnits };
}

function bucketFor(pos) {
  return (BUCKETS.find(([, max]) => pos <= max) || BUCKETS[BUCKETS.length - 1])[0];
}

function parseCsvLine(line) {
  const out = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function parseCtr(val, clicks, impr) {
  if (val !== undefined && val !== '' && val !== null) {
    const s = String(val).trim();
    if (s.endsWith('%')) return parseFloat(s) / 100;
    const n = Number(s);
    if (!Number.isNaN(n)) return n;
  }
  return impr > 0 ? clicks / impr : 0;
}

function normalizeRow(raw) {
  const lower = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k.toLowerCase().trim(), v]));
  let page = lower.page ?? lower.url ?? lower['top pages'] ?? lower['landing page'] ?? '';
  let query = lower.query ?? lower.keyword ?? lower['top queries'] ?? '';
  if (Array.isArray(raw.keys)) {
    const isUrl = (s) => /^https?:\/\/|^\//i.test(String(s || ''));
    if (raw.keys.length === 1) {
      if (isUrl(raw.keys[0])) page = raw.keys[0]; else query = raw.keys[0];
    } else if (raw.keys.length >= 2) {
      if (isUrl(raw.keys[0])) [page, query] = raw.keys;
      else if (isUrl(raw.keys[1])) [query, page] = raw.keys;
      else [page, query] = raw.keys;
    }
  }
  const clicks = Number(String(lower.clicks ?? 0).replace(/,/g, '')) || 0;
  const impressions = Number(String(lower.impressions ?? 0).replace(/,/g, '')) || 0;
  const position = Number(String(lower.position ?? lower['avg position'] ?? lower['average position'] ?? 0).replace(/,/g, '')) || 0;
  const ctr = parseCtr(lower.ctr, clicks, impressions);
  return { page: String(page || ''), query: String(query || ''), clicks, impressions, ctr, position };
}

function loadRows(source) {
  const rawText = (source === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(source, 'utf8')).replace(/^\uFEFF/, '').trim();
  if (!rawText) return [];
  if (rawText.startsWith('[') || rawText.startsWith('{')) {
    const parsed = JSON.parse(rawText);
    return (Array.isArray(parsed) ? parsed : (parsed.rows || [])).map(normalizeRow);
  }
  const lines = rawText.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const vals = parseCsvLine(line);
    return normalizeRow(Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? ''])));
  });
}

function analyze(rows, opts) {
  const brandRe = opts.brandRegex ? new RegExp(opts.brandRegex, 'i') : null;
  let excludedBrandRows = 0, excludedBrandImpressions = 0;
  const kept = [];
  for (const r of rows) {
    if (brandRe && r.query && brandRe.test(r.query)) {
      excludedBrandRows += 1;
      excludedBrandImpressions += r.impressions;
      continue;
    }
    if (r.impressions > 0 && r.position > 0) kept.push(r);
  }

  // Fit site-specific Benchmark CTR by position bucket (impression-weighted).
  const bStats = Object.fromEntries(BUCKETS.map(([k]) => [k, { clicks: 0, impressions: 0 }]));
  for (const r of kept) {
    const b = bStats[bucketFor(r.position)];
    b.clicks += r.clicks;
    b.impressions += r.impressions;
  }
  const benchmarkCtr = Object.fromEntries(
    BUCKETS.map(([k]) => [k, bStats[k].impressions > 0 ? +(bStats[k].clicks / bStats[k].impressions).toFixed(5) : null])
  );

  // Aggregate by page and check multi-URL query cannibalization (>20% impression share).
  const pageMap = new Map();
  const queryPages = new Map();
  for (const r of kept) {
    if (r.page) {
      const p = pageMap.get(r.page) || { page: r.page, clicks: 0, impressions: 0, posWeighted: 0 };
      p.clicks += r.clicks;
      p.impressions += r.impressions;
      p.posWeighted += r.position * r.impressions;
      pageMap.set(r.page, p);
    }
    if (r.query && r.page) {
      const qm = queryPages.get(r.query) || new Map();
      qm.set(r.page, (qm.get(r.page) || 0) + r.impressions);
      queryPages.set(r.query, qm);
    }
  }

  const totalKeptImpr = kept.reduce((s, r) => s + r.impressions, 0);
  const overallCtr = totalKeptImpr > 0 ? kept.reduce((s, r) => s + r.clicks, 0) / totalKeptImpr : 0;

  const pages = [...pageMap.values()].map((p) => {
    const ctr = p.impressions > 0 ? p.clicks / p.impressions : 0;
    const position = p.impressions > 0 ? p.posWeighted / p.impressions : 0;
    const bucket = bucketFor(position);
    const bench = benchmarkCtr[bucket] ?? +overallCtr.toFixed(5);
    const estExtraClicks = +(p.impressions * Math.max(0, bench - ctr)).toFixed(1);
    return {
      page: p.page,
      impressions: p.impressions,
      clicks: p.clicks,
      ctr: +ctr.toFixed(5),
      position: +position.toFixed(2),
      bucket,
      benchmarkCtr: bench,
      estExtraClicks,
    };
  });

  const inRange = (p) => p.position >= opts.minPos && p.position <= opts.maxPos && p.ctr < p.benchmarkCtr;
  let candidates = pages.filter((p) => p.impressions >= opts.minImpr && inRange(p));
  let selectionMode = 'standard';
  let minImprUsed = opts.minImpr;

  if (candidates.length === 0 && pages.length > 0) {
    const sortedImpr = pages.map((p) => p.impressions).sort((a, b) => a - b);
    minImprUsed = sortedImpr[Math.floor(sortedImpr.length * 0.75)] ?? 0;
    candidates = pages.filter((p) => p.impressions >= minImprUsed && inRange(p));
    selectionMode = 'small-site-top-quartile-fallback';
    if (candidates.length === 0) {
      candidates = pages.filter(inRange);
      minImprUsed = candidates.length > 0 ? Math.min(...candidates.map((p) => p.impressions)) : 0;
      selectionMode = 'small-site-all-striking-distance-fallback';
    }
  }
  candidates.sort((a, b) => b.estExtraClicks - a.estExtraClicks);

  const cannibalizationAlerts = [];
  for (const [query, pm] of queryPages.entries()) {
    if (pm.size < 2) continue;
    const total = [...pm.values()].reduce((a, b) => a + b, 0);
    const ranked = [...pm.entries()].map(([page, impr]) => ({ page, impressions: impr, share: +(impr / total).toFixed(3) }))
      .sort((a, b) => b.impressions - a.impressions);
    if (ranked[1].share > 0.2) cannibalizationAlerts.push({ query, totalImpressions: total, pages: ranked.slice(0, 3) });
  }
  cannibalizationAlerts.sort((a, b) => b.totalImpressions - a.totalImpressions);

  return {
    summary: {
      totalRows: rows.length,
      excludedBrandRows,
      excludedBrandImpressions,
      selectionMode,
      thresholdsUsed: { minImpressions: minImprUsed, minPosition: opts.minPos, maxPosition: opts.maxPos },
    },
    benchmarkCtr,
    topOpportunities: candidates.slice(0, opts.top),
    cannibalizationAlerts: cannibalizationAlerts.slice(0, opts.top),
  };
}

function getArg(args, flag, fallback) {
  const i = args.indexOf(flag);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, target, ...rest] = process.argv.slice(2);
  if (cmd === 'measure' && target !== undefined) {
    const type = getArg(rest, '--type', 'both');
    const { chars, visualUnits } = measureVisualUnits(target);
    const limit = type === 'title' ? 60 : type === 'meta' ? 155 : null;
    console.log(JSON.stringify({
      text: target, chars, visualUnits,
      ...(limit ? { type, limitUnits: limit, withinBudget: visualUnits <= limit }
        : { withinTitleBudget: visualUnits <= 60, withinMetaBudget: visualUnits <= 155 }),
    }, null, 2));
  } else if (cmd === 'analyze' && target) {
    const result = analyze(loadRows(target), {
      brandRegex: getArg(rest, '--brand-regex', ''),
      top: Number(getArg(rest, '--top', 15)),
      minImpr: Number(getArg(rest, '--min-impr', 3000)),
      minPos: Number(getArg(rest, '--min-pos', 5)),
      maxPos: Number(getArg(rest, '--max-pos', 15)),
    });
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.error('Usage:\n  node scripts/gsc-calc.mjs analyze <file.json|file.csv|-> [--brand-regex "brand|domain"] [--top 15] [--min-impr 3000] [--min-pos 5] [--max-pos 15]\n  node scripts/gsc-calc.mjs measure "<text>" [--type title|meta]');
    process.exit(1);
  }
}
