# Page practices for the sign-up page and any page a post links to

Checked 29 Nov 2026. Starting point: a vendor guide (lovable.dev, "SaaS website best practices for 2026", May 2026). It is content marketing for a page builder and is written for B2B software. Each figure it cites was checked against the named organisation's own page. Only what held up, and fits a UK consumer beta list, is a rule here. Sourced funnel numbers for our own page are in `benchmarks.md`; the page's history is in `page_audit.md`.

**The owner's standing rules win over every line below.** No invented testimonials, logos, review counts, user numbers, badges, scarcity, reference prices or advisors. Anything about privacy or security must match what the code does. Prices must match the Stripe links. Public social copy carries no prices. The FCA line stays visible.

## Rules (evidence held up)

1. **The first screen answers three things in plain words: what this is, who it is for, what happens next.** It must read without waiting for a late script, and it must work at 390 px. Source: Nielsen Norman Group, "How long do users stay on web pages?" (2011): people often leave in 10 to 20 seconds, so the value has to land in about 10. General web use, not sign-up pages.
2. **Put the main message and the one action near the top, but give people a reason to scroll.** Source: NN/g, "The fold manifesto" (2015): the 100 px above the fold were viewed 102% more than the 100 px below (57,453 fixations). Chartbeat (25 million sessions, news sites): the most-viewed band is about 550 px down, because people start scrolling early.
3. **Write for a reading age of about 11 to 13. Short words, short sentences, no jargon.** Source: Unbounce Conversion Benchmark Report (2024): pages scored at 5th to 7th grade level converted at 11.1% against 5.3% for professional-level copy across industries (12.9% against 2.1% for software pages). A correlation, not a test.
4. **Design for the phone first.** Source: the same Unbounce report: 79% of visits to software landing pages are on mobile. The main button sits within thumb reach at 390 px.
5. **Say what happens to the visitor's details right next to the field that asks for them.** For us: the e-mail field (one confirmation e-mail, unsubscribe link in every e-mail, link to the privacy notice). Source: Baymard Institute, checkout study 2025 (n=1,026, US, self-reported): 19% left a checkout because they did not trust the site with card details, and people judge trust field by field, not page by page. Only true statements; no badge or certificate we do not hold.
6. **A link lands on a page that says the same thing as the post or e-mail it came from.** Source: Unbounce: traffic source changes conversion a lot (e-mail 16.9%, paid search 4.1% on software pages). Keep the UTM tags (`docs/marketing/UTM.md`).

## Reasonable, but weaker evidence (use as a hypothesis, measure it)

- **Problem first, then the answer, then the product, then features.** Copywriting frameworks, not measured data. It fits our tagline and audience.
- **Show the real product before asking for the e-mail.** Real app screens only. The guide's evidence is about business software trials.
- **One main action, worded the same everywhere, that says what the visitor gets.** "Join the beta list" is the current wording.
- **Change one thing at a time and read the result before the next change.** No new measuring tool or outside host without the owner's yes and a privacy notice update.

## Do not take from the guide

- **Testimonials, customer logos, review counts and usage numbers "near the button".** Placement advice only applies once real proof exists with written permission. Until then use real screens and the founder story. The old page carried invented quotes and a false spots counter (`page_audit.md`, findings 4 and 5); a best-practice guide is not a reason to bring them back.
- **Security badges and compliance marks.** None unless we hold them and the code backs the claim.
- **"Changing 'your' to 'my' on the button lifts clicks 90%."** Not found at the source it names; the only lift in the original article is 14.79% for a different change.
- **"No credit card required" beside the button.** Only where it is true of that exact step.
- **Card or no card on a free trial, and "half of trials convert in the first week".** No primary source found, or second-hand and about business software. Trial decisions are in `trial_length.md` and `OFFER_AND_PRICING.md`.
- **Personalised buttons for returning visitors.** One vendor's old data about its own feature, and it needs tracking we do not do.
- **Demo-request navigation, sales qualification from pricing-page visits, peer shortlisting.** Business software only.
- **The guide's headline figures as our targets.** Use `benchmarks.md` (finance pages and waitlists), not the software median.
