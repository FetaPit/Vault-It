# Whittle W.1 exploded view: spec project brief

Status: v0 started. Owner: Pete Thickett. Brief drafted in Pedro's format (numbered, one line per item, where it lives, what done looks like).

## Why this exists

Target role: Media Developer (3D), Raytheon UK (RTX), Future Training Unit, Royal Navy Training Design Service, Fareham. Job ID 01890063.

Honest gap found in review: 3D modelling is the weakest evidence on the CV. This piece has to prove Pete can model, texture, light, animate and package a 3D asset as learner-centric multimedia.

The same piece also supports the Leonardo 3D Multimedia Designer application.

## Honesty rules (read first)

1. The hero model must be modelled by Pete, in software he will name on the CV. Blender, or a 3DS Max trial. Do not claim 3DS Max unless it was used.
2. The v0 viewer in this folder uses **placeholder geometry generated in code**. It proves the exploded-view interaction only. It is not Pete's modelling and must never be shown as such. It is replaced by Pete's exported glTF. Update v1: the viewer now loads a code-generated reference GLB (`source/model/`, see its README). Still not Pete's modelling, still replaced by his own glTF.
3. The RAF Museum's "Explore Frank Whittle's Jet Engine" panel is a physical exhibit. No open licence or downloadable model was found. It is inspiration only. Nothing is copied. Do not call this "open source".
4. The two reference images supplied (a blueprint sheet for a fictional "Bronto 4-X-VA" engine, and a turbojet core exploded render) are inspiration for layout and interaction only. Do not reuse their artwork, names, text or branding.
5. Label everything: "Simplified educational model, built from public specs, not an engineering drawing."
6. Disclaimer on every deliverable: "Independent spec project. Not affiliated with RTX, Raytheon UK, the Royal Navy, the RAF or any museum." No logos. No MOD-sensitive material.
7. Disclose any AI use (for example look-development in Figma Weave, or code help on the viewer) in the case study.
8. The hours log must be real.

## What to take from the inspiration images

From the blueprint sheet:
- A drawing-sheet layout: title strip, one large exploded isometric, numbered parts down the left, detail insets down the right, three tables and a title block at the bottom.
- Numbered callouts with leader lines.
- Hot and cold colour coding: teal for the cold section, orange for the hot section.
- Detail insets (cross-sections) at labelled scales.

From the turbojet exploded render:
- Parts separated along one axis, in assembly order.
- A numbered legend that matches the callouts.
- Soft, even shading with clear edges, so each part reads on its own.
- Small parts (bearings, fittings) pulled off-axis so they are not hidden.

## Reference sources (public, reference only)

- Whittle's 1930 patent drawings.
- Smithsonian NASM, Whittle W.1X: single-stage double-entry centrifugal compressor, 10 reverse-flow combustion chambers, single-stage axial turbine, 254 kg, 5,516 N at 17,750 rpm.
- Science Museum Group, W.1 record (object 1946-26).
- First flight: Gloster E.28/39, RAF Cranwell, 15 May 1941. W.1A is kept at RAF College Cranwell.

## Brief

### Model (Pete, by hand)

1. **Hero model.** Lives in `source/model/`. Done: 40 to 60 parts, clean topology, UVs, PBR materials, wireframe and turntable, built from the public references above.
2. **Supplied CAD file.** Lives in `source/cad/`. Done: one STEP file with its own open licence, imported, cleaned and shown beside the hand model with credit.

### Render (Pete, by hand)

3. **Four photoreal stills.** Lives in `renders/`. Done: one consistent look, laid out as a brochure page and a datasheet.

### Animation (Pete, by hand)

4. **60 to 90 second sequence.** Lives in `anim/` with a storyboard. Done: multi-shot, non-destructive scene setup, exploded view, cutaway, and airflow "in through the compressor, round the combustors, out through the turbine". Captions included.

### Interactive (viewer scaffold started)

5. **Exploded-view panel.** Lives in `index.html`. Done when:
   - It loads Pete's glTF in place of the placeholder geometry.
   - Explode slider, cutaway, airflow, part isolate and numbered callouts all work.
   - Keyboard works (arrows orbit, + and - zoom). Night and Daylight both work. Reduced motion shows a still and a static flow path.
   - No sideways scroll at 390 px.
   - Optional: wrap as a Storyline or SCORM module.

### Production pack (agent drafts, Pete edits)

6. **Style guide (one page), naming and asset register, QA checklist, version log, folder structure.** Lives in `production/`. Done: each is used on this project, not just written.
7. **Accessibility.** Captions, transcript, alt text, contrast, reduced motion. Done: checked against the QA checklist.

### Case study (agent drafts from Pete's facts, Pete edits)

8. **One responsive page.** Lives in `case-study/`. Done: brief, constraints, decisions, hours spent, what Pete would change, tools used, AI disclosure, disclaimer.

## Phases

- Week 1 (minimum): hero model, three stills, 30 second flow animation, short case study, viewer with Pete's glTF.
- Weeks 2 and 3: CAD import, full animation, fourth still, production pack, SCORM wrap.
- Slip first if time runs short: 2 (CAD), 5 SCORM wrap, 6 (production pack extras).

## Clash and risk list

- "Open source" is wrong for the RAF Museum panel. Do not state it.
- The engine working name "Laymora" was flagged in an earlier Vault-It research session as a near-match to an existing mark, with advice to hold the name. This folder uses the neutral name ViEngine. Keep the working name out of public files until that question is settled.
- This is RAF heritage, but the role is Royal Navy. The principles are service-neutral. Expect the question.
- The airflow and part layout in the viewer are schematic. Only the items in the Smithsonian description are stated as facts.

## One decision still open

Which software will Pete model in, and does he want the one-week minimum first? The CV wording has to match what he really delivers.
