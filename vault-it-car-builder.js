/*! Vault·It Car Builder. Save towards a car, watch it get built part by part.
 * Needs vault-it-3d-engine.js first (uses ViEngine.Proj and ViEngine.orbit, same camera and orbit as the house stage).
 * Renders on canvas 2D with the same painter's order, lighting and "laid one at a time" feel as the house bricks.
 * Public: ViCar.mount(el), ViCar.onShow(), ViCar.getState()
 * Storage: localStorage "pos_car". Every value read back is validated, nothing user typed is ever put in as HTML.
 */
(function(){
"use strict";
var KEY="pos_car";
var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- small maths ---------- */
function clamp(v,a,b){return v<a?a:v>b?b:v}
function seg(p,a,b){return b<=a?(p>=b?1:0):clamp((p-a)/(b-a),0,1)}
function ease3(t){return 1-Math.pow(1-t,3)}
function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function nrm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
function cen(p){var x=0,y=0,z=0,n=p.length;p.forEach(function(q){x+=q[0];y+=q[1];z+=q[2]});return [x/n,y/n,z/n]}
function mixc(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function hex2rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
function gbp(n){return "£"+Math.round(n).toLocaleString("en-GB")}
var LD=nrm([-.45,.7,.55]);

/* ---------- catalogue ---------- */
var STYLES={
  hatch:{name:"City Hatch",ico:"🚗",price:14000,R:3.6,wb:[-11.5,11.5],seats:4,doors:[8.4,1.5,-8.5],
    body:[[-19,2.4,8.0,7.3],[-15,2.2,8.6,7.9],[0,2.2,8.5,8.0],[12,2.2,7.2,7.9],[19,2.6,5.4,7.2]],
    cab:[[-16.5,10.0,6.2],[-13,14.6,6.8],[-2,15.2,6.9],[4,15.0,6.8],[9.5,9.6,6.4]]},
  saloon:{name:"Family Saloon",ico:"🚘",price:26000,R:3.7,wb:[-13.5,13.5],seats:4,doors:[8.6,1.2,-8.0],
    body:[[-22,2.4,8.6,7.6],[-17,2.2,9.0,8.1],[0,2.2,8.6,8.2],[13,2.2,7.8,8.1],[22,2.6,5.8,7.4]],
    cab:[[-10.5,9.2,6.4],[-7.5,14.6,6.9],[0.5,15.4,7.0],[4.5,15.0,6.9],[10.5,9.0,6.5]]},
  suv:{name:"Family SUV",ico:"🚙",price:38000,R:4.6,wb:[-13.5,13.5],seats:4,doors:[8.8,1.4,-9.5],
    body:[[-22,3.4,11.0,7.9],[-18,3.2,11.6,8.4],[2,3.2,11.4,8.5],[14,3.2,10.2,8.4],[22,3.6,7.4,7.8]],
    cab:[[-21,12.0,7.2],[-19,18.8,7.7],[3,19.6,7.8],[8,19.0,7.7],[13.5,11.0,7.2]]},
  coupe:{name:"Sports Coupe",ico:"🏎️",price:55000,R:3.5,wb:[-13.8,13.8],seats:2,doors:[7.2,-4.5],
    body:[[-22,2.0,6.6,7.5],[-17,1.8,7.2,8.2],[0,1.8,6.8,8.2],[14,1.8,5.4,8.1],[22,2.2,4.0,7.2]],
    cab:[[-12,8.0,6.0],[-8,11.4,6.6],[-1,12.2,6.8],[4,11.6,6.6],[9.5,7.0,6.2]]},
  pickup:{name:"Pickup Truck",ico:"🛻",price:34000,R:4.4,wb:[-15.5,14.5],seats:4,doors:[11.4,3.6,-3.4],
    body:[[-25,3.2,8.4,7.9],[-20,3.0,9.2,8.4],[-6,3.0,9.2,8.4],[2,3.0,10.0,8.4],[16,3.0,9.0,8.3],[25,3.4,6.8,7.7]],
    cab:[[-4,10.8,7.0],[-1,17.2,7.5],[4,17.6,7.6],[8,17.0,7.5],[12.5,10.0,7.1]],bed:true}
};
var STYLE_KEYS=["hatch","saloon","suv","coupe","pickup"];
var COLOURS=[
  {k:"teal",n:"Vault Teal",c:"#44c0b9",add:500},{k:"gold",n:"Vault Gold",c:"#c9a84c",add:500},
  {k:"red",n:"Racing Red",c:"#d63c3c",add:0},{k:"blue",n:"Midnight Blue",c:"#2a4a8a",add:0},
  {k:"white",n:"Pearl White",c:"#e8ecef",add:500},{k:"black",n:"Stealth Black",c:"#1b1d21",add:0},
  {k:"green",n:"Forest Green",c:"#2f6b4a",add:0},{k:"orange",n:"Sunset Orange",c:"#e0894a",add:0}
];
var WHEELS={
  steel:{name:"Steel",add:0,spokes:5,rim:[125,133,143],lip:[90,96,104]},
  alloy:{name:"Alloy",add:600,spokes:5,rim:[205,212,220],lip:[160,168,178]},
  sport:{name:"Sport",add:1400,spokes:10,rim:[40,44,50],lip:[201,168,76]}
};
var OPTIONS=[
  {k:"spoiler",n:"Rear spoiler",add:650},{k:"stripes",n:"Racing stripes",add:400},
  {k:"rack",n:"Roof rack",add:350},{k:"tint",n:"Privacy glass",add:300},{k:"glow",n:"Teal underglow",add:500}
];
/* build order. w = share of the price this part costs */
var PART_DEFS=[
  {id:"chassis",n:"Chassis frame",w:.07},{id:"axles",n:"Axles and suspension",w:.05},
  {id:"w0",n:"Front left wheel",w:.025},{id:"w1",n:"Front right wheel",w:.025},
  {id:"w2",n:"Rear left wheel",w:.025},{id:"w3",n:"Rear right wheel",w:.025},
  {id:"engine",n:"Engine and drivetrain",w:.16},{id:"interior",n:"Interior and seats",w:.09},
  {id:"body",n:"Body sides and doors",w:.12},{id:"bonnet",n:"Bonnet and boot",w:.07},
  {id:"roof",n:"Roof and pillars",w:.07},{id:"glass",n:"Glass",w:.05},
  {id:"lights",n:"Lights and grille",w:.03},{id:"bumpers",n:"Bumpers",w:.03},
  {id:"paint",n:"Paint",w:.10},{id:"finish",n:"Finishing and extras",w:.06}
];

/* ---------- state ---------- */
function defState(){return {style:"hatch",colour:"#44c0b9",wheel:"alloy",opts:{},saved:0,price:0,monthly:0,deposits:[]}}
function loadState(){
  var s=defState(),r;
  try{r=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){r=null}
  if(!r||typeof r!=="object")return s;
  if(STYLES[r.style])s.style=r.style;
  if(typeof r.colour==="string"&&/^#[0-9a-fA-F]{6}$/.test(r.colour))s.colour=r.colour.toLowerCase();
  if(WHEELS[r.wheel])s.wheel=r.wheel;
  if(r.opts&&typeof r.opts==="object")OPTIONS.forEach(function(o){if(r.opts[o.k]===true)s.opts[o.k]=true});
  s.saved=clamp(+r.saved||0,0,1e9);s.price=clamp(+r.price||0,0,1e9);s.monthly=clamp(+r.monthly||0,0,1e7);
  if(Array.isArray(r.deposits))s.deposits=r.deposits.slice(-200).map(function(d){return {amt:clamp(+(d&&d.amt)||0,0,1e9),date:String((d&&d.date)||"").replace(/[^0-9\/\-: ,A-Za-z]/g,"").slice(0,24)}}).filter(function(d){return d.amt>0});
  return s;
}
var S=loadState();
function saveState(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function basePrice(){return S.price>0?S.price:STYLES[S.style].price}
function extrasPrice(){
  var t=WHEELS[S.wheel].add;
  COLOURS.forEach(function(c){if(c.c===S.colour)t+=c.add});
  OPTIONS.forEach(function(o){if(S.opts[o.k])t+=o.add});
  return t;
}
function target(){return basePrice()+extrasPrice()}
function progress(){return clamp(S.saved/Math.max(1,target()),0,1)}

/* ---------- geometry ---------- */
function mkFace(pts,role,c0,o){
  var n=nrm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]))),c=cen(pts);
  if(c0&&dot(n,sub(c,c0))<0){pts=pts.slice().reverse();n=[-n[0],-n[1],-n[2]]}
  o=o||{};
  return {p:pts,n:n,c:c,role:role,bias:o.bias||0,dbl:!!o.dbl,z:o.z||0,lum:.56+.6*Math.max(0,dot(n,LD))}
}
function box(a,x0,x1,y0,y1,z0,z1,role,o){
  var c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],A=[x0,y0,z0],B=[x1,y0,z0],C=[x1,y1,z0],D=[x0,y1,z0],E=[x0,y0,z1],F=[x1,y0,z1],G=[x1,y1,z1],H=[x0,y1,z1];
  [[A,B,C,D],[F,E,H,G],[E,A,D,H],[B,F,G,C],[D,C,G,H],[E,F,B,A]].forEach(function(q){a.push(mkFace(q,role,c,o))});
}
function cr(p0,p1,p2,p3,t){var t2=t*t,t3=t2*t;return .5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3)}
function densify(secs,steps){
  var out=[],n=secs.length,k=secs[0].length,i,s,j;
  for(i=0;i<n-1;i++){
    var a=secs[Math.max(0,i-1)],b=secs[i],c=secs[i+1],d=secs[Math.min(n-1,i+2)];
    for(s=0;s<steps;s++){var t=s/steps,r=[];for(j=0;j<k;j++)r.push(cr(a[j],b[j],c[j],d[j],t));out.push(r)}
  }
  out.push(secs[n-1].slice());return out;
}
function at(dense,z,j){
  if(z<=dense[0][0])return dense[0][j];
  for(var i=0;i<dense.length-1;i++){var a=dense[i],b=dense[i+1];if(z<=b[0]){var t=(z-a[0])/((b[0]-a[0])||1);return a[j]+(b[j]-a[j])*t}}
  return dense[dense.length-1][j];
}

function buildCar(styleKey,wheelKey,opts){
  var st=STYLES[styleKey],wl=WHEELS[wheelKey],R=st.R,wb=st.wb;
  var B=densify(st.body,4),CB=densify(st.cab,4);
  var L=st.body[st.body.length-1][0],Lr=-st.body[0][0];
  var zF=st.cab[st.cab.length-1][0],zR=st.cab[0][0];
  function bTop(z){return at(B,z,2)}
  function bYb(z){return at(B,z,1)}
  function bHw(z){return at(B,z,3)}
  function cTop(z){return at(CB,z,1)}
  function cHw(z){return at(CB,z,2)}
  function topY(z){return (z>=zR&&z<=zF)?Math.max(cTop(z),bTop(z)):bTop(z)}
  var P={};PART_DEFS.forEach(function(d){P[d.id]={id:d.id,n:d.n,w:d.w,f:[],ln:[]}});
  var i,j,sx,z;

  /* chassis */
  var hwc=bHw(0)*.56;
  [-1,1].forEach(function(s){box(P.chassis.f,s*hwc-.55,s*hwc+.55,1.0,2.3,-Lr+1.5,L-1.5,"chassis")});
  [-Lr+3,wb[0],0,wb[1],L-3].forEach(function(cz){box(P.chassis.f,-hwc,hwc,1.0,1.9,cz-.6,cz+.6,"chassis")});

  /* axles + springs */
  wb.forEach(function(wz){
    var ax=bHw(wz)-.8;
    box(P.axles.f,-ax,ax,R-.35,R+.35,wz-.35,wz+.35,"metal");
    [-1,1].forEach(function(s){box(P.axles.f,s*(ax-1.6)-.3,s*(ax-1.6)+.3,R+.4,R+3.2,wz-.3,wz+.3,"spring")});
  });

  /* wheels */
  var tw=2.6,N=16,spokes=wl.spokes;
  var wheels=[{sx:-1,z:wb[1]},{sx:1,z:wb[1]},{sx:-1,z:wb[0]},{sx:1,z:wb[0]}];
  wheels.forEach(function(w,wi){
    var f=P["w"+wi].f,ln=P["w"+wi].ln,xo=w.sx*(bHw(w.z)+.35),xi=xo-w.sx*tw,cc=[(xo+xi)/2,R,w.z];
    function ring(x,r,k){var a=k/N*Math.PI*2;return [x,R+r*Math.cos(a),w.z+r*Math.sin(a)]}
    for(var k=0;k<N;k++){
      f.push(mkFace([ring(xo,R,k),ring(xo,R,k+1),ring(xi,R,k+1),ring(xi,R,k)],"tyre",cc));
      f.push(mkFace([ring(xo,R,k),ring(xo,R,k+1),ring(xo,R*.66,k+1),ring(xo,R*.66,k)],"tyre",cc));
    }
    var rim=[],lip=[];for(k=0;k<N;k++){rim.push(ring(xo-w.sx*.12,R*.66,k))}
    f.push(mkFace(rim,"rim",cc,{bias:1}));
    var inner=[];for(k=0;k<N;k++)inner.push(ring(xi,R,k));f.push(mkFace(inner,"tyre",cc));
    var hub=[];for(k=0;k<6;k++){var a=k/6*Math.PI*2;hub.push([xo+w.sx*.05,R+R*.16*Math.cos(a),w.z+R*.16*Math.sin(a)])}
    f.push(mkFace(hub,"hub",cc,{bias:2}));
    for(k=0;k<spokes;k++){var a2=k/spokes*Math.PI*2+(wi%2?.2:0),c2=Math.cos(a2),s2=Math.sin(a2),xs=xo+w.sx*.08;
      ln.push({a:[xs,R+R*.16*c2,w.z+R*.16*s2],b:[xs,R+R*.62*c2,w.z+R*.62*s2],col:"spoke",w:spokes>6?1.1:2.2,n:[w.sx,0,0]})}
    var lr=[];for(k=0;k<=N;k++){var q=ring(xo+w.sx*.08,R*.66,k);lr.push(q)}
    for(k=0;k<N;k++)ln.push({a:lr[k],b:lr[k+1],col:"lip",w:1.2,n:[w.sx,0,0]});
  });

  /* engine + drivetrain, squashed so it always sits under the bonnet */
  var ez=wb[1]-.5,es=clamp((Math.min(bTop(ez+3.6),bTop(ez-3.2))-3.2)/4.1,.3,1),
      ey=function(y){return 2.6+(y-2.6)*es};
  box(P.engine.f,-2.8,2.8,ey(2.6),ey(5.4),ez-3.2,ez+3.2,"engine");
  box(P.engine.f,-2.6,2.6,ey(5.4),ey(6.1),ez-3.0,ez+3.0,"engine2");
  for(i=0;i<4;i++)box(P.engine.f,-1.9,1.9,ey(6.1),ey(6.6),ez-2.7+i*1.8,ez-1.7+i*1.8,"hot");
  box(P.engine.f,-1.6,1.6,ey(2.7),ey(4.5),ez-6.6,ez-3.3,"engine2");
  box(P.engine.f,-.5,.5,2.6,3.5,wb[0],ez-6.6,"metal");
  box(P.engine.f,-2.6,2.6,2.3,3.9,wb[0]-1,wb[0]+1,"engine2");
  box(P.engine.f,3.3,4.1,1.9,2.7,-Lr+3,ez,"metal");

  /* interior */
  var cfl=Math.max(2.6,bYb(0)+.5);
  box(P.interior.f,-(cHw(0)-.4),cHw(0)-.4,2.3,cfl,zR+.6,zF-.6,"interior");
  var fz=zF-9.2;
  [-1,1].forEach(function(s){
    box(P.interior.f,s*2.9-1.7,s*2.9+1.7,cfl,cfl+1.6,fz-2.2,fz+2.2,"seat");
    box(P.interior.f,s*2.9-1.6,s*2.9+1.6,cfl+1.6,cfl+6.4,fz-3.2,fz-2.2,"seat");
    if(st.seats>2&&zF-zR>26){var rz=zR+7.5;
      box(P.interior.f,s*2.9-1.7,s*2.9+1.7,cfl,cfl+1.4,rz-2,rz+2,"seat");
      box(P.interior.f,s*2.9-1.6,s*2.9+1.6,cfl+1.4,cfl+5.6,rz-3,rz-2,"seat")}
  });
  box(P.interior.f,-(cHw(zF-3)-.6),cHw(zF-3)-.6,cfl,cfl+3.0,zF-3.6,zF-1.2,"dash");
  box(P.interior.f,-5.2,-2.0,cfl+3.0,cfl+3.5,zF-5.4,zF-4.2,"dash");

  /* body shell: sides, ends, under, and the top outside the cabin */
  var arches=[];
  wheels.forEach(function(w){arches.push(w)});
  for(i=0;i<B.length-1;i++){
    var s0=B[i],s1=B[i+1],zm=(s0[0]+s1[0])/2,
        c8=[0,(s0[1]+s0[2]+s1[1]+s1[2])/4,zm];
    var bl0=[-s0[3],s0[1],s0[0]],br0=[s0[3],s0[1],s0[0]],tr0=[s0[3],s0[2],s0[0]],tl0=[-s0[3],s0[2],s0[0]],
        bl1=[-s1[3],s1[1],s1[0]],br1=[s1[3],s1[1],s1[0]],tr1=[s1[3],s1[2],s1[0]],tl1=[-s1[3],s1[2],s1[0]];
    var over=zm>=zR&&zm<=zF,tgt=over?P.body:P.bonnet;
    var bedZone=st.bed&&zm<zR-.5;
    tgt.f.push(mkFace([tl0,tr0,tr1,tl1],bedZone?"bed":"paint",c8,{z:zm}));
    P.body.f.push(mkFace([bl0,br0,br1,bl1],"dark",c8));
    P.body.f.push(mkFace([bl0,tl0,tl1,bl1],"paint",c8,{z:zm}));
    P.body.f.push(mkFace([br0,tr0,tr1,br1],"paint",c8,{z:zm}));
    if(i===0)P.bumpers.f.push(mkFace([bl0,br0,tr0,tl0],"paint",c8,{z:s0[0]}));
    if(i===B.length-2)P.bumpers.f.push(mkFace([bl1,br1,tr1,tl1],"paint",c8,{z:s1[0]}));
  }
  /* wheel arches (dark half-discs on the sides) */
  arches.forEach(function(w){
    var r=R+.6,hh=(R+.4)*.78,pts=[],x=w.sx*(bHw(w.z)+.07),yb=bYb(w.z),k;
    pts.push([x,yb,w.z+r]);for(k=0;k<=10;k++){var a=k/10*Math.PI;pts.push([x,R+hh*Math.sin(a),w.z+r*Math.cos(a)])}pts.push([x,yb,w.z-r]);
    P.body.f.push(mkFace(pts,"arch",[0,R,w.z],{bias:7}));
  });
  /* door seams and handles */
  var dz=st.doors;
  [-1,1].forEach(function(s){
    dz.forEach(function(zz,ix){
      var xb=s*(bHw(zz)+.06),xc=s*(cHw(zz)+.06);
      P.body.ln.push({a:[xb,bYb(zz)+.8,zz],b:[xb,bTop(zz),zz],col:"seam",w:1,n:[s,0,0]});
      P.body.ln.push({a:[xb,bTop(zz),zz],b:[xc,Math.max(bTop(zz),cTop(zz)-.3),zz],col:"seam",w:1,n:[s,0,0]});
      if(ix<dz.length-1){var hz=zz-(zz-dz[ix+1])*.18;
        P.body.ln.push({a:[s*(bHw(hz)+.08),bTop(hz)-1.5,hz],b:[s*(bHw(hz)+.08),bTop(hz)-1.5,hz-1.7],col:"handle",w:2,n:[s,0,0]})}
    });
  });

  /* roof + pillars (cabin shell) */
  var glassTop=[];
  for(i=0;i<CB.length-1;i++){
    var c0=CB[i],c1=CB[i+1],zm2=(c0[0]+c1[0])/2,
        y0b=bTop(c0[0])-.2,y1b=bTop(c1[0])-.2,
        y0t=Math.max(c0[1],y0b+.15),y1t=Math.max(c1[1],y1b+.15),
        cc=[0,(y0b+y0t+y1b+y1t)/4,zm2],
        tl0b=[-c0[2],y0t,c0[0]],tr0b=[c0[2],y0t,c0[0]],tl1b=[-c1[2],y1t,c1[0]],tr1b=[c1[2],y1t,c1[0]],
        bl0b=[-bHw(c0[0])+1,y0b,c0[0]],br0b=[bHw(c0[0])-1,y0b,c0[0]],bl1b=[-bHw(c1[0])+1,y1b,c1[0]],br1b=[bHw(c1[0])-1,y1b,c1[0]];
    bl0b[0]=-c0[2]-.2;br0b[0]=c0[2]+.2;bl1b[0]=-c1[2]-.2;br1b[0]=c1[2]+.2;
    P.roof.f.push(mkFace([tl0b,tr0b,tr1b,tl1b],"paint",cc,{z:zm2}));
    P.roof.f.push(mkFace([bl0b,tl0b,tl1b,bl1b],"paint",cc,{z:zm2,dbl:true}));
    P.roof.f.push(mkFace([br0b,tr0b,tr1b,br1b],"paint",cc,{z:zm2,dbl:true}));
    if(i===0)P.roof.f.push(mkFace([bl0b,br0b,tr0b,tl0b],"paint",cc,{z:c0[0]}));
    if(i===CB.length-2)P.roof.f.push(mkFace([bl1b,br1b,tr1b,tl1b],"paint",cc,{z:c1[0]}));
    /* glass: side windows, windscreen, rear window */
    var h0=y0t-y0b,h1=y1t-y1b,slope=Math.abs(y1t-y0t)/Math.max(.01,Math.abs(c1[0]-c0[0]));
    if(zm2>zR+1.4&&zm2<zF-1.2&&h0>2&&h1>2){
      [-1,1].forEach(function(s){
        var g0a=y0b+h0*.2,g0b=y0t-h0*.1,g1a=y1b+h1*.2,g1b=y1t-h1*.1,x0=s*(c0[2]+.09),x1=s*(c1[2]+.09);
        P.glass.f.push(mkFace([[x0,g0a,c0[0]],[x1,g1a,c1[0]],[x1,g1b,c1[0]],[x0,g0b,c0[0]]],"glass",[0,cc[1],zm2],{bias:5}));
      });
    }
    if(slope>.5){
      var hw0=c0[2]-.9,hw1=c1[2]-.9,gn=nrm(cross(sub([hw0,y0t,c0[0]],[-hw0,y0t,c0[0]]),sub([hw1,y1t,c1[0]],[-hw0,y0t,c0[0]])));
      if(gn[1]<0)gn=[-gn[0],-gn[1],-gn[2]];
      var o2=.1;
      P.glass.f.push(mkFace([[-hw0,y0t+gn[1]*o2,c0[0]+gn[2]*o2],[hw0,y0t+gn[1]*o2,c0[0]+gn[2]*o2],[hw1,y1t+gn[1]*o2,c1[0]+gn[2]*o2],[-hw1,y1t+gn[1]*o2,c1[0]+gn[2]*o2]],"glass",[0,cc[1]-3,zm2],{bias:5}));
    }
  }

  /* lights, grille */
  var fy1=at(B,L-.2,2),fy0=at(B,L-.2,1);
  [-1,1].forEach(function(s){
    var hx=s*(bHw(L-.3)-2.3);
    box(P.lights.f,hx-1.6,hx+1.6,fy1-2.5,fy1-.8,L-.3,L+.3,"lamp");
    box(P.lights.f,hx-1.5,hx+1.5,at(B,-Lr+.3,2)-2.3,at(B,-Lr+.3,2)-.8,-Lr-.3,-Lr+.3,"tail");
  });
  box(P.lights.f,-3.3,3.3,fy0+1.0,fy0+2.5,L-.2,L+.28,"dark");
  for(i=0;i<4;i++)P.lights.ln.push({a:[-3.1,fy0+1.3+i*.35,L+.3],b:[3.1,fy0+1.3+i*.35,L+.3],col:"chrome",w:1,n:[0,0,1]});

  /* bumpers */
  box(P.bumpers.f,-bHw(L)+.2,bHw(L)-.2,fy0-.15,fy0+1.0,L-.7,L+.7,"dark");
  box(P.bumpers.f,-bHw(-Lr)+.2,bHw(-Lr)-.2,at(B,-Lr,1)-.15,at(B,-Lr,1)+1.0,-Lr-.7,-Lr+.7,"dark");
  [-1,1].forEach(function(s){var sw=bHw(0);box(P.bumpers.f,s>0?sw-.2:-sw-.3,s>0?sw+.3:-sw+.2,bYb(0)-.15,bYb(0)+.55,-Lr+4,L-4,"dark")});

  /* finishing: plates, mirrors, aerial, options */
  box(P.finish.f,-2.8,2.8,fy0+.1,fy0+1.1,L+.7,L+.95,"plateF");
  box(P.finish.f,-2.8,2.8,at(B,-Lr,1)+.1,at(B,-Lr,1)+1.1,-Lr-.95,-Lr-.7,"plateR");
  [-1,1].forEach(function(s){
    var mz=zF-1.6,mx=s*(cHw(mz)+.2);
    box(P.finish.f,Math.min(mx,mx+s*1.4),Math.max(mx,mx+s*1.4),bTop(mz)+.6,bTop(mz)+1.9,mz-1.2,mz+.2,"paint",{z:mz});
  });
  if(opts.spoiler){
    var sz=-Lr+2.6,sy=bTop(sz);
    [-1,1].forEach(function(s){box(P.finish.f,s*4.4-.35,s*4.4+.35,sy,sy+2.3,sz-.4,sz+.4,"dark")});
    box(P.finish.f,-bHw(sz)+.6,bHw(sz)-.6,sy+2.3,sy+2.9,sz-1.3,sz+2.0,"paint",{z:sz});
  }
  if(opts.stripes){
    for(z=-Lr+.8;z<L-1.4;z+=1.2){var za=z,zb=Math.min(z+1.2,L-.8);
      [-1,1].forEach(function(s){var x0=s*.7,x1=s*2.3;
        P.finish.f.push(mkFace([[x0,topY(za)+.09,za],[x1,topY(za)+.09,za],[x1,topY(zb)+.09,zb],[x0,topY(zb)+.09,zb]],"stripe",[0,-6,za],{bias:6}))});
    }
  }
  if(opts.rack){
    var rz0=Math.min(zR+3,zF-8),rz1=Math.max(zF-3.5,rz0+6),ry=cTop((rz0+rz1)/2)+.15;
    [-1,1].forEach(function(s){box(P.finish.f,s*(cHw((rz0+rz1)/2)-1.1)-.3,s*(cHw((rz0+rz1)/2)-1.1)+.3,ry,ry+.7,rz0,rz1,"rack")});
    [0,.5,1].forEach(function(t){var rz=rz0+(rz1-rz0)*t,rh=cHw(rz)-.9;box(P.finish.f,-rh,rh,ry+.7,ry+1.2,rz-.3,rz+.3,"rack")});
  }
  box(P.finish.f,-.15,.15,topY(zR+2),topY(zR+2)+3.2,zR+1.9,zR+2.2,"dark");

  /* reveal order inside each part: low to high, then front to back */
  var all=[],parts=[],cum=0,tw2=PART_DEFS.reduce(function(a,d){return a+d.w},0);
  PART_DEFS.forEach(function(d){
    var p=P[d.id];p.s=cum/tw2;cum+=d.w;p.e=cum/tw2;
    var idx=p.f.map(function(f,ix){return [ix,f.c[1]*10+f.c[2]*.2+f.c[0]*.03]});
    idx.sort(function(a,b){return a[1]-b[1]});
    var m=Math.max(1,idx.length);idx.forEach(function(it,rank){p.f[it[0]].ord=rank/m});
    p.f.forEach(function(f){f.part=p;all.push(f)});
    parts.push(p);
  });
  return {L:L,Lr:Lr,R:R,parts:parts,faces:all,byId:P,wheels:wheels,lampY:fy1-1.6,lampX:bHw(L-.3)-2.3,tailY:at(B,-Lr+.3,2)-1.6,
          zF:zF,zR:zR,cabTop:function(z){return cTop(z)}};
}

/* ---------- palettes ---------- */
var PAL_DARK={bg0:"#0b1a1e",bg1:"#050a0e",ring:"rgba(68,192,185,",ground:"rgba(0,0,0,"};
var PAL_LIGHT={bg0:"#e9f2f1",bg1:"#cfdcdb",ring:"rgba(0,127,123,",ground:"rgba(30,50,50,"};
var ROLE={
  primer:[128,136,146],glass:[34,70,84],tyre:[46,48,54],metal:[150,158,168],dark:[26,28,32],arch:[12,13,16],
  lamp:[255,244,205],tail:[224,56,56],interior:[78,68,60],seat:[104,88,74],dash:[48,50,56],engine:[116,122,132],engine2:[84,90,100],hot:[214,120,64],
  chassis:[96,102,110],spring:[201,168,76],bed:[40,42,46],stripe:[238,238,238],chrome:[205,210,218],rack:[44,48,54],hub:[190,196,204],
  plateF:[240,240,236],plateR:[236,196,52]
};
var LINE={seam:"rgba(0,0,0,.55)",handle:"rgba(230,235,240,.9)",chrome:"rgba(210,216,224,.8)"};

/* ---------- the stage ---------- */
var CAR=null,carKey="",st3={yaw:-.62,pitch:.26,dist:62,zoom:1,ty:5.5,fit:.9,shiftY:.03},
    cv=null,ctx=null,cw=300,ch=200,dpr=1,vis=false,raf=0,last=0,idle=-1e5,auto=!reduce,
    pDraw=0,camT=null,mounted=false,ui={};

function optsKey(){return S.style+"|"+S.wheel+"|"+OPTIONS.map(function(o){return S.opts[o.k]?1:0}).join("")}
function ensureCar(){var k=optsKey();if(k!==carKey||!CAR){CAR=buildCar(S.style,S.wheel,S.opts);carKey=k}}

function size(){
  if(!cv)return;
  var r=cv.getBoundingClientRect();cw=Math.max(2,r.width);ch=Math.max(2,r.height);
  dpr=Math.min(window.innerWidth<700?1.5:2,window.devicePixelRatio||1);cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);
}
function theme(){return document.documentElement.getAttribute("data-theme")==="light"?PAL_LIGHT:PAL_DARK}

function render(ts){
  var pal=theme(),P=new ViEngine.Proj(st3,{x:0,y:0,w:cw,h:ch});
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);
  var gr=ctx.createRadialGradient(cw/2,ch*.55,10,cw/2,ch*.55,Math.max(cw,ch)*.75);gr.addColorStop(0,pal.bg0);gr.addColorStop(1,pal.bg1);
  ctx.fillStyle=gr;ctx.fillRect(0,0,cw,ch);
  var cam=P.pos,p=pDraw,i,k;

  /* turntable: vault-door rings and tick marks */
  function ringPts(r,n){var o=[];for(var a=0;a<=n;a++){var t=a/n*Math.PI*2;o.push(P.pt(Math.cos(t)*r,0,Math.sin(t)*r))}return o}
  [CAR.L+5,CAR.L+10,CAR.L+14].forEach(function(r,ix){
    var pts=ringPts(r,72);ctx.beginPath();pts.forEach(function(q,n){n?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});
    ctx.strokeStyle=pal.ring+(ix===1?".28":".14")+")";ctx.lineWidth=ix===1?1.3:1;ctx.stroke();
  });
  ctx.beginPath();for(k=0;k<60;k++){var t2=k/60*Math.PI*2,r0=CAR.L+10.6,r1=CAR.L+(k%5?11.6:12.8),a0=P.pt(Math.cos(t2)*r0,0,Math.sin(t2)*r0),a1=P.pt(Math.cos(t2)*r1,0,Math.sin(t2)*r1);ctx.moveTo(a0[0],a0[1]);ctx.lineTo(a1[0],a1[1])}
  ctx.strokeStyle=pal.ring+".3)";ctx.lineWidth=1;ctx.stroke();
  /* soft shadow */
  [1.12,.98,.84].forEach(function(f,ix){
    var pts=[];for(var a=0;a<28;a++){var t=a/28*Math.PI*2;pts.push(P.pt(Math.cos(t)*CAR.L*f*.98,0,Math.sin(t)*CAR.L*f*.98))}
    ctx.beginPath();pts.forEach(function(q,n){n?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.closePath();
    ctx.fillStyle=pal.ground+(.05+ix*.04)+")";ctx.fill();
  });
  /* underglow */
  if(S.opts.glow){
    var gq=seg(p,CAR.byId.finish.s,CAR.byId.finish.e);
    if(gq>0){var g0=P.pt(0,0,0),gs=g0[3]*CAR.L,g=ctx.createRadialGradient(g0[0],g0[1],2,g0[0],g0[1],gs*1.5);
      g.addColorStop(0,"rgba(68,192,185,"+(.5*gq).toFixed(2)+")");g.addColorStop(1,"rgba(68,192,185,0)");
      ctx.save();ctx.translate(0,0);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(g0[0],g0[1],gs*1.5,gs*.6,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  }

  /* build the draw list */
  var paintCol=hex2rgb(S.colour),pq=seg(p,CAR.byId.paint.s,CAR.byId.paint.e),list=[],ghost=[],faces=CAR.faces,W=.07;
  var tintA=S.opts.tint?.93:.74;
  for(i=0;i<faces.length;i++){
    var f=faces[i],pt=f.part,q=seg(p,pt.s,pt.e);
    if(q<=0&&pt.id!=="paint"){if(dot(f.n,sub(cam,f.c))>0)ghost.push(f);continue}
    var t=q>=1?1:clamp((q*(1+W)-f.ord)/W,0,1);
    var facing=dot(f.n,sub(cam,f.c))>0;
    if(t<=0){if(facing)ghost.push(f);continue}
    if(!facing&&!f.dbl)continue;
    var d=Math.hypot(f.c[0]-cam[0],f.c[1]-cam[1],f.c[2]-cam[2])-f.bias;
    list.push({f:f,t:t,d:d,back:!facing});
  }
  list.sort(function(a,b){return b.d-a.d});

  /* ghost blueprint */
  if(ghost.length){
    ctx.beginPath();
    ghost.forEach(function(f){var s;f.p.forEach(function(v,n){s=P.pt(v[0],v[1],v[2]);n?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.closePath()});
    ctx.strokeStyle=pal.ring+".2)";ctx.lineWidth=.7;ctx.stroke();
  }
  /* solid faces */
  for(i=0;i<list.length;i++){
    var it=list[i],f2=it.f,t3=it.t,base;
    if(f2.role==="paint"){
      var zn=1-clamp((f2.z+CAR.Lr)/(CAR.L+CAR.Lr),0,1),pm=seg(pq*1.3,zn*.3,zn*.3+.3);
      base=mixc(ROLE.primer,paintCol,pq>=1?1:pm);
    }else if(f2.role==="rim")base=WHEELS[S.wheel].rim;
    else if(f2.role==="lip")base=WHEELS[S.wheel].lip;
    else base=ROLE[f2.role]||[200,0,200];
    var lum=f2.lum*(it.back?.6:1),emis=f2.role==="lamp"||f2.role==="tail"||f2.role==="plateF"||f2.role==="plateR";
    if(emis)lum=1;
    var rr=clamp(base[0]*lum,0,255)|0,gg=clamp(base[1]*lum,0,255)|0,bb=clamp(base[2]*lum,0,255)|0;
    var dy=t3>=1?0:(1-ease3(t3))*7,al=f2.role==="glass"?tintA*t3:(t3<1?t3:1);
    var col="rgba("+rr+","+gg+","+bb+","+al.toFixed(3)+")";
    ctx.beginPath();
    for(k=0;k<f2.p.length;k++){var v=f2.p[k],s2=P.pt(v[0],v[1]+dy,v[2]);k?ctx.lineTo(s2[0],s2[1]):ctx.moveTo(s2[0],s2[1])}
    ctx.closePath();ctx.fillStyle=col;ctx.fill();
    if(t3<1){ctx.strokeStyle="rgba(232,197,106,"+(1-t3).toFixed(2)+")";ctx.lineWidth=1.2}else{ctx.strokeStyle=col;ctx.lineWidth=.6}
    ctx.stroke();
  }
  /* feature lines (door seams, spokes, grille) */
  CAR.parts.forEach(function(pt){
    var q=seg(p,pt.s,pt.e);if(q<.5||!pt.ln.length)return;
    var al=seg(q,.5,1);
    pt.ln.forEach(function(l){
      if(dot(l.n,sub(cam,l.a))<=0)return;
      var a=P.pt(l.a[0],l.a[1],l.a[2]),b=P.pt(l.b[0],l.b[1],l.b[2]),c;
      if(l.col==="spoke"||l.col==="lip"){var rc=l.col==="spoke"?WHEELS[S.wheel].lip:WHEELS[S.wheel].lip;c="rgba("+rc[0]+","+rc[1]+","+rc[2]+","+al.toFixed(2)+")";if(l.col==="spoke"&&S.wheel!=="sport"){rc=[70,76,86];c="rgba(70,76,86,"+al.toFixed(2)+")"}}
      else c=LINE[l.col]||"rgba(0,0,0,.5)";
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=c;ctx.lineWidth=l.w;ctx.stroke();
    });
  });
  /* headlight glow once lights are in */
  var lq=seg(p,CAR.byId.lights.s,CAR.byId.lights.e);
  if(lq>=1){
    var pulse=reduce?.6:.6+.4*Math.sin(ts*.003),done=progress()>=1;
    [-1,1].forEach(function(s){
      var hp=P.pt(s*CAR.lampX,CAR.lampY,CAR.L+.6),gs=hp[3]*(done?3.4:2.1),g=ctx.createRadialGradient(hp[0],hp[1],0,hp[0],hp[1],gs);
      g.addColorStop(0,"rgba(255,244,205,"+((done?.7:.35)*pulse).toFixed(2)+")");g.addColorStop(1,"rgba(255,244,205,0)");
      ctx.fillStyle=g;ctx.fillRect(hp[0]-gs,hp[1]-gs,gs*2,gs*2);
      var tp=P.pt(s*CAR.lampX,CAR.tailY,-CAR.Lr-.6),ts2=tp[3]*2.6,g2=ctx.createRadialGradient(tp[0],tp[1],0,tp[0],tp[1],ts2);
      g2.addColorStop(0,"rgba(255,70,70,"+(.45*pulse).toFixed(2)+")");g2.addColorStop(1,"rgba(255,70,70,0)");
      ctx.fillStyle=g2;ctx.fillRect(tp[0]-ts2,tp[1]-ts2,ts2*2,ts2*2);
    });
  }
}

function frame(ts){
  raf=0;if(!vis)return;
  if(last&&ts-last<1000/40-2){raf=requestAnimationFrame(frame);return}
  var dt=Math.min(.05,(ts-(last||ts))/1000);last=ts;
  var tp=progress();
  if(reduce)pDraw=tp;else{pDraw+=(tp-pDraw)*Math.min(1,dt*1.5);if(Math.abs(tp-pDraw)<.0002)pDraw=tp}
  if(camT){
    var dy=camT.yaw-st3.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
    var k=reduce?1:Math.min(1,dt*6);
    st3.yaw+=dy*k;st3.pitch+=(camT.pitch-st3.pitch)*k;
    if(Math.abs(dy)<.004&&Math.abs(camT.pitch-st3.pitch)<.004)camT=null;
  }else if(auto&&!ob.isDrag()&&ts-idle>2500)st3.yaw+=dt*.14;
  ensureCar();render(ts);
  raf=requestAnimationFrame(frame);
}
var ob={isDrag:function(){return false}};
function start(){if(vis&&!raf){last=0;raf=requestAnimationFrame(frame)}}
function touch(){idle=performance.now();camT=null}

/* ---------- UI ---------- */
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function btn(cls,txt,fn,title){var b=el("button",cls,txt);b.type="button";b.addEventListener("click",fn);if(title){b.title=title;b.setAttribute("aria-label",title)}return b}
function card(title){var c=el("div","cb-card");c.appendChild(el("div","cb-lbl",title));return c}

function mount(root){
  if(mounted||!root)return;
  if(!window.ViEngine||!ViEngine.Proj||!ViEngine.orbit){root.textContent="3D engine not loaded.";return}
  mounted=true;
  var hd=el("header","cb-head");
  hd.appendChild(el("div","cb-kicker","Vault·It · Car Builder"));
  var h1=el("h1","cb-h1","Build Your ");h1.appendChild(el("span","",  "Dream Car"));hd.appendChild(h1);
  hd.appendChild(el("div","cb-sub","Every pound saved fits the next part"));
  root.appendChild(hd);

  var scene=el("div","cb-scene-card");
  var hud=el("div","cb-hud"),c1=el("div","cb-cluster"),c2=el("div","cb-cluster");
  c1.appendChild(btn("cb-hbtn","+",function(){st3.zoom=clamp(st3.zoom*1.15,.6,2.4);touch()},"Zoom in"));
  c1.appendChild(btn("cb-hbtn","−",function(){st3.zoom=clamp(st3.zoom/1.15,.6,2.4);touch()},"Zoom out"));
  c1.appendChild(btn("cb-hbtn","↺",function(){camT={yaw:-.62,pitch:.26};st3.zoom=1;idle=performance.now()},"Reset view"));
  var autoB=btn("cb-hbtn cb-on","⟳ ORBIT",function(){auto=!auto;autoB.classList.toggle("cb-on",auto);idle=performance.now()},"Toggle auto orbit");
  [["FRONT",0,.18],["SIDE",Math.PI/2,.12],["REAR",Math.PI,.18],["TOP",-.62,1.4]].forEach(function(v){
    c2.appendChild(btn("cb-hbtn",v[0],function(){camT={yaw:v[1],pitch:v[2]};idle=performance.now()},v[0]+" view"));
  });
  hud.appendChild(c1);hud.appendChild(autoB);hud.appendChild(c2);scene.appendChild(hud);
  var stage=el("div","cb-stage");
  cv=el("canvas","cb-canvas");cv.tabIndex=0;cv.setAttribute("role","img");cv.setAttribute("aria-label","3D car being built part by part. Drag to rotate, arrow keys to rotate, plus and minus to zoom.");
  stage.appendChild(cv);
  ui.now=el("div","cb-now");ui.nowN=el("div","cb-now-n");ui.nowS=el("div","cb-now-s");ui.now.appendChild(ui.nowN);ui.now.appendChild(ui.nowS);stage.appendChild(ui.now);
  ui.done=el("div","cb-done","🔑 Keys in hand. It's yours.");ui.done.style.display="none";stage.appendChild(ui.done);
  scene.appendChild(stage);
  scene.appendChild(el("div","cb-hint","Drag to orbit · scroll or +/− to zoom · arrow keys rotate"));
  root.appendChild(scene);

  var panel=el("div","cb-panel");root.appendChild(panel);

  /* model */
  var cm=card("Model");ui.models=el("div","cb-models");
  STYLE_KEYS.forEach(function(k){
    var b=btn("cb-model","",function(){S.style=k;S.price=0;saveState();refresh()});b.dataset.k=k;
    b.appendChild(el("span","cb-ico",STYLES[k].ico));b.appendChild(el("span","cb-nm",STYLES[k].name));b.appendChild(el("span","cb-pr",gbp(STYLES[k].price)));
    ui.models.appendChild(b);
  });
  cm.appendChild(ui.models);
  var pr=el("div","cb-row");pr.appendChild(el("label","","Set price"));
  ui.price=el("input","cb-inp");ui.price.type="number";ui.price.min="1000";ui.price.step="500";ui.price.placeholder="e.g. 18000";
  pr.appendChild(ui.price);pr.appendChild(btn("cb-sm","Update",function(){var v=+ui.price.value;if(v>=1000){S.price=Math.min(v,1e7);saveState();refresh()}}));
  cm.appendChild(pr);panel.appendChild(cm);

  /* customise */
  var cc=card("Paint");ui.cols=el("div","cb-sw");
  COLOURS.forEach(function(c){
    var b=btn("cb-swb","",function(){S.colour=c.c;saveState();refresh()},c.n+(c.add?" +"+gbp(c.add):""));b.style.background=c.c;b.dataset.c=c.c;ui.cols.appendChild(b);
  });
  var custom=el("input","cb-color");custom.type="color";custom.value=S.colour;custom.title="Pick any colour";custom.setAttribute("aria-label","Custom colour");
  custom.addEventListener("input",function(){if(/^#[0-9a-f]{6}$/i.test(custom.value)){S.colour=custom.value.toLowerCase();saveState();refresh()}});
  ui.custom=custom;ui.cols.appendChild(custom);cc.appendChild(ui.cols);
  cc.appendChild(el("div","cb-note","Teal, gold and pearl are premium paint, +£500."));
  var wl=el("div","cb-lbl cb-lbl2","Wheels");cc.appendChild(wl);
  ui.wheels=el("div","cb-chips");
  Object.keys(WHEELS).forEach(function(k){var b=btn("cb-chip",WHEELS[k].name+(WHEELS[k].add?" +"+gbp(WHEELS[k].add):""),function(){S.wheel=k;saveState();refresh()});b.dataset.k=k;ui.wheels.appendChild(b)});
  cc.appendChild(ui.wheels);
  var ol=el("div","cb-lbl cb-lbl2","Options");cc.appendChild(ol);ui.opts=el("div","cb-chips");
  OPTIONS.forEach(function(o){var b=btn("cb-chip",o.n+" +"+gbp(o.add),function(){if(S.opts[o.k])delete S.opts[o.k];else S.opts[o.k]=true;saveState();refresh()});b.dataset.k=o.k;ui.opts.appendChild(b)});
  cc.appendChild(ui.opts);panel.appendChild(cc);

  /* add savings */
  var ca=card("Add to car fund");
  var ig=el("div","cb-iw");ig.appendChild(el("span","cb-sym","£"));ui.amt=el("input","cb-inp");ui.amt.type="number";ui.amt.min="0";ui.amt.step="50";ui.amt.placeholder="0.00";ig.appendChild(ui.amt);ca.appendChild(ig);
  ui.add=btn("cb-add","⊕  Fit the next part",function(){
    var v=Math.round((+ui.amt.value)*100)/100;if(!(v>0)){ui.amt.focus();return}
    var prevParts=partsDone();
    S.saved=Math.min(S.saved+v,1e9);S.deposits.push({amt:v,date:new Date().toLocaleDateString("en-GB")});
    if(S.deposits.length>200)S.deposits.shift();
    saveState();ui.amt.value="";refresh();
    var nowParts=partsDone();
    if(progress()>=1&&prevParts<PART_DEFS.length)toast("Car complete. Keys in hand.");
    else if(nowParts>prevParts)toast(PART_DEFS[nowParts-1].n+" fitted.");
    else toast("Saved "+gbp(v)+". Good.");
  });
  ca.appendChild(ui.add);
  var mr=el("div","cb-row");mr.appendChild(el("label","","I can save £/mo"));
  ui.monthly=el("input","cb-inp");ui.monthly.type="number";ui.monthly.min="0";ui.monthly.step="10";ui.monthly.placeholder="e.g. 300";if(S.monthly)ui.monthly.value=S.monthly;
  ui.monthly.addEventListener("change",function(){S.monthly=clamp(+ui.monthly.value||0,0,1e7);saveState();refresh()});
  mr.appendChild(ui.monthly);ca.appendChild(mr);ui.eta=el("div","cb-note");ca.appendChild(ui.eta);
  panel.appendChild(ca);

  /* progress */
  var cp=card("Build progress");
  var pn=el("div","cb-pnums");ui.saved=el("div","cb-saved");ui.tgt=el("div","cb-tgt");pn.appendChild(ui.saved);pn.appendChild(ui.tgt);cp.appendChild(pn);
  var bw=el("div","cb-bar");ui.bar=el("div","cb-bar-f");bw.appendChild(ui.bar);cp.appendChild(bw);ui.pct=el("div","cb-pct");cp.appendChild(ui.pct);
  var stats=el("div","cb-stats");
  [["parts","Parts fitted"],["remain","Remaining"],["next","Next part"],["base","Price built"]].forEach(function(s){
    var d=el("div","cb-stat");ui["st_"+s[0]]=el("div","cb-sv");d.appendChild(ui["st_"+s[0]]);d.appendChild(el("div","cb-sl",s[1]));stats.appendChild(d);
  });
  cp.appendChild(stats);panel.appendChild(cp);

  /* parts list */
  var cl=card("Build sheet");ui.list=el("div","cb-list");cl.appendChild(ui.list);panel.appendChild(cl);

  /* log */
  var cg=card("Savings log");ui.log=el("div","cb-log");cg.appendChild(ui.log);
  var rw=el("div","cb-row2");
  rw.appendChild(btn("cb-ghost","↶ Undo last",function(){var d=S.deposits.pop();if(d){S.saved=Math.max(0,S.saved-d.amt);saveState();refresh()}}));
  rw.appendChild(btn("cb-ghost cb-danger","⟳ Reset car",function(){
    if(!confirm("Reset your car fund and start the build again? This clears your saved total for the car."))return;
    S=defState();saveState();custom.value=S.colour;ui.monthly.value="";refresh();
  }));
  cg.appendChild(rw);panel.appendChild(cg);

  /* canvas */
  ctx=cv.getContext("2d");
  ob=ViEngine.orbit(cv,st3,{touch:touch});
  cv.style.cursor="grab";cv.style.touchAction="none";
  cv.addEventListener("wheel",function(e){e.preventDefault();st3.zoom=clamp(st3.zoom*(e.deltaY<0?1.08:1/1.08),.6,2.4);touch()},{passive:false});
  if("ResizeObserver" in window)new ResizeObserver(function(){size()}).observe(cv);else window.addEventListener("resize",size);
  if("IntersectionObserver" in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis)size();start()},{threshold:.01}).observe(cv);else{vis=true;start()}
  size();ensureCar();pDraw=progress();
  refresh();
}

function toast(m){if(typeof window.showToast==="function")window.showToast(m)}
function partsDone(){var p=progress(),n=0;ensureCar();CAR.parts.forEach(function(x){if(p>=x.e-1e-9)n++});return n}

function refresh(){
  if(!mounted)return;
  ensureCar();
  var T=target(),p=progress(),n=PART_DEFS.length;
  Array.prototype.forEach.call(ui.models.children,function(b){b.classList.toggle("cb-active",b.dataset.k===S.style);var pr=b.querySelector(".cb-pr");if(pr)pr.textContent=gbp(STYLES[b.dataset.k].price)});
  Array.prototype.forEach.call(ui.cols.querySelectorAll(".cb-swb"),function(b){b.classList.toggle("cb-active",b.dataset.c===S.colour)});
  ui.custom.value=S.colour;
  Array.prototype.forEach.call(ui.wheels.children,function(b){b.classList.toggle("cb-active",b.dataset.k===S.wheel)});
  Array.prototype.forEach.call(ui.opts.children,function(b){b.classList.toggle("cb-active",!!S.opts[b.dataset.k])});
  ui.price.value=S.price>0?S.price:"";ui.price.placeholder=String(STYLES[S.style].price);
  ui.saved.textContent=gbp(S.saved);ui.tgt.textContent="of "+gbp(T);
  ui.bar.style.width=(p*100).toFixed(1)+"%";ui.pct.textContent=(p*100).toFixed(1)+"%";
  var done=partsDone(),next=null,i;
  for(i=0;i<CAR.parts.length;i++){if(p<CAR.parts[i].e-1e-9){next=CAR.parts[i];break}}
  ui.st_parts.textContent=done+" / "+n;ui.st_remain.textContent=gbp(Math.max(0,T-S.saved));
  ui.st_base.textContent=gbp(T);
  if(next){var need=next.e*T-S.saved;ui.st_next.textContent=gbp(Math.max(0,need));
    ui.nowN.textContent="Part "+(CAR.parts.indexOf(next)+1)+" of "+n+" · "+next.n;
    var q=seg(p,next.s,next.e);ui.nowS.textContent=gbp(Math.max(0,need))+" to fit it"+(q>0?" · "+Math.round(q*100)+"% laid":"");
    ui.done.style.display="none";
  }else{ui.st_next.textContent="Done";ui.nowN.textContent="Build complete";ui.nowS.textContent="Take it for a drive.";ui.done.style.display="block"}
  if(S.monthly>0&&S.saved<T){var m=Math.ceil((T-S.saved)/S.monthly),d=new Date();d.setMonth(d.getMonth()+m);
    ui.eta.textContent=m+" month"+(m===1?"":"s")+" to go at "+gbp(S.monthly)+"/mo. Ready around "+d.toLocaleDateString("en-GB",{month:"short",year:"numeric"})+"."}
  else if(S.saved>=T)ui.eta.textContent="Fully funded.";else ui.eta.textContent="Add a monthly figure to see your date.";
  /* build sheet */
  ui.list.textContent="";
  CAR.parts.forEach(function(pt,ix){
    var q=seg(p,pt.s,pt.e),row=el("div","cb-part"+(q>=1?" cb-ok":q>0?" cb-cur":""));
    row.appendChild(el("span","cb-pi",q>=1?"✓":q>0?"◐":String(ix+1)));
    row.appendChild(el("span","cb-pn",pt.n));
    row.appendChild(el("span","cb-pc",q>0&&q<1?Math.round(q*100)+"% · "+gbp(pt.w*T):gbp(pt.w*T)));
    ui.list.appendChild(row);
  });
  /* log */
  ui.log.textContent="";
  if(!S.deposits.length)ui.log.appendChild(el("div","cb-empty","No deposits yet"));
  S.deposits.slice(-8).reverse().forEach(function(d){
    var r=el("div","cb-logr");r.appendChild(el("span","cb-ld",d.date));r.appendChild(el("span","cb-la","+"+gbp(d.amt)));ui.log.appendChild(r);
  });
  start();
}

function isPro(){var u=null;try{u=JSON.parse(localStorage.getItem("vi_user")||"null")}catch(e){}return !!(u&&u.pro)}
function showGate(g){
  if(!g)return;g.style.display="";if(g.firstChild)return;
  var b=el("div","cb-gate");
  b.appendChild(el("div","cb-gate-ico","🔒"));
  b.appendChild(el("div","cb-gate-t","Car Builder is a Pro tool"));
  b.appendChild(el("div","cb-gate-s","Save towards a car and watch it built part by part in 3D. Five models, paint, wheels and options, orbit and zoom, every pound fits the next part."));
  b.appendChild(el("div","cb-gate-p","Alpha: £5.99/mo · £59.99/yr"));
  b.appendChild(btn("cb-add cb-gate-b","Unlock Pro — Early Backer Rate →",function(){if(typeof window.showUpgrade==="function")window.showUpgrade("annual")}));
  g.appendChild(b);
}
window.ViCar={
  mount:mount,
  onShow:function(){
    var root=document.getElementById("car-root"),gate=document.getElementById("car-gate");
    if(!root)return;
    if(!isPro()){root.style.display="none";showGate(gate);return}
    if(gate)gate.style.display="none";root.style.display="";
    if(!mounted)mount(root);else refresh();
    setTimeout(function(){size();start()},30);
  },
  view:function(y,p){camT={yaw:y,pitch:p};idle=performance.now()},
  auto:function(v){auto=!!v},
  getState:function(){return JSON.parse(JSON.stringify(S))},
  reload:function(){S=loadState();carKey="";if(mounted)refresh()}
};
})();
