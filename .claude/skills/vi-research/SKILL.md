---
name: vi-research
description: Find what UK personal finance and first time buyer audiences actually want, and which post structures are working, before Vault·It makes anything. Covers demand mining, outlier posts, frame by frame reel teardowns, trend fit and comment mining. Use when the user says "what should we post", "what are people asking", "find outliers", "tear down this reel", "what's working in our niche", "is this trend worth doing", or "mine the comments".
argument-hint: "[demand | outliers | teardown <link or file> | trends | comments]"
---

# Vault·It research

Knowing which post to make is the hard part. This does that first.

Combines Ootto's reel-analyzer, trend-spotter, comment-mining and viral-carousel ranking (MIT, see `marketing/NOTICE.md`).

Use whatever search, social or scraping connector the session has. If none can reach the source, ask for pasted text, a screenshot or a file. Never fill a gap from memory and call it research.

## Mode 1: demand

What people are asking, in their words.

1. Look where UK people talk about money and buying a first home: public forums and communities, comment sections under money and first time buyer posts, our own comments, replies to our emails.
2. Group into the five to eight questions that keep coming up, with a rough count.
3. Quote phrases word for word, with where and when.
4. Sort each into a persona in `marketing/brain/audience.md`.
5. Turn the top questions into ideas, each tagged with a pillar and a goal.

Add the best phrases to the words bank in `audience.md`. No usernames.

Every idea must trace to a real post or comment. Do not invent demand.

## Mode 2: outliers

Which posts beat their own account.

1. Take five to ten accounts in our space, or links the user pastes.
2. For each account, find its median views (reels) or likes plus comments (carousels) over its last 30 to 50 posts.
3. An outlier beats its own account's median by three times or more. A small account's 3x proves the post, not the follower count.
4. For each outlier: the first three seconds or slide 1, the format, the goal it served, why it worked.
5. Do the same on our own account once we have 20 posts.

Numbers come from the platform or the user. Never a guess.

## Mode 3: teardown

One reel, frame by frame.

If a video file is in the session, sample frames with ffmpeg and read them:

```
for t in 0 0.5 1 2 3; do ffmpeg -loglevel error -y -ss $t -i reel.mp4 -frames:v 1 hook_${t}s.png; done
ffmpeg -loglevel error -y -i reel.mp4 -vf fps=1 beat_%03d.png
```

If only a link is given, try a social or scraping connector for the post's numbers, caption, transcript and video file.

If the frames cannot be viewed here, read them where the video is:

- on-screen text by OCR, every quarter second for the first three seconds, then once a second
- motion as the average difference between one frame and the next, and hard cuts as the big jumps
- then say plainly in the report that the frames were read, not seen, and leave layout, colour and faces out

If nothing can reach the video, ask for a screen recording, or the transcript plus screenshots of the first three seconds.

Always pull the account's last 30 to 50 posts as well, so the reel is judged against its own account's median (mode 2).

Report:

- **0 to 3 seconds.** What is on screen at 0, 0.5, 1, 2 and 3 seconds. What moves. When the claim lands. The first spoken word and when.
- **The eight checks** from `vi-hooks`, pass or fail.
- **Beats.** Each beat's job: hook, pain, proof, step, payoff, ask. Seconds for each.
- **Retention devices.** Where it re-hooks. What it promises early and pays off late.
- **The ask.** What, where, and whether it is kept.
- **Structure.** A numbered list of beat jobs with no topic words in it. This is the only part we reuse.

## Mode 4: trend fit

For each format moving right now, with real examples:

- the emotional job it does
- `TAKE IT`, `ADAPT IT` or `SIT IT OUT` for Vault·It, with the reason
- for every `TAKE IT`, the opening shot that makes it ours

Sit out anything that needs us to mock people's spending, recommend a product, fake a reaction or borrow a famous face.

Rank by fit, not by views. Only call something a trend if you can point at examples.

## Mode 5: comments

From our last 30 to 100 comments, DMs and email replies:

1. Recurring questions, with counts.
2. Objections: what stops them trying it or believing it.
3. Their exact words.
4. Misreads: where people misunderstood us. Each one is a post.
5. Ideas ranked by how often they came up.

Flag anything that sounds like someone in financial distress so a person can reply with the signposting line in `marketing/brain/offers.md`.

## Output

Finish every mode with:

- three ideas worth making, each with pillar, goal and the structure to model
- what the data cannot tell us
- anything to save, for `vi-brain`
