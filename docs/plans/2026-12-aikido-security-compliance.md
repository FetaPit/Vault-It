# Aikido for Vault-It security and compliance (research)

Owner ask, 2 Dec 2026: "research how much we can achieve with aikido for security and compliance for the roadmap and trust centre documentations".

Checked: 2 Dec 2026, from Aikido's own public pages (links on every row). Nothing was bought, installed or changed in Aikido, GitHub or Cloudflare. Not sourced: Citation and HexaTown prices (no public pages used), Cyber Essentials scheme rules (the NCSC site was not reachable from this session). Those rows say so.

## Short answer

- Aikido evidences the technical side only: scanning, vulnerability SLAs, a compliance report mapped to 22 ISO 27001:2022 Annex A controls, an SBOM, a PDF Security Audit Report and an AI pentest report. It does not write policies, run a risk assessment, certify anything or replace a compliance platform. Aikido says so itself: [audit evidence page](https://help.aikido.dev/compliance-and-reporting/soc-2-and-iso-27001-audit-evidence.md), checked 2 Dec 2026.
- Aikido has no hosted public trust page for customers. The Trust Center at [aikido.dev/trust-center](https://www.aikido.dev/trust-center) is Aikido's own (their ISO 27001, SOC 2 Type II and so on), not a feature we can switch on. Checked 2 Dec 2026. Do not borrow its certificates.
- Plan to buy: **Basic, $300 a month for 10 users, apply for the startup discount (up to 30%)**, once the Pro trial ends. Stay on Developer (free, 2 users) if the paid reports turn out not to be needed. Pro ($600) only if we want attack surface monitoring, malware detection or 100 credits a month. Details and the checks to make first are below.
- Cost to October 2027 for Aikido: about $3,000 at list on Basic from January (10 months), or about $2,100 if the full 30% is granted. Plus an optional AI pentest, estimated in the app (from £40 on the pricing page, typical £3,000).

## 1. What each plan covers

Prices are as shown on the page in USD on 2 Dec 2026. The page shows plans in USD only (pentests also in GBP and EUR). No GBP or EUR plan price is published, so none is converted here. Prices exclude VAT. There is a 10% off annual toggle. Source for this whole section: [aikido.dev/pricing](https://www.aikido.dev/pricing), checked 2 Dec 2026.

| | Developer | Basic | Pro | Advanced |
|---|---|---|---|---|
| Price | $0 forever | $300 a month (10 users) | $600 a month (10 users) | $600 a month (10 users) |
| Users | 2 | 10, 15 or 20 | 10 to 50+ | 10 to 50+ |
| Repos | 10 | 100 | 200 | 500 |
| Domains | 1 | 3 | 15 | 30 |
| Cloud accounts | 1 | 3 | 10 | 20 |
| Container images | 2 | 50 | 100 | 200 |
| AI credits a month | none listed | 25 | 100 | 200 |
| Zen protected requests a month | 250k | 10M | 20M | 50M |

Read the Pro and Advanced columns with care: the page text lists "200 repos" under Pro and "500 repos" under Advanced, and both show a $600 starting figure. Check the exact Pro price at the checkout. A third-party blog snippet gave different tier limits; the pricing page is used here.

What each tier adds (all from the same page):
- Developer (free): dependencies (SCA) with reachability and licence scanning, SAST and AI SAST, secrets detection, cloud posture (CSPM), IaC, container and VM scanning, outdated software, DAST, IDE plugins. Rescans every 3 days.
- Basic adds: PR security review, issue sync to Jira and Linear, **sync to Drata, Vanta and more**, reports and analytics, code coverage, PR code quality, AI and bot protection, device protection, CVE-free libraries.
- Pro adds: on-prem scanning, VM scanning, attack surface monitoring, malware detection, CVE-free images, same-day support, Runtime Sensors (3 servers included, extra $50 a server a month).
- Advanced adds: private registry proxy, FIPS images, SIEM integration, priority support in Slack or Teams, higher API limits.
- Startup discount: up to 30% off, "<1.5M in funding and <10 team members", nonprofits eligible, conditions apply. Same page, and [aikido.dev/industries/aikido-for-startups](https://www.aikido.dev/industries/aikido-for-startups). Vault-It meets both numbers today, and a £250,000 round stays under $1.5M, but the discount is Aikido's decision.
- Feature list rows (same pricing page) include SBOM generation, compliance reports ("ISO27001, SOC2, OWASP Top 10, CIS, NIS2, PCI and more"), Security Audit Reports (PDF), SLA management and GRC integrations. **The page text does not say which plan unlocks each row.** Check in the app under Reports then Compliance on the plan we choose, before paying.
- Trial terms: not stated on the pricing page text. Read the length and what happens at the end in the app.

By your list:
- Code (SAST): yes, free tier and up. Dependencies (SCA): yes, free. Secrets: yes, free. IaC: yes, free. Containers: yes, free (2 images, 50 on Basic). Cloud posture: yes, free (1 account). We have no AWS-style cloud account today (Cloudflare and Supabase), so little to scan there; check which of our providers Aikido can connect before counting it.
- DAST and site scanning: yes, 1 domain free, 3 on Basic. We have 2 (vault-it.co, app.vault-it.co), so Basic or free both fit.
- Runtime protection (Zen): free from 250k requests a month. The pricing page lists Node.js, Python, PHP, .NET, Java and Ruby. Our stack is a Cloudflare Worker and Deno edge functions, which are not listed there. Treat Zen as unproven for us until Aikido's [Zen docs](https://help.aikido.dev/zen-firewall/getting-started-with-zen-firewall.md) confirm Deno and Workers.
- Pentest: AI pentest, priced in credits (1 credit = $1) per [pentest pricing](https://help.aikido.dev/pentests/pentest-pricing.md): Standard 4,000 credits (page shows £3,000, €3,500, $4,000 per assessment, one app and its APIs, free retest for up to 6 months); Rightsized from £40 to £25,000+ set by scope; Continuous on quote. Basic includes 25 credits a month. Checked 2 Dec 2026.
- Compliance: see sections 2 and 3. SBOM and licence checks: yes ([SBOM docs](https://help.aikido.dev/compliance-and-reporting/licenses-and-sbom-overview.md)).

## 2. What it gives a UK fintech trust centre

From [audit evidence](https://help.aikido.dev/compliance-and-reporting/soc-2-and-iso-27001-audit-evidence.md), checked 2 Dec 2026:
- A compliance report where each control shows complying, failing or unknown. It covers 22 ISO 27001:2022 Annex A controls: A.5.15, A.5.16, A.5.28, A.5.33, A.8.2, A.8.3, A.8.5, A.8.6, A.8.7, A.8.8, A.8.9, A.8.12, A.8.13, A.8.15, A.8.16, A.8.18, A.8.20, A.8.24, A.8.25, A.8.28, A.8.31, A.8.32. Several rest on cloud-account checks (MFA for cloud users, backups, logging), so for us the code-side ones (A.8.8 vulnerabilities, A.8.25 and A.8.28 secure development, A.8.9 lockfiles, A.8.7 malware, A.8.32 change management through the issue tracker) are the realistic wins.
- Security Audit Report (PDF) for customers, auditors and leadership, with sections you choose (SLA compliance, scan history, frameworks).
- An audit trail of every ignore, snooze, re-open and severity change, exportable as CSV or JSON.
- SBOM and VEX export, and AI pentest PDF reports built to be "audit-ready" ([pricing page](https://www.aikido.dev/pricing)). Whether a certification body accepts an AI pentest report is the auditor's call, not Aikido's.
- Frameworks reported on: ISO 27001:2022, SOC 2, CIS, NIS2, NIST 800-53, PCI DSS v4.0, HIPAA, DORA, HITRUST, GDPR, ENS and **UK Cyber Essentials**.
- Cyber Essentials: Aikido "flags code and cloud issues that affect these controls, like outdated packages with known vulnerabilities, so you can fix them before you apply" ([compliance use case](https://www.aikido.dev/use-cases/soc2-iso-compliance), 2 Dec 2026). It is a pre-check, not a certificate. It does not check laptops and phones beyond the optional Device Protection tool.
- Compliance platform links: Vanta, Drata, Sprinto, Thoropass and Kertos ([overview](https://help.aikido.dev/compliance-and-reporting/iso-27001-and-soc-2-compliance-overview.md)). The Vanta link is one way and syncs open dependency issues hourly ([Vanta page](https://help.aikido.dev/compliance-and-reporting/iso-27001-and-soc-2-compliance-overview/vanta-compliance-integration.md)). It does not push the other control checks, so do not promise Vanta will show all 22.
- Public trust page: none for customers. If we want a hosted one, that is a Vanta or similar feature, or our own `vault-it.co/trust` page (already planned in `TRUST_CENTRE_ISO27001_PLAN.md`), which can link to a Security Audit Report on request.

## 3. What Aikido cannot do, and who covers it

Aikido's own list of what it does not cover (same audit evidence page): control environment, communication, risk identification, monitoring, user registration and access reviews, physical security, asset decommissioning, incident response and recovery, risk mitigation, and all of confidentiality, processing integrity and privacy for SOC 2.

| Need | Covered by Aikido? | Who covers it |
|---|---|---|
| Policies, risk register, Statement of Applicability, internal audit, management review | No | Citation (proposal of 27 Nov) or a platform plus adviser; our own `TRUST_CENTRE_ISO27001_PLAN.md` |
| ISO 27001 certificate | No | A UKAS accredited certification body (Citation proposal to confirm which) |
| DPIA, privacy notice, MSA | No | Us, then a solicitor |
| Independent human pentest sign-off | Partly. Aikido's AI pentest gives a report; Aikido's own human pentests are CREST accredited per its [trust page](https://www.aikido.dev/trust-center), not offered as our sign-off | HexaTown (NDA signed, scope being agreed) |
| Cyber Essentials certificate | No, pre-check only | An accredited Cyber Essentials body (not sourced here) |
| FCA authorisation | No | Compliance consultant or law firm |
| Staff device and access reviews | Only optional Device Protection | Us (owner), with a quarterly review |

## 4. Dated roadmap

Aikido costs in USD from section 1; nothing else is priced from a source. "Owner" means the owner's own yes is needed.

| When | Step | Aikido's part | Aikido cost |
|---|---|---|---|
| Now to mid Dec 2026 | Point Aikido at `release/pioneer-v2` (it scans `main`, which is far behind; queue line 29 Nov). Keep the Pro trial. Fix findings, export one Security Audit Report. | Scans, SLAs, report | $0 on trial |
| Dec 2026 | Apply for the startup discount. Read trial end date and which plan unlocks Reports then Compliance. | Plan choice | $0 |
| Early Jan 2027 | Trial ends: buy Basic ($300 a month, up to 30% off) or stay on Developer free. | Reports, Vanta or Drata sync, 3 domains | $0 to $300 a month |
| Jan to Feb 2027 | Optional Aikido Rightsized AI pentest on a test copy (get the in-app estimate first), then HexaTown's human test on the cleaned-up app. | AI pentest report, free retest 6 months | from £40, typical £3,000 (Standard) |
| By March 2027 SEIS close | Trust page v1 live with the wording in section 5, a Security Audit Report on request, SBOM on request. | Evidence | included |
| Mar to Sep 2027 | ISMS built with Citation or Vanta: policies, risk register, SoA, access reviews. Monthly Aikido compliance report kept as evidence. Cyber Essentials if chosen. | Technical control evidence, SLA tracking | Basic ongoing |
| Oct 2027 | Stage 1 and Stage 2 audit. Hand the auditor the Aikido compliance report, audit trail, SBOM and pentest reports. | Evidence export | Basic ongoing |

Aikido total to end of October 2027 if bought from January: 10 months of Basic, $3,000 at list or about $2,100 with the full 30% (annual billing is 10% off on the page; how it stacks with the startup discount is not stated). The £22,000 security earmark is not touched by Aikido on its own; it is the audits, the pentest and the ISMS help that take it.

## 5. Wording that is true today

Use only what the owner's account and the sources above support. Do not use Aikido's logo or its certificates.

Deck line:
> "We scan our code, dependencies, secrets and public sites for security issues with an independent security platform, and we fix findings against set deadlines. We are building towards ISO 27001. We are not certified."

Trust page paragraph:
> "Our code and public sites are scanned regularly for known vulnerabilities, exposed secrets and unsafe dependencies. We keep a record of findings and how they were handled, and can share a security audit report on request. We are building towards ISO 27001 and have not yet been certified. Not regulated by the FCA. Not financial advice. Last reviewed: [date]."

Do not say, until each is true and evidenced:
- "ISO 27001 compliant", "certified", "audited" or "SOC 2".
- "Penetration tested" (until HexaTown or an Aikido pentest report exists).
- "Continuous monitoring" (the free tier rescans every 3 days; confirm the rate on our plan).
- "Runtime protection" or "firewall" (Zen is not confirmed for Deno or Workers).
- "Cyber Essentials ready" or "Vanta integrated".
- Any Aikido certificate or "Aikido verified".

Facts to confirm with the owner before publishing: which plan the account is on that day, the trial end, and that scans cover `release/pioneer-v2` and both domains.

## Sources

- https://www.aikido.dev/pricing (plans, prices, features, pentest prices, startup discount), checked 2 Dec 2026
- https://www.aikido.dev/use-cases/soc2-iso-compliance (frameworks, Cyber Essentials text), checked 2 Dec 2026
- https://help.aikido.dev/compliance-and-reporting/soc-2-and-iso-27001-audit-evidence.md (controls, limits, FAQ), checked 2 Dec 2026
- https://help.aikido.dev/compliance-and-reporting/iso-27001-and-soc-2-compliance-overview.md and the Vanta page, checked 2 Dec 2026
- https://help.aikido.dev/compliance-and-reporting/licenses-and-sbom-overview.md, checked 2 Dec 2026
- https://help.aikido.dev/pentests/pentest-pricing.md, checked 2 Dec 2026
- https://www.aikido.dev/trust-center (Aikido's own certifications, CREST), checked 2 Dec 2026
- https://www.aikido.dev/industries/aikido-for-startups, checked 2 Dec 2026
