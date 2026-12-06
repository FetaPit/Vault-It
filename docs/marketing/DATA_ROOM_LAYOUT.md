# Vault-It Ltd investor data room: layout

Status: DRAFT for the owner. Not published, shared or sent. First reader: Matt Black, Tue 8 Dec 2026, then other pre-seed and SEIS investors.
Company: Vault-It Ltd, company number 17616791. Not regulated by the FCA. Not financial advice. Nothing here is an offer of shares.

**Source note.** The document index (Google Doc `1DRSXyFK9kOOJEq2xfin7v-8iBt0nxHVxqUqooiK5XqI`) could not be opened from this session (network blocked). Statuses below are inferred from files in the repo and are marked `CHECK vs index`. Pete: tick each row against the index before anything goes live. Where a document is not in the repo the status is MISSING or `UNVERIFIED`. No figure appears here that is not already in the repo.

Status key: READY (exists and checked), DRAFT (exists, needs owner or adviser sign-off), MISSING (not found; do not invent).

## 1. Investor home (one screen)

Goal: in ten seconds the reader knows what Vault-It is, what is asked, what is verified, and where to click next.

Above the fold, top to bottom (390 px phone first, then 1100 px):
1. **Bar.** Wordmark (Syne; **-It** teal, **Vault** text colour), "Investor room" in Share Tech Mono, Night/Daylight toggle (labels "Night" and "Daylight", saved as `vi-theme`), "Private: shared by Pete" lock chip.
2. **Headline** (Chakra Petch): "Get out of the red and into your home." with **red** and **home** in the neon stroke from `brand/vault-it-tagline-neon.css`. Under it one DM Sans line: "Vault-It helps UK first-time buyers plan the road to a deposit. Live app, free while it is in beta."
3. **Status strip** (Share Tech Mono, four chips): "Updated [date]", "Pre-seed, SEIS target", "Live app, beta", "Two customers on paid plans in free trial, nobody charged". Never "paying customers".
4. **Primary actions** (two buttons): "Open the live product" and "Read the one-page summary". A text link: "Ask Pete a question".
5. **Section cards** begin below the strip; the first row of 2 cards (phone) or 4 cards (desktop) peeks above the fold so the reader sees there is more.
6. **Footer line** (always visible, small): "Not regulated by the FCA. Not financial advice. Vault-It Ltd, company 17616791."

Section order (cards, left to right then down): Overview, The product, Traction, Market, Model and forecast, Raise and use of funds, Team and company, Legal and IP, Security and trust, Risks, Q&A. Risks sits before Q&A on purpose: it shows nothing is hidden.

Card style:
- Panel colour with a 1 px `--line` border, 12 px radius, no glow on text. Icon top left (brand icon pack), title in Chakra Petch (sentence case), one DM Sans line of what is inside, a Share Tech Mono footer showing "N documents" and a status dot with text ("3 ready, 1 draft, 2 missing"). Status is never colour only: always the word.
- Night (default): `--bg #080808`, `--panel #080D14`, `--line #102221`, text `#E8E8E8`, teal `#44C0B9`, gold `#E8C56A` for the single highlight card (Raise).
- Daylight: `--bg #D3CCB4`, `--panel #DAD8D0`, text `#0B1F22`, teal `#185550`, gold `#60480B`. Crisp outlines, no glow animation.
- Vault-form (Heading cut) only for large dashboard-style figures in Traction (18 px and up, tabular figures, no glow). Everything else Chakra Petch, DM Sans, Share Tech Mono; Syne for the wordmark only.
- Respect `prefers-reduced-motion`; no sideways scroll at 390 px; focus ring visible; contrast 4.6:1 or better for text.

## 2 and 3. Section map and documents

Each section opens with a 3 line summary, then the document list (name, status, format, owner, last updated), then a "What this does not show" line.

### 2.1 Overview
Purpose: the story in five minutes.
| Document | Status |
|---|---|
| Pitch deck, Nov 2026 (`site/pitch-eligent/pitch/Vault-It-investor-deck-Nov-2026.pdf`; v4 notes in `docs/briefs/PITCH_DECK_V4_NOTES.md`) | DRAFT, CHECK vs index (deck changes from the review pending) |
| One-page summary (problem, product, stage, ask) | MISSING |
| Investor answers page, 8 Nov (`docs/briefs/investor-answers-8nov.pdf`) | DRAFT: marked do not send until owner yes |
| Roadmap, Nov 2026 onwards (`docs/plans/INVESTOR_ROADMAP.md`; Part B is Pete only, strip before sharing) | DRAFT |

### 2.2 The product (live demo)
Purpose: let the reader use it, not read about it.
| Document | Status |
|---|---|
| Live app link, app.vault-it.co (and the demo route if released) | READY (live); demo route `UNVERIFIED` |
| Product tour video, 60 to 90 seconds, from real screens (`site/pitch-eligent/pitch/clip-app.mp4` is a clip) | DRAFT |
| Real screenshots: Overview, Budget, House builder, Wealth roadmap, Entrepreneur (`site/pitch-eligent/pitch/answers/*.jpg`) | READY |
| Tester guide (`docs/TESTER_GUIDE.md`) as "how to try it" | DRAFT |
| Product roadmap, shipped versus planned, with dates labelled target | DRAFT (roadmap lane 1) |
Rule: any demo account uses obviously made-up test figures, labelled "test figures".

### 2.3 Traction (database counts only)
Purpose: facts straight from the database, nothing softened or rounded up.
| Document | Status |
|---|---|
| Counts card, taken from the live database on the day: sign-ups on the beta list (confirmed versus unconfirmed), app accounts, active in last 7 days if measurable | MISSING (pull on the day; record the date and query) |
| Customers on paid plans in free trial: two, nobody charged | READY as a sentence; MISSING as evidence (Stripe trial screenshot, names hidden) |
| Waitlist double opt-in method note (how confirmed sign-ups are counted) | DRAFT (migration 009 is the source) |
| Retention and activation | MISSING: do not show until there is data |
| Revenue | None. State "no revenue yet". |
Layout: one row of big figures (Vault-form), each with "as at [date], source: database count". No charts of invented trend. No "paying customers" wording.

### 2.4 Market
| Document | Status |
|---|---|
| Market sizing with sources (deck v4 notes section; each line tagged [PETE] or [BENCHMARK]) | DRAFT: check every figure has a named source before sharing |
| Competitor map (what each does, what it assumes about the user) | DRAFT; owner decides whether names appear in an investor-only room, since public copy never names competitors |
| Customer research and personas (`docs/research/family_personas.md`) | DRAFT |
| Pricing research (`docs/research/pricing_uk_eu.md`, `PRICING_MODEL_NOV2026.md`, `freemium_vs_paid.md`) | DRAFT: investor-only; no prices on public pages |
| Market event note: Lifetime ISA to First Time Buyer ISA, Apr 2029 (roadmap) | DRAFT, verify against source |

### 2.5 Model and forecast
| Document | Status |
|---|---|
| Business plan v2 (referenced by the roadmap) | `UNVERIFIED`, CHECK vs index |
| Financial forecast, 3 years, monthly first year, with assumptions sheet | MISSING from repo, CHECK vs index |
| Unit economics and cost to serve (`docs/research/cost_to_serve.md`) | DRAFT |
| Monetisation decision (`docs/MONETISATION_DECISION.md`, `docs/OFFER_AND_PRICING.md`) | DRAFT |
| Spend to date and what it bought (answer 1 in the answers page) | DRAFT |
Label every forecast "plan, not a promise". No earnings or savings claims for users.

### 2.6 Raise and use of funds
| Document | Status |
|---|---|
| Round summary: target, instrument, SEIS basis, intended close, minimum ticket | MISSING as a one-pager; roadmap states a target and date, owner to confirm |
| Use of funds, by category and month | DRAFT (roadmap lane lines; owner to confirm) |
| Bridge plan: incorporation, IP assignment, HMRC advance assurance | DRAFT |
| SEIS and FCA research (`docs/research/SEIS_FCA_BROKER_RESEARCH.md`) | DRAFT: adviser check before sharing |
| Cap table (pre and post) | MISSING |
| Terms or term sheet, SEIS advance assurance letter | MISSING (assurance not yet granted unless the index says so) |
Say plainly: "a target, not an offer of shares; any investment is on written terms".

### 2.7 Team and company
| Document | Status |
|---|---|
| Founder profile: Pete, role, history, time commitment | MISSING as a page |
| Hiring plan and first roles (`docs/hiring/`) | DRAFT |
| Advisers and supporters, only named with their consent | MISSING: no invented advisers |
| Companies House record, Vault-It Ltd, 17616791 | READY (public link) |
| Incorporation certificate, articles, PSC register | CHECK vs index |

### 2.8 Legal and IP
| Document | Status |
|---|---|
| Certificate of incorporation, articles, shareholder agreement | CHECK vs index |
| IP assignment from founder to company | MISSING (roadmap lists it as an early 2027 step; confirm what is done) |
| Trade mark filing for Vault-It and the brick mark | MISSING |
| Privacy notice and terms (live on site) | READY (links) |
| Data protection: ICO registration, DPIA, supplier list | MISSING / CHECK vs index |
| Regulatory position note: planning and calculation tool, outside FCA regulation today; each step across the line has a named route | DRAFT (roadmap A1); solicitor or FCA consultant to confirm |
| Open-source and third-party licence list (fonts under OFL, libraries) | MISSING |

### 2.9 Security and trust
Approved wording only: "scanned with an independent security platform; building towards ISO 27001; not certified; no penetration test yet". Never say certified, tested or audited.
| Document | Status |
|---|---|
| Security summary, one page, using the wording above | DRAFT |
| Trust centre plan (`docs/plans/TRUST_CENTRE_ISO27001_PLAN.md`) | DRAFT: plan, not a certificate |
| First security review, 31 Oct 2026 (`docs/BETA_RUNBOOK.md` review notes) | DRAFT: summarise honestly, including open items |
| Data handling: where data lives (Supabase, Frankfurt), download and delete | READY (matches the privacy notice; confirm) |
| Penetration test report | MISSING (none exists; say so) |
| ISO 27001 certificate | MISSING (not certified; never imply) |

### 2.10 Risks
| Document | Status |
|---|---|
| Risk register: one-founder dependency, regulation boundary, trust and security gates, pricing untested, acquisition cost unknown, partner reliance | DRAFT (roadmap names several; write them plainly with mitigations) |
| Assumptions we have not tested | DRAFT |

### 2.11 Q&A
| Document | Status |
|---|---|
| Answers to the four questions (answers page) | DRAFT |
| Running Q&A log, dated, new answers added at the top | MISSING (start empty) |
| Contact: one email, response promise "within 2 working days" only if Pete will keep it | MISSING |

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
- Section page template: breadcrumb; title (Chakra Petch); three line summary; document table (name, status word plus dot, format, size, updated); "What this does not show"; previous and next section links; footer disclaimer and company number.
- Documents open in the browser as PDF; no auto-download; no inline video autoplay; captions on the tour video.
- Accessibility: headings in order, status as text, table with header cells, 44 px tap targets, works at 390 px with no sideways scroll, reduced motion respected.
- Build is app code territory (`site/`, `worker/`): it needs its own queue item, intent card and tests before anything ships. This file changes none of that.

Compliance: draft only; no prices, offers, earnings claims or competitor names; FCA line and company number present; "two customers on paid plans in free trial, nobody charged" used; security wording as briefed; gaps marked MISSING or UNVERIFIED; no em dashes. Needs `compliance-checker` before the owner sees it.
