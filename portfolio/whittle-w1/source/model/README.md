# Whittle W.1 reference model (code-generated)

`build_whittle.py` generates `whittle_w1.glb` (about 47k triangles) and `whittle_w1_lite.glb` (about 25k, the viewer default; add `?lod=full` for the high one).
Run: `python3 build_whittle.py` (needs numpy only).

**This model is generated in code. It is not hand-modelled.** It is a reference and a base to rebuild or refine in Blender or 3DS Max.
Do not present it as Pete's 3D modelling. Disclose it as code-generated in the case study.

Built from public facts only (Smithsonian NASM W.1X): double-entry centrifugal compressor, 10 reverse-flow combustion chambers,
single-stage axial turbine, 161 x 122 x 112 cm. The outer layout follows the CC0 NASM photographs in `../ref/` (see CREDITS.md). Internals and gas routing are schematic.

12 named parts, metres, +X front cover to jet pipe. Each part node carries `extras` (name, function, colour group, explode offsets, callout anchor).
