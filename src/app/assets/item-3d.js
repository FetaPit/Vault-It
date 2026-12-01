// ═══════════════════════════════════════════════════════════════
// ITEM 3D MODELS (wealth inventory and liabilities)
// One viewer for both: Night stage in both modes, orbit / rotate / zoom, neutral white light so every model
// shows its own colours and textures (owner, 31 Oct: the green tint is gone).
// The 3D file is kept on this device (IndexedDB, next to the photos); the item keeps a small preview picture and where the model came
// from (plus the credit line for CC-BY models). v0.96 model sync: a file the user uploads (up to 25 MB) is also kept in the account's
// private folder in our own Supabase storage, so it opens on every device they sign in on (see "Model sync" at the end of this file).
// Library models (v0.9.1, E30): the 3D button opens a search over our own catalogue, models/catalog.json, bundled with the app
// and served from the same address (no outside host). A .glb is fetched only when someone picks or opens it; the service
// worker never caches models/. The old Poly Pizza live search is gone; items saved with it ('pp') open from our copy.
// ═══════════════════════════════════════════════════════════════
var I3D_BASE='models/';   // our own library, served with the app (same origin)
var I3D_SETS=[['all','All'],['top100','Top 100'],['assets','Home'],['cars','Cars'],['vehicles','Vehicles'],['technology','Technology'],['instruments','Instruments'],['collectibles','Collectibles'],['liabilities','Liabilities']];   // one chip per set in models/catalog.json (packs, 29 Nov 2026)
var _i3dCat=null,_i3dCatP=null,_i3dQ={set:'all'};
// the catalogue (a few hundred small records), fetched when the picker opens
function i3dCatalog(){
  if(_i3dCat)return Promise.resolve(_i3dCat);
  return _i3dCatP||(_i3dCatP=fetch(I3D_BASE+'catalog.json',{credentials:'omit'}).then(function(r){if(!r.ok)throw new Error('status '+r.status);return r.json();})
    .then(function(j){_i3dCat=(j&&j.models)||[];_i3dCat.forEach(function(m){if(!m.uid)m.uid=(m.set||'')+':'+String(m.item||m.title||m.id).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');});return _i3dCat;})
    .catch(function(){_i3dCatP=null;throw new Error('Could not load the model library. Check the connection and try again, or upload a 3D file instead.');}));
}
function i3dNorm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function i3dHay(m){return m._h||(m._h={item:' '+i3dNorm(m.item+' '+(m.standinFor||'')),title:' '+i3dNorm(m.title),tags:' '+i3dNorm((m.tags||[]).join(' ')),set:' '+i3dNorm(m.set+' '+(m.group||'')+' '+(m.kind||''))});}
// how well a model matches the words: title, tags, the item it stands for and its set. all=true: every word must hit
function i3dScore(m,toks,all){
  var h=i3dHay(m),tot=0;
  for(var i=0;i<toks.length;i++){
    var t=toks[i],sc=0,f=[['item',6],['title',5],['tags',3],['set',2]];
    for(var k=0;k<f.length;k++){var v=h[f[k][0]];if(v.indexOf(' '+t)>-1)sc=Math.max(sc,f[k][1]);else if(t.length>2&&v.indexOf(t)>-1)sc=Math.max(sc,f[k][1]/2);}
    if(!sc&&all)return 0;tot+=sc;
  }
  return tot;
}
function i3dResults(cat,q,set,name){
  var toks=i3dNorm(q).split(' ').filter(Boolean),all=toks.length>0;
  if(!all)toks=i3dNorm(name).split(' ').filter(function(w){return w.length>2&&!/^(the|and|for|loan|card|mortgage|finance|payment|debt|new|used)$/.test(w);});
  var out=[];
  (cat||[]).forEach(function(m,ix){if(set&&set!=='all'&&m.set!==set)return;var sc=toks.length?i3dScore(m,toks,all):0;if(all&&!sc)return;out.push({m:m,sc:sc,ix:ix});});
  out.sort(function(a,b){return b.sc-a.sc||a.ix-b.ix;});
  return out.map(function(o){return o.m;});
}
function i3dMeta(m){return {src:'lib',cid:m.uid,pid:m.id,t:m.title,by:m.creator,lic:/CC-BY/i.test(m.licence||'')?'CC-BY':'CC0',licFull:m.licence||'',file:m.file,item:m.item||'',standin:!!m.standin,standinFor:m.standinFor||'',url:m.source||'',attr:m.attribution||''};}
function i3dCredit(m){return m&&m.lic==='CC-BY'?(m.attr||'"'+m.t+'" by '+m.by+(m.url?', '+m.url:'')+'. Licence: CC-BY 3.0, https://creativecommons.org/licenses/by/3.0. Full credit under 3D model credits.'):'';}
function i3dCreditShort(m){return '"'+m.t+'" by '+m.by+' · '+(m.licFull||m.lic||'');}
/* the credit line on the item's tile: CC-BY credit, and a plain "close match" note when the model only stands in for the item */
function i3dItemCredit(it){var m=it&&it.model;if(!m||(m.lic!=='CC-BY'&&!m.standin))return '';
  return '<div class="i3d-credit i3d-itemcredit">'+(m.lic==='CC-BY'?'Model: '+cfEsc(i3dCreditShort(m)):'')+(m.standin?(m.lic==='CC-BY'?'<br>':'')+'Close match, not the exact '+cfEsc(m.standinFor||'item'):'')+'</div>';}
function i3dHintHtml(m){
  var h='';
  if(m.lic==='CC-BY')h+='<br><span class="i3d-credit">'+cfEsc(i3dCredit(m))+'</span>';
  else if(m.src==='lib'||m.src==='pp')h+='<br><span class="i3d-credit">"'+cfEsc(m.t)+'" by '+cfEsc(m.by)+' (CC0)</span>';
  if(m.standin)h+='<br><span class="i3d-credit">Close match: a stand-in for '+cfEsc(m.standinFor||'this item')+', not the exact model.</span>';
  return h;
}
function i3dItem(kind,id){return ((kind==='li'?alState.liabilities:alState.otherAssets)||[]).find(function(x){return x.id===id;});}
function i3dKey(kind,id){return 'm:'+kind+':'+id;}
function i3dPut(kind,id,buf,fmt,h){i3dCacheDrop(i3dKey(kind,id),true);var v={glb:buf,fmt:fmt||'glb',updated:Date.now()};if(h)v.h=h;return invTx('readwrite',function(s){return s.put(v,i3dKey(kind,id));});}   // the bytes stay under `glb` (old records); `fmt` says which format they are; `h` its SHA-256 when known (model sync)
function i3dGetRec(kind,id){return invTx('readonly',function(s){return s.get(i3dKey(kind,id));}).then(function(v){return v&&v.glb?{buf:v.glb,fmt:v.fmt||'glb',h:v.h||''}:null;});}
function i3dGetBuf(kind,id){return i3dGetRec(kind,id).then(function(r){return r&&r.buf;});}
function i3dDel(kind,id){i3dCacheDrop(i3dKey(kind,id),true);try{return invTx('readwrite',function(s){return s.delete(i3dKey(kind,id));});}catch(e){return Promise.resolve();}}
// fetch a library model from our own copy (same origin); a web page or an error is never mistaken for a model
function i3dFetchLib(file){
  return fetch(I3D_BASE+file,{credentials:'omit'}).then(function(r){
    if(!r.ok)throw new Error('The model library answered '+r.status+'. Try again later, or upload a .glb file instead.');
    return r.arrayBuffer();
  },function(){throw new Error('Could not reach the model library (offline?). Try again, or upload a .glb file instead.');}).then(function(buf){
    if(buf.byteLength<12||new DataView(buf).getUint32(0,true)!==0x46546C67)throw new Error('The library sent something that is not a 3D model. Try again later, or upload a .glb file instead.');
    return buf;
  });
}
// which library file belongs to a saved model: new ones carry it; ones saved with Poly Pizza are matched by their id
function i3dFileOf(m){
  if(m.file)return Promise.resolve(m.file);
  if(m.src!=='pp'||!m.id)return Promise.resolve('');
  return i3dCatalog().then(function(c){var x=c.find(function(y){return y.id===m.id;});return x?x.file:'';},function(){return '';});
}
/* E29 (v0.9.1): one file per item, in any of six formats. Each loader (and fflate, which FBX and 3MF need to unzip) is fetched from the
   same jsDelivr three@0.128.0 examples path as GLTFLoader, only when a file of that type is picked. */
var I3D_EXT={glb:1,gltf:1,stl:1,obj:1,fbx:1,'3mf':1};
var I3D_ACCEPT='.glb,.gltf,.stl,.obj,.fbx,.3mf,model/gltf-binary,model/gltf+json,model/stl,model/obj,model/3mf';
var I3D_LD={stl:'STLLoader',obj:'OBJLoader',fbx:'FBXLoader','3mf':'3MFLoader'},I3D_LDP={};
function i3dExt(name){var m=/\.([a-z0-9]+)$/i.exec(name||'');return m?m[1].toLowerCase():'';}
function i3dScript(src,ready){return new Promise(function(res,rej){if(ready())return res();var sc=document.createElement('script');sc.src=src;viSriSet(sc,src);sc.onload=res;sc.onerror=function(){rej(new Error('Could not load the 3D file reader. Check the connection and try again.'));};document.head.appendChild(sc);});}
function i3dLoader(fmt){
  if(fmt==='glb'||fmt==='gltf')return _hbGltfLoader();
  var nm=I3D_LD[fmt];if(!nm)return Promise.reject(new Error('That file type is not supported.'));
  if(I3D_LDP[fmt])return I3D_LDP[fmt];
  var base='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/',cls=fmt==='3mf'?'ThreeMFLoader':nm;
  var p=((fmt==='fbx'||fmt==='3mf')?i3dScript(base+'libs/fflate.min.js',function(){return !!window.fflate;}):Promise.resolve())
    .then(function(){return i3dScript(base+'loaders/'+nm+'.js',function(){return !!THREE[cls];});})
    .then(function(){if(!THREE[cls])throw new Error('The 3D file reader is unavailable.');return THREE[cls];});
  I3D_LDP[fmt]=p;p.catch(function(){delete I3D_LDP[fmt];});return p;
}
// STL and OBJ (when it has no colours of its own) take the item's colour: green for wealth, red for liabilities, the same as the app's tiles
var I3D_TINT={wi:0x2A9A68,li:0xA84444};   // the brand green and red, a shade down because the stage lights brighten them
function i3dTintNone(obj,hex){
  obj.traverse(function(o){if(!o.isMesh)return;
    var mats=Array.isArray(o.material)?o.material:[o.material];
    var out=mats.map(function(m){return (m&&m.map)?m:new THREE.MeshStandardMaterial({color:i3dCol(hex),roughness:0.55,metalness:0.1,side:THREE.DoubleSide});});
    o.material=Array.isArray(o.material)?out:out[0];
  });
}
function i3dParse(buf,fmt,kind){
  fmt=fmt||'glb';
  if(!viGlOk())return Promise.reject(new Error('3D is not available on this device.'));
  var bad=function(e){return new Error('Could not read that .'+fmt+' file'+(e&&e.message?': '+String(e.message).slice(0,80):'.'));};
  return new Promise(function(res,rej){viThree(res,function(){rej(new Error('The 3D engine could not be downloaded. Check the connection and try again.'));});}).then(function(){return i3dLoader(fmt);}).then(function(L){return new Promise(function(res,rej){
    try{
      if(fmt==='glb'||fmt==='gltf'){new L().parse(buf,'',function(g){var o=g.scene||(g.scenes&&g.scenes[0]);o?res(o):rej(bad());},function(e){rej(bad(e));});return;}
      var root=new THREE.Group(),obj;
      if(fmt==='stl'){var geo=new L().parse(buf);if(!geo||!geo.attributes||!geo.attributes.position||!geo.attributes.position.count)throw new Error('empty file');
        geo.computeVertexNormals();   // many exporters write zero normals in binary STL, which lights as black; face normals are recomputed
        obj=new THREE.Mesh(geo,geo.hasColors?new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.55,metalness:0.1,side:THREE.DoubleSide}):new THREE.MeshStandardMaterial({color:i3dCol(I3D_TINT[kind]||I3D_TINT.wi),roughness:0.55,metalness:0.1,side:THREE.DoubleSide}));}
      else if(fmt==='obj'){obj=new L().parse(new TextDecoder().decode(buf));i3dTintNone(obj,I3D_TINT[kind]||I3D_TINT.wi);}
      else if(fmt==='fbx')obj=new L().parse(buf,'');
      else obj=new L().parse(buf);
      var has=false;obj.traverse(function(o){if(o.isMesh)has=true;});if(!has)throw new Error('no 3D shape found');
      root.add(obj);
      if(fmt==='stl'||fmt==='3mf')obj.rotation.x=-Math.PI/2;   // printing formats are Z-up; the viewer is Y-up
      res(root);
    }catch(e){rej(bad(e));}
  });});
}
// the house style: same green on every model, lightly
// colours as the house viewer gives them (sRGB hex to the renderer's linear space)
function i3dCol(h){return new THREE.Color(h).convertSRGBToLinear();}
/* owner, 31 Oct: no green tint; every model shows its own colours and textures. Oversized textures are scaled down once (2048 px,
   1024 on touch devices) so a big upload does not stall the page or run a phone out of graphics memory. */
function i3dSlimTex(t,max){
  var im=t&&t.image;if(!im||t._i3dSlim)return;var w=im.width||0,h=im.height||0;if(!(w>max||h>max))return;
  try{var k=max/Math.max(w,h),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;t._i3dSlim=true;}catch(e){}
}
function i3dStyle(obj){
  var n=0,max=viCoarse()?1024:2048;
  obj.traverse(function(o){
    if(!o.isMesh)return;n++;
    (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){if(!m)return;
      ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap'].forEach(function(k){if(m[k])i3dSlimTex(m[k],max)});});
    o.castShadow=true;o.receiveShadow=true;
  });
  return n;
}
// fit any model to the same size, centred, standing on the ground
function i3dFit(obj){
  var b=new THREE.Box3().setFromObject(obj),s=b.getSize(new THREE.Vector3()),k=2/Math.max(s.x,s.y,s.z,1e-6);
  obj.scale.multiplyScalar(k);b.setFromObject(obj);var c=b.getCenter(new THREE.Vector3());
  obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b.min.y;
  return b.setFromObject(obj);
}
/* the floor grid as short pieces (1 unit each) rather than one long line per row: a long line that runs behind the camera can drop out
   on some graphics drivers (seen in software rendering), and short pieces keep every line crisp right up to the model */
function i3dGrid(half,step,hex,op,y){
  var v=[];for(var a=-half;a<=half+1e-6;a+=step)for(var b=-half;b<half-1e-6;b+=1){var e=Math.min(half,b+1);v.push(a,y,b,a,y,e,b,y,a,e,y,a);}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  return new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:i3dCol(hex),transparent:true,opacity:op,depthWrite:false}));
}
/* v0.9.2 (owner, 4 Nov: "viewports still too slow"): the tile's live view and the full viewer share one WebGL renderer and one
   stage (sky, floor, grid, lights), made on the first open and kept. Opening another item, or going from the tile to the full
   viewer, only swaps the model: no new WebGL context, no shaders compiled again, and closing no longer waits for a context to be
   torn down. Only one live view is open at a time; a second one at the same moment (never in normal use) gets its own renderer. */
var _i3dSh=null,I3D_TURN=24000,I3D_UP=null;   // I3D_TURN: one slow turn of the auto orbit, in ms (owner, 29 Nov 2026: "in slow motion")
function i3dRenderer(still,clear){
  var r=new THREE.WebGLRenderer({antialias:!viCoarse(),alpha:!still||!!clear,preserveDrawingBuffer:!!still});   // v0.96: a live view is transparent over the stage's CSS background (--stage-bg, as the House Builder); so is the Daylight still (clear)
  if(!still||clear)r.setClearColor(0x000000,0);
  r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.NoToneMapping;   // the model's own colours, not a film curve (owner, 31 Oct)
  r.shadowMap.enabled=!still;r.shadowMap.type=THREE.PCFShadowMap;   // the still preview needs no shadows; the cheaper filter everywhere
  return r;
}
function i3dShared(){
  if(_i3dSh)return _i3dSh;
  var S=_i3dSh={r:i3dRenderer(false),sc:new THREE.Scene(),view:null,lost:false};
  i3dStageLive(S.sc);
  var cv=S.r.domElement;cv.addEventListener('webglcontextlost',function(e){e.preventDefault();S.lost=true;});
  cv.addEventListener('webglcontextrestored',function(){S.lost=false;if(S.view){S.view._w=0;S.view.kick(400);}});
  return S;
}
function I3DView(host,obj,opts){
  opts=opts||{};var self=this;
  var w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
  var S=!opts.still&&viGlOk()?i3dShared():null;if(S&&S.view&&!S.view.dead)S=null;   // the shared stage is taken: this one has its own
  var r=this.r=S?S.r:i3dRenderer(!!opts.still,!!opts.day);this._sh=S;
  if(S){S.view=this;if(S.lite)this._lite=true;}
  else{r.domElement.addEventListener('webglcontextlost',function(e){e.preventDefault();self._lost=true;});r.domElement.addEventListener('webglcontextrestored',function(){self._lost=false;});}
  r.setDrawingBufferSize(w,h,S&&S.lite?1:viGlDpr(host));   // size and pixel ratio in one go: each change reallocates the drawing buffer
  var cv=r.domElement;cv.className='i3d-canvas';cv.setAttribute('role','img');cv.setAttribute('aria-label',opts.label||'3D model');cv.removeAttribute('tabindex');cv.style.touchAction='';
  host.insertBefore(cv,host.firstChild);
  var sc=this.sc=S?S.sc:new THREE.Scene();if(!S){if(opts.still&&!opts.day)this._gtex=i3dStage(sc,true);else i3dStageLive(sc);}
  this.tinted=i3dStyle(obj);var bb=i3dFit(obj);sc.add(obj);this.obj=obj;
  this._rest(host,w,h,bb,opts);
}
// the stage every item stands on (see R17 below); returns the floor texture, which the owner of the scene disposes
function i3dStage(sc,still){
  /* v0.9.1 R17 (owner, 4 Nov): more contrast in the sky and the floor, sharper floor lines, the environment glows teal while the
     model is lit only by white light. The teal is in the stage itself (sky dome and a pool of light on the floor, both unlit), so no
     coloured light ever reaches the model. The sky runs from near black overhead to a teal horizon; fog melts the floor into it. */
  var hz=0x0f4446;sc.background=new THREE.Color(0x02070c);sc.fog=new THREE.Fog(i3dCol(hz),10,27);   // fog and vertex colours are mixed in linear light, so they take linear values
  var sky=new THREE.Mesh(new THREE.SphereBufferGeometry(60,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,vertexColors:true,fog:false,depthWrite:false}));
  (function(g){var p=g.attributes.position,c=new Float32Array(p.count*3),top=i3dCol(0x02070c),mid=i3dCol(0x08262e),low=i3dCol(hz),t=new THREE.Color();
    for(var i=0;i<p.count;i++){var y=p.getY(i)/60;if(y>0.28)t.copy(mid).lerp(top,Math.min(1,(y-0.28)/0.5));else t.copy(low).lerp(mid,Math.max(0,y)/0.28);c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;}
    g.setAttribute('color',new THREE.BufferAttribute(c,3));})(sky.geometry);
  sky.userData.i3dEnv=hz;sky.renderOrder=-1;sc.add(sky);
  var gcv=document.createElement('canvas');gcv.width=gcv.height=256;var gx=gcv.getContext('2d'),gr=gx.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,'#15504e');gr.addColorStop(0.07,'#0e3638');gr.addColorStop(0.22,'#081b1f');gr.addColorStop(1,'#030a0d');gx.fillStyle=gr;gx.fillRect(0,0,256,256);
  var gtex=new THREE.CanvasTexture(gcv);gtex.encoding=THREE.sRGBEncoding;
  var ground=new THREE.Mesh(new THREE.CircleBufferGeometry(30,64),new THREE.MeshBasicMaterial({map:gtex}));ground.rotation.x=-Math.PI/2;ground.userData.i3dEnv=0x15504e;sc.add(ground);
  sc.add(i3dGrid(12,0.5,0x2c837c,0.45,0.002));sc.add(i3dGrid(12,2,0x5fd6cb,0.6,0.003));   // fine lines every 0.5, bright ones every 2
  /* white light only, so nothing tints the model */
  sc.add(new THREE.HemisphereLight(0xffffff,0x404040,0.9));
  var key=new THREE.DirectionalLight(0xffffff,1.15);key.position.set(3,6,4);key.castShadow=!still;var kms=viCoarse()?512:1024;key.shadow.mapSize.set(kms,kms);key.shadow.bias=-0.0005;
  key.shadow.camera.left=key.shadow.camera.bottom=-2.5;key.shadow.camera.right=key.shadow.camera.top=2.5;sc.add(key);   // the shadow map covers just the model, so it stays crisp
  var fill=new THREE.DirectionalLight(0xffffff,0.35);fill.position.set(-4,3,-2);sc.add(fill);
  var rim=new THREE.DirectionalLight(0xffffff,0.45);rim.position.set(-2,3,-5);sc.add(rim);
  if(!still){var catcher=new THREE.Mesh(new THREE.PlaneBufferGeometry(6,6),new THREE.ShadowMaterial({opacity:0.55,depthWrite:false}));catcher.rotation.x=-Math.PI/2;catcher.position.y=0.001;catcher.renderOrder=-1;catcher.receiveShadow=true;sc.add(catcher);}
  return gtex;
}
/* v0.96 (owner, 29 Nov 2026: "This should be in the same style as the house builder viewport"): the tile's live view and the full viewer
   stand on the House Builder's stage. The sky is the stage's CSS background (--stage-bg, the House Builder's token, behind a transparent
   canvas) with its scan lines (--scan); the ground is the House Builder's (house_gl.js VP._draw): a teal glow, the 11-line teal grid that
   fades from the middle, the teal footprint under the item, and the gold ground ping round it every 2.8 s ("a rectangular pulse on the
   ground plane"). Colours come from the stage's own tokens (--teal-rgb, --gold-rgb), so a change to those reaches both viewers. The still
   pictures on the tiles keep the stage they were drawn with (i3dStage), so nothing saved is redrawn. The model keeps white light only. */
var I3D_ENV={glow:[0.24,0.072],glowR:1.94,grid:0.30,gridK:0.6,gridE:1.25,foot:[0.14,0.75],ping:{ms:2800,grow:0.625,a:0.5,band:0.025}};   // the House Builder's numbers (house_gl.js VP._draw, brand.js)
/* v0.96 Daylight colour tune: in Daylight the ground is the House Builder's golden hour one (house_gl.js DAYLIGHT.env): a cream pad instead of
   the teal glow, the soft deep teal grid (alpha .12, fading from the middle), the deep teal footprint and the deeper gold ping, drawn over the
   golden hour sky (shell/daylight.css). Additive light vanishes on a light sky, so in Daylight they blend normally. Night is unchanged. */
I3D_ENV.day={pad:[244,248,244],glow:[0.70,0.45],grid:[11,95,91],gridA:0.5,line:[0,107,103],gold:[184,134,46],
  /* v0.96 round 2 (owner, 1 Dec 2026, items 55 and 56; Pedro's plan): a cooler pad and a grid at .34 so the floor and grid read (the cream pad and
     a .12 grid measured 1.17:1, invisible); a far horizon as at Night: a 30 m ground disc and a sky band pale only near the horizon, with fog that
     melts the floor into it, so the CSS sky still shows above */
  disc:[227,236,232],hz:[220,233,229],hi:[234,243,246],fog:[10,27]};
/* v0.96 batch F (owner, 1 Dec 2026: "too white ... a darker teal, so the ground plane's more apparent ... more orange, more darker yellow ...
   make the horizons quite clear"): the grid a darker teal (#0B5F5B) at .5, and the far ground melts into a cool teal haze (#C5D5CD) under a
   warm gold sky band (#F3D69C), so the horizon is a clear line. The pad, footprint and model are as before. */
I3D_ENV.day.hz=[197,213,205];I3D_ENV.day.hi=[243,214,156];I3D_ENV.day.disc=[234,215,170];   // the ground out to the horizon: warm sand, as the cash stage
function i3dDayEnv(){try{return document.documentElement.getAttribute('data-theme')==='light'?I3D_ENV.day:null;}catch(e){return null;}}
function i3dStageLive(sc){
  sc.background=null;sc.fog=null;
  sc.add(new THREE.HemisphereLight(0xffffff,0x404040,0.9));
  var key=new THREE.DirectionalLight(0xffffff,1.15);key.position.set(3,6,4);key.castShadow=true;var kms=viCoarse()?512:1024;key.shadow.mapSize.set(kms,kms);key.shadow.bias=-0.0005;
  key.shadow.camera.left=key.shadow.camera.bottom=-2.5;key.shadow.camera.right=key.shadow.camera.top=2.5;sc.add(key);
  var fill=new THREE.DirectionalLight(0xffffff,0.35);fill.position.set(-4,3,-2);sc.add(fill);
  var rim=new THREE.DirectionalLight(0xffffff,0.45);rim.position.set(-2,3,-5);sc.add(rim);
  var catcher=new THREE.Mesh(new THREE.PlaneBufferGeometry(6,6),new THREE.ShadowMaterial({opacity:0.55,depthWrite:false}));catcher.rotation.x=-Math.PI/2;catcher.position.y=0.001;catcher.renderOrder=-1;catcher.receiveShadow=true;sc.add(catcher);
}
function i3dTok(host,name,fb){try{var v=getComputedStyle(host).getPropertyValue(name).trim().split(/[\s,]+/).map(Number);if(v.length>=3&&v.every(isFinite))return [v[0]/255,v[1]/255,v[2]/255];}catch(e){}return fb;}
var _i3dMq=null;
function i3dReduced(){try{if(!_i3dMq)_i3dMq=matchMedia('(prefers-reduced-motion: reduce)');return (document.body&&document.body.classList.contains('reduced-motion'))||_i3dMq.matches;}catch(e){return false;}}
// the House Builder's ground under one model: glow, grid, footprint and ping; returns the group (its own geometry and materials)
function i3dEnv(host,bb){
  var E=I3D_ENV,DY=i3dDayEnv(),u=function(c){return [c[0]/255,c[1]/255,c[2]/255];};
  var TEAL=DY?u(DY.line):i3dTok(host,'--teal-rgb',[68/255,192/255,185/255]),GOLD=DY?u(DY.gold):i3dTok(host,'--gold-rgb',[232/255,197/255,106/255]),tc=new THREE.Color(TEAL[0],TEAL[1],TEAL[2]);
  var GLOW=DY?u(DY.pad):TEAL,GW=DY?DY.glow:E.glow,GRID=DY?u(DY.grid):TEAL;
  var x0=bb.min.x,x1=bb.max.x,z0=bb.min.z,z1=bb.max.z,w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,big=Math.max(w,d,1.6),grp=new THREE.Group();grp.name='i3d-env';
  var gl=new THREE.Mesh(new THREE.PlaneBufferGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{uC:{value:DY?new THREE.Color(GLOW[0],GLOW[1],GLOW[2]):tc}},
    vertexShader:'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:'uniform vec3 uC; varying vec2 vUv; void main() { float d = length(vUv - 0.5) * 2.0; float a = d < 0.6 ? mix('+GW[0].toFixed(3)+', '+GW[1].toFixed(3)+', d / 0.6) : mix('+GW[1].toFixed(3)+', 0.0, clamp((d - 0.6) / 0.4, 0.0, 1.0)); gl_FragColor = vec4(uC * a, a); }'}));
  var gr=E.glowR*big*2;gl.scale.set(gr,gr,1);gl.rotation.x=-Math.PI/2;gl.position.set(cx,0.002,cz);gl.renderOrder=0;grp.add(gl);
  var ext=big*E.gridE,sp=ext/5,gp=[],gc=[];
  for(var i=-5;i<=5;i++){var a=(DY?DY.gridA:E.grid*E.gridK)*(1-Math.abs(i)/6.5);gp.push(cx+i*sp,0.003,cz-ext,cx+i*sp,0.003,cz+ext,cx-ext,0.003,cz+i*sp,cx+ext,0.003,cz+i*sp);for(var q=0;q<4;q++){if(DY)gc.push(GRID[0],GRID[1],GRID[2],a);else gc.push(TEAL[0]*a,TEAL[1]*a,TEAL[2]*a);}}
  var gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(gc,DY?4:3));
  var grid=new THREE.LineSegments(gg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:DY?THREE.NormalBlending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));grid.renderOrder=1;grp.add(grid);
  var rect=function(hw,hd,y){return [cx-hw,y,cz-hd,cx+hw,y,cz-hd,cx+hw,y,cz-hd,cx+hw,y,cz+hd,cx+hw,y,cz+hd,cx-hw,y,cz+hd,cx-hw,y,cz+hd,cx-hw,y,cz-hd];};
  var fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(rect(w/2,d/2,0.006),3));
  var foot=new THREE.LineSegments(fg,new THREE.LineBasicMaterial({color:tc,transparent:true,opacity:E.foot[1],depthWrite:false,toneMapped:false}));foot.renderOrder=2;grp.add(foot);
  var ff=new THREE.Mesh(new THREE.PlaneBufferGeometry(Math.max(w,1e-3),Math.max(d,1e-3)),new THREE.MeshBasicMaterial({color:tc,transparent:true,opacity:E.foot[0],depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));
  ff.rotation.x=-Math.PI/2;ff.position.set(cx,0.004,cz);ff.renderOrder=2;foot.add(ff);foot.name='footprint';
  // the ping: a flat gold band (a fixed width, so it reads on a phone where a GL line is one faint pixel) whose rectangle grows from the footprint
  var pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24),3).setUsage(THREE.DynamicDrawUsage));pg.setIndex([0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);
  var ping=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({color:new THREE.Color(GOLD[0],GOLD[1],GOLD[2]),transparent:true,opacity:0,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,blending:DY?THREE.NormalBlending:THREE.AdditiveBlending}));
  ping.position.set(cx,0.008,cz);ping.renderOrder=3;ping.frustumCulled=false;ping.name='ping';grp.add(ping);
  ping.userData.set=function(hw,hd){var A=pg.attributes.position.array,t=E.ping.band*big/2,o=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]],n=[[-hw+t,-hd+t],[hw-t,-hd+t],[hw-t,hd-t],[-hw+t,hd-t]];
    for(var k=0;k<4;k++){A[k*3]=o[k][0];A[k*3+1]=0;A[k*3+2]=o[k][1];A[12+k*3]=n[k][0];A[12+k*3+1]=0;A[12+k*3+2]=n[k][1];}pg.attributes.position.needsUpdate=true;};
  // one frame of the ping (house_gl: every 2.8 s it grows 75 courses on a house of 120, alpha (1 - ping) x .5); reduced motion: none
  grp.userData.tick=function(now){if(i3dReduced()){ping.visible=false;return false;}var f=(now%E.ping.ms)/E.ping.ms,g=f*big*E.ping.grow;ping.visible=true;ping.userData.set(w/2+g,d/2+g);ping.scale.x=1+f*1e-3;ping.material.opacity=(1-f)*E.ping.a;return true;};
  var th=tc.getHex();(DY?[grid,foot]:[gl,grid,foot]).forEach(function(o){o.userData.i3dEnv=o===grid&&DY?new THREE.Color(GRID[0],GRID[1],GRID[2]).getHex():th;});   // the teal parts of the stage (the model is lit white only); Daylight's pad is cream
  if(DY){var lin=function(c){return new THREE.Color(c[0]/255,c[1]/255,c[2]/255).convertSRGBToLinear();};
    var disc=new THREE.Mesh(new THREE.CircleBufferGeometry(30,64),new THREE.MeshBasicMaterial({color:lin(DY.disc),fog:true,depthWrite:false,transparent:true}));disc.rotation.x=-Math.PI/2;disc.position.set(cx,-0.002,cz);disc.renderOrder=-1;disc.name='horizon-ground';grp.add(disc);
    var sg=new THREE.SphereBufferGeometry(60,32,64),sp=sg.attributes.position,sc4=new Float32Array(sp.count*4),hz=new THREE.Color(DY.hz[0]/255,DY.hz[1]/255,DY.hz[2]/255),hi=lin(DY.hi),tc4=new THREE.Color();   // batch F: the haze as shown (#C5D5CD), as the cash stage's fog
    for(var vi=0;vi<sp.count;vi++){var yy=sp.getY(vi)/60,k=Math.max(0,Math.min(1,yy/0.28));tc4.copy(yy>=-1e-3?hi:hz);sc4[vi*4]=tc4.r;sc4[vi*4+1]=tc4.g;sc4[vi*4+2]=tc4.b;sc4[vi*4+3]=yy<-1e-3?0.5:0.9*(1-k);}   // batch F: the haze below the horizon lighter, so the line reads without a heavy band
    sg.setAttribute('color',new THREE.BufferAttribute(sc4,4));
    var dome=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({side:THREE.BackSide,vertexColors:true,transparent:true,fog:false,depthWrite:false}));dome.position.set(cx,0,cz);dome.renderOrder=-2;dome.name='horizon-sky';grp.add(dome);
    grp.userData.fog=new THREE.Fog(hz.clone(),DY.fog[0],DY.fog[1]);}
  grp.userData.day=!!DY;
  grp.userData.ping=ping;grp.userData.foot=foot;
  return grp;
}
I3DView.prototype._rest=function(host,w,h,bb,opts){
  var self=this,r=this.r,sc=this.sc,cv=r.domElement;
  var cam=this.cam=new THREE.PerspectiveCamera(35,w/h,0.02,100);
  /* on a narrow stage the control column (40 px) sits over the model's right edge: slide the picture left so nothing runs under it */
  this._vo=function(){if(cam.view)cam.clearViewOffset();};   // v0.96: the camera pill sits bottom centre (House Builder), so the picture is no longer slid left
  var ty=Math.max(0.3,(bb.max.y)/2);this.home={p:new THREE.Vector3(2.6,1.7+ty*0.4,3.4),t:new THREE.Vector3(0,ty,0)};
  cam.position.copy(this.home.p);cam.lookAt(this.home.t);
  this._bb=bb;this._host=host;
  if(opts.still){if(opts.day){var de=this.env=i3dEnv(host,bb);de.userData.ping.visible=false;sc.add(de);sc.fog=de.userData.fog||null;}r.render(sc,cam);return;}   // the Daylight still stands on the live view's golden hour ground, without the ping
  var env=this.env=i3dEnv(host,bb);sc.add(env);sc.fog=env.userData.fog||null;this._ping=env.userData.ping;this._foot=env.userData.foot;env.userData.tick(performance.now());
  var ctl=this.ctl=new THREE.OrbitControls(cam,cv);if(!I3D_UP)I3D_UP=new THREE.Vector3(0,1,0);
  ctl.target.copy(this.home.t);ctl.enableDamping=true;ctl.dampingFactor=0.09;ctl.rotateSpeed=0.8;ctl.minDistance=1.2;ctl.maxDistance=12;ctl.maxPolarAngle=Math.PI/2-0.03;ctl.screenSpacePanning=true;
  ctl.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
  /* v0.96 (owner, 29 Nov 2026: "the viewport should automatically be orbiting around the item in slow motion"): one turn in I3D_TURN ms,
     measured by the clock rather than counted in frames, so a slow phone turns at the same pace. Reduced motion: no orbit until asked. */
  ctl.autoRotate=opts.orbit===true||(!i3dReduced()&&opts.auto!==false);ctl.autoRotateSpeed=0;
  ctl.addEventListener('start',function(){ctl.autoRotate=false;self.onAuto&&self.onAuto(false);self.kick();});
  ctl.addEventListener('change',function(){self.kick();});
  ctl.update();
  // draws only while something moves (drag, pinch, auto-rotate, a kick), never off screen or in a background tab
  /* F2 (R18 "it should run smooth"): the stage size comes from the ResizeObserver below; reading clientWidth here forced a style and layout
     pass every frame (about 5 ms a frame on a phone, with decorative animations behind the viewer). Without ResizeObserver it reads as before. */
  this._rw=w;this._rh=h;this._w=w;this._h=h;
  var loop=function(){self.raf=0;if(self.dead||self._lost||(self._sh&&self._sh.lost)||self._off||document.hidden){self._lastT=0;self._tT=0;return;}var W=self.ro?self._rw:host.clientWidth,H=self.ro?self._rh:host.clientHeight;if(W&&H&&(W!==self._w||H!==self._h)){self._w=W;self._h=H;r.setDrawingBufferSize(W,H,self._lite?1:viGlDpr(host));cam.aspect=W/H;self._vo(W,H);cam.updateProjectionMatrix();}
    /* the auto orbit turns the camera here, by the clock (OrbitControls' own auto rotate counts frames and, with damping, keeps drifting
       after a pause); ctl.autoRotate stays the on/off state, at speed 0 */
    var t=performance.now(),dt=self._tT?Math.min(500,t-self._tT):1000/60;self._tT=t;
    if(ctl.autoRotate){var off=cam.position.clone().sub(ctl.target);off.applyAxisAngle(I3D_UP,-2*Math.PI*dt/I3D_TURN);cam.position.copy(ctl.target).add(off);}
    var moving=ctl.update();var pinging=self.env&&self.env.userData.tick(t);r.render(sc,cam);self._frames=(self._frames||0)+1;
    if(window.VIPERF&&VIPERF.stageFrame)VIPERF.stageFrame(host.id==='i3d-stage'?'Item 3D viewer':'Item 3D tile',r.info.render.calls,r.info.render.triangles);   // v0.9.2: ?perf=1 samples the item viewer's frames too
    if(moving&&self._lastT&&!self._lite){var dt=t-self._lastT;if(dt>2&&dt<500){self._ema=self._ema==null?dt:self._ema*0.9+dt*0.1;self._nf=(self._nf||0)+1;if(self._nf>40&&self._ema>70)self.goLite();}}
    self._lastT=moving?t:0;
    /* R18 (owner, 4 Nov: closing took 5 s): ctl.update() fires 'change', which kicks a frame, so only queue one if none is queued yet.
       Queuing both doubled the draws every frame (2, 4, 8 ...) until the page froze and a tap on X waited behind them. */
    if(!(moving||ctl.autoRotate||pinging||Date.now()<self._until))self._tT=0;
    else if(!self.raf)self.raf=requestAnimationFrame(loop);};   // the ping keeps the stage alive, as on the House Builder (it sleeps off screen and in a hidden tab)
  this._loop=loop;this._off=false;
  if(window.ResizeObserver){this.ro=new ResizeObserver(function(es){var cr=es[es.length-1].contentRect;self._rw=Math.round(cr.width);self._rh=Math.round(cr.height);self.kick();});this.ro.observe(host);}
  if(window.IntersectionObserver){this.io=new IntersectionObserver(function(es){var vis=es[es.length-1].isIntersecting;if(vis===!self._off)return;self._off=!vis;if(vis)self.kick(200);},{threshold:.01});this.io.observe(host);}
  this._onVis=function(){if(!document.hidden)self.kick(200);};document.addEventListener('visibilitychange',this._onVis);
  this.kick(600);
};
I3DView.prototype.kick=function(ms){this._until=Math.max(this._until||0,Date.now()+(ms||400));if(!this.raf&&!this.dead&&this._loop)this.raf=requestAnimationFrame(this._loop);};
I3DView.prototype.goLite=function(){if(this._lite)return;this._lite=true;if(this._sh)this._sh.lite=true;   // the shared stage stays lite for the rest of the visit: this phone cannot keep up
  this.r.shadowMap.enabled=false;this.sc.traverse(function(o){if(o.isDirectionalLight)o.castShadow=false;var m=o.material;if(!m)return;(Array.isArray(m)?m:[m]).forEach(function(x){x.needsUpdate=true;});});this.r.setPixelRatio(1);this._w=0;this.kick(300);};
I3DView.prototype.zoom=function(f){var c=this.cam,t=this.ctl.target,v=c.position.clone().sub(t),d=Math.min(this.ctl.maxDistance,Math.max(this.ctl.minDistance,v.length()*f));c.position.copy(t).add(v.setLength(d));this.kick();};
I3DView.prototype.reset=function(){var c=this.ctl,d=c.enableDamping;c.enableDamping=false;c.update();c.enableDamping=d;   // spend any drag momentum first (one update a frame now, R18), so the camera stays home
  this.cam.position.copy(this.home.p);c.target.copy(this.home.t);c.update();this.kick();};
I3DView.prototype.dispose=function(){
  this.dead=true;cancelAnimationFrame(this.raf);this.raf=0;try{this.ctl&&this.ctl.dispose();}catch(e){}
  if(this.env){var env=this.env;this.env=null;this.sc.remove(env);env.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
  try{this.ro&&this.ro.disconnect();this.io&&this.io.disconnect();this._onVis&&document.removeEventListener('visibilitychange',this._onVis);}catch(e){}
  var S=this._sh;
  if(S){   // the shared stage stays for the next open: take the model off it and the canvas off the page; the model is freed unless it is kept for a reopen
    if(this.obj){S.sc.remove(this.obj);if(!i3dCached(this.obj))i3dFree(this.obj);}
    if(S.view===this)S.view=null;var c0=S.r.domElement;c0.parentNode&&c0.parentNode.removeChild(c0);return;}
  if(this.obj&&i3dCached(this.obj))this.sc.remove(this.obj);
  this.sc.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){m&&m.dispose&&m.dispose();});});
  try{this._gtex&&this._gtex.dispose();this.r.dispose();this.r.forceContextLoss();}catch(e){}var cv=this.r.domElement;cv.parentNode&&cv.parentNode.removeChild(cv);
};
/* v0.9.2: the last two models read are kept, already parsed, so the tile's live view hands its model to the full viewer and a
   reopen reads nothing from the device again. A new file or a removed model drops the kept copy (i3dPut, i3dDel). */
var _i3dKeep=[],_i3dVer={};   // _i3dVer: bumped when an item's file changes or goes, so a read that started before it is not kept
function i3dCacheGet(kind,id){var k=i3dKey(kind,id);for(var i=0;i<_i3dKeep.length;i++)if(_i3dKeep[i].k===k)return _i3dKeep[i].obj;return null;}
function i3dCachePut(kind,id,obj,ver){var k=i3dKey(kind,id);if(ver!=null&&ver!==(_i3dVer[k]||0))return false;i3dCacheDrop(k);_i3dKeep.unshift({k:k,obj:obj});
  while(_i3dKeep.length>2){var old=_i3dKeep.pop();if(!old.obj.parent)i3dFree(old.obj);}return true;}
function i3dVer(kind,id){return _i3dVer[i3dKey(kind,id)]||0;}
function i3dCacheDrop(k,changed){if(changed)_i3dVer[k]=(_i3dVer[k]||0)+1;for(var i=_i3dKeep.length-1;i>=0;i--)if(_i3dKeep[i].k===k){var o=_i3dKeep.splice(i,1)[0].obj;if(!o.parent)i3dFree(o);}}
function i3dCached(obj){return _i3dKeep.some(function(x){return x.obj===obj;});}
function i3dFree(obj){obj.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){if(!m)return;
  ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','alphaMap','bumpMap'].forEach(function(t){m[t]&&m[t].dispose&&m[t].dispose();});m.dispose&&m.dispose();});});}
// small still picture for the tile (one short-lived renderer, so tiles never hold WebGL contexts)
function i3dThumb(obj){
  var d=document.createElement('div');d.style.cssText='position:fixed;left:-9999px;top:0;width:360px;height:360px';document.body.appendChild(d);
  try{var v=new I3DView(d,obj,{still:true});var url=v.r.domElement.toDataURL('image/jpeg',0.78);v.sc.remove(obj);v.dispose();return url;}finally{d.remove();}
}
/* v0.96 Daylight pass (owner, 30 Nov 2026: "all of the assets and liabilities viewports, they need to be daylight, even the preview"): in
   Daylight a tile's still picture is drawn again on this device in the golden hour light: the model on the live view's Daylight ground, over a
   transparent background, so the tile's Daylight sky (shell/daylight.css, img.i3d-day) shows through. It is kept in memory for this visit only and
   never saved: the item keeps its saved picture, which Night shows as before. A model this device cannot read keeps its saved picture. */
function i3dDayThumb(obj){
  var d=document.createElement('div');d.style.cssText='position:fixed;left:-9999px;top:0;width:360px;height:360px';document.body.appendChild(d);
  try{var v=new I3DView(d,obj,{still:true,day:true}),c=v.r.domElement,url=c.toDataURL('image/webp',0.86);if(url.indexOf('data:image/webp')!==0)url=c.toDataURL('image/png');v.sc.remove(obj);v.dispose();return url;}finally{d.remove();}
}
var _i3dDay={pics:{},run:false,tried:{}};
function i3dDayKey(kind,it){var m=it.model||{};return kind+':'+it.id+':'+(m.at||'')+':'+(m.cloud&&m.cloud.h||m.f||m.id||'');}
function i3dThumbOf(im){var m=(im.getAttribute('onclick')||'').match(/i3dTap\('(wi|li)',(\d+)/);return m?{kind:m[1],id:+m[2]}:null;}
function i3dDayPaint(){
  var day=!!i3dDayEnv(),need=[];
  [].forEach.call(document.querySelectorAll('img.i3d-thumb'),function(im){var k=i3dThumbOf(im),it=k&&i3dItem(k.kind,k.id);if(!it||!it.model||!it.model.thumb)return;
    var key=i3dDayKey(k.kind,it),pic=day&&_i3dDay.pics[key];
    if(pic){if(im.getAttribute('src')!==pic)im.src=pic;im.classList.add('i3d-day');}
    else{if(im.classList.contains('i3d-day')){im.src=it.model.thumb;im.classList.remove('i3d-day');}if(day&&!_i3dDay.tried[key])need.push([k.kind,it,key]);}});
  if(!need.length||_i3dDay.run||!window.THREE||!viGlOk())return;_i3dDay.run=true;
  (async function(){
    for(var i=0;i<need.length;i++){var kind=need[i][0],it=need[i][1],key=need[i][2];_i3dDay.tried[key]=1;if(!i3dDayEnv())break;
      try{var obj=await i3dObj(kind,it.id,it.model);if(obj&&!obj.parent)_i3dDay.pics[key]=i3dDayThumb(obj);}catch(e){}}
    _i3dDay.run=false;i3dDayPaint();
  })();
}
/* v0.96 round 2 (owner, 1 Dec 2026, item 57: "a bug switching between daylight mode and night mode for these smaller viewports ... where the night
   mode stays on"): an open view read the theme once, when it was built. A switch now rebuilds the ground of every open view (the tile's live view
   and the full viewer) for the new theme, and every tile picture is tried again in the new light. */
I3DView.prototype.reEnv=function(){if(this.dead||!this.env||!this._bb)return;var sc=this.sc,old=this.env;sc.remove(old);old.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
  var env=this.env=i3dEnv(this._host,this._bb);if(this.ctl==null&&env.userData.ping)env.userData.ping.visible=false;sc.add(env);sc.fog=env.userData.fog||null;this._ping=env.userData.ping;this._foot=env.userData.foot;this.kick&&this.kick(300);};
document.addEventListener('vi-theme',function(){
  try{[window._i3dLive&&_i3dLive.view,window._i3dView].forEach(function(v){if(v&&v.reEnv)v.reEnv();});}catch(e){}
  _i3dDay.tried={};try{i3dDayPaint();}catch(e){}});
// save a model (ArrayBuffer) on an item
async function i3dSave(kind,id,buf,meta){
  var it=i3dItem(kind,id);if(!it)return;
  var tick=function(){return new Promise(function(r){requestAnimationFrame(function(){setTimeout(r,0)})})};
  i3dMsg('Reading the model…');await tick();
  var fmt=(meta&&meta.fmt)||'glb';
  var obj=await i3dParse(buf.slice(0),fmt,kind);
  i3dMsg('Saving it on this device…');await tick();
  var h='';if(meta&&meta.src==='file'){try{h=await i3dSha(buf);}catch(e){}}   // model sync: the file's own fingerprint, kept with it
  await i3dPut(kind,id,buf,fmt,h);
  i3dStyle(obj);await tick();
  var old=it.model;
  it.model=Object.assign({},meta,{fmt:fmt,thumb:i3dThumb(obj),tv:3,at:Date.now()});
  saveAL();renderAlTab();_i3dReady={kind:kind,id:id,obj:obj};
  i3dCloudDrop(old);   // the replaced file's copy in the account goes (queued before the new upload, so the same file uploaded again is not lost)
  if(it.model.src==='file'&&!(it.model.cloud&&it.model.cloud.big))i3dCloudQueue(kind,id);
  return it.model;
}
var _i3dView=null,_i3dBusy=false,_i3dReady=null;   // _i3dReady: the model just saved, already read, so the viewer does not read it twice
function i3dClose(){_i3dOpenKey='';var o=document.getElementById('i3d-modal');if(o)o.remove();document.body.classList.remove('i3d-open');if(_i3dView){_i3dView.dispose();_i3dView=null;}}
function i3dMsg(t,bad){var e=document.getElementById('i3d-msg');if(e){e.textContent=t||'';e.className='i3d-msg'+(bad?' bad':'');}}
function i3dShell(title,sub){
  i3dClose();
  var o=document.createElement('div');o.id='i3d-modal';o.className='inv-modal';o.setAttribute('tabindex','-1');o.setAttribute('role','dialog');o.setAttribute('aria-label',title);
  o.addEventListener('keydown',function(e){if(e.key==='Escape')i3dClose();});
  o.addEventListener('click',function(e){if(e.target===o)i3dClose();});
  o.innerHTML='<div class="inv-card"><div class="inv-hd"><div><div class="inv-t">'+cfEsc(title)+'</div><div class="inv-s">'+sub+'</div></div>'
    +'<button class="inv-x" onclick="i3dClose()" title="Close"><svg class="vi-ic g" role="img" aria-label="Close"><use href="#vi-close"/></svg></button></div><div id="i3d-body"></div><div id="i3d-msg" class="i3d-msg" role="status" aria-live="polite"></div></div>';
  document.body.appendChild(o);document.body.classList.add('i3d-open');o.focus();return document.getElementById('i3d-body');
}
// open the viewer for an item that has a model
/* v0.96: one way to get an item's model, for the tile and the full viewer: the copy already read, else this device's file, else (a library
   model) our own copy of it, kept on this device as before. Resolves null when the item's own file is on another device: 3D files stay on
   the device they were added on, and the cloud copy and a new web address carry only the item's preview picture. */
async function i3dObj(kind,id,m,live){
  var obj=i3dCacheGet(kind,id);if(obj&&obj.parent)obj=null;if(obj)return obj;   // read already (the tile's live view, or the last open); one in use elsewhere is read again
  var ver=i3dVer(kind,id),rec=await i3dGetRec(kind,id),buf=rec&&rec.buf,fmt=(rec&&rec.fmt)||m.fmt||'glb';
  if(live&&live())return null;
  if(!buf&&(m.src==='lib'||m.src==='pp')){var lf=await i3dFileOf(m);if(lf){buf=await i3dFetchLib(lf);await i3dPut(kind,id,buf,'glb');ver=i3dVer(kind,id);fmt='glb';}}
  /* model sync: the user's own file, from their account, when this device does not have it, or has the one it replaced on another device
     (the item's fingerprint says which file it is now). A download that fails leaves what is here as it is. */
  if(m.src==='file'&&m.cloud&&m.cloud.p&&m.cloud.h&&(!buf||(await i3dRecSha(kind,id,rec))!==m.cloud.h)){var got=await i3dCloudFetch(kind,id,m);if(got){buf=got.buf;fmt=got.fmt;ver=i3dVer(kind,id);}}
  if(!buf)return null;
  obj=await i3dParse(buf.slice(0),fmt,kind);i3dCachePut(kind,id,obj,ver);return obj;
}
/* a stand-in from our library for an item whose own 3D file is on another device: the best match for its name, else a car for a liability
   that names a make or a vehicle. It is only shown, never saved on the item or on the device. */
var I3D_VEHICLE=/\b(car|cars|van|vans|motorbike|motorcycle|scooter|honda|civic|toyota|ford|vauxhall|volkswagen|vw|bmw|audi|mercedes|benz|nissan|kia|hyundai|peugeot|renault|citroen|skoda|seat|fiat|mini|mazda|volvo|tesla|jaguar|land rover|range rover|lexus|suzuki|dacia|mg|porsche|cupra|polestar|subaru|mitsubishi|jeep|alfa)\b/i;
async function i3dStandin(kind,it){
  var cat;try{cat=await i3dCatalog();}catch(e){return null;}
  var toks=i3dNorm(it.name).split(' ').filter(function(w){return w.length>2&&!/^(the|and|for|new|used|type|my|our|old)$/.test(w);}),best=null,bs=0;
  cat.forEach(function(m){var h=i3dHay(m),hay=h.item+' '+h.title+' ',n=0;toks.forEach(function(t){if(hay.indexOf(' '+t+' ')>-1)n++;});if(n>bs){bs=n;best=m;}});   // whole words of its name in the model's item or title
  if(best)return {m:best,label:best.item||best.title};
  if(kind==='li'&&I3D_VEHICLE.test(it.name||'')){var car=cat.find(function(m){return m.set==='cars'&&/^car$/i.test(m.title||'');})||cat.find(function(m){return m.set==='cars';});if(car)return {m:car,label:'a car'};}
  return null;
}
var I3D_ELSEWHERE='Your 3D file is on the device you added it on. Open Vault-It there, or choose a model here.';
/* why this device cannot show the item's own file (model sync): the note in the stage says so plainly */
function i3dWhyNote(kind,id,m){
  var c=m&&m.cloud,why=_i3dWhy[kind+':'+id]||'';
  if(c&&c.big)return 'This model is over 25 MB, so it stays on the device you added it on. Open Vault-It there, or choose a model here.';
  if(!(c&&c.p))return I3D_ELSEWHERE+(m&&m.src==='file'?' Signed in there, it is copied to your account so it opens here too.':'');
  if(why==='out')return 'Your 3D file is saved with your account. Sign in to see it here, or open Vault-It on the device you added it on.';
  if(why==='gone')return 'Your 3D file is no longer in your account. It may still be on the device you added it on.';
  if(why==='bad')return 'The copy in your account did not match your file, so it was not used. Open Vault-It on the device you added it on.';
  if(why==='off'||why==='fail')return 'Could not fetch your 3D file from your account'+(why==='off'?' (you are offline)':'')+'. Try again later, or open Vault-It on the device you added it on.';
  return I3D_ELSEWHERE;
}
function i3dCap(t){var st=document.getElementById('i3d-stage');if(!st)return;var c=st.querySelector('.i3d-cap');if(!t){if(c)c.remove();return;}
  if(!c){c=document.createElement('div');c.className='i3d-cap';c.setAttribute('role','status');st.appendChild(c);}c.textContent=t;}
function i3dAutoUi(on){var b=document.getElementById('i3d-auto');if(!b)return;b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('orbit-active',!!on);
  b.title=on?'Pause the orbit':(i3dReduced()?'Turn the model (reduced motion: it does not turn by itself)':'Turn the model');b.setAttribute('aria-label',b.title);}
// open the viewer for an item that has a model
async function i3dOpen(kind,id){
  i3dLiveStop();
  var it=i3dItem(kind,id);if(!it||!it.model)return i3dPick(kind,id);
  var m=it.model,val=kind==='li'?(typeof depreciatedValue==='function'?depreciatedValue(it):it.value):it.value;
  var body=i3dShell(it.name,'£'+Math.round(val||0).toLocaleString('en-GB')+' · 3D model'+(m.src==='lib'||m.src==='pp'?' from the Vault-It library':' (your file)'));_i3dOpenKey=kind+':'+id;
  /* v0.96: the House Builder's camera pill (zoom out, zoom in, orbit, reset; the hb-brand .hud-bar and .hud-btn rules) bottom centre */
  body.innerHTML='<div class="inv-stage i3d-stage" id="i3d-stage"><div class="inv-empty" id="i3d-wait">Loading the model…</div>'
    +'<div class="hud-bar i3d-hud" role="toolbar" aria-label="Camera"><button class="hud-btn" onclick="_i3dView&&_i3dView.zoom(1.25)" title="Zoom out" aria-label="Zoom out"><svg class="vi-ic sm" aria-hidden="true"><use href="#vi-zoom-out"/></svg></button><button class="hud-btn" onclick="_i3dView&&_i3dView.zoom(0.8)" title="Zoom in" aria-label="Zoom in"><svg class="vi-ic sm" aria-hidden="true"><use href="#vi-zoom-in"/></svg></button><button class="hud-btn hud-toggle" id="i3d-auto" aria-pressed="false" onclick="i3dAuto()" title="Turn the model" aria-label="Turn the model"><svg class="vi-ic sm" aria-hidden="true"><use href="#vi-orbit"/></svg></button><button class="hud-btn" onclick="_i3dView&&_i3dView.reset()" title="Reset view" aria-label="Reset view"><svg class="vi-ic sm" aria-hidden="true"><use href="#vi-reset"/></svg></button></div></div>'
    +'<div class="inv-hint">Drag to rotate · pinch or scroll to zoom · two fingers or right-drag to move.'+i3dHintHtml(m)+'</div>'
    +'<div class="i3d-row"><button class="dep-btn" onclick="i3dPick(\''+kind+'\','+id+')">Change model</button><button class="dep-btn" onclick="i3dRemove(\''+kind+'\','+id+')">Remove model</button>'+(kind==='wi'&&(it.photos||0)>=1?'<button class="dep-btn" onclick="i3dClose();invOpenViewer('+id+')">Photos</button>':'')+'</div>';
  var show=function(obj,opts){var st=document.getElementById('i3d-stage');if(!st)return false;var w=document.getElementById('i3d-wait');w&&w.remove();
    _i3dView=new I3DView(st,obj,opts);_i3dView.onAuto=i3dAutoUi;i3dAutoUi(_i3dView.ctl.autoRotate);return true;};
  try{
    var obj=null,pre=_i3dReady;_i3dReady=null;
    if(pre&&pre.kind===kind&&pre.id===id)obj=pre.obj;
    if(obj)i3dCachePut(kind,id,obj,i3dVer(kind,id));
    else{if(m.src==='lib'||m.src==='pp')i3dMsg('Loading the model from the library…');obj=await i3dObj(kind,id,m);i3dMsg('');}
    if(!document.getElementById('i3d-stage'))return;
    if(obj){show(obj,{label:'3D model of '+it.name});if(m.cloud&&m.cloud.big)i3dCap(I3D_BIG_NOTE);i3dSyncUi(kind,id);return;}
    /* the item's own file is on another device (owner, 29 Nov 2026: the expanded viewport was blank). Never an empty stage: the item's photo,
       else a library stand-in for its kind, else the saved picture of the model, each with a note inside the stage saying where the file is */
    var st=document.getElementById('i3d-stage'),pic=function(src,alt,why){var w=document.getElementById('i3d-wait');w&&w.remove();var bar=st.querySelector('.hud-bar');if(bar)bar.hidden=true;
      var im=document.createElement('img');im.className='inv-prev';im.src=src;im.alt=alt;st.insertBefore(im,st.firstChild);i3dCap(why+' '+i3dWhyNote(kind,id,m));};
    if(it.image)return pic(it.image,it.name,'This is the item\'s photo.');
    var sd=await i3dStandin(kind,it),sm=sd&&sd.m,sobj=null;
    if(sm){try{i3dMsg('Loading a stand-in from the library…');sobj=await i3dParse(await i3dFetchLib(sm.file),'glb',kind);i3dMsg('');}catch(e){sobj=null;i3dMsg('');}}
    if(!document.getElementById('i3d-stage'))return;
    if(sobj&&show(sobj,{label:'Stand-in 3D model for '+it.name})){_i3dView.standin=true;i3dCap('Stand-in from the Vault-It library: '+sd.label+'. '+i3dWhyNote(kind,id,m));return;}
    if(m.thumb)return pic(m.thumb,'Saved picture of the 3D model of '+it.name,'This is the saved picture of your model.');
    var w0=document.getElementById('i3d-wait');w0&&w0.remove();var b0=st.querySelector('.hud-bar');if(b0)b0.hidden=true;i3dCap(i3dWhyNote(kind,id,m));
  }catch(e){var w2=document.getElementById('i3d-wait');if(w2)w2.remove();i3dMsg(e.message||String(e),true);
    var st2=document.getElementById('i3d-stage');if(st2&&m.thumb&&!st2.querySelector('canvas,img')){var im2=document.createElement('img');im2.className='inv-prev';im2.src=m.thumb;im2.alt='Saved picture of the 3D model of '+it.name;st2.insertBefore(im2,st2.firstChild);var b2=st2.querySelector('.hud-bar');if(b2)b2.hidden=true;}}   // never an empty stage
}
function i3dAuto(){if(!_i3dView)return;var c=_i3dView.ctl;c.autoRotate=!c.autoRotate;_i3dView._tT=0;_i3dView.onAuto&&_i3dView.onAuto(c.autoRotate);_i3dView.kick();}
// choose or replace a model
function i3dPick(kind,id){
  var it=i3dItem(kind,id);if(!it)return;
  var body=i3dShell('3D model for '+it.name,kind==='li'?'Liability':'Wealth inventory');
  _i3dQ={set:'all',kind:kind,id:id};
  var K="'"+kind+"',"+id;
  body.innerHTML='<div class="i3d-opts">'
    +'<input type="search" id="i3d-q" class="i3d-q" placeholder="Search our models: guitar, Ford, watch…" aria-label="Search the 3D model library" autocomplete="off" enterkeyhint="search" oninput="i3dFilter()">'
    +'<div class="i3d-sets" role="group" aria-label="Filter by set">'+I3D_SETS.map(function(s){return '<button type="button" class="i3d-chip" data-set="'+s[0]+'" aria-pressed="'+(s[0]==='all'?'true':'false')+'" onclick="i3dSetFilter(\''+s[0]+'\')">'+s[1]+'</button>';}).join('')+'</div>'
    +'<div class="i3d-count" id="i3d-count" role="status" aria-live="polite"></div>'
    +'<div class="i3d-lib" id="i3d-lib"><div class="inv-hint">Loading the library…</div></div>'
    +'<div class="inv-hint">Free models, bundled with Vault-It. Some are a close match, not the exact make and model, and say so. <button type="button" class="i3d-link" data-credits onclick="i3dCredits('+K+')">3D model credits</button></div>'
    +'<label class="i3d-up dep-btn">Upload a 3D file (.glb, .gltf, .stl, .obj, .fbx, .3mf)<input type="file" accept="'+I3D_ACCEPT+'" style="display:none" onchange="i3dUpload(\''+kind+'\','+id+',this)"></label>'
    +'<div class="inv-hint">'+(i3dCloudCopy()?'Signed in, a file up to 25 MB is also saved privately with your account, so it opens on every device you sign in on. A bigger file stays on this device.':'The file stays on this device; only a small preview picture is saved with the item.')+' Photos still work as before.</div>'
    +(it.model?'<div class="i3d-row"><button class="dep-btn" onclick="i3dOpen(\''+kind+'\','+id+')">View current model</button><button class="dep-btn" onclick="i3dRemove(\''+kind+'\','+id+')">Remove model</button></div>':'')
    +'</div>';
  i3dCatalog().then(function(){i3dFilter();},function(e){var g=document.getElementById('i3d-lib');if(g)g.innerHTML='<div class="i3d-msg bad">'+cfEsc(e.message)+'</div>';});
}
function i3dSetFilter(set){_i3dQ.set=set;[].forEach.call(document.querySelectorAll('#i3d-modal .i3d-chip'),function(b){b.setAttribute('aria-pressed',b.dataset.set===set?'true':'false');});i3dFilter();}
function i3dFilter(){
  var g=document.getElementById('i3d-lib');if(!g||!_i3dCat)return;
  var qe=document.getElementById('i3d-q'),q=qe?qe.value:'',it=i3dItem(_i3dQ.kind,_i3dQ.id);
  var list=i3dResults(_i3dCat,q,_i3dQ.set,it&&it.name),K="'"+_i3dQ.kind+"',"+_i3dQ.id;
  var c=document.getElementById('i3d-count');
  if(c)c.textContent=list.length?list.length+(list.length===1?' model':' models')+(q.trim()?'':' (best matches for this item first)'):'No models match "'+q.trim()+'". Try another word, or upload your own file.';
  g.innerHTML=list.map(function(m){
    var set=(I3D_SETS.find(function(s){return s[0]===m.set;})||[0,m.set])[1];
    return '<button type="button" class="i3d-li" data-cid="'+cfEsc(m.uid)+'" onclick="i3dPickLib('+K+',\''+cfEsc(m.uid)+'\')">'
      +'<img src="'+I3D_BASE+cfEsc(m.thumb)+'" alt="" loading="lazy" decoding="async" onerror="this.style.visibility=\'hidden\'">'
      +'<span>'+cfEsc(m.title)+'</span>'
      +'<small>'+cfEsc(set)+' · '+(/CC-BY/i.test(m.licence||'')?'CC-BY':'CC0')+'</small>'
      +(m.standin?'<small class="i3d-close">Close match for '+cfEsc(m.standinFor||m.item)+'</small>':(m.item&&i3dNorm(m.item)!==i3dNorm(m.title)?'<small>'+cfEsc(m.item)+'</small>':''))
      +'</button>';}).join('');
}
/* the credits page: models/CREDITS.md shown as it is, in a panel */
function i3dMd(t){
  var link=function(x){return cfEsc(x).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s<]+[^\s<.,;)])/g,function(a,l,u,b){var h=u||b;return '<a href="'+h+'" target="_blank" rel="noopener noreferrer">'+(l||h)+'</a>';});};
  var out='',ul=false;
  String(t).split('\n').forEach(function(ln){
    var m=/^\s*[-*]\s+(.*)$/.exec(ln);
    if(m){if(!ul){out+='<ul>';ul=true;}out+='<li>'+link(m[1])+'</li>';return;}
    if(ul){out+='</ul>';ul=false;}
    if(/^#/.test(ln)||!ln.trim())return;
    out+='<p>'+link(ln)+'</p>';
  });
  return out+(ul?'</ul>':'');
}
function i3dCredits(kind,id){
  var body=i3dShell('3D model credits','The models in the Vault-It library');
  body.innerHTML='<div class="i3d-credits" id="i3d-credits"><div class="inv-hint">Loading…</div></div>'
    +'<div class="i3d-row"><button class="dep-btn" onclick="i3dPick(\''+kind+'\','+id+')">Back to the models</button></div>';
  fetch(I3D_BASE+'CREDITS.md',{credentials:'omit'}).then(function(r){if(!r.ok)throw 0;return r.text();})
    .then(function(t){var e=document.getElementById('i3d-credits');if(e)e.innerHTML=i3dMd(t);},function(){var e=document.getElementById('i3d-credits');if(e)e.innerHTML='<div class="i3d-msg bad">Could not load the credits. Try again later.</div>';});
}
function i3dUpload(kind,id,input){
  var f=input.files&&input.files[0];if(!f)return;
  var ext=i3dExt(f.name);input.value='';
  if(!I3D_EXT[ext]){i3dMsg('That file type is not supported. Use .glb, .gltf, .stl, .obj, .fbx or .3mf.',true);return;}
  if(f.size>I3D_DEVICE_MAX){i3dMsg('That file is over 100 MB, too big to open here. Try a smaller file.',true);return;}
  var big=f.size>I3D_CLOUD_MAX;   // over 25 MB: kept on this device only, and the item says so on every device (owner, 29 Nov 2026)
  i3dMsg('Reading '+f.name+'…');
  f.arrayBuffer().then(function(buf){var meta={src:'file',fmt:ext,t:f.name.replace(/\.[a-z0-9]+$/i,'')};if(big)meta.cloud={big:1,n:f.size};return i3dSave(kind,id,buf,meta);})
    .then(function(){i3dOpen(kind,id);},function(e){i3dMsg(e.message||String(e),true);});
}
function i3dPickLib(kind,id,cid){
  if(_i3dBusy)return;var m=(_i3dCat||[]).find(function(x){return x.uid===cid;});if(!m)return;
  _i3dBusy=true;i3dMsg('Loading "'+m.title+'"…');
  i3dFetchLib(m.file).then(function(buf){return i3dSave(kind,id,buf,i3dMeta(m));})
    .then(function(){_i3dBusy=false;i3dOpen(kind,id);},function(e){_i3dBusy=false;i3dMsg(e.message||String(e),true);});
}
function i3dRemove(kind,id){var it=i3dItem(kind,id);if(!it)return;var m=it.model;delete it.model;i3dDel(kind,id);i3dCloudDrop(m);i3dClose();saveAL();renderAlTab();}
// tile markup shared by both lists
/* the tile's badge: on a touch screen, until the first live view this session, it invites the tap (Pedro's round 2); then plain "3D" */
/* v0.96 (owner, 29 Nov 2026: "The tap to turn 3D rotation orbit button doesn't work"): the pill was a label the tap went through to the
   picture. It is now the tile's orbit button: a tap starts the 3D view turning in the tile, the next tap pauses it (aria-pressed follows),
   and when the item's own 3D file is on another device it opens the full viewer, which says so, instead of doing nothing. */
function i3dBadgeTxt(){return (window._i3dSeen||!window.matchMedia||!matchMedia('(pointer: coarse)').matches)?'3D':'3D · tap to turn';}
function i3dBadge(){return '<svg class="vi-ic sm" aria-hidden="true"><use href="#vi-orbit"/></svg><span class="i3d-bt">'+i3dBadgeTxt()+'</span>';}
function i3dTile(kind,it){
  var m=it.model;if(!m||!m.thumb)return '';
  return '<img class="i3d-thumb" src="'+m.thumb+'" alt="3D model of '+cfEsc(it.name)+'" onclick="i3dTap(\''+kind+'\','+it.id+',this)" onmouseenter="i3dLive(\''+kind+'\','+it.id+',this)">'
    +'<button type="button" class="inv-badge i3d-badge" aria-pressed="false" aria-label="Turn the 3D model of '+cfEsc(it.name)+'" title="'+cfEsc(i3dCredit(m)||m.t||'Turn the 3D model')+'" onclick="i3dBadgeTap(\''+kind+'\','+it.id+',this)">'+i3dBadge()+'</button>';
}
function i3dBadgeUi(rec,on){var b=rec&&rec.area&&rec.area.querySelector('.i3d-badge');if(b)b.setAttribute('aria-pressed',on?'true':'false');}
function i3dBadgeTap(kind,id,btn){
  var key=kind+':'+id,L=_i3dLive;
  if(L&&L.key===key&&L.view&&!L.view.dead){var c=L.view.ctl;c.autoRotate=!c.autoRotate;L.view._tT=0;i3dBadgeUi(L,c.autoRotate);L.view.kick();return;}
  var img=btn.parentNode&&btn.parentNode.querySelector('img.i3d-thumb');
  if(!img||!viGlOk())return i3dOpen(kind,id);
  i3dLive(kind,id,img,true,true);
}
/* desktop (owner, 31 Oct): an item's 3D model turns in its own tile. Hovering a model tile swaps the still picture for a live view
   (one tile at a time, so only one 3D canvas is ever open); click and drag orbits round the item, a click without a drag opens the
   full viewer. The wheel is left to the page. Touch screens keep the picture and open the viewer on a tap. */
var _i3dLive=null;
function i3dLiveStop(){var r=_i3dLive;_i3dLive=null;if(!r)return;try{r.view&&r.view.dispose()}catch(e){}if(r.host)r.host.remove();if(r.img)r.img.style.visibility='';i3dBadgeUi(r,false);}
/* phone (owner, 31 Oct): the first tap on a model tile turns it into the live view (drag to orbit); a tap without a drag opens the full viewer */
function i3dTap(kind,id,img){
  var live=_i3dLive&&_i3dLive.key===kind+':'+id&&_i3dLive.view;
  if(live||!viGlOk()||!window.matchMedia||!matchMedia('(pointer: coarse)').matches)return i3dOpen(kind,id);
  i3dLive(kind,id,img,true);
}
function i3dLive(kind,id,img,force,orbit){
  if(!window.matchMedia||!(force||matchMedia('(hover: hover) and (pointer: fine)').matches)||!viGlOk())return;
  var key=kind+':'+id;if(_i3dLive&&_i3dLive.key===key&&_i3dLive.area.isConnected)return;
  i3dLiveStop();var area=img.parentNode,rec={key:key,area:area,img:img};_i3dLive=rec;
  var it0=i3dItem(kind,id);if(!it0||!it0.model){_i3dLive=null;return;}
  i3dObj(kind,id,it0.model,function(){return _i3dLive!==rec;}).then(function(obj){
    /* nothing to turn here (the item's own file is on another device): a tap opens the full viewer, which shows a photo or a stand-in and
       says where the file is (v0.96); a hover leaves the picture as it is */
    if(!obj){if(_i3dLive===rec){_i3dLive=null;if(force)i3dOpen(kind,id);}return;}
    if(_i3dLive!==rec||!area.isConnected)return;
    var host=document.createElement('div');host.className='i3d-live';area.insertBefore(host,area.querySelector('.i3d-badge'));rec.host=host;   // under the orbit pill and the expand button
    var it=i3dItem(kind,id);rec.view=new I3DView(host,obj,{orbit:!!orbit,label:'3D model of '+(it?it.name:'the item')+'. Drag to turn it round, click to open it.'});
    rec.view.onAuto=function(on){i3dBadgeUi(rec,on);};i3dBadgeUi(rec,rec.view.ctl.autoRotate);
    /* v0.7 (owner, 2 Nov): the tile is a real viewport. One finger or the mouse orbits, two fingers pinch to zoom and drag to pan (the right
       mouse button pans), a double tap or double click puts the camera back, and a single tap or click opens the full viewer. Zoom is clamped
       (I3DView min and max distance) and the pan is held near the model, so it can never be lost. It draws only while something moves.
       The canvas takes touch only on the tile itself (touch-action none): a swipe that starts anywhere else still scrolls the page.
       The plain mouse wheel belongs to the page until the tile has been clicked or dragged; Ctrl or Cmd with the wheel (and a trackpad pinch) always zooms. */
    var V=rec.view,ctl=V.ctl,cv=V.r.domElement,d0=null,engaged=false,ptrs={},multi=false,tapAt=0,tapTimer=0;
    ctl.enableZoom=true;ctl.enablePan=true;cv.style.touchAction='none';cv.tabIndex=0;
    /* OrbitControls (r128) calls preventDefault on every touch, which would trap the page's scroll on the tile. One finger decides after 8 px:
       since v0.96 (owner, 30 Nov 2026) any direction turns the camera, up and down included (touch-action none); the page scrolls from outside the tile.
       Two fingers always belong to the camera (pinch, pan). */
    var tx0=null,tmode='';
    host.addEventListener('touchstart',function(e){if(e.touches.length===1){tx0=[e.touches[0].clientX,e.touches[0].clientY];tmode='';e.preventDefault=function(){}}else{tx0=null;tmode=''}},{capture:true,passive:true});
    host.addEventListener('touchmove',function(e){if(e.touches.length!==1||!tx0)return;
      if(!tmode){var dx=e.touches[0].clientX-tx0[0],dy=e.touches[0].clientY-tx0[1];if(Math.hypot(dx,dy)<8){e.stopImmediatePropagation();return}tmode='h'}   // v0.96 (owner, 30 Nov 2026): an up and down drag on the tile tilts the model too; the page scrolls from outside the tile
      if(tmode==='v'){e.stopImmediatePropagation();return}e.preventDefault=function(){}},{capture:true,passive:true});
    host.addEventListener('wheel',function(e){if(!engaged&&!e.ctrlKey&&!e.metaKey)ctl.enableZoom=false},{capture:true,passive:true});   // the page keeps this wheel turn
    host.addEventListener('wheel',function(){ctl.enableZoom=true},{passive:true});
    ctl.addEventListener('change',function(){var o=ctl.target.clone().sub(V.home.t);if(o.length()>2.5){o.setLength(2.5);var nt=V.home.t.clone().add(o);V.cam.position.add(nt.clone().sub(ctl.target));ctl.target.copy(nt)}});
    host.addEventListener('pointerdown',function(e){engaged=true;ptrs[e.pointerId]=1;if(Object.keys(ptrs).length>1)multi=true;d0=[e.clientX,e.clientY]});
    var up=function(e){delete ptrs[e.pointerId];var none=!Object.keys(ptrs).length,wasMulti=multi;if(none)multi=false;
      if(e.type!=='pointerup'||wasMulti||!d0||Math.hypot(e.clientX-d0[0],e.clientY-d0[1])>=6){if(none)d0=null;return}
      d0=null;var now=Date.now();
      if(tapAt&&now-tapAt<340){clearTimeout(tapTimer);tapAt=0;V.reset()}
      else{tapAt=now;tapTimer=setTimeout(function(){tapAt=0;if(_i3dLive===rec)i3dOpen(kind,id)},350)}};
    host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);   // on the tile's own box, not the canvas: the canvas is shared with the full viewer (v0.9.2)
    host.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')engaged=false});
    /* a hint chip says the tile can be turned (Pedro's review of v0.8 spec F): it fades on the first touch or after 4 s and does not come back this session. No button stack on a small tile; a tap opens the full viewer, a double tap resets */
    if(!window._i3dHintDone){var hint=document.createElement('div');hint.className='i3d-hint';
      hint.innerHTML='<svg class="vi-ic sm" aria-hidden="true"><use href="#vi-orbit"/></svg><span>Drag to turn</span>';host.appendChild(hint);
      var gone=function(){if(window._i3dHintDone)return;window._i3dHintDone=true;hint.classList.add('off');setTimeout(function(){hint.remove()},300)};
      setTimeout(gone,4000);host.addEventListener('pointerdown',gone,{once:true})}
    img.style.visibility='hidden';
    window._i3dSeen=true;[].forEach.call(document.querySelectorAll('.i3d-badge .i3d-bt'),function(b){b.textContent='3D'});
  }).catch(function(){if(_i3dLive===rec){_i3dLive=null;if(force)i3dOpen(kind,id);}});
}
/* pictures saved by an earlier build (tv below 3: the green tint, then the flat stage before v0.9.1 R17) are redrawn once, from the saved model, in the current look and at 360 px (owner, 31 Oct and 4 Nov) */
var _i3dRe={run:false,tried:{}};
function i3dRefreshThumbs(){
  if(_i3dRe.run||!viGlOk())return;
  var todo=[];[['wi',alState.otherAssets],['li',alState.liabilities]].forEach(function(g){(g[1]||[]).forEach(function(it){if(it.model&&it.model.thumb&&it.model.tv!==3&&!_i3dRe.tried[g[0]+it.id])todo.push([g[0],it])})});
  if(!todo.length)return;_i3dRe.run=true;
  (async function(){
    for(var i=0;i<todo.length;i++){var k=todo[i][0],it=todo[i][1];_i3dRe.tried[k+it.id]=1;
      try{var ver=i3dVer(k,it.id),rc=await i3dGetRec(k,it.id);if(!rc)continue;var obj=await i3dParse(rc.buf.slice(0),rc.fmt,k);i3dStyle(obj);
        it.model.thumb=i3dThumb(obj);it.model.tv=3;saveAL();i3dCachePut(k,it.id,obj,ver);   // v0.9.2: the model just read for the card's picture is kept, so opening that item reads nothing again
        [].forEach.call(document.querySelectorAll('img.i3d-thumb'),function(im){if((im.getAttribute('onclick')||'').indexOf("'"+k+"',"+it.id+",")>-1)im.src=it.model.thumb});
      }catch(e){}}
    _i3dRe.run=false;
  })();
}
/* v0.9.2: once Assets is open and an item has a 3D model, the shared viewer (renderer, stage, and the model shader in its plain and
   textured kinds) is made in an idle moment, so the first tap on a tile compiles little. Nothing is drawn on screen; it is drawn once
   into the hidden canvas. The materials are kept, so three.js keeps their compiled shaders. */
function i3dWarm(){
  if(_i3dSh&&_i3dSh.warm)return;if(!window.THREE||!THREE.OrbitControls||!viGlOk())return;
  var any=[].concat(alState.otherAssets||[],alState.liabilities||[]).some(function(it){return it.model&&it.model.thumb;});if(!any)return;
  var pg=document.getElementById('assets-page');if(!pg||!pg.offsetParent)return;
  var go=function(){if(_i3dSh&&_i3dSh.warm)return;try{var S=i3dShared();if(S.view)return;S.warm=1;
    var tx=new THREE.DataTexture(new Uint8Array([200,200,200,255]),1,1,THREE.RGBAFormat);tx.encoding=THREE.sRGBEncoding;tx.needsUpdate=true;
    var g=new THREE.BoxBufferGeometry(1,1,1),mk=[new THREE.MeshStandardMaterial({color:0x888888}),new THREE.MeshStandardMaterial({color:0xffffff,map:tx})];S.keep=mk;
    var grp=new THREE.Group();mk.forEach(function(m){var o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;grp.add(o);});S.sc.add(grp);
    var cam=new THREE.PerspectiveCamera(35,1,0.02,100);cam.position.set(2.6,2,3.4);cam.lookAt(0,0.5,0);
    S.r.setDrawingBufferSize(1,1,1);S.r.render(S.sc,cam);S.sc.remove(grp);g.dispose();}catch(e){}};
  if(window.requestIdleCallback)requestIdleCallback(go,{timeout:5000});else setTimeout(go,800);
}
(function(){var _rat=window.renderAlTab;if(typeof _rat==='function')window.renderAlTab=renderAlTab=function(){i3dLiveStop();var r=_rat.apply(this,arguments);try{setTimeout(i3dRefreshThumbs,400);setTimeout(i3dDayPaint,450);setTimeout(i3dWarm,600)}catch(e){}return r};})();

/* ═══ Model sync (v0.96; owner, 29 Nov 2026: "If a user uploads a 3d model it needs to be accessible on all logins and devices"; "25 MB per model",
   bigger files stay on that device with a note). A 3D file the user uploads (src 'file', up to 25 MB) is copied, while they are signed in, to their
   own folder in the private "models" bucket of our Supabase project (EU, Frankfurt; migration 021: only their own sign-in can read, add, replace or
   delete under <account id>/): models/<account id>/<wi|li>-<item id>/<SHA-256 of the file>.<ext>. The item's metadata, which syncs as before, gains
   model.cloud = {p: that path, h: the SHA-256, n: bytes}. A device that has the metadata but not the file (or still has the file it replaced) fetches it
   with the user's own sign-in, checks the SHA-256, keeps it in this browser's IndexedDB and draws it. Over 25 MB: model.cloud = {big: 1, n} and the file
   stays where it was added, with a note. Files added before this build, or while signed out, upload once on a later signed-in open (in the background,
   one at a time, retried with back-off; an interrupted upload is simply sent again next time). Removing a model (or its item) deletes the account's copy.
   Library models are never uploaded (our own copy is fetched as before). Nothing is sent in the sample (demo), signed out, or after the account is
   deleted. A local file is never deleted by any of this: a download only fills a gap, or replaces a file the user replaced on another device. ═══ */
var I3D_CLOUD_MAX=25*1048576,I3D_DEVICE_MAX=100*1048576,I3D_BUCKET='models';   // 25 MB: the bucket's own limit (021). 100 MB: the most this device opens
var I3D_MIME={glb:'model/gltf-binary',gltf:'model/gltf+json',stl:'model/stl',obj:'model/obj','3mf':'model/3mf',fbx:'application/octet-stream'};   // fbx has no registered type
var I3D_BIG_NOTE='This model is over 25 MB, so it stays on this device.';
var _i3dWhy={},_i3dUpSt={},_i3dDownP={},_i3dQ2=[],_i3dQBusy=false,_i3dScanT=0,_i3dOpenKey='';
function i3dUid(){return (typeof _supaUser!=='undefined'&&_supaUser&&_supaUser.id)?String(_supaUser.id):'';}
function i3dDemo(){try{return localStorage.getItem('vi_demo_mode')==='true';}catch(e){return true;}}
function i3dCloudOn(){return !!i3dUid()&&!window._viDeleted&&!i3dDemo();}
function i3dCloudCopy(){return !i3dDemo();}   // the pick panel's wording: the sample never uploads
function i3dSha(buf){
  if(!(window.crypto&&crypto.subtle&&crypto.subtle.digest))return Promise.reject(new Error('no SHA-256 here'));
  return crypto.subtle.digest('SHA-256',buf).then(function(d){var a=new Uint8Array(d),s='';for(var i=0;i<a.length;i++)s+=(a[i]<16?'0':'')+a[i].toString(16);return s;});
}
// this device's copy's fingerprint; a record saved before model sync is fingerprinted once and the answer kept with it (the file itself is not changed)
async function i3dRecSha(kind,id,rec){
  if(!rec||!rec.buf)return '';if(rec.h)return rec.h;
  var h='';try{h=await i3dSha(rec.buf);}catch(e){return '';}
  try{await invTx('readwrite',function(s){return s.put({glb:rec.buf,fmt:rec.fmt||'glb',h:h,updated:Date.now()},i3dKey(kind,id));});rec.h=h;}catch(e){}
  return h;
}
function i3dPathOf(kind,id,h,fmt){return i3dUid()+'/'+kind+'-'+String(id).replace(/[^A-Za-z0-9_-]/g,'')+'/'+h+'.'+(I3D_MIME[fmt]?fmt:'glb');}
function i3dOwnPath(p){var u=i3dUid();return !!u&&typeof p==='string'&&p.indexOf(u+'/')===0&&!/\.\.|\/\//.test(p);}
// one storage call: supabase-js (it carries the sign-in) unless it is missing or stalled, then the Storage API directly with the saved sign-in
function i3dStore(){return (typeof _supaClient!=='undefined'&&_supaClient&&_supaClient.storage&&!(typeof _sjsStalled!=='undefined'&&_sjsStalled))?_supaClient.storage.from(I3D_BUCKET):null;}
function i3dErr(e,gone){var x=new Error(String((e&&(e.message||e.error||e.code))||e||'storage error'));if(gone||/not.?found|404/i.test(x.message+' '+(e&&e.statusCode||'')))x.gone=true;return x;}
async function i3dRest(method,path,body,headers,ms){
  var tok=await _freshAccessToken();if(!tok)throw i3dErr('not signed in');
  var go=function(tk){var ctl=new AbortController(),t=setTimeout(function(){ctl.abort();},ms||120000);
    return fetch(_SUPA_URL+'/storage/v1/'+path,{method:method,signal:ctl.signal,headers:Object.assign({apikey:_SUPA_KEY,authorization:'Bearer '+tk},headers||{}),body:body}).then(function(r){clearTimeout(t);return r;},function(e){clearTimeout(t);throw e;});};
  var r=await go(tok);if(r.status===401){var nt=await _directRefresh();if(nt)r=await go(nt);}
  if(r.status===404||r.status===400&&/not.?found/i.test(await r.clone().text().catch(function(){return '';})))throw i3dErr('not found',true);
  if(!r.ok)throw i3dErr('server said '+r.status);
  return r;
}
async function i3dCloudPut(path,buf,fmt){
  var type=I3D_MIME[fmt]||'application/octet-stream',S=i3dStore();
  if(S){var r=await _withTimeout(S.upload(path,new Blob([buf],{type:type}),{upsert:true,contentType:type,cacheControl:'3600'}).then(function(x){return x;},function(e){return {error:e};}),180000,null);
    if(!r)throw i3dErr('upload timed out');if(r.error)throw i3dErr(r.error);return true;}
  await i3dRest('POST','object/'+I3D_BUCKET+'/'+path,new Blob([buf],{type:type}),{'content-type':type,'x-upsert':'true','cache-control':'max-age=3600'},180000);return true;
}
async function i3dCloudGetBuf(path){
  var S=i3dStore();
  if(S){var r=await _withTimeout(S.download(path).then(function(x){return x;},function(e){return {error:e};}),120000,null);
    if(!r)throw i3dErr('download timed out');if(r.error||!r.data)throw i3dErr(r.error||'empty');return await r.data.arrayBuffer();}
  return await (await i3dRest('GET','object/authenticated/'+I3D_BUCKET+'/'+path)).arrayBuffer();
}
async function i3dCloudRm(paths){
  var S=i3dStore();
  if(S){var r=await _withTimeout(S.remove(paths).then(function(x){return x;},function(e){return {error:e};}),30000,null);if(!r)throw i3dErr('remove timed out');if(r.error)throw i3dErr(r.error);return true;}
  await i3dRest('DELETE','object/'+I3D_BUCKET,JSON.stringify({prefixes:paths}),{'content-type':'application/json'},30000);return true;
}
// retried with back-off; offline waits for the connection when asked to (the background uploads), else gives up at once (the viewer)
function i3dWait(ms,online){return new Promise(function(res){setTimeout(function(){if(!online||navigator.onLine!==false)return res();var f=function(){window.removeEventListener('online',f);res();};window.addEventListener('online',f);},ms);});}
async function i3dRetry(fn,waits,online){for(var i=0;;i++){try{return await fn();}catch(e){if(e&&e.gone||i>=waits.length||(!online&&navigator.onLine===false))throw e;await i3dWait(waits[i],online);}}}
// the quiet status under the viewer, for the item that is open
function i3dSyncUi(kind,id){
  if(_i3dOpenKey!==kind+':'+id)return;var st=_i3dUpSt[kind+':'+id];
  if(st==='up')i3dMsg('Saving a copy to your account…');
  else if(st==='done'){i3dMsg('Saved to your account: it opens on your other devices too.');setTimeout(function(){if(_i3dUpSt[kind+':'+id]==='done'&&_i3dOpenKey===kind+':'+id){i3dMsg('');}},4000);}
  else if(st==='fail')i3dMsg('Could not save a copy to your account yet. It is safe on this device, and Vault-It tries again next time.');
}
// one job at a time, in order (a replaced file's copy is removed before the new one goes up), with a pause between jobs
function i3dCloudQueue(kind,id){if(!i3dCloudOn())return;if(!_i3dQ2.some(function(j){return j.op==='up'&&j.kind===kind&&j.id===id;}))_i3dQ2.push({op:'up',kind:kind,id:id});i3dPump();}
// a removed model's copy: noted on the device first (so a reload, sign-out or lost connection cannot forget it), then deleted
function i3dCloudDrop(m){var p=m&&m.cloud&&m.cloud.p;if(!p||window._viDeleted||i3dDemo())return;i3dGoneKeep(p,true);if(!i3dCloudOn()||!i3dOwnPath(p))return;_i3dQ2.push({op:'rm',paths:[p]});i3dPump();}
function i3dCloudDropAll(){if(typeof alState==='undefined')return;[].concat(alState.otherAssets||[],alState.liabilities||[]).forEach(function(it){if(it&&it.model)i3dCloudDrop(it.model);});}   // Reset financial data clears the items, so their copies go too
function i3dLivePaths(){var o={};if(typeof alState!=='undefined')[].concat(alState.otherAssets||[],alState.liabilities||[]).forEach(function(it){var c=it&&it.model&&it.model.cloud;if(c&&c.p)o[c.p]=1;});return o;}
function i3dGoneList(){try{var v=JSON.parse(localStorage.getItem('vi_i3d_gone')||'[]');return Array.isArray(v)?v.filter(function(x){return typeof x==='string';}):[];}catch(e){return [];}}
function i3dGoneKeep(p,on){try{var l=i3dGoneList().filter(function(x){return x!==p;});if(on)l.push(p);l=l.slice(-200);if(l.length)localStorage.setItem('vi_i3d_gone',JSON.stringify(l));else localStorage.removeItem('vi_i3d_gone');}catch(e){}}   // copies still to delete (signed out or offline when removed); never user data
async function i3dPump(){
  if(_i3dQBusy)return;_i3dQBusy=true;
  try{while(_i3dQ2.length){var j=_i3dQ2.shift();
    if(!i3dCloudOn()){[j].concat(_i3dQ2.splice(0)).forEach(function(x){if(x.op==='rm'&&!window._viDeleted)x.paths.forEach(function(p){i3dGoneKeep(p,true);});});break;}   // signed out meanwhile: deletions wait for the next sign-in
    try{if(j.op==='rm'){var own=j.paths.filter(i3dOwnPath);if(own.length){try{await i3dRetry(function(){return i3dCloudRm(own);},[2000,8000],true);own.forEach(function(p){i3dGoneKeep(p,false);});}catch(e){if(!e.gone)own.forEach(function(p){i3dGoneKeep(p,true);});else own.forEach(function(p){i3dGoneKeep(p,false);});}}}
      else await i3dCloudUpOne(j.kind,j.id);}catch(e){}
    await new Promise(function(r){setTimeout(r,j.op==='up'?1200:200);});}   // throttled: the page stays free between files
  }finally{_i3dQBusy=false;}
}
async function i3dCloudUpOne(kind,id){
  var it=i3dItem(kind,id),m=it&&it.model,key=kind+':'+id;
  if(!m||m.src!=='file'||(m.cloud&&(m.cloud.p||m.cloud.big)))return;   // not the user's own file, copied already, or too big to copy
  var rec=await i3dGetRec(kind,id);if(!rec||!rec.buf)return;   // the file is on another device
  var n=rec.buf.byteLength,at=m.at;
  if(n>I3D_CLOUD_MAX){m.cloud={big:1,n:n};saveAL();return;}
  var h=await i3dRecSha(kind,id,rec);if(!h)return;
  var path=i3dPathOf(kind,id,h,rec.fmt);
  _i3dUpSt[key]='up';i3dSyncUi(kind,id);
  try{await i3dRetry(function(){if(!i3dCloudOn())throw i3dErr('signed out',true);return i3dCloudPut(path,rec.buf,rec.fmt);},[2000,8000,30000],true);}
  catch(e){_i3dUpSt[key]='fail';i3dSyncUi(kind,id);return;}
  it=i3dItem(kind,id);
  if(!it||!it.model||it.model.at!==at||it.model.src!=='file'){_i3dUpSt[key]='';try{await i3dCloudRm([path]);}catch(e){i3dGoneKeep(path,true);}return;}   // removed or replaced while it went up: the copy goes (a new file has its own job, after this one)
  it.model.cloud={p:path,h:h,n:n};i3dGoneKeep(path,false);saveAL();   // the item's metadata carries the path, and syncs as before (a copy of the same file noted for deletion earlier is wanted again)
  _i3dUpSt[key]='done';i3dSyncUi(kind,id);
}
// the item's own file from the account, for the shared loader (i3dObj); null with a reason (i3dWhyNote) when it cannot be had here
function i3dCloudFetch(kind,id,m){
  var key=kind+':'+id;if(_i3dDownP[key])return _i3dDownP[key];
  var p=(async function(){
    var c=m.cloud,why=function(w){_i3dWhy[key]=w;return null;};
    if(!i3dCloudOn())return why('out');if(!i3dOwnPath(c.p))return why('acct');if(navigator.onLine===false)return why('off');
    if(_i3dOpenKey===key)i3dMsg('Fetching your model from your account…');
    var buf;try{buf=await i3dRetry(function(){return i3dCloudGetBuf(c.p);},[1500,4000],false);}catch(e){return why(e&&e.gone?'gone':(navigator.onLine===false?'off':'fail'));}
    finally{if(_i3dOpenKey===key)i3dMsg('');}
    var h='';try{h=await i3dSha(buf);}catch(e){}
    if(!h||h!==c.h||buf.byteLength>I3D_CLOUD_MAX)return why('bad');
    var cur=i3dItem(kind,id);if(!cur||!cur.model||!cur.model.cloud||cur.model.cloud.p!==c.p)return why('');   // the item changed meanwhile
    var fmt=(m.fmt&&I3D_MIME[m.fmt])?m.fmt:(i3dExt(c.p)||'glb');
    await i3dPut(kind,id,buf,fmt,h);delete _i3dWhy[key];
    return {buf:buf,fmt:fmt};
  })();
  _i3dDownP[key]=p;p.then(function(){delete _i3dDownP[key];},function(){delete _i3dDownP[key];});return p;
}
/* once the account has been read on this page (sync.js calls this after the cloud copy is in): copies still to delete go, and the user's own
   files that are on this device but not in the account yet go up, one at a time, in an idle moment. Never in the sample or signed out. */
function i3dCloudSoon(){
  if(_i3dScanT)return;
  _i3dScanT=setTimeout(function(){var go=function(){_i3dScanT=0;i3dCloudScan();};if(window.requestIdleCallback)requestIdleCallback(go,{timeout:8000});else go();},3000);
}
function i3dCloudScan(){
  if(!i3dCloudOn()||typeof alState==='undefined')return;
  var live=i3dLivePaths(),gone=i3dGoneList().filter(function(p){if(live[p]){i3dGoneKeep(p,false);return false;}return i3dOwnPath(p);});if(gone.length){_i3dQ2.push({op:'rm',paths:gone});}   // never a copy an item still uses
  [['wi',alState.otherAssets],['li',alState.liabilities]].forEach(function(g){(g[1]||[]).forEach(function(it){var m=it&&it.model;
    if(m&&m.src==='file'&&!(m.cloud&&(m.cloud.p||m.cloud.big)))_i3dQ2.push({op:'up',kind:g[0],id:it.id});});});
  i3dPump();
}
