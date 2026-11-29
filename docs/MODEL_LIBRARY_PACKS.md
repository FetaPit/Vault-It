# 3D model library: packs (28 and 29 November 2026)

Follows [the top 100](MODEL_LIBRARY_TOP100.md) and [the cars, instruments and collectibles sets](MODEL_LIBRARY_SETS.md). The owner asked for a lot more models for common assets, collectibles, vehicles and liabilities (28 Nov), then for vehicles, instruments, technology and collectibles packs (29 Nov). This page says what was added, where it came from, what is still thin, and how to add the rest.

## Where it stands

| Set | Chip | Entries | Of which close-match stand-ins |
|-----|------|---------|-------------------------------|
| top100 | Top 100 | 89 | 5 |
| assets | Home | 177 | 0 |
| cars | Cars | 166 | 159 |
| vehicles | Vehicles | 74 | 19 |
| technology | Technology | 70 | 46 |
| instruments | Instruments | 119 | 94 |
| collectibles | Collectibles | 201 | 78 |
| liabilities | Liabilities | 96 | 2 |
| **All** | | **992** (was 233) | 403 |

552 model files (was 231), 122 MB in the catalogue (was 48 MB); `models/` on disk is 130 MB.

That is over the 60 MB line in `MODEL_LIBRARY_SETS.md`. The plan written there still stands: host `models/` on R2 (`tools/upload-models.sh`) and point the app at it. Until then the files ship with the app; each is fetched only when someone picks or opens it, and the service worker does not cache them. The Poly Haven models are the weight (59 MB for 264 models, median 214 KB): they are textured and realistic, where the Poly Pizza ones are flat-coloured low-poly. Their textures were cut from 512 to 256 px on 29 Nov (owner: "shrink the Poly Haven textures"), which took them from 81 to 59 MB; fine patterns (a painted vase, key labels) are a little softer on close zoom, everything else looks the same. What is left is mostly geometry, so textures alone cannot bring the library under 60 MB: the 222 Poly Pizza files are 48 MB on their own.

## What is real and what is a stand-in

An honest reading of the four packs asked for on 29 Nov:

- **Vehicles**: 30 new models (Kenney car kit: saloon, SUVs, taxi, pickup, flatbed, vans, lorries, tractor, ambulance, fire engine, bin lorry, racing cars; KayKit estate car and yellow cab; a Citroen H van, an ice cream van, a helicopter, a rowing boat, a tall ship). The rest of the set and almost all of Cars are named makes sitting on a generic car of the right body type. No motorhome, narrowboat, jet ski, quad bike, light aircraft or digger yet.
- **Technology**: 14 new models (headphones, mechanical keyboard, NES, game controller, record deck, portable CD player, games console, camera, CRT television, vintage laptop, metal detector, security camera, megaphone, projector screen). Phones, laptops, tablets, printers and speakers are named makes on the top 100 models. No smartwatch, VR headset, drone that looks like a drone, monitor or e-reader of its own yet.
- **Instruments**: 4 new models (a Les Paul, a sunburst acoustic, a turntable, a ukulele). The other 60 new entries are makes and models the 3 Nov search missed, placed on a model of the same family (a Telecaster on an electric guitar, a cello on the upright violin). No brass beyond the trumpet, no clarinet, banjo or bagpipes.
- **Collectibles**: about 100 new models (Poly Haven antiques, clocks, pocket watches, swords, sculpture and framed art; a chronograph watch, trainers, aviator sunglasses, an antique plate camera, coins, books, wine bottles, a trophy cup, amber, a teacup). Named watches and trainers sit on those.

So the packs are broad, but "full" in the sense of one distinct model per item is not reached for vehicles, technology or instruments. The free sources a cloud session can reach do not have them. Poly Pizza does; see the last section.

## Sources

| Provider (catalogue `provider`) | Files | Licence | Got from |
|---|---|---|---|
| `polypizza` | 222 | CC0 or CC-BY 3.0 | already in the library (3 Nov) |
| `polyhaven` | 264 | CC0 | api.polyhaven.com, dl.polyhaven.org |
| `kenney` | 30 | CC0 | KenneyNL starter kits and pmndrs/market-assets on GitHub |
| `market` | 17 | CC0, one CC-BY | pmndrs/market-assets on GitHub |
| `samples` | 11 | CC0 or CC-BY 4.0 | KhronosGroup/glTF-Sample-Assets on GitHub |
| `kaykit` | 8 | CC0 | KayKit-Game-Assets on GitHub |

All build time only. The app loads every file from its own `models/` folder and calls none of these hosts.

Three things to know about the licences:

1. **pmndrs market.** Each model's `info.json` gives `"license": 1` or `2`. The codes are defined in the market site's own source (`pmndrs/market`, `src/helpers/constants/licenses.js`): 1 is CC0, 2 is CC-BY. Seven of the 17 came to the market from Blend Swap (helicopter, Les Paul, acoustic guitar, headphones, mechanical keyboard, NES and its controller); the catalogue links the creator's Blend Swap page, which a cloud session cannot open. The licence is as the market listed it, not checked at the original page. Every one is credited by name in `CREDITS.md` either way.
2. **Logos on four sample models.** The Khronos licence files exclude trademarks: the milk truck carries a Cesium logo, the antique camera a UX3D mark, the chronograph watch and the sunglasses Khronos marks. This falls under the rule already in `MODEL_LIBRARY_SETS.md`: fine in a user's own inventory, never in marketing, the landing page or store listings.
3. **CC-BY 4.0** is new to the library (21 entries). The credit line carries the licence link, and the picker shows it as CC-BY like the rest.

## Fixes to models that were already there

33 items showed the wrong object, or a poor one, and now point at a better model that was already shipped (`models/catalog.overrides.json`). The worst: Lotus Elise showed a lotus flower, Volkswagen Beetle an insect, Vauxhall Insignia a single-seat racing car, Kia Sportage a Lamborghini, Mountain bike and Bicycle a moped, Boat (motor) and Sailing yacht each other's model, Korg Kronos and Roland Fantom a computer keyboard, Fender Rhodes and Mellotron an 8-bit home computer. The flower and the insect are in `models/exclude.json` so a search never brings them back. The home computers and keyboards now serve the Technology set as what they are.

Items people have already saved keep their own file: the old files stay in `models/glb`, only the catalogue entry moved.

Still odd and not fixed, for want of a better model: Drone (a boat-like "drone core"), Diamond (a block), Chanel Classic Flap (a sack).

## How it is built

`tools/fetch-models.mjs` still writes `models/catalog.json` and `models/CREDITS.md`. It now also reads:

- `models/catalog.source.reuse.json`: more items on Poly Pizza models already shipped (written by `tools/model-packs/build_sources.py` from `reuse.txt`).
- `models/catalog.overrides.json`: the fixes above, applied after the source files are read, so a fresh `search-models.mjs` run does not undo them.
- `models/catalog.bundled.<pack>.json`: models converted outside the script (Poly Haven, Kenney, KayKit, market, samples). Complete records; nothing is downloaded for them.

It keys entries by item (`uid`) instead of by model id, so one model can serve several items in a set, and it credits each model once. With none of the new files present it writes the same 233 entries as before.

To change the packs, edit the pick lists in `tools/model-packs/` (`reuse.txt`, `ph_picks.txt`, `open_picks.txt`), then, from the repo root with a work folder outside the repo:

```
python3 tools/model-packs/build_sources.py
python3 tools/model-packs/ph_fetch.py <work>
python3 tools/model-packs/ph_manifest.py <work> jobs
python3 tools/model-packs/open_manifest.py <work> jobs
NODE_PATH=<work>/node_modules node tools/model-packs/convert.js <work>/ph/jobs.json <work>/ph/glb 12000 256
NODE_PATH=<work>/node_modules node tools/model-packs/convert.js <work>/open/jobs.json <work>/open/glb
NODE_PATH=<work>/node_modules node tools/model-packs/render.js <work>/ph/glb <work>/ph/thumb
NODE_PATH=<work>/node_modules node tools/model-packs/render.js <work>/open/glb <work>/open/thumb
python3 tools/model-packs/ph_manifest.py <work> manifest
python3 tools/model-packs/open_manifest.py <work> manifest
python3 tools/model-packs/build_bundled.py <work>
node tools/fetch-models.mjs
```

`<work>/node_modules` needs `@gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp draco3d three@0.128.0` (and Playwright for `render.js`). They are kept out of `package.json` on purpose. `<work>/gh/<owner>__<repo>` holds shallow clones of the GitHub packs named in `open_picks.txt`.

`convert.js` writes plain `.glb` files (textures at the size given, 256 px for Poly Haven and 512 px for the small packs, simplified towards 12,000 triangles, no Draco, meshopt, KTX2 or WebP, because the app has no decoders). `render.js` draws each thumbnail with three r128 and its GLTFLoader, the build the app loads, so a model that will not load fails there.

Checks: `tests/test_v091_model_library_all.js` attaches every catalogue entry in the real app; `tests/test_model_library_sets.js` covers the chips.

## The 25 MB rule (29 November 2026)

Owner: "we need to crunch all models above 25mb to 25mb or below, reducing polycount" and texture pixel size. 25 MB is also the host's limit for one file (Cloudflare Workers static assets: 25 MiB). No model in the library is near it (the largest is 3.6 MB), so nothing was reduced; the rule is now enforced in three places:

- **Library build.** `tools/model-packs/convert.js` converts a model again with fewer triangles and smaller textures until it is 25 MB or less, and fails it if it cannot. `tools/fetch-models.mjs` fails a download over 25 MB and writes no catalogue if any listed file is over. `tests/test_model_library_cap.js` checks every file in `models/glb`.
- **A user's own upload.** The item picker used to refuse a 3D file over 25 MB. It now reduces it on the device and saves a `.glb` of 25 MB or less (`src/app/assets/item-3d.js`, `i3dCrunch`): each mesh's vertices are snapped to a grid and the triangles that flatten are dropped (at most about 250,000 triangles are kept), and textures are redrawn at 1024 px, then smaller if needed. The viewer says "Reduced to fit: your file was 43 MB, now 17 MB". A file of 25 MB or less is saved exactly as uploaded. A file over 150 MB is refused as too big to reduce on a device. The file never leaves the device; the only download is the three.js file writer, from the same jsDelivr path as the file readers. `tests/test_i3d_upload_crunch.js` covers it.
- Tried on a real 43 MB model (Khronos "A Beautiful Game", 1.5 million triangles): 17 MB and 237,000 triangles in about 20 seconds on a desktop. A phone will be slower, and a very large file can still run a phone out of memory; that has not been tried on a real phone.

Not changed: the House Builder "your own design" upload keeps its own 60 MB rule.

## Filling the rest from Poly Pizza (owner's laptop)

Poly Pizza is where the missing vehicles, phones, smartwatches, brass and the like are. Two things stop a cloud session: the API key ran out of calls on 28 Nov (about 1,550 searches, "no more calls left"), and `static.poly.pizza` answers automated downloads with a browser check. The laptop is not affected by the second.

`tools/model-packs/polypizza/` holds the 28 Nov searches as a shortlist: 969 wish-list items, up to five candidates each, with licence, credit line and download link. Nothing is picked for you, because the top hit is often the wrong object (the first hit for "Quad bike" is a pickup; that is how the flower and the insect got in).

1. Browser on the laptop: open `tools/model-packs/polypizza/review.html` from the repo folder. Filter by set, tap the right model for each item, then "Download picks.json".
2. Git Bash, folder `~/Projects/Vault-It`:

```
python3 tools/model-packs/polypizza/picks_to_source.py ~/Downloads/picks.json
```

```
node tools/fetch-models.mjs
```

The first writes `models/catalog.source.picks.json`; the second downloads the picks and rebuilds the catalogue and credits. A dry run from the cloud confirmed the script reads the picks file and lists the downloads; the downloads themselves have not been tried against the real host.

For items with no candidate at all, the Sketchfab route in `MODEL_LIBRARY_SETS.md` still applies.
