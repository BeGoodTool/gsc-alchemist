# Technical & Content Audit Checklist

This reference is used by [`SKILL.md`](../SKILL.md) during **Step 3 (Audit the page)**. Apply only the sections that match the site and the user's request. Every value below is a heuristic or a check to perform—verify current official search-engine documentation before citing a policy or rich-result status, and include the source and check date in the report.

## 1. Visual-width budgets, Title-Link alignment & GEO readiness

- **Weighted visual units** (approximating Google desktop ~580–600px truncation; verify via `node scripts/gsc-calc.mjs measure "<text>" --type title|meta`):
  - Full-width / CJK characters = **2 units**; half-width Latin/ASCII/punctuation = **1 unit**.
  - **Title:** target **≤ 58–60 units** (~29–30 pure CJK chars, ~58–60 pure Latin chars, or proportional mixed CJK/Latin strings).
  - **Meta description:** target **≤ 150–155 units** (~75–78 pure CJK chars, ~150–155 pure Latin chars, or proportional mixed strings).
- **Title-Link rewrite alignment:** if Google's live SERP already rewrites the `<title>` (for example, pulling the `<h1>`, a subheading, or the site name), update the visible `<h1>` wording and brand-suffix structure alongside `<title>` so they agree.
- **AI Citation Readiness (GEO):** when core queries trigger an AI Overview (AIO) that does not cite the target domain, include a concise **answer-first summary block** near the top of the main content, a **structured comparison or specification table**, and explicit, verifiable entity definitions/facts matching visible content.

## 2. Structured data (JSON-LD Schema)

- Prefer outputting valid JSON-LD in the initial HTML response (server-rendered or pre-rendered) rather than delayed client-only injection.
- Recommend only active types supported by the target search engine and accurate for visible page content (e.g., `Article` / `BlogPosting` for editorial content, `Product` for e-commerce, `WebApplication` / `SoftwareApplication` for SaaS and web tools, plus `BreadcrumbList` and `WebPage` as appropriate).
- Verify `@context` (`https://schema.org`), `@type`, absolute HTTPS URLs, and field types. Never fabricate `AggregateRating`, `Review`, prices, or placeholder text. Schema.org validity alone does not guarantee rich-result eligibility.
- Rich-result status changes over time. As of the last check: Google deprecated `HowTo` rich results and restricted `FAQPage` rich results to well-known authoritative government and health sites (existing `FAQPage` markup may remain for semantic structure, but do not pitch it for Google rich snippets; `QAPage` is only for single-question pages with user-submitted answers). Avoid deprecated types (`HowTo`, `SpecialAnnouncement`, `EstimatedSalary`, `ClaimReview`, `VehicleListing`, etc.).

## 3. Technical checks, internal linking & cannibalization

- Single `<h1>`, logical `H2–H6` hierarchy without skipped levels, descriptive image `alt` and dimensions, no duplicate meta tags, no accidental `noindex`, and complete Open Graph (`og:title`, `og:description`, `og:url` matching canonical, `og:image`) and Twitter Card tags.
- Self-referencing `rel="canonical"` (consistent HTTPS, no unintended trailing-slash or parameter mismatches) and sitemap/internal-link consistency.
- **Internal linking & cannibalization:**
  - If another URL on the same site captures **> 20% of impressions** for a target core query, resolve cannibalization first (consolidate pages, align canonical, or clearly separate intent/keywords) before rewriting titles.
  - For striking-distance pages (positions 8–15), recommend **1–2 contextual internal links** from the site's top-click, topically relevant pages in the same locale using descriptive anchor text.
- International SEO (`hreflang`): self-referencing tags, reciprocal return tags, `x-default` when an appropriate fallback exists, valid ISO 639-1 language + optional ISO 3166-1 Alpha-2 region / ISO 15924 script codes (e.g., `ja` not `jp`, `ko` not `kr`, `en-GB` not `en-uk`, `zh-Hant` / `zh-Hans`, never country-only codes), and proper locale adaptation (date/number/currency formats, zero untranslated leftovers).

## 4. Page experience (Core Web Vitals)

- Prefer field data: check 75th-percentile **LCP** (good ≤ 2.5 s), **INP** (good ≤ 200 ms), and **CLS** (good ≤ 0.1) from CrUX via PageSpeed Insights or the Search Console Core Web Vitals report, at URL level when available and otherwise origin/URL-group level. State when field data is unavailable (common for low-traffic pages).
- Use lab data (Lighthouse or a `chrome-devtools` performance trace on a throttled mobile profile) only to diagnose causes such as the LCP element, render-blocking resources, long tasks, or layout shifts—not as a substitute for field results.
- Treat Core Web Vitals as one page-experience signal; do not promise ranking gains from improving them.

## 5. Rendered-output verification (Step 4)

When implementation was requested, verify the final rendered page with browser inspection (`chrome-devtools`) when available—not just source text:

- Rendered `<title>`, `<meta name="description">`, headings, Open Graph / Twitter Card, image `alt`/dimensions, and no accidental `noindex`.
- Canonical and `hreflang` tags (self-referencing, return tags, valid codes).
- Valid `<script type="application/ld+json">` parsing and clean browser console (no runtime errors, broken assets, or hydration mismatches where applicable).
- Run **Lighthouse SEO** audit when available and confirm no technical regressions; when performance-sensitive code changed, compare a lab performance trace before and after (LCP, CLS, long tasks).
- **Graceful degradation (no browser MCP):** when `chrome-devtools` is not configured (e.g., remote SSH, CI, or headless trial), verify built static/SSG HTML output (such as `dist/*.html`) or local templates/tests for metadata, headings, canonical/`hreflang`, and JSON-LD syntax, and explicitly note `Browser render & Lighthouse check: skipped` in section 6 of the report.
