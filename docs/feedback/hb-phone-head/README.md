# House Builder head on a phone: screenshots before any change (6 Dec 2026)

Docs only. No app code changed. Shots are of `origin/release/pioneer-v2` at 3de8b48b, Level 2 selected unless the name says L1. Names: `hb-now-L<level>_<theme>_<width>.png` (today), `hb-optA|B|C-L<level>_<theme>_<width>.png` (options, drawn by injecting CSS into the live page; prototypes only). Widths: 344 (owner's phone, large text), 390, 690 (Fold unfolded), 1100.

Today: the three pills are tall cards in a 3-column grid on a phone, so the head plus pills take about 190 px at 390.

## Options (all three: under 600 px the pills become one-line carousel pills; selected pill whole, next one cut off; chevrons only on a side with more to scroll; swipe only pans, tap still selects; 600 px and up keep all three pills in one row; gold corners and 12/14 px pill gaps stay; Level rules in HOUSE_BUILDER_LEVELS_SPEC.md untouched)

- **A, smallest change.** Title stays "Let's build your equity / new home". Only the Laymora frame shrinks (padding 7x16 to 4x12). Pills become the carousel. Risk: the title is still the small one the owner said is off.
- **B, fixed title plus sub line.** "Home builder" large (about 29 px at 390), the dynamic "Let's build your equity / new home" as a teal sub line under it, then a short "Powered by Laymora" in the small gold-corner frame. Keeps the level wording, costs about 24 px more height than C.
- **C, owner's 2 Dec pick (Option 3 in QUEUE.md).** "Home builder" alone, large; "Powered by Laymora" under it, frame 146 x 22; carousel pills. The dynamic equity/new home line goes. Shortest head.

My recommendation: C, as already picked on 2 Dec. If the owner wants to keep the "equity" wording, B.

Open: Laymora text is already at the 10.5 px floor, so only its frame shrinks. Not checked: a real phone, iOS Safari, Text Size XL, 768 px.
