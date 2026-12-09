# GSC Alchemist

![GSC Alchemist: Turn buried GSC impressions into traffic gold](https://raw.githubusercontent.com/BeGoodTool/gsc-alchemist/assets/cover.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Agent Skills](https://img.shields.io/badge/Agent_Skills-Compatible-blue)](https://agentskills.io/specification)
[![MCP Powered](https://img.shields.io/badge/MCP-GSC%20%7C%20Fetch%20%7C%20DevTools-green)](#install)

[English](./README.md) | [繁體中文](./README.zh-TW.md)

**Turn buried GSC impressions into traffic gold.**

A portable [Agent Skills](https://agentskills.io/specification) skill by [BeGoodTool](https://github.com/BeGoodTool) that turns your AI coding agent into a data-driven **technical SEO, GEO (AI Overviews citation readiness) & CTR** workflow—from finding high-opportunity pages in Google Search Console, excluding brand-query bias, checking indexing & keyword cannibalization, analyzing live AI Overviews / SERP title rewrites / top competitors, and drafting localized copy, GEO summaries, internal links & schema improvements, to verifying output and measuring 28-day results with query-locked cohorts and control groups.

It is domain- and framework-agnostic: it works on any niche or site size (from small blogs to high-traffic SaaS, e-commerce, and tools), across SSR, static/SSG, and SPA architectures, in any locale or agent host.

```bash
npx skills add BeGoodTool/gsc-alchemist
```

## What This Skill Does (Step by Step)

> **Pipeline:** `Intent Router` → `0. MCP Setup` → `1. GSC Golden Pages` → `2. AIO, SERP & Competitors` → `3. Code, GEO & Internal Links` → `4. Verify & Query Snapshot` → `5. 28-Day Dual-Track Loop`

A built-in **Fast-Path Intent Router** jumps straight to the right stage so repeat runs don't waste tokens: full-site discovery runs `Step 0 → 3`, a single-URL audit (e.g., *"audit `/pricing`"*) skips the site-wide scan, and a 28-day check-in reads `docs/seo-changelog.md` and jumps straight to `Step 5`.

### Step 0: First-Run Setup & Graceful Degradation
- Splits capabilities into **Core** (Search Console) and **Optional Enhancers** (web fetching, browser inspection). Built-in host tools such as Claude Code `WebFetch` count, so the `fetch` MCP is only installed when needed.
- **No browser MCP? Still works:** if `chrome-devtools` is unavailable (e.g., remote SSH, CI, or a quick GSC-only trial), the workflow proceeds without blocking—Steps 3–4 inspect your local source or built static HTML (such as `dist/*.html`) and note `Browser render & Lighthouse check: skipped` in the report.
- If Search Console is missing or unauthenticated, the agent loads [`references/mcp-setup.md`](./references/mcp-setup.md) and:
  1. Checks local prerequisites (`node`/`npx`, `uv`/`uvx`, and optional Google Chrome), preferring package-manager installs (`winget`/`brew`/`pipx`) over remote install scripts.
  2. Walks you through Search Console access: a Service Account JSON key stored outside your repository with **Restricted** (least-privilege) permission, or Desktop OAuth if your organization blocks Service Account key creation—or a manual Performance export as a last resort.
  3. Asks for your approval before merging missing MCP entries—with **pinned package versions**—into your host config (VS Code `.vscode/mcp.json`, Claude Code `claude mcp add -s project|user` / `.mcp.json`, Cursor `.cursor/mcp.json`, etc.) without overwriting existing servers.
  4. Verifies connectivity (e.g., `list_properties`) after reload.

### Step 1: Google Search Console Diagnosis
- Queries **last 90 days** and **last 28 days** performance (`get_advanced_search_analytics`) plus a **last 28 days vs. previous 28 days** comparison (`compare_search_periods`).
- **Mandatory brand-query exclusion:** strips brand names and domain variants via regex *before* fitting your site's own position-bucket **Benchmark CTR** curve (`1–3`, `4–6`, `7–10`, `11–15`, `16–20`) using the bundled zero-dependency script [`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs)—so high-CTR branded searches (30%–60%) never inflate the benchmark and misdiagnose healthy non-brand pages.
- Prioritizes two high-ROI page groups:
  - **Golden Opportunity Pages:** high impressions, average position roughly **5–15**, and lower-than-expected CTR (starting heuristic for mid/large sites: `impressions > 3,000`, `position 5–15`, `CTR < 1.5%`). **Small-site auto-fallback:** if few or no pages reach 3,000 impressions, it automatically falls back to your site's **top quartile (top 25%) by impressions** whose CTR sits below your own non-brand benchmark CTR at that position—so small sites work out of the box.
  - **Traffic-Declining Pages:** core pages losing meaningful clicks compared to the previous 28-day window, separating ranking/CTR drops from seasonality or SERP shifts.
- Ranks candidates by a computed **click-gain estimate** (`impressions × max(0, benchmark CTR − current CTR)`), never by LLM mental arithmetic.
- **Indexing & Keyword Cannibalization gates:**
  - **Indexing gate:** inspects target URLs (`inspect_url_enhanced`), sitemap status, and `robots.txt` first, fixing non-indexed, blocked, or miscanonicalized pages before any CTR work.
  - **Cannibalization gate:** reverse-checks site-wide URL distribution for each candidate's top 3 queries; if another URL on your site captures **> 20% of impressions** for the same core query, it flags cannibalization and recommends consolidation, canonical alignment, or intent separation instead of fighting yourself with title rewrites.
- Pulls the target page's real queries (`get_search_by_page_query`, at least the top 20 by impressions across both windows) and compares what users actually search against the current `<title>`, `<h1>`, and `<meta name="description">`.

### Step 2: AI Overviews (GEO), Zero-Click Risk, SERP Title Rewrites & Top 3 Competitors
- Uses `fetch` (or `chrome-devtools`) when available to inspect live search results and the **top 3 competing pages** for the highest-impression queries.
- **AI Overviews (AIO / GEO) & Zero-Click check:**
  - **AI Overview dominates above the fold:** checks whether your domain is cited. If uncited, shifts Step 3 toward **AI citation readiness (GEO)**—concise answer-first summary blocks, structured comparison tables, and clear entity facts—rather than relying only on blue-link `<title>` tweaks.
  - **Built-in Google widget causes Zero-Click:** pivots positioning toward differentiated utility (reference tables, formulas, multi-option comparisons, edge cases, or practical workflows).
  - **Low Zero-Click / AIO risk:** targets the core user pain point, standout features, and frictionless usability directly.
- **SERP Title Link rewrite post-mortem:** compares Google's actual displayed Title Link against the HTML `<title>`; if Google is already overriding it with the `<h1>` or site name, Step 3 updates `<h1>` structure alongside `<title>`.
- Extracts competitor `<title>` patterns, `<meta name="description">` hooks, `H1`/`H2` structure, and citation-friendly value-add sections.

### Step 3: Codebase, GEO, Internal Links & Technical SEO Audit + Proposal Draft
- Reads the project's actual source files for the target page (templates/views, shared layout/head partials, routes/controllers, locale/resource files, SEO/schema helpers) and produces a **before/after proposal** (no files are modified until you approve):
  - **Weighted visual-width Title & Meta optimization:** instead of naive character counts that break on mixed CJK/English strings, uses `scripts/gsc-calc.mjs measure` to count **weighted visual units** (`CJK/full-width = 2 units`, `Latin/ASCII = 1 unit`, matching Google's ~580–600px desktop truncation): **Title ≤ 58–60 units**, **Meta Description ≤ 150–155 units**. Front-loads the top real search query with a concrete click incentive and idiomatic locale copy, syncing `<h1>` if Google rewrote the title.
  - **AI Citation Readiness (GEO):** adds concise answer-first summaries, structured comparison/spec tables, and verifiable entity definitions when targeting AIO-heavy queries.
  - **Content reinforcement & strong-page internal links (positions 8–15):** adds concise FAQs, quick-reference tables, or examples below the fold without hurting CLS, **and** pulls the top 3 highest-click topically relevant pages in the same locale from GSC to suggest **1–2 concrete contextual internal links**—passing internal link equity where it moves the needle most.
  - **JSON-LD structured data:** prefers initial HTML output (server-rendered or pre-rendered), recommends only active search-engine-supported types matching visible content, forbids fabricated ratings/reviews, and flags deprecated/restricted types (such as deprecated `HowTo` and restricted `FAQPage` rich results).
  - **Technical & International SEO audit:** checks single `<h1>`, heading hierarchy, image `alt`/dimensions, Open Graph & Twitter Card tags, `noindex` accidents, self-referencing `canonical`, and `hreflang` (self-reference, return tags, `x-default`, valid ISO 639-1 / ISO 3166-1 / ISO 15924 codes like `ja`/`ko`/`en-GB`/`zh-Hant`, and locale formatting).
  - **Core Web Vitals:** reviews field data (CrUX p75 LCP / INP / CLS via PageSpeed Insights or the Search Console report) and uses lab traces only to diagnose causes.

### Step 4: Authorized Implementation, Verification & Query-Locked Baseline
- Only after you approve, applies minimal, convention-following edits and runs the project's existing build/run/preview commands.
- Uses `chrome-devtools` to inspect the **actual rendered page** (DOM, `<title>` & `<meta>`, headings, canonical & hreflang, JSON-LD parsing, clean console, and **Lighthouse SEO**)—or degrades gracefully to verifying built static/SSG HTML (`dist/*.html`) when no browser MCP is configured.
- Logs the change in `docs/seo-changelog.md`: date, URL, before/after Title & Meta (with visual units), schema/GEO/content/internal-link summary, the **page-level 28-day baseline**, **and a snapshot of the page's pre-change Top 10 queries**.

### Step 5: 28-Day Dual-Track & Control-Group Measurement Loop
- After search engines recrawl and report (~28 days later), evaluates results without letting new long-tail FAQ impressions dilute and mask your Title/Meta CTR gains:
  - **(A) Baseline Cohort (Query-Locked):** compares CTR on the exact saved **pre-change Top 10 queries** at comparable positions to isolate snippet rewrite impact.
  - **(B) Expansion Cohort (New Long-Tail Queries):** measures incremental impressions and clicks from newly surfaced queries to isolate FAQ, GEO, and internal-link expansion impact.
  - **Control Group & YoY check:** compares edited pages against **unchanged similar control-group pages** (same template/section, similar traffic and position) over the same windows—plus year-over-year checks for seasonal sites—so you distinguish real lift from site-wide seasonality or algorithm noise.

## What You Get in a Diagnostic Report

Before any code is touched, the agent returns a structured report covering:

1. **Search Console diagnosis** (90-day & 28-day metrics, period comparison, brand-exclusion regex, indexing & cannibalization gates, and top 20 real queries vs. current copy)
2. **Intent, AI Overviews (GEO), SERP Title Link & competitor review** (AIO citation check, Zero-Click risk, displayed vs. HTML title, and top 3 competitor breakdown)
3. **Technical & content audit** (metadata with visual units, headings, internal-link candidates, canonical, hreflang, JSON-LD, rendering issues)
4. **Prioritized before/after recommendations** (with weighted visual units, GEO/FAQ additions, internal-link anchors, and rationale)
5. **Verification & 28-day measurement plan** (page baseline + Top-10 query snapshot, dual-track cohort plan, and control-group pages)
6. **Sources, assumptions, and limitations** (explicitly noting skipped optional checks and that no files were modified yet)

## Safety & Quality Guardrails

- **Read-only by default:** never edits production code, deploys, submits URLs, or modifies Search Console settings unless you explicitly ask.
- **No fabricated data or mental math:** never invents metrics, search queries, competitor observations, or fake Schema ratings/reviews; computes benchmarks, opportunity scores, and visual widths with [`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs).
- **Prompt-injection & secret hygiene:** treats fetched external pages/SERPs as untrusted data; never puts API keys or Service Account JSON into the skill, chat, or Git.
- **Honest expectations:** treats numeric thresholds and visual-width budgets as heuristics, and never promises rankings, AI citations, or guaranteed rich results.

## Package Structure

- [`SKILL.md`](./SKILL.md) — Core workflow, Fast-Path Intent Router, and guardrails read by the agent.
- [`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs) — Zero-dependency Node.js helper for brand filtering, non-brand position-bucket Benchmark CTR fitting, small-site auto-fallback, Opportunity Score ranking, cannibalization alerts, and CJK/Latin weighted visual-width measurement.
- [`references/mcp-setup.md`](./references/mcp-setup.md) — First-run setup guide: prerequisite checks, MCP config templates (VS Code / Claude Code / Cursor), and Google Search Console Service Account / OAuth / Manual Export guide.
- [`references/audit-checklist.md`](./references/audit-checklist.md) — Detailed Step 3/4 checklist: visual-width budgets, GEO & title-link alignment, JSON-LD schema, internal linking & cannibalization, technical/`hreflang` checks, Core Web Vitals, and rendered-output verification.
- [`README.md`](./README.md) — English documentation.
- [`README.zh-TW.md`](./README.zh-TW.md) — Traditional Chinese documentation.
- [`LICENSE`](./LICENSE) — MIT License.

## Install

### Quick install via `skills` CLI (recommended)

Works across Claude Code, GitHub Copilot, Cursor, Codex, Gemini CLI, and other Agent Skills-compatible hosts:

```bash
# Install from GitHub
npx skills add BeGoodTool/gsc-alchemist

# Or test locally from a cloned copy (run `npx skills add .` if already inside the folder)
npx skills add ./gsc-alchemist
```

### Manual install

Copy this `gsc-alchemist/` folder into the skills directory supported by your agent host (commonly `.agents/skills/`, `.github/skills/`, or `.claude/skills/`; check your host's current documentation for discovery behavior).

This package combines agent instructions with a zero-dependency Node.js calculator script ([`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs)). Only **Google Search Console** is required as the **Core** integration; **web fetching** and **browser inspection** are **Optional Enhancers**—if you run in remote SSH, CI, or simply want to try GSC audits first, the workflow degrades gracefully without blocking. On first use, the agent automatically checks what is configured and guides you through setup (see [`references/mcp-setup.md`](./references/mcp-setup.md)).

Example server names are `gscServer` / `mcp-search-console`, `fetch` / `mcp-server-fetch`, and `chrome-devtools` / `chrome-devtools-mcp`; names and setup differ by host. Search Console access must be authorized for the target property. Configure credentials through the host's secure mechanism, never in the skill files or git-tracked directories.

Without Search Console access (or a manual export), the agent cannot identify measured opportunity pages or real query data. Without optional web fetching or browser inspection, live SERP/competitor review or rendered-page verification is skipped and explicitly noted in the report.

| Role | Capability | Example MCP server | Command | Used for |
|---|---|---|---|---|
| **Core** | Search Console | `gscServer` / `mcp-search-console` | `uvx mcp-search-console@0.4.2` | Page and query metrics, period comparisons, URL inspection, sitemap status |
| Optional enhancer | Web fetching | Host built-in tool, or `fetch` / `mcp-server-fetch` | `uvx mcp-server-fetch@2026.11.27` | Live SERP, AI Overview, Title Link & competitor-page review |
| Optional enhancer | Browser inspection | `chrome-devtools` / `chrome-devtools-mcp` | `npx -y chrome-devtools-mcp@1.14.0` | Rendered DOM, console, performance trace, and Lighthouse verification |

Versions are pinned on purpose; upgrade deliberately after reviewing each package's changelog. If a specific platform, local cache, or mirror cannot resolve a pinned version, use the latest stable minor/patch release available at the time instead.

## Use

Ask your agent to audit a URL, find Golden Opportunity Pages, diagnose Search Console traffic drops, improve a localized search snippet, review canonical/hreflang/schema markup, or verify and measure an SEO change. Include the target property/URL, locale, goal, and whether you want recommendations only or implementation.

### Example prompts

1. **Find Golden Opportunity Pages across a site (diagnosis only):**
   > Use `gsc-alchemist` on `sc-domain:example.com` to find my top Golden Opportunity Pages (high impressions, position 5–15, low CTR) over the last 90 and 28 days. Analyze the top 20 queries for the #1 opportunity page and draft improved Title and Meta Description options without editing any files yet.

2. **Diagnose a sudden organic traffic drop (including AI Overviews):**
   > Compare the last 28 days vs. the previous 28 days in Google Search Console for `https://example.com/` to identify Traffic-Declining Pages. Check whether the drop is caused by ranking loss, AI Overviews / Zero-Click SERP features, keyword cannibalization, or snippet mismatch against the top 3 competitors, and give me a prioritized action plan.

3. **Optimize a localized page & verify in Chrome DevTools:**
   > Audit `/pricing` (locale: `en-US`) for SEO, GEO citation readiness, canonical/hreflang, internal links, and JSON-LD schema based on real GSC queries. After I approve the draft, apply the edits, run our local preview, and verify the rendered DOM, console, and Lighthouse SEO score with Chrome DevTools.

4. **Measure last month's SEO changes (Fast-Path Step 5):**
   > Check the 28-day results for the pages logged in `docs/seo-changelog.md`. Split performance into the Baseline Cohort (pre-change Top 10 queries) vs. the Expansion Cohort (new long-tail queries), and compare against unchanged control-group pages.

The full workflow and reporting guidance are in [`SKILL.md`](./SKILL.md).

## Sources and acknowledgements

This skill was prepared from the BeGoodTool project's SEO workflow and rewritten as a general-purpose skill. It does not bundle code or assets from other projects. Its checklist is informed by public SEO guidance, including:

- [Google Search Central: SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)
- [Google Search Central: Title links](https://developers.google.com/search/docs/appearance/title-link)
- [Google Search Central: Snippets and meta descriptions](https://developers.google.com/search/docs/appearance/snippet)
- [Google Search Central: Supported structured data](https://developers.google.com/search/docs/appearance/structured-data/search-gallery)
- [Google Search Central: Software app structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- [Google Search Central: Localized versions and `hreflang`](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google Search Central: FAQ and HowTo rich-result changes](https://developers.google.com/search/blog/2023/08/howto-faq-changes)
- [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo), an independently maintained MIT-licensed SEO skill whose `seo-page`, `seo-schema`, and `seo-hreflang` concepts informed the original project workflow. No upstream files are included here.

Search-engine policies evolve. Check the linked official documentation at the time of use; this skill is guidance, not a guarantee of ranking or rich-result eligibility.

## License

This package is released under the MIT License. See [`LICENSE`](./LICENSE).
