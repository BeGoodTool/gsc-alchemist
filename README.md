# GSC Alchemist

![GSC Alchemist: Turn buried GSC impressions into traffic gold](https://raw.githubusercontent.com/BeGoodTool/gsc-alchemist/assets/cover.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Agent Skills](https://img.shields.io/badge/Agent_Skills-Compatible-blue)](https://agentskills.io/specification)
[![MCP Powered](https://img.shields.io/badge/MCP-GSC%20%7C%20Fetch%20%7C%20DevTools-green)](#install)

[English](./README.md) | [繁體中文](./README.zh-TW.md)

**Turn buried GSC impressions into traffic gold.**

A portable [Agent Skills](https://agentskills.io/specification) skill by [BeGoodTool](https://github.com/BeGoodTool) that turns your AI coding agent into a data-driven technical SEO & CTR workflow—from finding high-opportunity pages in Google Search Console, analyzing real search queries and top competitors, and drafting localized copy/schema improvements, to verifying the rendered page in Chrome DevTools and tracking 28-day results.

It is framework-agnostic and works across server-rendered sites, static/SSG sites, and SPAs, as well as any locale or agent host.

```bash
npx skills add BeGoodTool/gsc-alchemist
```

## What This Skill Does (Step by Step)

> **Pipeline:** `0. MCP Setup` → `1. GSC Golden Pages` → `2. SERP & Competitors` → `3. Code & SEO Audit` → `4. DevTools Verify` → `5. 28-Day Loop`

When you ask your agent to optimize a site, locale, or URL, the skill guides the agent through a structured 6-stage loop (**Step 0 → Step 5**):

### Step 0: First-Run Setup & MCP Readiness Check
- Checks whether the three required capabilities (Search Console, web fetching, browser inspection) are ready in your current session. Built-in host tools such as Claude Code `WebFetch` count, so the `fetch` MCP is only installed when needed.
- If anything is missing—or Google Search Console is not yet authenticated—the agent loads [`references/mcp-setup.md`](./references/mcp-setup.md) and:
  1. Checks local prerequisites (`node`/`npx`, `uv`/`uvx`, Google Chrome), preferring package-manager installs (`winget`/`brew`/`pipx`) over remote install scripts.
  2. Walks you through Search Console access: a Service Account JSON key stored outside your repository with **Restricted** (least-privilege) permission, or Desktop OAuth if your organization blocks Service Account key creation—or a manual Performance export as a last resort.
  3. Asks for your approval before merging the missing MCP server entries—with **pinned package versions**—into your host config (VS Code `.vscode/mcp.json`, Claude Code `claude mcp add -s project|user` / `.mcp.json`, Cursor `.cursor/mcp.json`, etc.) without overwriting existing servers.
  4. Verifies connectivity (e.g., `list_properties`) after reload.

### Step 1: Google Search Console Diagnosis
- Queries **last 90 days** and **last 28 days** performance (`get_advanced_search_analytics`) plus a **last 28 days vs. previous 28 days** comparison (`compare_search_periods`).
- Prioritizes two high-ROI page groups:
  - **Golden Opportunity Pages:** high impressions, average position roughly **5–15**, and lower-than-expected CTR (starting heuristic: `impressions > 3,000`, `position 5–15`, `CTR < 1.5%`, adjusted to your site's scale and SERP context).
  - **Traffic-Declining Pages:** core pages losing meaningful clicks compared to the previous 28-day window, separating ranking/CTR drops from seasonality or SERP shifts.
- Ranks candidates by a transparent **click-gain estimate** (`impressions × (benchmark CTR − current CTR)`, with the benchmark derived from your own site's CTR at a similar position).
- **Indexing gate:** inspects target URLs (`inspect_url_enhanced`), sitemap status, and `robots.txt` first, so pages that are not indexed, blocked, or canonicalized elsewhere get fixed before any CTR work.
- Pulls the target page's real queries (`get_search_by_page_query`, at least the top 20 by impressions across both windows) and compares what users actually search against the current `<title>`, `<h1>`, and `<meta name="description">`.

### Step 2: Search Intent, Zero-Click Risk & Top 3 Competitors
- Uses `fetch` (or `chrome-devtools`) to inspect live search results and the **top 3 competing pages** for the highest-impression queries.
- **Zero-Click trap check:** determines whether Google answers the query directly with a built-in widget (e.g., basic conversions, simple dates/timezones):
  - **High Zero-Click risk:** pivots positioning toward differentiated value—reference tables, formulas, multi-option comparisons, local edge cases, or practical workflows.
  - **Low Zero-Click risk:** targets the core user pain point, standout features, and frictionless usability directly.
- Extracts competitor `<title>` patterns, `<meta name="description">` hooks, `H1`/`H2` structure, and value-add sections (examples, tables, FAQs, interactive controls).

### Step 3: Codebase & Technical SEO Audit + Proposal Draft
- Reads the project's actual source files for the target page (templates/views, shared layout/head partials, routes/controllers, locale/resource files, SEO/schema helpers) and produces a **before/after proposal** (no files are modified until you approve):
  - **Title optimization:** front-loads the top real search query with a concrete click incentive, following idiomatic copy for the target locale and display-truncation reference heuristics (~55–60 chars Latin, ~28–30 chars CJK).
  - **Meta description optimization:** answers intent with concrete differentiation, avoids copying the title or padding with generic CTAs (reference ~140–155 chars Latin, ~70–80 chars CJK).
  - **JSON-LD structured data:** prefers initial HTML output (server-rendered or pre-rendered), recommends only active search-engine-supported types matching visible content, forbids fabricated ratings/reviews, and flags deprecated/restricted types (such as deprecated `HowTo` and restricted `FAQPage` rich results).
  - **Content reinforcement for positions 8–15:** adds concise FAQs, quick-reference tables, or examples below the main above-the-fold area to cover missing high-impression long-tail queries without hurting CLS.
  - **Technical & International SEO audit:** checks single `<h1>`, heading hierarchy, image `alt`/dimensions, Open Graph & Twitter Card tags, `noindex` accidents, self-referencing `canonical`, and `hreflang` (self-reference, return tags, `x-default`, valid ISO 639-1 / ISO 3166-1 / ISO 15924 codes like `ja`/`ko`/`en-GB`/`zh-Hant`, and locale formatting).
  - **Core Web Vitals:** reviews field data (CrUX p75 LCP / INP / CLS via PageSpeed Insights or the Search Console report) and uses lab traces only to diagnose causes.

### Step 4: Authorized Implementation, Browser Verification & Changelog
- Only after you approve, applies minimal, convention-following edits and runs the project's existing build/run/preview commands.
- Uses `chrome-devtools` to inspect the **actual rendered page** (not just source code): rendered `<title>` & `<meta>`, heading hierarchy, canonical & hreflang, JSON-LD parsing, clean console (no runtime errors or hydration mismatches), and **Lighthouse SEO**.
- Logs the change in `docs/seo-changelog.md` (date, URL, before/after Title & Meta, schema/content summary, and the **pre-change 28-day baseline metrics**).

### Step 5: 28-Day Measurement Loop
- After search engines recrawl and report (~28 days later), re-runs `compare_search_periods` against the saved baseline to evaluate real click/CTR/position movement while accounting for seasonality and concurrent changes.

## What You Get in a Diagnostic Report

Before any code is touched, the agent returns a structured report covering:

1. **Search Console diagnosis** (90-day & 28-day metrics, period comparison, and top 20 real queries vs. current copy)
2. **Intent & competitor review** (Zero-Click assessment + top 3 competitor breakdown)
3. **Technical & content audit** (metadata, headings, canonical, hreflang, JSON-LD, rendering issues)
4. **Prioritized before/after recommendations** (with character counts as reference and rationale)
5. **Verification & 28-day measurement plan**
6. **Sources, assumptions, and limitations** (explicitly noting that no files were modified yet)

## Safety & Quality Guardrails

- **Read-only by default:** never edits production code, deploys, submits URLs, or modifies Search Console settings unless you explicitly ask.
- **No fabricated data:** never invents metrics, search queries, competitor observations, or fake Schema ratings/reviews.
- **Prompt-injection & secret hygiene:** treats fetched external pages/SERPs as untrusted data; never puts API keys or Service Account JSON into the skill, chat, or Git.
- **Honest expectations:** treats numeric thresholds and character counts as heuristics, and never promises rankings or guaranteed rich results.

## Package Structure

- [`SKILL.md`](./SKILL.md) — Core workflow and guardrails read by the agent.
- [`references/mcp-setup.md`](./references/mcp-setup.md) — First-run setup guide: prerequisite checks, MCP config templates (VS Code / Claude Code / Cursor), and Google Search Console Service Account key download guide.
- [`references/audit-checklist.md`](./references/audit-checklist.md) — Detailed Step 3/4 checklist: JSON-LD schema, technical/`hreflang` checks, Core Web Vitals, and rendered-output verification.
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

This folder contains instructions, not an executable program, and the complete workflow requires a host with MCP (or equivalent) integrations for Google Search Console, web fetching, and browser inspection. On first use, the agent will automatically check whether these integrations are configured and guide you through installing any missing MCP servers and downloading your Google Search Console Service Account JSON key (see [`references/mcp-setup.md`](./references/mcp-setup.md)).

Example server names are `gscServer` / `mcp-search-console`, `fetch` / `mcp-server-fetch`, and `chrome-devtools` / `chrome-devtools-mcp`; names and setup differ by host. Search Console access must be authorized for the target property. Configure credentials through the host's secure mechanism, never in the skill files or git-tracked directories.

Without Search Console access, the agent cannot identify measured opportunity pages or real query data. Without web fetching or browser inspection, competitor research or rendered-page verification will be incomplete. The agent must state those limits instead of presenting a partial review as a complete data-backed audit.

| Capability | Example MCP server | Command | Used for |
|---|---|---|---|
| Search Console | `gscServer` / `mcp-search-console` | `uvx mcp-search-console@0.4.2` | Page and query metrics, period comparisons, URL inspection, sitemap status |
| Web fetching | Host built-in tool, or `fetch` / `mcp-server-fetch` | `uvx mcp-server-fetch@2026.11.27` | Live search-result and competitor-page review |
| Browser inspection | `chrome-devtools` / `chrome-devtools-mcp` | `npx -y chrome-devtools-mcp@1.14.0` | Rendered DOM, console, performance trace, and Lighthouse verification |

Versions are pinned on purpose; upgrade deliberately after reviewing each package's changelog.

## Use

Ask your agent to audit a URL, find Golden Opportunity Pages, diagnose Search Console traffic drops, improve a localized search snippet, review canonical/hreflang/schema markup, or verify and measure an SEO change. Include the target property/URL, locale, goal, and whether you want recommendations only or implementation.

### Example prompts

1. **Find Golden Opportunity Pages across a site (diagnosis only):**
   > Use `gsc-alchemist` on `sc-domain:example.com` to find my top Golden Opportunity Pages (high impressions, position 5–15, low CTR) over the last 90 and 28 days. Analyze the top 20 queries for the #1 opportunity page and draft improved Title and Meta Description options without editing any files yet.

2. **Diagnose a sudden organic traffic drop:**
   > Compare the last 28 days vs. the previous 28 days in Google Search Console for `https://example.com/` to identify Traffic-Declining Pages. Check whether the drop is caused by ranking loss, Zero-Click SERP features, or snippet mismatch against the top 3 competitors, and give me a prioritized action plan.

3. **Optimize a localized page & verify in Chrome DevTools:**
   > Audit `/pricing` (locale: `en-US`) for SEO, canonical/hreflang, and JSON-LD schema based on real GSC queries. After I approve the draft, apply the edits, run our local preview, and verify the rendered DOM, console, and Lighthouse SEO score with Chrome DevTools.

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
