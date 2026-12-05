# Technical audit — sulav.co — 2026-12-05 (read-only, Claude)

Scope: all public URLs (/, /?lang=en, /policies, robots.txt, sitemap.xml, 404, /admin, /en). Full crawl — the site has 2 indexable pages.

## Healthy (measured)
- HTTPS, www canonical, 200 on / and /policies, proper 404 for unknown URLs, /en → /?lang=en redirect.
- robots.txt allows the store, blocks /admin and /api/; sitemap lists / and /policies; /admin also has noindex.
- Title, meta description, canonical, Open Graph image, lang/dir on every page.
- JSON-LD valid: Organization, WebSite, 4 × Product with offers (SAR) matching visible prices.
- Prices and flavor names are in the initial HTML (JSON-LD) and render with JS.
- Lighthouse (lab, local build, mobile): SEO 100, Accessibility 95, Best Practices 96. CLS 0.
- Search Console: verified (HTML file), sitemap submitted. GA4 tag live.

## Findings and actions
| # | Issue | Evidence | Priority | Action |
|---|---|---|---|---|
| 1 | Speed: below-fold images loaded at start | Lighthouse perf 57, LCP 5.3 s (lab) | High | Fixed on preview (lazy-load) → 95, LCP 2.7 s (lab) |
| 2 | No sales tracking in GA4 | only page_view | High | Fixed on preview: add_to_cart, begin_checkout, add_payment_info, WhatsApp order, purchase |
| 3 | Home meta description too long | 165 chars | Low | Fixed on preview: 142 |
| 4 | Flavor image alt always English | alt="Sulav kombucha Grapes" in Arabic | Low | Fixed on preview |
| 5 | Policies description weak | 47 chars, no facts | Low | Fixed on preview |
| 6 | No flavor pages | 1 URL for all product searches | High | Backlog B5 (after keyword research) |
| 7 | H1 = brand only | «سُلاف» | Medium | Backlog B2 (needs owner OK) |
| 8 | English not indexable | same HTML for ?lang=en | Medium | Backlog B1 |
| 9 | Hero video 7.3 MB | page weight 8 MB | Medium | Backlog B3 — owner's video stays unchanged |

Lab numbers are from a local build and vary; confirm with PageSpeed on the live site after publish. Field data (real users) not available yet.
