# Vault-It

> *"From debt to owning your home outright."*

**Alpha v0.9.0** — Secure personal finance intelligence. Email OTP auth. Cross-device vault sync. Works as a PWA.

## Live

**[app.vault-it.co](https://app.vault-it.co)** (landing page: [vault-it.co](https://vault-it.co)). Earlier address: [fetapit.github.io/Vault-It](https://fetapit.github.io/Vault-It/)

## What It Does

A single-file web app that takes you from debt to owning your home — one stage at a time.

| Tab | What It Tracks |
|---|---|
| Overview | Net worth KPIs, asset/debt entry, NW chart |
| House Builder | Isometric house progression, deposit target |
| Metals | Precious metals holdings, live spot prices |
| Assets | Stocks & funds, crypto, cash, other assets |
| Debt | Snowball/avalanche planner, interest calculations |
| Cashflow | Income vs expenses, savings rate |
| Journey | Financial milestone tracker |

## Stack

- Single HTML file — all CSS, JS, HTML inline
- Supabase — email OTP auth, cross-device vault sync, per-user RLS
- Cloudflare Workers — static hosting and DNS (app.vault-it.co, vault-it.co), built from `release/pioneer-v2`; GitHub Pages still serves the older address
- Pointer Events API — gesture system for isometric viewports
- No framework · No bundler · No build step

## Alpha

33 Pioneer spots. Invite-only. Free tier + Pioneer (£7.77/mo).

## Branches

| Branch | Purpose |
|---|---|
| `release/pioneer-v2` | Production — GitHub Pages serves from here |
| `claude/pioneer-v2-migration-UaFPz` | Development |

---

*Not financial advice. Consult a qualified advisor.*

## Company
Vault-It is a product of Vault-It Ltd (company number 17616791, registered in England and Wales), currently operated by PT Live Design while the business transfers. See `docs/COMPANY.md`.
