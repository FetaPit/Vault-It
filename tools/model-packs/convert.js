// Model packs step 2: turn source glTF / GLB files into small self-contained .glb files the app's three r128 GLTFLoader reads
// (no Draco, no meshopt, no KTX2 or WebP textures: the app ships no decoders).
//
//   NODE_PATH=<work>/node_modules node tools/model-packs/convert.js <jobs.json> <outDir> [maxTris=12000] [texture=512] [capBytes=25000000]
//
// No file may be over the cap (25 MB: the owner's rule, 29 Nov 2026, and the host's limit for one file). A model that comes out
// heavier is converted again with fewer triangles and smaller textures until it fits; if it still does not, it fails and is not written.
//
// jobs.json: [{ "key": "ArmChair_01", "src": "/abs/path/model.gltf" }, ...]  ->  <outDir>/<key>.glb and <outDir>/report.json
// Packages (install in <work>, not in the repo): @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions
// meshoptimizer sharp draco3d
const fs = require('fs');
const path = require('path');
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { dedup, prune, weld, simplify, textureCompress, quantize, flatten, join, unpartition } = require('@gltf-transform/functions');
const { MeshoptSimplifier, MeshoptDecoder } = require('meshoptimizer');
const sharp = require('sharp');

const [jobsPath, outDir, maxTrisArg, texArg, capArg] = process.argv.slice(2);
if (!jobsPath || !outDir) { console.error('usage: node convert.js <jobs.json> <outDir> [maxTris] [texture]'); process.exit(2); }
const MAX_TRIS = Number(maxTrisArg || 12000), TEX = Number(texArg || 512), CAP = Number(capArg || 25e6);
const BANNED = ['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_texture_basisu', 'EXT_texture_webp', 'EXT_texture_avif'];

function tris(doc) {
  let n = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const idx = p.getIndices(), pos = p.getAttribute('POSITION');
    n += Math.floor((idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3);
  }
  return n;
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  await MeshoptSimplifier.ready; await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  try { const draco3d = require('draco3d'); io.registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() }); } catch (e) { /* only needed for Draco sources */ }
  const rp = path.join(outDir, 'report.json');
  const report = fs.existsSync(rp) ? JSON.parse(fs.readFileSync(rp, 'utf8')) : {};
  for (const job of JSON.parse(fs.readFileSync(jobsPath, 'utf8'))) {
    const out = path.join(outDir, job.key + '.glb');
    if (fs.existsSync(out) && report[job.key] && !report[job.key].error) continue;
    try {
      let maxTris = MAX_TRIS, tex = TEX, glb = null, doc = null, before = 0, steps = 0;
      for (; steps < 8; steps++) {
        doc = await io.read(job.src);
        const root = doc.getRoot();
        for (const t of root.listTextures()) if (!/^image\/(png|jpeg)$/.test(t.getMimeType())) throw new Error('texture format the app cannot read: ' + t.getMimeType());
        for (const a of root.listAnimations()) a.dispose();   // a still object: animation data is dead weight
        for (const s of root.listSkins()) s.dispose();
        before = tris(doc);
        const tf = [dedup(), flatten(), join(), weld()];
        if (before > maxTris) tf.push(simplify({ simplifier: MeshoptSimplifier, ratio: maxTris / before, error: steps ? 0.05 : 0.02 }));
        tf.push(
          textureCompress({ encoder: sharp, resize: [tex / 2, tex / 2], quality: 78, slots: /^(metallicRoughness|occlusion)Texture$/ }),
          textureCompress({ encoder: sharp, resize: [tex, tex], quality: 80, slots: /^(?!metallicRoughness|occlusion)/ }),
          prune(), quantize(), unpartition());
        await doc.transform(...tf);
        for (const x of root.listExtensionsUsed()) if (BANNED.includes(x.extensionName)) x.dispose();
        glb = await io.writeBinary(doc);
        if (glb.byteLength <= CAP) break;
        console.log(job.key, 'is', Math.round(glb.byteLength / 1024), 'KB, over the cap: reducing again');
        maxTris = Math.max(500, Math.round(maxTris * 0.6)); tex = Math.max(64, tex / 2);   // fewer triangles and smaller textures, then try again
      }
      if (glb.byteLength > CAP) throw new Error('still ' + glb.byteLength + ' bytes after ' + steps + ' reductions: over the ' + CAP + ' byte cap');
      const root = doc.getRoot();
      fs.writeFileSync(out, glb);
      report[job.key] = { before, tris: tris(doc), bytes: glb.byteLength, extensions: root.listExtensionsUsed().map(x => x.extensionName), ...(steps ? { reducedToFit: steps, texture: tex } : {}) };
      console.log(job.key, before, '->', report[job.key].tris, 'tris', Math.round(glb.byteLength / 1024) + ' KB', report[job.key].extensions.join(' '));
    } catch (e) {
      report[job.key] = { error: String(e && e.message || e) };
      console.log(job.key, 'FAILED', report[job.key].error);
    }
    fs.writeFileSync(rp, JSON.stringify(report, null, 1));
  }
})();
