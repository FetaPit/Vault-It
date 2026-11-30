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

## 5. Top 10 articles to write (UK data, 30 Nov 2026)

UK Google volumes from SE Ranking. Top 10 results pulled live from Google UK. **KD** = keyword difficulty, out of 100. Every one of these shows an AI Overview, so answer-first pages matter.

| # | Article | Volume/mo | KD | Who ranks now | Our opening | Stage |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Mortgage overpayment calculator UK 2027** | 60,500 | 84 | Small new tool sites (countingutils, reckonia, auxitool). No big brands | Huge volume, weak field. Add "mortgage-free date" + house visual | 6 |
| 2 | **Mortgage affordability calculator: how much can I borrow 2027** | 8,100 | 64 | An obscure EU site is #1. MSE at #3 | Factor in debts. Show what clearing debt unlocks | 3 to 4 |
| 3 | **Lifetime ISA rules 2027** | 2,400 (rising) | 67 | Top results dated 2016 and 2017 | Stale SERP. One fresh, clear page wins | 2 to 3 |
| 4 | **How to pay off your mortgage early (UK)** | 480 | 14 | Small adviser blogs, YouTube | Easy win. Worked £ examples | 5 to 6 |
| 5 | **Can I get a mortgage with a CCJ?** | 480 | 5 | YouTube, Facebook and Reddit are in the top 10 | Easiest on the list. Parasite-friendly | 0 to 1 |
| 6 | **Average first-time buyer deposit UK 2027** | 390 | 34 | Data from 2023. A Facebook post ranks | Fresh data page. Same data → Zenodo note | 2 |
| 7 | **House deposit calculator** | 480 | 30 | Rightmove #1, then thin calculators and Play Store apps | The House Builder *is* this. Watch your house build as you save | 2 to 3 |
| 8 | **How to save for a house deposit (when you're in debt)** | 480 | 19 | Banks dominate. Reddit is #2 | Banks skip the debt step. We lead with it. Reddit play | 1 to 2 |
| 9 | **Overpay mortgage or invest? (UK)** | 260 | 11 | Two Facebook posts in the top 3 | Pure parasite play: Facebook + LinkedIn post. Buffett/Munger angle | 5 to 6 |
| 10 | **Debt payoff calculator UK: snowball vs avalanche** | 260 | 42 | Small tool sites (debt.tools, payoffplan) | Debt Tracker already does it. Add debt-free date | 0 to 1 |

Reserves: *mortgage free* (260, KD 5), *debt free* (590, KD 45), *can I get a mortgage with debt* (170, KD 17).

**What the data says**
- The calculator SERPs (#1, #2, #7, #10) are full of small, new sites. Big volume, beatable. Vault·It already has the maths
- Facebook, YouTube and Reddit rank on page one for #5, #6, #8 and #9. The reel's parasite play works here. Post there as well as on our site
- #3 and #6 are stale. A "2027" page beats them on freshness alone
- Skip the head terms *lifetime isa* (49,500, KD 87) and *how much can I borrow* (27,100, KD 89) for now. Banks and gov.uk own them

**Order to ship:** 5, 4, 9, 3, 6 first (quick wins), then calculators 10, 7, 1, 2.

## 6. Channel plan

**LinkedIn (Pete's profile)**
- 2 posts a week, under 330 words, first line *is* the answer
- Pull from the top 10 above. End with "Building Vault·It to fix this" + link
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
| 2 | Articles 5, 4, 9 live. 2 LinkedIn posts. 10 Reddit replies |
| 3 | Articles 3, 6 live. 2 LinkedIn posts. Publish Zenodo note |
| 4 | Calculator pages 10, 7 live. 2 LinkedIn posts. First AI visibility check |\n| 5 to 6 | Calculator pages 1, 2 live |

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
