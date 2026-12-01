# Handover: the marketing strategy session

Written 1 December 2026, for a new session that picks this work up and builds Vault·It's virtual HQ.

Read this file first. Then read the files it links, in the order given in section 2. Everything here is true as of 1 December 2026 unless a line says otherwise.

**This repo is public.** Nothing private goes in it. See section 9.

---

## 1. The short version

- **Who.** Pete Thickett, founder of PT Live Design (Lincoln) and Vault·It. He decides everything that is published.
- **What Vault·It is.** A tracking and planning tool. You type your numbers in, it shows debts, savings, deposit and net worth on one map, and every pound saved towards a deposit lays bricks on a 3D house. Offer: **get out of the red and into your home.** Not regulated by the FCA. Not financial advice.
- **What this session did.** Studied five DTC funnel playbooks, an Instagram growth system and its open source skills, two breakout reels and four UK money accounts. Turned that into a growth plan, a brand brain, twelve skills, five agents, two weeks of scripted posts, a welcome email flow, a comment loop set up and a first floor file for the HQ.
- **Where it stands.** Nothing has been posted, sent or loaded. Week one scripts are approved and wait on a recording session. Instagram is connected. Three desks are empty: video editor, comment and DM manager, email sender.
- **What comes next.** Pete wants a virtual HQ: a company document that is the one source of truth, an audit of every tool, connector and skill for leverage, and a 3D building that shows the team. Section 11 is the brief for that.

---

## 2. What to read, in order

| # | File | Why |
| --- | --- | --- |
| 1 | `hq/handover/marketing-session.md` | This file |
| 2 | `hq/floor.json` and `hq/README.md` | The Vault·It floor: every desk, who sits there, open roles, breaks |
| 3 | `marketing/brain/README.md` | The brand brain index and its rules |
| 4 | `marketing/brain/proof.md` | Every fact a post may use, with source and date |
| 5 | `marketing/brain/voice.md`, `pillars.md`, `audience.md`, `offers.md`, `winners.md` | Voice, the core test, personas, the BRICK loop copy, the swipe file |
| 6 | `marketing/growth-playbook.md` | What was learned and the 90 day plan |
| 7 | `marketing/posts/calendar-2026-12.md`, `week-1.md`, `week-2.md` | What is scheduled, scripted and approved |
| 8 | `marketing/emails/welcome-flow.md`, `marketing/lead-loop.md` | Written, not loaded or wired |
| 9 | `marketing/brain/sessions/` | The two research notes behind the plan |
| 10 | `.claude/agents/` and `.claude/skills/` | The team and its training |
| 11 | Repo root: `VAULT_IT_MASTER_PROMPT.md`, `VAULT_IT_CLAUDE_CODE_HANDOVER.md`, `vault-it-brand-handover.md`, `CLAUDE_ADDENDUM.md`, `START_HERE.md` | Product, brand and engineering context written before this session. Some of it is older than the live site: where they differ, the live site wins |

---

## 3. The brief Pete gave

1. Analyse five playbooks (AG1, Moom Health, Olipop, Grüns, Lemme), an Ootto blog post and the Ootto skills repo.
2. Say what we learn and how to use it to gain subscribers and build an audience that buys into Vault·It.
3. Make a Vault·It version of the Ootto skills for fintech and personal finance content.

Later in the session he added: tear down two reels he sent, tell him what is next, connect Instagram, replace a post idea he did not like, say what an in-house creative agency needs, and say how it fits a virtual HQ.

---

## 4. What was studied

| Source | How it was read | Limits |
| --- | --- | --- |
| DTC Mode playbooks: AG1 V3, Moom Health V4, Olipop v2.1, Grüns V3, Lemme | The PDFs were three page covers. The full decks (42 to 52 slides each) were read through the Canva connector from their public links | The five Miro funnel maps were not read |
| Ootto blog, "The only way to grow your Instagram with Claude in 2026" | Web fetch | The blog sells a paid connector we do not need |
| `github.com/Ootto-AI/claude-content-skills`, commit 691875a | Cloned and read. MIT licence | Their numbers are their own claims, from one AI tools account |
| vault-it.co | Web fetch, 1 December 2026 | Re-read before quoting prices |
| Reel from @brainbiteshqq (131,000 plays, 74x its account's median) | Numbers, caption, transcript, on-screen text by OCR, motion by frame difference | Frames were read, not seen |
| Reel from @signalservice.co (268,500 plays, 153x) | Same | Same |
| UK money accounts: @nischa.me, @mrmoneyjar, @financielle, @thehumblepenny | Recent posts, each account's own median, top posts, captions, opening words | Four accounts, picked by the assistant. Three other names failed |
| `vault-it-3d-engine.js` in this repo | Run in headless Chromium | The live app may count differently |

---

## 5. What we learned

Full detail is in `marketing/growth-playbook.md` and the two session notes. The points that drive everything else:

**From the five brands**

1. Teach first, sell later.
2. One promise, held on every post, email and page.
3. Simplify the overwhelm into one thing.
4. Speak to a pain, not a demographic.
5. A free tool is the door: a quiz, a game, a calculator.
6. Habit keeps people. Ours is payday: ten minutes, five numbers.
7. Founders and real people carry trust.
8. Email does the keeping.
9. Paid follows organic. Nobody starts with ads.

**From Ootto and the two reels**

1. The first three seconds on screen decide a post. Eight checks, in `vi-hooks`.
2. A specific promise matters even more: their thing, a number, what it asks of them. One reel broke two of the eight checks and still did 153x.
3. Small accounts can break out. Both reels came from accounts under 2,000 followers.
4. Most posts do little. About one in six broke out. Reuse the shape of a winner.
5. Progress on screen in every beat: counters, switches, a chapter bar. Our house is exactly that.
6. Comment a keyword, get a DM. The comment is the action.
7. An honest caveat did not cost reach.

**From the UK money accounts**

1. Deposits are the subject that breaks out.
2. Openers are a question or a line of speech.
3. Long reels are normal: 30 to 147 seconds.
4. Comments are scarce. Medians of 0.04 to 0.64 per 100 plays. Expect under one BRICK comment per 100 plays.
5. They post one to four times a week. Our four keeps pace.

**Where money differs from supplements**

Trust is the product. We explain and show, we never recommend. No shame. No borrowed fame. No invented proof. Every post passes `vi-compliance`.

---

## 6. Decisions Pete has made

All on 1 December 2026.

| # | Decision | Where it lives |
| --- | --- | --- |
| 1 | The three week one reel scripts are approved | `marketing/posts/week-1.md` |
| 2 | Reels are voice over the app. Pete is not on camera | Same |
| 3 | He will do the screen recording session | Shot list at the end of `week-1.md` |
| 4 | The Instagram account is @vaultit.co | `marketing/brain/proof.md` |
| 5 | He will pick a comment to DM tool. The account is already a business account | `marketing/lead-loop.md` |
| 6 | No tester requests or stories exist yet | `marketing/brain/proof.md` |
| 7 | **No to "two people, one deposit".** There is no joint or household view, and it is not the core offer | `marketing/brain/pillars.md`, out of scope |
| 8 | **Every post ties back to the core offer: get out of debt and into your home** | `marketing/brain/pillars.md`, the core test |
| 9 | **Too many approval prompts.** One video should need one approval, not twenty five | `vi-research`, approvals and cost |
| 10 | Instagram is connected to Claude through Composio | Verified by reading the account |
| 11 | The HQ is a building for PT Live Design. Vault·It is the first floor. Each venture gets a floor. Focus on Vault·It | Section 11 |
| 12 | Start a new multi-agent session from this handover | This file |

**Still waiting on Pete**

1. Yes, no or changes on the four week two posts in `week-2.md`, including "the whole climb".
2. Yes, no or changes on the 7 December carousel at the end of `week-1.md`.
3. Whether to add an allow rule so Composio calls stop asking. He has not said. Do not add it without a yes.
4. Whether the caption on his 14 November intro reel should still say "Free private beta". The site says 30 days free, then a paid plan.
5. Five Instagram accounts he rates, for a proper outlier scan.
6. Which tool sends his tester emails.
7. Which repo is the HQ, and access to it.

---

## 7. Everything this session produced

All on branch `claude/vault-it-marketing-growth-wdeaxj`. Nothing is merged to `main`.

### Strategy and memory

| File | What | Status |
| --- | --- | --- |
| `marketing/growth-playbook.md` | Learnings, position, personas, pillars, funnel, 90 day plan | Done. Review monthly |
| `marketing/README.md` | Index of the marketing folder | Done |
| `marketing/NOTICE.md` | Credit and MIT licence for the Ootto skills | Done. Keep with the skills |
| `marketing/brain/voice.md` | How Vault·It sounds. Do and don't lines. The AI tells to strip | Done |
| `marketing/brain/audience.md` | Six personas built on pain. Inferred, not measured. A words bank with two real phrases | Needs real tester words |
| `marketing/brain/pillars.md` | The core test, four pillars, five series, the payday ritual, out of scope | Done |
| `marketing/brain/proof.md` | Product facts, house maths, prices, data wording, founder story, channels. Results and tester stories are empty on purpose | Re-read the site before use |
| `marketing/brain/offers.md` | The offer, the BRICK keyword, replies, the DM, the signposting reply | Done |
| `marketing/brain/winners.md` | Our median (empty), winners and flops (empty), four outside structures | Fills after the first posts |
| `marketing/brain/sessions/2026-12-01-two-reel-teardown.md` | Both reels, beat by beat | Done |
| `marketing/brain/sessions/2026-12-01-uk-money-accounts.md` | The four account scan | Done |

### Content

| File | What | Status |
| --- | --- | --- |
| `marketing/posts/week-1.md` | Reel 1 the founder, reel 2 debt as blocks, reel 3 what £50 does, a carousel "meet the house builder", one shot list | Reels approved. Carousel waits for a yes. Nothing recorded |
| `marketing/posts/week-2.md` | What a £24,000 deposit builds, the whole climb, the payday carousel, no bank login | All four wait for a yes |
| `marketing/posts/calendar-2026-12.md` | 3 to 16 December, four posts a week, then the beta deadline posts and January | First post is Thursday 3 December |
| `marketing/emails/welcome-flow.md` | Seven welcome emails, three nudges, payday and build log templates | Not loaded anywhere |
| `marketing/lead-loop.md` | The BRICK rule, replies, DM, five step test, weekly check | Not wired |

### The team

| File | What | Status |
| --- | --- | --- |
| `.claude/skills/vi-content-factory` | Runs the whole pipeline for one post | Run once |
| `.claude/skills/vi-brain` | Recall and wrap up into `marketing/brain` | Used by hand |
| `.claude/skills/vi-research` | Demand, outliers, teardowns, trends, comments | Run live |
| `.claude/skills/vi-research/reel_teardown.py` | Reel teardowns and account scans as one job | Proven live in account mode. Reel mode tested locally only |
| `.claude/skills/vi-hooks` | The promise, the eight checks, A/B pairs, flop diagnosis | Used |
| `.claude/skills/vi-reel` | Goal, nine boxes, script, beat table, two modelled shapes | Used |
| `.claude/skills/vi-carousel` | Slides built for saves | Used |
| `.claude/skills/vi-caption` | Caption, hashtags, alt text, voice pass | Used |
| `.claude/skills/vi-compliance` | The gate: green, amber, red | Used on every script |
| `.claude/skills/vi-lead-loop` | The comment keyword loop | Copy only |
| `.claude/skills/vi-email` | Email flows | Used |
| `.claude/skills/vi-calendar` | Two week calendar | Used |
| `.claude/skills/vi-readout` | Weekly numbers readout | Not yet run |
| `.claude/agents/vi-strategist`, `vi-writer`, `vi-compliance-officer`, `vi-producer`, `vi-analyst` | Five agents trained by those skills. The compliance officer can read but not edit or publish | **Created, never run** |
| `hq/floor.json`, `hq/README.md` | The Vault·It floor: 10 desks, 4 open roles, 7 breaks, a hiring rule | A first proposal |

Also: `.gitignore` for Python cache files, and a marketing section in the root `README.md`.

---

## 8. The state of things

**Instagram, @vaultit.co.** Business account. 4 followers, 1 post: an intro reel from 14 November 2026 with 1 like and no comments. Connected to Claude through Composio, read only so far. Nothing has been published through it.

**The site, vault-it.co, read 1 December 2026**

- 30 days free on every plan. Card taken when a plan is chosen, first charged on day 31. Cancel by emailing hello@vault-it.co.
- Beta prices until **31 December 2026**: Vaulter £3.99 a month or £39.99 a year. Pioneer £5.99 a month or £49.99 a year.
- After the beta: Vaulter £5.99 or £49.99. Pioneer £9.99 or £79.99.
- No bank login. Accounts held by Supabase in Frankfurt, encrypted in transit and at rest, not end-to-end encrypted.
- The older docs in this repo quote different prices and a discount ladder. The site wins.

**The house, from the 3D engine and the brand handover**

- 14,465 bricks. 77% of the deposit buys the brickwork, from 3% to 80% of progress. The first 3% is foundations. The last 20% is roof tiles, glass and finish.
- On the sample terraced house (£120,000, 20% deposit, so £24,000): one brick is about £1.28. £5 lays 3 or 4 bricks, £50 lays 39, £500 lays 391. Foundations are the first £720. Brickwork is £18,480. The rest is £4,800.
- There is no joint or household view. Never show or imply one.

**The calendar.** First post Thursday 3 December. Two keyword reels (9 and 16 December) cannot go out until the BRICK loop has been tested. One post about the beta deadline around 21 December and one reminder around 28 December. January is "lay your first brick".

**Blocked right now**

| What | Why | Who unblocks it |
| --- | --- | --- |
| Every reel | Nothing renders video. Pete records and edits | Pete, until a renderer is built |
| Two keyword reels | No comment to DM tool | Pete picks a tool |
| The welcome emails | No email tool the team can reach. Kit needs a paid plan | Pete |
| The Friday readout | Nothing posted yet | Time |

---

## 9. Rules that carry over

**Brand**

- British English. Sentence case. No em dashes.
- The name is Vault·It, with the brick separator.
- Tagline: Get out of the red and into your home.
- Keep "Not regulated by the FCA. Not financial advice." on money content.
- Fonts: Syne, DM Sans, Share Tech Mono. Tokens in `vault-it-tokens.css`.

**The core test.** Every post ties back to: get out of the red and into your home. If it does not, it is not ours.

**Compliance**

- We explain and we show. We never recommend.
- No product, provider or investment names. No promises or timescales. No invented proof. No fake urgency.
- No real person's name, face, voice or quote used as if they back Vault·It. The "advisory board" names in `VAULT_IT_MASTER_PROMPT.md` are a thinking tool only.
- Debt content carries the free debt advice line: MoneyHelper, StepChange, National Debtline.
- `vi-compliance` is a checklist, not legal advice. Paid ads, creator deals and anything naming a regulated product need a qualified person first.

**Approval**

- Nothing is posted, sent, scheduled, loaded or spent without Pete's yes to that exact item, in the chat.
- Never fake a render, a number or a post.

**Approvals for tool calls**

- Say how many approvals a job needs and what it costs before starting.
- Put the whole job in one script. Never step through it call by call.

**This repo is public**

- No private emails, contacts, finances, tester names or anything said in confidence.
- No private repo names, connection ids or account ids.
- A tester's story needs written consent first.
- **The company document Pete wants should not live here.** See section 11.

**Engineering, from `CLAUDE_ADDENDUM.md`**

- Do not touch Supabase, secrets, migrations or the edge functions.
- Never push to the production branch. Only Pete releases.
- Do not change how deposits, prices, house types, levels or saved data work.

**Working with Pete**

- He answers in short numbered lines: "1 yes 2 vo 3 ok". Number your questions.
- He often dictates. "Voltit" and "Vaultit" mean Vault·It.
- Give one recommendation, not a list of options.
- Text he will use elsewhere is brief and in his voice. The benchmark paragraph is in `voice.md`.
- He works from his phone, often late. Keep replies short and lead with the answer.

---

## 10. Tools and what we learned using them

**What worked**

| Tool | Used for | Notes |
| --- | --- | --- |
| Canva connector | Reading the five public playbook decks | `read-design` accepts a public view link |
| Web search and fetch connector | The Ootto blog, the live site, checking UK rules | The workspace cannot reach most sites directly |
| Composio, public Instagram scraper | Posts, transcripts, account posts, profiles | About a tenth of a US cent a call |
| Composio, remote sandbox | Downloading videos, OCR, motion | See the quirks below |
| Composio, Instagram toolkit | Reading @vaultit.co: profile, media, insights | Can publish. Never used to publish |
| Headless Chromium, in the workspace | Running the 3D engine | WebGL works |
| ffmpeg and tesseract, in the workspace | Local tests of the teardown script | tesseract needs `apt-get update` first, and `OMP_THREAD_LIMIT=1` or it crawls |

**What did not**

| Tool | What happened |
| --- | --- |
| Kit connector | Needs a paid Kit plan. No list data was read |
| Direct web access to Instagram, Canva, Miro and the Ootto site | Blocked by the workspace network policy |
| Opening a second repo | Refused. This session could read only this repo |

**Sandbox quirks, learned the hard way**

1. Connector calls made from a background thread never return. Make them in the foreground of the notebook cell.
2. A tool call times out after 60 seconds, though the work may carry on.
3. Large output is cut to a short preview. Write to a file and read it back.
4. The sandbox has about 1 GB of memory and can be replaced without warning. Only `/mnt/files` survives.
5. Images cannot be brought back from it. Read frames there by OCR.

**How to run a teardown or a scan.** Two calls.

1. In the sandbox notebook, load `reel_teardown.py` from this repo's raw link at a commit, set `URLS` or `HANDLES`, and exec it.
2. A few minutes later, `cat /tmp/teardown/report.txt` with the sandbox's bash tool.

The script strips tracking parameters from links before using them.

**The renderer test.** `vault-it-3d-engine.js` was loaded into headless Chromium. `ViEngine.makeStage(canvas, {theme, onFrame})` returned a stage, and `setTarget(p)` built the house. It drew the house outline, the foundations and the row label. Two problems: the video filled a quarter of the frame, and software rendering was slow. A real renderer should step frames one at a time, not record in real time. `makeNW` draws the £1,000 blocks and £100 cubes. `makeTracker` draws the graph.

**Claude Code facts checked against the docs on 1 December 2026**

- Agents live in `.claude/agents/`. Fields include `name`, `description`, `tools`, `model` and `skills`. `skills` preloads the named skills.
- A plugin can bundle `skills/` and `agents/`. One repo can be a marketplace listing a plugin per subfolder. So HQ can be a marketplace with one plugin per floor.
- Hooks exist for `PreToolUse`, `PostToolUse`, `SubagentStart` and `SubagentStop`. A skill run shows as tool `Skill`. An agent run shows as tool `Agent` with its `subagent_type`.
- OpenTelemetry events carry `agent.name` and `skill.name`.
- The VS Code extension shares settings, hooks and plugins with the CLI. The docs do **not** confirm it loads project agents and skills. Test it.

**Multi-agent mode.** Not from the docs, but from the build this session ran in: multi-agent orchestration in Claude Code is called workflows. Typing the word "ultracode" in a prompt opts a session in, and `/workflows` shows progress. It can spend a lot. That is Pete's call, not ours.

---

## 11. The brief for the new session: Vault·It's virtual HQ

### What Pete asked for, in his words, tidied

> HQ will be based on a VS Code setup to house our agentic AI team, with a visualisation. It is for PT Live Design. The first floor is Vault·It, and there is a floor for each venture. Focus on Vault·It HQ. We can use our 3D visualisation, the tech we built the house with, to build an office skyscraper. It should work as a full company team as far as possible, with proposed new hires. A hire can be a new agent skill or a real person. Work out what gaps we have. If agentic AI cannot do it, we hire. Understand where the workflows are breaking.

> To build this we need a full company document, one source of truth for everything we have accomplished with Vault·It, formatted so it is easy to read for all the context going forward. Then we need to understand how we use our existing and newly proposed tools, software, skill sets and connectors, and look for more powerful opportunities for leverage, to build into this visualisation of Vault·It's virtual headquarters.

### The work, in order

**Step 0. Read.** This file, then section 2.

**Step 1. Ask Pete three things before writing the company document.**

1. Where should the company document live? This repo is public. Recommend a private place.
2. Which other sessions exist (brand, product, legal, finance) and do they have handovers like this one?
3. Which repo is the HQ, and can it be attached to the session?

Until he answers question 1, draft the company document somewhere private. Do not commit it here.

**Step 2. The company document.** One source of truth. Proposed shape:

1. What Vault·It is, in one page
2. The offer, the plans and the prices, with dates
3. The product: what is live, what is behind a flag, what is planned
4. The brand: name, voice, look, rules
5. Who it is for
6. What has been done, by area, with dates and where each thing lives
7. The team: people, agents, tools, open roles
8. The tools and connectors, and what each is used for
9. Rules that never bend: compliance, approval, data, releases
10. What is open, blocked or undecided
11. A glossary

Every fact carries its source and date. Where two sources differ, say which wins and why. Mark anything inferred as inferred.

**Step 3. The tools audit.** For every tool, connector, skill and piece of software Pete has or is considering:

- what it is
- what it is used for now, with evidence
- what it could be used for
- which desk it would sit at
- the leverage: what it saves or unlocks, and what it costs
- the verdict: use now, try next, park

List the session's own connectors as the starting point. Do not read private data from any of them without Pete's yes. Start with the leverage points this session already found: a renderer on the 3D engine, a live pulse from hooks, sign up and plan counts for the analyst.

**Step 4. Map the rest of the floor.** `hq/floor.json` has marketing only. Product, support, finance, legal and operations are listed and empty. Fill each one the same way: desks, seats, evidence, open roles, breaks. Do not invent a status. If nobody knows, the desk says "not known".

**Step 5. Draw the floor.** One floor before a tower. Read `hq/floor.json` and draw it with the 3D engine in this repo. A desk per job, coloured by seat and status. Empty desks carry a sign. Open breaks show as warning lights. Ask Pete for the apartment and skyscraper work before guessing at its style.

**Step 6. The pulse.** A hook on skill and agent runs appends a line to a log, and the building lights the desk that is working. This changes settings, so it needs Pete's yes.

**Step 7. Keep marketing moving.** The calendar does not stop for the HQ. The first post is Thursday 3 December.

### How to use the team

- For marketing work, hand jobs to the five agents in `.claude/agents/`. They have never been run. The first run of each is a test: check its output before relying on it.
- For the company document and the audit, give one agent one area and have each report with sources.
- Do not start a workflow or any large fan out unless Pete asks for it by name.

### The hiring rule

| Verdict | When |
| --- | --- |
| Agent | The work repeats, the result can be checked, and a wrong first draft harms nobody |
| Tool | It is a solved problem someone already rents out |
| Person | It needs judgement someone is accountable for, a licence, a relationship, or a face and a voice |

Three open breaks on one desk is a hire.

### What done looks like, for the first milestone

1. Pete has answered the three questions.
2. A first company document exists in a private place, with sources and dates.
3. A tools audit with a verdict on each.
4. `hq/floor.json` covers every department, with no invented statuses.
5. One floor drawn from the file.

---

## 12. What this session got wrong, so the next one does not

| What | Lesson |
| --- | --- |
| About 25 approval prompts for two videos | Batch the job. Say the count first |
| Said a scan would take two calls. It took seven | A script that has not run live is not proven. Say so |
| Proposed a post about couples and joint deposits | Check every idea against the core offer and against what the product does today |
| Guessed Instagram account names. Three of seven failed | Ask Pete for names |
| Committed a compiled Python file | Check `git status` before committing |
| Wrote an email reminder to people who had not confirmed | The site promises one email. Read the site's promises before writing flows |

---

## 13. Commits from this session

Oldest first, on `claude/vault-it-marketing-growth-wdeaxj`.

| Commit | What |
| --- | --- |
| b4206a5 | Growth playbook, brand brain, twelve skills |
| d80b361 | Two reel teardowns, folded into the skills |
| 51413a5 | Teardowns as one job |
| 7c6b4fe | Removed a compiled file |
| 82fec34 | Week one scripts |
| 25e0651 | Account scan mode |
| 432f9a4 | Scrape in the foreground |
| 991a80d | Week one approved, emails, BRICK set up, calendar, UK scan |
| 80d3947 | Week two scripts |
| 015e828 | Instagram starting point, house builder carousel |
| 4e22c97 | The whole climb replaces the couples post |
| e87a8c8 | The floor file and five agents |

Vault·It is a tracking and planning tool. Not regulated by the FCA. Not financial advice.
