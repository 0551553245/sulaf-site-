# SULAV store profile (verified facts, Dec 2026)

Only facts here (or newly confirmed by the owner) may appear in titles, descriptions, schema or articles. Anything else → `[TBD: …]` and ask.

## Business
- Brand: سُلاف (Arabic) / SULAV (English). Domain: https://www.sulav.co (canonical host `www`).
- Product: kombucha only — non-alcoholic, fermented from tea, flavored with fruit, natural ingredients. Label tagline: «حيّة بطبيعتها».
- Market: Saudi Arabia. Delivery to all Saudi cities. Shipping 35 SAR, free from 100 SAR. No returns. Payment on the site (online; WhatsApp fallback while the gateway is pending).
- Flavors on the store: عنب (Grapes), عنب وزنجبيل (Grapes & Ginger), أناناس (Pineapple), ليمون وزنجبيل (Lemon & Ginger). Flavors rotate with the seasons.
- Sizes and prices: 250 ml = 12 SAR, 330 ml = 19 SAR.
- Contact: info@sulav.co, WhatsApp 966552228689. CR 7002315484, VAT 310173271100003.
- B2B / white label: commercial orders by message («للطلبات التجارية، راسلنا»).
- NOT allowed (unconfirmed): health benefits, probiotic counts, sugar/calorie numbers, SFDA/halal certificates, awards, reviews, customer counts.

## Site
- Pages: `/` (Arabic default, RTL; English via `?lang=en`, `/en` redirects there), `/policies`. `/admin` and `/api/` are private (disallowed in robots.txt). There are no separate product URLs yet — flavors live on the home page.
- Stack: Next.js on Vercel. The storefront is a static file `public/store/index.html` served at `/`; policies at `public/store/policies.html`. Repo `0551553245/sulaf-site-`; branch `store-checkout` = preview, `main` = live (deploy needs «انشر»).
- SEO in place: title «كمبوتشا سُلاف | كمبوتشا سعودية خالية من الكحول», meta description, canonical, Open Graph image 1200×630, JSON-LD (Organization, WebSite, 4 Products with AggregateOffer 12–19 SAR), robots.txt, sitemap.xml (/ and /policies).
- Hero is a scroll video (film.mp4) — the owner requires it unchanged. Speed work must not alter it.

## Tools (capabilities matrix — re-check each run)
| Tool | Access | Read | Write | Notes |
|---|---|---|---|---|
| Google Search Console (Composio, account info@sulav.co) | URL-prefix property `https://www.sulav.co/`, verified by HTML file `google8af6d3a7dce86121.html` (never delete it) | yes | sitemap submit, URL inspection | Data starts ~Dec 2026 |
| GA4 (Composio) | account SULAV 418595440, property `properties/567482853`, stream 16484530041, ID `G-0BRR0HJHDR` | yes | admin edits need owner OK | Only page_view so far; no purchase event yet |
| Merchant Center | not set up | – | – | needs owner |
| Instagram (Composio) | not connected yet | – | – | waiting for SULAV login |
| Repo + Vercel | GitHub push | yes | preview yes; live only with «انشر» | |
| Supabase (orders) | owner data | – | – | never read customer data for SEO |
| Web search / fetch | yes | yes | – | for SERP and competitor checks |
| Scheduling | scheduled tasks available in Claude | – | – | read-only monitoring by default |

Known gaps: no purchase/begin_checkout events in GA4 (organic revenue not measurable yet); no product pages; no blog; Merchant Center and Google Business Profile not created.
