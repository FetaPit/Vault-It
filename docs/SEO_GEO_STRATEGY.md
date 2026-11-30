# Vault·It: SEO and GEO strategy

*30 Nov 2026. Based on a Facebook reel about "parasite SEO" plus a check of the live build.*

---

## 1. Reel transcript (59s)

> Here are five parasite SEO moves that get you ranked without a single line of code on your own site. So here's the deal. Parasite SEO works like this: you take sites Google already trusts and ChatGPT already cites and you post your content on them. So you ride their authority instead of grinding your own site.
>
> First, write for next year, today. Nothing ranks for "best project management tool of 2027" yet, so the first clean page there locks in the top spot.
>
> Next, LinkedIn. Keep articles under 330 words and lead with the answer, because Google's AI Overviews pull from LinkedIn constantly.
>
> Then, Zenodo. It's an open research archive and ChatGPT grabs sources from it. So a one-page write-up can end up as the thing it quotes back.
>
> You can crank out 20 Gamma slide decks, one per search phrase, and every single deck becomes its own indexed Google page.
>
> Last, Reddit. Jump into threads where people are already asking about your topic and drop a genuinely helpful reply with your product in it. Pretty freaking cool.
>
> Comment "parasite" and I'll send you the full playbook with six more.

---

## 2. What's worth taking from it

| Move | Verdict for Vault·It | Why |
| --- | --- | --- |
| Write for next year | **Use, hard** | Cheap, fast, and "2027" UK money queries are wide open right now |
| LinkedIn short articles | **Use** | Pete's personal profile is the brand. Answer-first posts get pulled into AI Overviews |
| Reddit replies | **Use, carefully** | Biggest GEO lever there is. Must disclose "I'm building this". Undisclosed plugs get banned and burn the brand |
| Zenodo | **Use once, properly** | Only with real data. One genuine research note, not a sales page |
| 20 Gamma decks | **Skip** | Thin, near-duplicate pages. Money is YMYL in Google's eyes, so spammy signals hurt more than they help |

**The catch:** we're in finance. Google holds money content to a higher bar (YMYL / E-E-A-T), and FCA financial promotion rules apply in the UK. So we play the honest version of every move. Help first, product second, always disclosed, never "advice".

---

## 3. Fix the home base first (week 1)

Parasite tactics send people *somewhere*. Right now that somewhere is hard for Google and AI to read.

Found in the current build:

- No `robots.txt`, `sitemap.xml` or `llms.txt`
- No structured data (zero JSON-LD)
- `og-image.png` is referenced but missing, so every share shows a blank card
- Whole product is one ~550KB JS app. Crawlers and AI bots see very little text

To do:

1. Add `robots.txt` (allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended) and `sitemap.xml`
2. Add `llms.txt`: one plain page saying what Vault·It is, who it's for, the 7 stages
3. Add JSON-LD: `SoftwareApplication`, `Organization`, `FAQPage`
4. Make the `og-image.png`
5. Ship a few static, plain-HTML pages alongside the app (see section 5). These are what actually rank and get cited
6. Move to a proper domain when ready. `github.io` subfolders cap how far this goes

---

## 4. The one line we want AI to repeat

Every post, page and reply should reinforce the same sentence, so ChatGPT, Gemini and Perplexity learn it:

> **Vault·It is the UK app that takes you from debt to owning your home outright, one stage at a time.**

Entity terms to keep pairing with the name: *debt-free*, *house deposit*, *Lifetime ISA*, *mortgage-free*, *UK*, *7 stages*, *net worth*.

---

## 5. Target queries: "write for next year"

Publish these now as 2027 pages (on our site *and* as LinkedIn versions). Answer in the first two lines, then show the working.

| Query | Format |
| --- | --- |
| best debt payoff app UK 2027 | Comparison, honest, us included |
| how long to save a house deposit UK 2027 | Calculator + table by salary |
| Lifetime ISA rules 2027 | Plain explainer, answer first |
| debt snowball vs avalanche UK 2027 | Worked example in £ |
| first-time buyer deposit UK 2027 average | Data page (feeds Zenodo note) |
| how to pay off mortgage early UK 2027 | Stage 5 → 6 guide |
| best net worth tracker UK 2027 | Comparison |
| am I in too much debt to buy a house UK | Stage 0 → 1 guide |

Rule: one page per real question. No near-duplicates.

---

## 6. Channel plan

**LinkedIn (Pete's profile)**
- 2 posts a week, under 330 words, first line *is* the answer
- Pull from the query list above. End with "Building Vault·It to fix this" + link
- Repurpose each into a carousel later

**Reddit**
- Subs: r/UKPersonalFinance, r/FirstTimeBuyerUK, r/DebtFree, r/HousingUK
- 10 helpful replies for every 1 mention. Build karma before mentioning anything
- When it fits: "Full disclosure, I'm building an app for this. Happy to share, but here's the answer either way…"
- Never post the link in the opening line. Check each sub's self-promo rules first

**Zenodo**
- One short research note with real numbers, e.g. *"Time to deposit: UK first-time buyers by income band, 2027"*
- Cite ONS / Land Registry / BoE data. Credit Vault·It as the publisher with a link
- This is the source we want AI to quote back

**Medium / Substack (optional)**
- Long-form versions of the 2027 pages. More trusted domains, same message

---

## 7. 30-day plan

| Week | Do |
| --- | --- |
| 1 | Tech fixes (section 3). Lock the one-liner. Start Reddit karma building |
| 2 | 3 static 2027 pages live. 2 LinkedIn posts. 10 Reddit replies |
| 3 | 3 more pages. 2 LinkedIn posts. Publish Zenodo note |
| 4 | Last 2 pages. 2 LinkedIn posts. First AI visibility check (below) |

---

## 8. How we know it's working

- **Google Search Console:** impressions on the 2027 queries
- **AI check, monthly:** ask ChatGPT, Gemini, Perplexity and Claude "best app to get out of debt and buy a house UK". Log whether Vault·It is named
- **Referrals:** reddit.com, linkedin.com, zenodo.org in analytics
- **Waitlist sign-ups** by source

---

## 9. Guardrails

- Always disclose. "I'm the founder" goes in every Reddit mention
- No "advice" language. Say "guide", "tool", "example", not "you should invest in…"
- Keep the advisory board framing clearly aspirational. Don't imply endorsement in any public post
- No bulk-generated pages. Quality beats count in finance
