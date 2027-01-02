(function(H){
 var F=H.HQ=[ // bottom to top: [name, colour, lead, others]
 ['Talent and lobby',0x44c0b9,['Talent scout']],
 ['Customers',0xe0894a,['Customer support']],
 ['Marketing',0x44c0b9,['Marketing CMO','Strategist','Analyst','Instagram','LinkedIn','TikTok','Video scripts','Community','Newsletter','PR and partners']],
 ['Design',0xa07ed0,['Pedro','Pete T','Visuals']],
 ['Engineering',0x64b5f6,['Architect','Fintech dev','Grunt','Scout']],
 ['Quality and security',0x3ecf8e,['Rollout QC','Michael','One B','Compliance']],
 ['Finance and legal',0xc9a84c,['Cash Money','Investor relations','Legal and DPO']],
 ['Operations',0xe0894a,['David','Queue keeper']],
 ['Penthouse',0xe8c56a,['Pete','Exec assistant']]];
 var ST=H.HQST={working:0x44c0b9,waiting:0xe8c56a,idle:0x6e7880,done:0x3ecf8e};
 H.models.hq=function(K,o){
  o=o||{};var only=o.floor==null?-1:o.floor-1,CH=0.075,CL=0.225,N=48,FH=N*CH,y0=-0.15,r=K.rand;H.HQD=[];
  function col(){return [0x8a4434,0x94493a,0x7d3c2e,0x9c5240][Math.floor(r()*4)]}
  function brick(x,y,z,t){K.box('brick',x,y,z,0.215,0.065,0.1025,{kind:'brick',color:col(),ry:t?Math.PI/2:0})}
  function B(m,x,y,z,a,b,c,h,ry){K.box(m,x,y,z,a,b,c,{color:h,ry:ry||0})}
  function plant(x,f,z,s){s=s||1;K.cyl('trim',x,f+.22*s,z,.2*s,.44*s,{color:0xa65638});K.sph('trim',x,f+.85*s,z,.34*s,.45*s,.34*s,{color:0x2f7d5b});K.sph('trim',x+.14*s,f+1.15*s,z+.08,.22*s,.28*s,.22*s,{color:0x3b9a70})}
  function desk(cx,cz,f,name,lead,st,fc){var c=ST[st],w=lead?2:1.6;
   B('timber',cx,f+.74,cz,w,.05,.8,lead?0x8a5a34:0xc8a06e);B('steel',cx-w/2+.05,f+.36,cz,.05,.72,.7);B('steel',cx+w/2-.05,f+.36,cz,.05,.72,.7);B('steel',cx,f+.45,cz+.34,w-.1,.5,.03,0x30363d);
   var sc=lead?[-.45,.45]:[0];sc.forEach(function(q){B('upvcBlack',cx+q,f+1.1,cz+.18,.78,.46,.04,0x14181d);B('trim',cx+q,f+1.1,cz+.155,.72,.4,.02,c);B('steel',cx+q,f+.82,cz+.2,.08,.14,.08)});
   B('trim',cx,f+.775,cz-.12,.46,.02,.16,0xd8d8d4);B('trim',cx+.36,f+.775,cz-.12,.08,.02,.12,0xd8d8d4);K.cyl('trim',cx-w/2+.25,f+.82,cz-.1,.045,.1,{color:fc});B('trim',cx+w/2-.28,f+.78,cz+.05,.25,.03,.34,0xf1efe9);
   K.cyl('steel',cx,f+.25,cz-.8,.05,.45);for(var a=0;a<5;a++)B('steel',cx+Math.cos(a*1.257)*.15,f+.05,cz-.8+Math.sin(a*1.257)*.15,.3,.04,.05,0x464c53,-a*1.257);
   B('trim',cx,f+.5,cz-.8,.52,.09,.5,0x2a3038);B('trim',cx,f+.95,cz-1.06,.48,.7,.07,0x2a3038);
   K.cyl('trim',cx,f+.84,cz-.78,.19,.6,{color:c});K.sph('trim',cx,f+1.32,cz-.76,.15,.17,.15,{color:0xe3c9ae});K.sph('trim',cx,f+1.39,cz-.8,.16,.13,.15,{color:0x2a211c});
   B('trim',cx-.26,f+.95,cz-.6,.09,.09,.42,c);B('trim',cx+.26,f+.95,cz-.6,.09,.09,.42,c);
   K.cyl('gold',cx,f+.015,cz-.3,lead?1.5:1.15,.02,{color:lead?0x6b5a2c:0x1d3b3c});
   if(lead)B('gold',cx,f+.79,cz+.3,.55,.09,.05,0xe8c56a);
   H.HQD.push({n:name,lead:lead,st:st,x:cx,y:f+1.5,z:cz-.5});}
  K.stage('masonry');
  F.forEach(function(q,i){ if(only>=0&&i!==only)return;
   var b=only>=0?y0:y0+i*FH,setb=(only<0&&i>=7)?(i-6)*1.35:0,W0=setb,W=16.2-setb,D0=-setb*.6,D=12.15-setb*.6,cut=only>=0;
   for(var c=0;c<N;c++){if(cut&&c>20)break;var y=b+c*CH+.0325,off=(c%2)*CL/2,v=(c-4)*CH,win=v>.9&&v<2.7;
    for(var x=W0+off+.11;x<W;x+=CL){var wx=((x-W0)%2.7);if(!(win&&wx>.55&&wx<2.15))brick(x,y,-D+.05);}
    for(var z=-D+.16+off;z<D0-.1;z+=CL){var wz=((z+D)%2.7);if(!(win&&wz>.55&&wz<2.15))brick(W0+.05,y,z,1);}
    if(c<4||(!cut&&c>=N-3)){for(x=W0+off+.11;x<W;x+=CL)brick(x,y,D0-.05);for(z=-D+.16+off;z<D0-.1;z+=CL)brick(W-.05,y,z,1);}
    else if(!cut){[W0+.2,W0+(W-W0)/2,W-.2].forEach(function(px){brick(px-(c%2)*.05,y,D0-.05);});[-D+.2,(D0-D)/2].forEach(function(pz){brick(W-.05,y,pz-(c%2)*.05,1)});}}
   var f=b+4*CH,mx=(W0+W)/2,mz=(D0-D)/2;
   K.box('concrete',mx,f-.11,mz,W-W0-.25,.2,D+D0-.25,{color:0x2b333a});
   B('timber',mx,f+.0,mz,W-W0-.6,.02,D+D0-.6,i===8?0x5a3f2a:i===3?0x4a4453:0x39434b);
   B('gold',mx,f+.02,D0+.03,W-W0,.1,.07,q[1]);B('gold',W+.03,f+.02,mz,.07,.1,D+D0,q[1]);
   if(!cut)for(var gx=W0+.2;gx<W-.5;gx+=2.03)B('steel',gx,f+.55,D0-.02,.04,1,.04,0x9aa3ab);
   if(!cut){B('steel',mx,f+1.05,D0-.02,W-W0,.04,.05,0x9aa3ab);B('steel',W-.02,f+1.05,mz,.05,.04,D+D0,0x9aa3ab)}
   // windows in the back and left walls
   for(var u=W0;u+2.7<=W+.1;u+=2.7){if(!cut||1){B('timberPaint',u+1.35,f+1.8,-D+.05,1.6,cut?0.001:1.8,.06,0x30363d)}if(!cut)for(var g=0;g<2;g++)B('trim',u+.97+g*.76,f+1.8,-D+.09,.68,1.68,.05,0x3d6f86)}
   // lift and stair core
   B('trim',W0+1.5,f+(cut?.75:1.55),-D+1.3,2.3,cut?1.5:3.1,1.9,0x3c4650);B('trim',W0+1,f+(cut?.7:1.05),-D+2.28,.72,cut?1.38:2.05,.05,0x9aa3ab);B('trim',W0+1.95,f+(cut?.7:1.05),-D+2.28,.72,cut?1.38:2.05,.05,0x9aa3ab);B('gold',W0+1.48,f+(cut?1.53:2.3),-D+2.29,1.9,.07,.05,q[1]);
   // ceiling lights
   if(!cut)for(var lx=W0+3;lx<W-1;lx+=3.4)for(var lz=-D+3;lz<D0-1;lz+=3.6)B('gold',lx,f+3.05,lz,1.5,.05,.22,0xfff0c4);
   // desks: the lead at the front centre of the team, the rest in rows
   var t=q[2],n=t.length,st=['working','idle','waiting','working','done','idle','working'],X=W-W0-3.6,x0=W0+3.6;
   if(n<=4)t.forEach(function(nm,d){var lead=d===0;desk(lead?W0+ (W-W0)*.5+(n===1?.6:0):x0+X*((d-.5)/(n-1)),lead?D0-2.1:-D+4.1,f,nm,lead,st[(d+i*2)%7],q[1])});
   else t.forEach(function(nm,d){var lead=d===0;if(lead)return desk(W0+(W-W0)*.5,D0-1.6,f,nm,true,st[i%7],q[1]);var e=d-1;desk(W0+2.2+(e%5)*(W-W0-4.2)/4+(e>4?1.4:0),e<5?D0-4.9:D0-8.1,f,nm,false,st[(d+i)%7],q[1])});
   // what the floor is for
   plant(W-.7,f,-D+.8);plant(W0+.7,f,D0-.8,.9);if(!cut||1)plant(W-.7,f,D0-.8,.8);
   if(n<=4){var tx=W-2.6,tz=D0-2.6;if(i!==8){K.cyl('timber',tx,f+.74,tz,1,.06,{color:0xc8a06e});K.cyl('steel',tx,f+.37,tz,.08,.72);for(var s=0;s<5;s++)K.cyl('trim',tx+Math.cos(s*1.257)*1.4,f+.45,tz+Math.sin(s*1.257)*1.4,.24,.09,{color:q[1]});}
    else{B('trim',tx,f+.3,tz,2.4,.4,.9,0x5d4a2a);B('trim',tx,f+.65,tz+.42,2.4,.6,.14,0x5d4a2a);B('timber',tx,f+.3,tz-1.2,1.3,.08,.7)}}
   if(i===3)for(var e=0;e<3;e++)B('trim',W-5.5+e*1.5,f+1,-D+.9,1.2,1,.06,[0xa07ed0,0x44c0b9,0xe8c56a][e]);
   if(i===4||i===5)for(e=0;e<4;e++){B('trim',W-5+e*.8,f+.95,-D+.9,.7,1.9,.8,0x14181d);for(s=0;s<5;s++)B('gold',W-5+e*.8,f+.35+s*.32,-D+1.32,.5,.05,.03,s%2?0x44c0b9:0x3ecf8e)}
   if(i===6)for(e=0;e<5;e++)B('trim',W-5.4+e*.75,f+.65,-D+.8,.68,1.3,.6,0x4b5761);
   if(i===0){B('timber',W0+5,f+.55,D0-1.8,3,1.1,.7,0x8a5a34);B('gold',W0+5,f+1.12,D0-1.8,3.1,.05,.8)}
  });
  if(only<0){var H2=y0+F.length*FH,s=2.7;B('concrete',(s+16.2-s)/2,H2+.08,-(s*.6+12.15-s*.6)/2,16.2-2*s+.3,.2,12.15-2*s*.6+.3,0x39434b);
   B('trim',8.1,H2+1,-6.1,4,1.7,3,0x3c4650);[6.4,9.8].forEach(function(x){K.cyl('steel',x,H2+.9,-3,.55,1.2)});K.cyl('steel',8.1,H2+4.6,-6.1,.07,5.6);K.cyl('steel',8.1,H2+3,-6.1,.16,2.4);K.sph('gold',8.1,H2+7.5,-6.1,.2,.2,.2);
   for(var k=0;k<7;k++)plant(3.6+k*1.5,H2+.15,-2.3,.7);
   for(k=0;k<8;k++){B('trim',3.3+k*1.4,H2+.15,-9.6,1.2,.08,1.8,0x1d2f55);}
   var t1=y0+7*FH+.3;for(k=0;k<6;k++)plant(1.6+k*2.6,t1,-.4,.65);
   B('concrete',8.1,-.1,-5.5,22,.1,19,0x1b2126);B('gold',8.1,3.05,1,5,.14,2.2,0x30363d);B('gold',8.1,3.05,2.12,5,.18,.05,0xe8c56a);[5.8,10.4].forEach(function(x){K.cyl('steel',x,1.5,1.9,.07,3)});
   [[-1.6,1.6],[17.8,1.6],[-1.6,-6],[17.8,-6],[2.2,2.8],[14,2.8]].forEach(function(t){K.cyl('trim',t[0],.9,t[1],.1,1.9,{color:0x5a4030});K.sph('trim',t[0],2.5,t[1],.95,1.15,.95,{color:0x245f47});K.sph('trim',t[0]+.4,3.1,t[1]+.2,.6,.7,.6,{color:0x2f7d5b})});}
  return{name:'HQ'};
 };
})(HB3D);
