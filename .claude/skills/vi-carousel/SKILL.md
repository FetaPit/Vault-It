---
name: vi-carousel
description: Turn one Vault·It idea into a swipeable carousel built to be saved, with slide by slide copy, a visual note per slide, sources and the compliance line. Can build on the structure of a carousel that already worked. Use when the user says "make this a carousel", "turn this into slides", "carousel about", "payday ritual carousel", or when an idea is better read than watched.
argument-hint: "[idea] [optional: structure or carousel to model]"
---

# Vault·It carousel

Money content gets saved. A list, a worked example or a checklist is better swiped than watched.

Adapted from Ootto's carousel-builder and viral-carousel (MIT, see `marketing/NOTICE.md`).

## Before writing

Read `marketing/brain/voice.md` and `proof.md`. If modelling a carousel that worked, get its structure from `vi-research` first: a numbered list of slide jobs with no topic words.

## The build

Eight to ten slides.

| Slide | Job | Rule |
| --- | --- | --- |
| 1 | Stop the scroll | Under eight words. One claim or one sharp question. Readable as a thumbnail |
| 2 | Why this matters to them | Their pain, their words |
| 3 to N | One idea each | A bold line plus at most two supporting lines. If it needs three, it is two slides |
| Second to last | The one they screenshot | The summary, checklist or worked example in full |
| Last | One action | Save, share, follow or comment BRICK. Plus the compliance line |

Then:

1. The caption, opening with the hook said a different way. Hand to `vi-caption`.
2. A visual note for every slide: what is shown, not only what is said. Use the house, the blocks and real app screens.
3. A sources line for any fact: where it came from and the date checked.

## Money rules

- **Worked examples use sample figures and say so.** "Sample figures: £180,000 flat, 10% deposit."
- **Explain, never recommend.** "How a deposit works", not "what you should do".
- **Every rule, rate, allowance or threshold is checked at its primary source the same day.** Put "Checked [date] at [source]. Rules change." on the slide that uses it.
- **No product or provider names.**
- **Debt carousels carry the free debt advice line** in the caption.

## Design

- Tokens from `vault-it-tokens.css`. Fonts: Syne for headlines, DM Sans for body, Share Tech Mono for numbers.
- One accent colour per carousel.
- Big type. Test slide 1 at thumbnail size.
- Same layout for every episode of a series, so episode nine is quick to make.
- If a design connector is available, build it there. Otherwise deliver the copy and visual notes.

## Formats that suit us

- **Payday ritual.** "Payday. Ten minutes. Five numbers." One number per slide. The checklist on the second to last.
- **The maths nobody shows you.** One question, one worked example, one picture.
- **Meet the...** One feature, three screens, what it shows you.
- **Before you look.** For people avoiding their balance. Gentle, practical, no shame.

## Output

```
GOAL: save / share / follow / lead
STRUCTURE: (slide jobs, numbered)
SLIDES:
  1. [words] | visual: ...
  2. ...
SOURCES: ...
CAPTION BRIEF: ...
NEXT: vi-caption, then vi-compliance
```

Copy the structure of a winner, never the slides. Every word, image and layout on ours is ours.
