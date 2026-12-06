# Vault-It Ltd investor data room: layout

Status: DRAFT for the owner. Not published, shared or sent. First reader: Matt Black, Tue 8 Dec 2026, then other pre-seed and SEIS investors.
Company: Vault-It Ltd, company number 17616791. Not regulated by the FCA. Not financial advice. Nothing here is an offer of shares.

**Source note.** Statuses below are corrected from the owner's Drive index "Vault-It Ltd data room: index" (6 Dec 2026). Pete confirmed them on 6 Dec 2026.

Status key: READY (exists and checked), DRAFT (exists, needs owner or adviser sign-off), MISSING (not found; do not invent), OPEN (a decision the owner has not made; no figure is picked).

**Truth rule.** Two customers on paid plans, in their free trial, nobody charged, no revenue. Never "paying customers".

## 1. Investor home (one screen)

Goal: in ten seconds the reader knows what Vault-It is, what is asked, what is verified, and where to click next.

Above the fold, top to bottom (390 px phone first, then 1100 px):
1. **Bar.** Wordmark (Syne; **-It** teal, **Vault** text colour), "Investor room" in Share Tech Mono, Night/Daylight toggle (labels "Night" and "Daylight", saved as `vi-theme`), "Private: shared by Pete" lock chip.
2. **Headline** (Syne): "Get out of the red and into your home." with **red** and **home** in the neon stroke from `brand/vault-it-tagline-neon.css`. Under it one DM Sans line: "Vault-It helps UK first-time buyers plan the road to a deposit. Live app, free while it is in beta."
3. **Status strip** (Share Tech Mono, four chips): "Updated [date]", "Pre-seed, SEIS target", "Live app, beta", "Two customers on paid plans in free trial, nobody charged". Never "paying customers".
4. **Primary actions** (two buttons): "Open the live product" and "Read the one-page summary". A text link: "Ask Pete a question".
5. **Section cards** begin below the strip; the first row of 2 cards (phone) or 4 cards (desktop) peeks above the fold so the reader sees there is more.
6. **Footer line** (always visible, small): "Not regulated by the FCA. Not financial advice. Vault-It Ltd, company 17616791."

Section order (cards, left to right then down): Overview, The product, Traction, Market, Model and forecast, Raise and use of funds, Team and company, Legal and IP, Security and trust, Risks, Q&A. Risks sits before Q&A on purpose: it shows nothing is hidden.

Card style:
- Panel colour with a 1 px `--line` border, 12 px radius, no glow on text. Icon top left (brand icon pack), title in Syne (sentence case), one DM Sans line of what is inside, a Share Tech Mono footer showing "N documents" and a status dot with text ("3 ready, 1 draft, 2 missing"). Status is never colour only: always the word.
- Night (default): `--bg #080808`, `--panel #080D14`, `--line #102221`, text `#E8E8E8`, teal `#44C0B9`, gold `#E8C56A` for the single highlight card (Raise).
- Daylight: `--bg #D3CCB4`, `--panel #DAD8D0`, text `#0B1F22`, teal `#185550`, gold `#60480B`. Crisp outlines, no glow animation.
- No Vault-form on this page (the font files are not on this branch): figures use Syne. Everything else Syne, DM Sans, Share Tech Mono; no glow.
- Respect `prefers-reduced-motion`; no sideways scroll at 390 px; focus ring visible; contrast 4.6:1 or better for text.

## 2 and 3. Section map and documents

Each section opens with a 3 line summary, then the document list (name, status), then a "What this does not show" line. Documents are listed as "shared on request"; the page holds no links to the private Drive.

### 2.1 Overview
| Document | Status |
|---|---|
| One-page investor summary | DRAFT |
| Matt deck (vault-it.co/pitch-Matt) | DRAFT |
| Alternate deck, Dec 2026 (best match to the facts) | DRAFT |
| Nov investor deck v4 (pitch-Eligent) | DRAFT, out of date, do not send |
| 8 Nov answers page | DRAFT, out of date, do not send |

### 2.2 The product
| Document | Status |
|---|---|
| Live app, app.vault-it.co | READY |
| Live demo, vault-it.co/demo-a (shows sample data) | READY |

### 2.3 Traction
| Document | Status |
|---|---|
| Stripe evidence of the 2 trials | MISSING |
| Customers: two on paid plans, in their free trial, nobody charged | READY as a sentence; evidence MISSING |
| Revenue | None. State "no revenue yet". |
| Letters of intent | MISSING: there are none, never imply any |

### 2.4 Market
| Document | Status |
|---|---|
| Market sizing, competitor view, personas, pricing research | DRAFT: sourced in the decks; owner decides what the investor view shows |

### 2.5 Model and forecast
| Document | Status |
|---|---|
| Forecast summary and assumptions (section 5 of the SEIS pack) | DRAFT |
| Which forecast: Dec base case (Year 3 revenue 118,270 pounds, costs 149,822 pounds) versus the Nov forecast | OPEN (the Nov "over 250,000 profit by Year 2" must not appear anywhere) |
| Business plan v3 and 36-month model file | MISSING |
| Business plan v1, July 2026 | DRAFT, out of date, do not send |
| Founder spend working file behind 3,214.08 pounds | MISSING |
Label every forecast "plan, not a promise".

### 2.6 Raise and use of funds
| Document | Status |
|---|---|
| Cap table illustration (illustration only, no valuation agreed) | DRAFT |
| SEIS advance assurance pack | DRAFT |
| The ask (the decks differ) | OPEN |
| Use-of-funds split (Dec 158/25/22/12/33 thousand versus Nov 35/20/15/15/15 percent) | OPEN |
| Valuation | OPEN: none agreed |
| Co-founder equity | OPEN |
| SEIS filing | OPEN |
| PandaDoc investor documents | DRAFT (solicitor must check) |
Say plainly: "a target, not an offer of shares; any investment is on written terms".

### 2.7 Team and company
| Document | Status |
|---|---|
| Certificate of incorporation PDF, memorandum and articles | MISSING |
| Register of members and statement of capital (10,000 shares of 1p) | MISSING |
| Company UTR and Government Gateway | MISSING |
| Bank account number | OPEN |
Companies House record for Vault-It Ltd, 17616791, is public.

### 2.8 Legal and IP
| Document | Status |
|---|---|
| IP assignment deed v3, cost 1,969.40 pounds (not signed; shown as "in draft") | DRAFT |
| Signed IP assignments from the copywriter and any freelancer | MISSING |
| Trade mark attorney view on the VAULTIT name | MISSING |
| Privacy and terms solicitor review | MISSING |

### 2.9 Security and trust
Approved wording only: "Scanned with an independent security platform; building towards ISO 27001; not certified." There is no penetration test. Never say compliant, certified or pen tested.
| Document | Status |
|---|---|
| Security wording (above) | READY |
| HexaTown ISO 27001 proposal copy | MISSING |
| Penetration test report | MISSING: none exists; say so |

### 2.10 Risks
| Document | Status |
|---|---|
| Risk register: one-founder dependency, regulation boundary, trust and security gates, pricing untested, acquisition cost unknown | DRAFT |

### 2.11 Q&A
| Document | Status |
|---|---|
| Q&A of 20 questions (Q4, 6, 15, 18, 19 and 20 hold MISSING or DECIDE lines) | DRAFT |

## 4. What UK pre-seed investors usually expect and is not yet here

1. One-page summary and a short exec-style memo (problem, why now, ask).
2. Cap table, pre and post round, and the proposed terms (SEIS and EIS investors also ask for advance assurance, see the HMRC letter).
3. Financial model with stated assumptions and a monthly cash runway.
4. Evidence of use: dated database counts, retention, a short list of the first users willing to be a reference (with consent, no invented quotes).
5. Founder background, time commitment, and what the founder has already put in.
6. IP assignment and trade mark position.
7. Regulatory memo from a qualified adviser confirming the planning-tool stance.
8. Customer acquisition plan with a tested channel and measured cost, even if tiny.
9. Competitor view and why a user would switch.
10. Data protection basics: ICO registration, DPIA, supplier list.
11. Insurance (professional indemnity, cyber), if held.
12. Exit view and follow-on plan (seed gate in the roadmap).
Do not fill gaps with estimates: list as MISSING until real.

## 5. Page template notes

Choose one home. Recommendation: a Drive folder for Matt on Tue 8 Dec (fast, revocable, view only), then a private vault-it.co page later.

**Drive folder**
- One top folder "Vault-It Ltd investor room", numbered subfolders `01 Overview` to `11 Q&A`. A `00 Start here` PDF holds the one-page summary and this section map.
- File names: `NN-short-title_vN_YYYY-MM-DD.pdf`, British date order, sentence case titles. PDF for finals, no editable files.
- Header of every PDF: wordmark, "Draft" or "Final", date, "Not regulated by the FCA. Not financial advice." and company number.
- Link access: "Anyone with the link" is too open; use named email invites, view only, downloads off, expiry date. Keep an access log (who, when). Pete shares, never an agent.
- `00 Start here` also carries a changelog table (date, what changed).

**Private vault-it.co page behind a link**
- Path such as `/room/<long-random-token>`, `noindex`, no sitemap entry, no analytics that names the reader, `robots` disallow plus `X-Robots-Tag: noindex`. Token per investor so access can be revoked and views counted from server logs only if the privacy notice says so. Any new outside host breaks `tests/test_beta_client.js`, so host files on the same origin.
- Static page built from this layout: sticky bar (wordmark, Night/Daylight toggle, section jump list), investor home as in section 1, one section page per card using the same template.
- Section page template: breadcrumb; title (Syne); three line summary; document table (name, status word plus dot, format, size, updated); "What this does not show"; previous and next section links; footer disclaimer and company number.
- Documents open in the browser as PDF; no auto-download; no inline video autoplay; captions on the tour video.
- Accessibility: headings in order, status as text, table with header cells, 44 px tap targets, works at 390 px with no sideways scroll, reduced motion respected.
- Build is app code territory (`site/`, `worker/`): it needs its own queue item, intent card and tests before anything ships. This file changes none of that.

Compliance: draft only; no prices, offers, earnings claims or competitor names; FCA line and company number present; "two customers on paid plans in free trial, nobody charged" used; security wording as briefed; gaps marked MISSING or UNVERIFIED; no em dashes. Needs `compliance-checker` before the owner sees it.


## Owner-only note (not part of the investor view)
Three documents never appear on the page: the Cobble IP deed cover note, the Ryan Munt briefing and the Matt meeting brief (the brief is READY, for Pete only). The two-customers line is shown with its Stripe evidence MISSING; Pete to confirm he is happy to show it before the evidence exists.
