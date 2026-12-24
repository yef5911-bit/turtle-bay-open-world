'use strict';
/* Turtle Bay — a third-person 3D open-world seaside town.
   Original code, art and music. Software 3D renderer on a 2D canvas:
   every building, palm, boat and character is generated in code.
   Offline static files, no network requests, keyboard + mouse. */
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const W=1280,H=720,TAU=Math.PI*2;
const qs=new URLSearchParams(location.search);
const SHOT=qs.get('shot')||'',TEST=qs.get('test')==='1';
let seed=(parseInt(qs.get('seed')||'7',10)||7)>>>0;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const dist2=(x1,z1,x2,z2)=>{const dx=x2-x1,dz=z2-z1;return dx*dx+dz*dz;};
const angLerp=(a,b,t)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return a+d*t;};
const C=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;

/* ---------- world layout ---------- */
const ROADS_X=[-140,-70,0,70,140],ROADS_Z=[-28,20,70,120],ROAD_W=13;
const STORE={x:26,z:-9,doorX:26,doorZ:-17.5};
const LIGHTHOUSE={x:60,z:-132},FERRIS={x:-152,z:-44},HARBOR={x:-112,z:-52};
const HOTEL={x:-56,z:-12},CAFE={x:-18,z:6},PIER={x:-34,z:-78};
const colliders=[],staticFaces=[],labels=[],trees=[],lamps=[];
function face(p,c,s=1,o={}){staticFaces.push({p,c,s,glow:!!o.glow,a:o.a??1,bias:o.bias||0,line:o.line||null});}
function quad(x1,y1,z1,x2,y2,z2,x3,y3,z3,x4,y4,z4,c,s,o){face([[x1,y1,z1],[x2,y2,z2],[x3,y3,z3],[x4,y4,z4]],c,s,o);}
function flat(x1,z1,x2,z2,y,c,o={}){quad(x1,y,z1,x2,y,z1,x2,y,z2,x1,y,z2,c,1,{bias:-.4,...o});}
function box(cx,cz,w,d,h,c,o={}){
  const x1=cx-w/2,x2=cx+w/2,z1=cz-d/2,z2=cz+d/2,y0=o.y0||0,y1=y0+h;
  quad(x1,y1,z1,x2,y1,z1,x2,y1,z2,x1,y1,z2,o.top||c,1.1);
  quad(x1,y0,z1,x2,y0,z1,x2,y1,z1,x1,y1,z1,c,1);          // south
  quad(x2,y0,z2,x1,y0,z2,x1,y1,z2,x2,y1,z2,c,.55);        // north
  quad(x2,y0,z1,x2,y0,z2,x2,y1,z2,x2,y1,z1,c,.82);        // east
  quad(x1,y0,z2,x1,y0,z1,x1,y1,z1,x1,y1,z2,c,.68);        // west
  if(o.collide!==false)colliders.push({x1,x2,z1,z2});
  return{x1,x2,z1,z2,y1};
}
function prismRoof(cx,cz,w,d,y,h,c){
  const x1=cx-w/2,x2=cx+w/2,z1=cz-d/2,z2=cz+d/2,zm=cz;
  quad(x1,y,z1,x2,y,z1,x2,y+h,zm,x1,y+h,zm,c,1.02);
  quad(x2,y,z2,x1,y,z2,x1,y+h,zm,x2,y+h,zm,c,.6);
  face([[x1,y,z1],[x1,y+h,zm],[x1,y,z2]],c,.72);
  face([[x2,y,z2],[x2,y+h,zm],[x2,y,z1]],c,.88);
}
function cyl(cx,cz,r,h,c,o={}){
  const n=o.n||12,y0=o.y0||0;
  for(let i=0;i<n;i++){const a1=i/n*TAU,a2=(i+1)/n*TAU;
    const s=.55+.45*Math.max(0,Math.cos((a1+a2)/2-Math.PI));
    quad(cx+Math.sin(a1)*r,y0,cz+Math.cos(a1)*r,cx+Math.sin(a2)*r,y0,cz+Math.cos(a2)*r,
         cx+Math.sin(a2)*r,y0+h,cz+Math.cos(a2)*r,cx+Math.sin(a1)*r,y0+h,cz+Math.cos(a1)*r,
         o.stripe&&i%2?o.stripe:c,s,{glow:o.glow});}
  if(o.cap!==false){const pts=[];for(let i=0;i<n;i++){const a=i/n*TAU;pts.push([cx+Math.sin(a)*r,y0+h,cz+Math.cos(a)*r]);}face(pts,o.top||c,1.1);}
  if(o.collide)colliders.push({x1:cx-r,x2:cx+r,z1:cz-r,z2:cz+r});
}
function cone(cx,cz,r,y,h,c,n=10){
  for(let i=0;i<n;i++){const a1=i/n*TAU,a2=(i+1)/n*TAU;
    face([[cx+Math.sin(a1)*r,y,cz+Math.cos(a1)*r],[cx+Math.sin(a2)*r,y,cz+Math.cos(a2)*r],[cx,y+h,cz]],c,.6+.4*Math.max(0,Math.cos((a1+a2)/2-Math.PI)));}
}
function sign(x,y,z,text,c='#ffffff',bg='#0e5a74',size=1){labels.push({x,y,z,text,c,bg,size});}
function windows(b,h,seedTone){
  const rows=Math.max(1,Math.floor(h/4.2)),glass=C('#bfe6f2');
  for(let r=0;r<rows;r++){const y=2.6+r*4.2;if(y>h-1.2)break;
    for(let x=b.x1+2.2;x<b.x2-1.4;x+=3.4){
      if(rnd()<.14)continue;
      quad(x,y-.95,b.z1-.06,x+1.7,y-.95,b.z1-.06,x+1.7,y+.95,b.z1-.06,x,y+.95,b.z1-.06,glass,1,{glow:true,bias:-.15});
      quad(x+1.7,y-.95,b.z2+.06,x,y-.95,b.z2+.06,x,y+.95,b.z2+.06,x+1.7,y+.95,b.z2+.06,glass,.55,{glow:true,bias:-.15});
    }
    for(let z=b.z1+2.2;z<b.z2-1.4;z+=3.6){
      if(rnd()<.2)continue;
      quad(b.x2+.06,y-.95,z,b.x2+.06,y-.95,z+1.7,b.x2+.06,y+.95,z+1.7,b.x2+.06,y+.95,z,glass,.82,{glow:true,bias:-.15});
      quad(b.x1-.06,y-.95,z+1.7,b.x1-.06,y-.95,z,b.x1-.06,y+.95,z,b.x1-.06,y+.95,z+1.7,glass,.68,{glow:true,bias:-.15});
    }}
}
const PASTEL=['#ffd9a0','#ffb3a7','#a8e0d8','#bcd8ff','#f6c6e8','#fff3b0','#c3e8b0','#ffc9d6','#d8ccff','#ffe5c4'].map(C);
const ROOFC=['#c65d4e','#8a5a44','#4e7d8a','#b04a5a','#6b7f59','#94553f'].map(C);
function building(cx,cz,w,d,h,c,o={}){
  const b=box(cx,cz,w,d,h,c,{top:mix(c,C('#ffffff'),.18)});
  if(o.flat){box(cx,cz,w+.7,d+.7,.7,mix(c,C('#000000'),.12),{y0:h,collide:false});}
  else prismRoof(cx,cz,w+1.1,d+1.1,h,rr(2,3.6),o.roof||pick(ROOFC));
  windows(b,h);
  // awning + door on the south face
  if(o.shop){const ac=o.awning||C('#e4572e');
    quad(b.x1+.6,3.4,b.z1-2.1,b.x2-.6,3.4,b.z1-2.1,b.x2-.6,4.3,b.z1,b.x1+.6,4.3,b.z1,ac,1.05);
    for(let x=b.x1+.6;x<b.x2-1;x+=2.2)quad(x,3.42,b.z1-2.12,x+1.1,3.42,b.z1-2.12,x+1.1,4.32,b.z1-.02,x,4.32,b.z1-.02,C('#ffffff'),1.05,{bias:-.1});
    quad(cx-1.3,0,b.z1-.08,cx+1.3,0,b.z1-.08,cx+1.3,3.1,b.z1-.08,cx-1.3,3.1,b.z1-.08,C('#274b5c'),1,{glow:true,bias:-.15});
    sign(cx,5.6,b.z1-.4,o.shop,'#ffffff',o.signBg||'#0e5a74',1.15);
  }
  return b;
}
function palm(x,z,s=1){
  const lean=rr(-.14,.14);
  for(let i=0;i<5;i++){const y=i*1.5*s;cyl(x+lean*i*i*.32*s,z,.34*s,1.6*s,C('#9a7250'),{n:7,y0:y,cap:false});}
  const tx=x+lean*5.1*s,ty=7.6*s;
  for(let i=0;i<8;i++){const a=i/8*TAU+rr(-.2,.2),L=rr(3.4,4.6)*s;
    const ex=tx+Math.sin(a)*L,ez=z+Math.cos(a)*L;
    face([[tx,ty,z],[tx+Math.sin(a+.5)*1.1*s,ty+.7*s,z+Math.cos(a+.5)*1.1*s],[ex,ty-1.7*s,ez]],C(i%2?'#2e9e5b':'#37b96a'),.95);
    face([[tx,ty,z],[ex,ty-1.7*s,ez],[tx+Math.sin(a-.5)*1.1*s,ty+.7*s,z+Math.cos(a-.5)*1.1*s]],C('#278a4e'),.8);}
  colliders.push({x1:x-.5,x2:x+.5,z1:z-.5,z2:z+.5});trees.push({x,z});
}
function tree(x,z,s=1){
  cyl(x,z,.32*s,2.6*s,C('#7a5638'),{n:7,cap:false});
  cone(x,z,2.5*s,2.2*s,3.4*s,C('#2f8f57'),9);
  cone(x,z,1.8*s,4.4*s,2.8*s,C('#37a866'),9);
  colliders.push({x1:x-.5,x2:x+.5,z1:z-.5,z2:z+.5});trees.push({x,z});
}
function lamp(x,z){
  cyl(x,z,.14,5.2,C('#33505e'),{n:6,cap:false});
  box(x,z,.85,.85,.85,C('#ffe9a8'),{y0:5.2,collide:false});
  lamps.push({x,z,y:5.6});
}
function bench(x,z,yaw=0){
  const dx=Math.sin(yaw),dz=Math.cos(yaw),px=dz,pz=-dx;
  for(const s of[-1,1])box(x+px*s*1.1,z+pz*s*1.1,.35,.9,.8,C('#5a4632'),{collide:false});
  quad(x-px*1.5,.85,z-pz*1.5,x+px*1.5,.85,z+pz*1.5,x+px*1.5+dx*.9,.85,z+pz*1.5+dz*.9,x-px*1.5+dx*.9,.85,z-pz*1.5+dz*.9,C('#a9744f'),1.05);
}

/* ---------- terrain, sea, roads ---------- */
(function buildGround(){
  // sea tiles (animated tint applied at render via glow flag trick: store base)
  for(let x=-280;x<280;x+=40)for(let z=-240;z<-56;z+=36)
    flat(x,z,x+40,Math.min(z+36,-56),-.55,C('#1b7fa8'),{bias:.6});
  flat(-280,-58,280,-40,-.12,C('#f2ddae'));                 // beach
  flat(-280,-42,280,-36,.02,C('#e8cf9c'));
  for(let x=-240;x<240;x+=40)for(let z=-36;z<190;z+=38)    // town grass
    flat(x,z,x+40,z+38,0,C((x+z)%80===0?'#79c46a':'#71ba62'),{bias:.5});
  // plaza checker near centre
  for(let i=0;i<8;i++)for(let j=0;j<6;j++)
    flat(-32+i*8,-16+j*6,-24+i*8,-10+j*6,.06,C((i+j)%2?'#e8dcc4':'#dcc9a8'));
  // roads + sidewalks + dashes
  const asphalt=C('#46525e'),walk=C('#cfd6d4'),line=C('#ffe9a8');
  for(const z of ROADS_Z){
    flat(-205,z-ROAD_W/2-2.4,205,z+ROAD_W/2+2.4,.05,walk);
    for(let x=-205;x<205;x+=26)flat(x,z-ROAD_W/2,x+26,z+ROAD_W/2,.09,asphalt);
    for(let x=-200;x<200;x+=9)flat(x,z-.35,x+4.5,z+.35,.13,line);
  }
  for(const x of ROADS_X){
    flat(x-ROAD_W/2-2.4,-36,x+ROAD_W/2+2.4,150,.05,walk);
    for(let z=-36;z<150;z+=26)flat(x-ROAD_W/2,z,x+ROAD_W/2,z+26,.09,asphalt);
    for(let z=-32;z<146;z+=9)flat(x-.35,z,x+.35,z+4.5,.13,line);
  }
  // crosswalks
  for(const x of ROADS_X)for(const z of ROADS_Z)
    for(let i=-2;i<=2;i++){flat(x+i*2.4-.8,z-ROAD_W/2-1.8,x+i*2.4+.8,z-ROAD_W/2+.4,.14,C('#f4f7f7'));
                           flat(x+i*2.4-.8,z+ROAD_W/2-.4,x+i*2.4+.8,z+ROAD_W/2+1.8,.14,C('#f4f7f7'));}
  // promenade
  flat(-205,-37,205,-34.5,.07,C('#e6d3ae'));
  for(let x=-200;x<205;x+=16)lamp(x,-35.6);
})();
/* bridge to the lighthouse island + pier + harbour dock */
(function bridge(){
  const deck=C('#5b6b78'),rail=C('#e4572e');
  for(let z=-36;z>-118;z-=10){
    const y1=bridgeY(z),y2=bridgeY(z-10);
    quad(53.5,y1,z,66.5,y1,z,66.5,y2,z-10,53.5,y2,z-10,deck,1.05);
    flat(59.6,z-10,60.4,z,Math.max(y1,y2)+.06,C('#ffe9a8'));
    for(const sx of[53.8,66.2]){
      quad(sx,y1+.9,z,sx,y1+.9,z-10,sx,y2+.9,z-10,sx,y2+.9,z,rail,1);
      cyl(sx,z,.16,1,C('#8a97a3'),{n:5,y0:y1,cap:false});
    }
    if(z%30===0){cyl(55,z,1.1,y1+7,C('#dfe7ea'),{n:8,y0:-2});cyl(65,z,1.1,y1+7,C('#dfe7ea'),{n:8,y0:-2});
      quad(55,y1+5,z,65,y1+5,z,65,y1+6.2,z,55,y1+6.2,z,C('#c65d4e'),1);}
  }
  // suspension cables (thin quads)
  for(let i=0;i<14;i++){const z=-40-i*5.6,y=bridgeY(z)+.9,ty=8.6-Math.abs(i-6.5)*.55;
    quad(53.8,y,z,53.8,ty,-76,53.9,ty,-76,53.9,y,z,C('#f4f7f7'),1,{a:.75});
    quad(66.2,y,z,66.2,ty,-76,66.1,ty,-76,66.1,y,z,C('#f4f7f7'),1,{a:.75});}
  cyl(60,-132,25,1.6,C('#8fce74'),{n:20,y0:-.6,top:C('#79c46a')});   // island
  cyl(60,-132,26.5,.8,C('#f2ddae'),{n:20,y0:-.9,top:C('#f2ddae')});
  // pier west
  for(let z=-38;z>-92;z-=9){quad(-38.5,1.1,z,-29.5,1.1,z,-29.5,1.1,z-9,-38.5,1.1,z-9,C('#a9744f'),1.05);
    cyl(-38,z,.3,2.4,C('#7a5638'),{n:6,y0:-1.2,cap:false});cyl(-30,z,.3,2.4,C('#7a5638'),{n:6,y0:-1.2,cap:false});}
  sign(-34,4.4,-52,'TURTLE PIER','#ffffff','#8a5a2e',1.1);
  // harbour dock + cranes
  flat(-168,-62,-84,-40,.35,C('#9aa7ad'));
  for(const cx of[-150,-118]){
    box(cx,-56,1.6,1.6,26,C('#e8a13a'),{collide:false});
    box(cx+9,-56,20,1.2,1.4,C('#e8a13a'),{y0:24.6,collide:false});
    box(cx+16,-56,.35,.35,11,C('#33505e'),{y0:13.6,collide:false});
    box(cx+16,-56,3.4,3.4,2.6,C('#c65d4e'),{y0:11,collide:false});
  }
  const contC=['#c65d4e','#4e7d8a','#e8a13a','#6b9e59','#7a6fc0'];
  for(let i=0;i<16;i++)box(-162+(i%8)*9.5,-46-Math.floor(i/8)*6,8,4.6,3.2,C(contC[i%5]),{y0:.35});
  sign(-126,8,-41,'HARBOR','#ffffff','#33505e',1.2);
})();
function bridgeY(z){ if(z>-40)return 0; if(z<-112)return 1; const t=(-40-z)/72; return Math.sin(t*Math.PI)*3.4+.4; }
function groundY(x,z){
  if(x>52&&x<68&&z<-34&&z>-120)return bridgeY(z);
  if(dist2(x,z,60,-132)<25*25)return 1;
  if(x>-39&&x<-29&&z<-36&&z>-94)return 1.1;
  if(x>-168&&x<-84&&z>-62&&z<-40)return .35;
  return 0;
}
const inWater=(x,z)=>z<-56&&groundY(x,z)===0&&dist2(x,z,60,-132)>27*27;

/* ---------- town buildings & landmarks ---------- */
const SHOPS=[['SUNNY MART','#0e8a5f'],['CAFÉ SOL','#b04a5a'],['BAKERY','#c47b2e'],['SURF SHOP','#0e7d9e'],
 ['HOTEL CORAL','#7a4a9e'],['MARKET','#4a8a3a'],['BOOKS','#5a6fc0'],['PIZZA','#c0392b'],['FLOWERS','#d6608a'],
 ['BIKES','#2e8a8a'],['ICE CREAM','#e88ab0'],['ARCADE','#6a3ad6'],['SUSHI','#33505e'],['GYM','#8a8a3a']];
(function town(){
  let shopI=0;
  const blocks=[];
  for(let i=0;i<ROADS_X.length-1;i++)for(let j=0;j<ROADS_Z.length-1;j++)
    blocks.push([ROADS_X[i]+ROAD_W/2+3,ROADS_X[i+1]-ROAD_W/2-3,ROADS_Z[j]+ROAD_W/2+3,ROADS_Z[j+1]-ROAD_W/2-3]);
  blocks.push([-196,-152,-16,10],[152,196,-16,60],[-196,-152,30,110],[152,196,70,140],[-120,120,132,168]);
  for(const[x1,x2,z1,z2]of blocks){
    const cols=Math.max(1,Math.floor((x2-x1)/24)),rows=Math.max(1,Math.floor((z2-z1)/22));
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      if(rnd()<.16){ // pocket park
        const px=x1+(i+.5)*(x2-x1)/cols,pz=z1+(j+.5)*(z2-z1)/rows;
        flat(px-9,pz-8,px+9,pz+8,.05,C('#8fce74'));
        tree(px-5,pz-3,rr(.9,1.3));tree(px+5,pz+3,rr(.9,1.2));bench(px,pz,rr(0,3));
        for(let f=0;f<10;f++)box(px+rr(-8,8),pz+rr(-7,7),.5,.5,.55,C(pick(['#ff6b9d','#ffd166','#ff8c42','#c77dff'])),{collide:false});
        continue;
      }
      const cx=x1+(i+.5)*(x2-x1)/cols+rr(-2,2),cz=z1+(j+.5)*(z2-z1)/rows+rr(-2,2);
      const w=rr(13,19),d=rr(12,17),h=rr(8,26)*(cz>90?1.25:1);
      const isShop=j===0&&shopI<SHOPS.length&&rnd()<.75;
      building(cx,cz,w,d,h,pick(PASTEL),{flat:rnd()<.35,
        shop:isShop?SHOPS[shopI][0]:null,signBg:isShop?SHOPS[shopI][1]:null,
        awning:C(pick(['#e4572e','#0e8a5f','#d6608a','#2e7dc6','#e8a13a']))});
      if(isShop)shopI++;
      if(rnd()<.6)palm(cx+w/2+2.6,cz-d/2-1,rr(.8,1.1));
      if(rnd()<.4)tree(cx-w/2-2.6,cz+d/2+1,rr(.8,1.1));
    }
  }
  // Sunny Mart — the enterable convenience store (bigger, glowing)
  building(STORE.x,STORE.z+4,24,15,9,C('#fff3d6'),{flat:true,shop:'SUNNY MART',signBg:'#0e8a5f',awning:C('#0e8a5f')});
  quad(STORE.x-9,.2,STORE.z-3.6,STORE.x+9,.2,STORE.z-3.6,STORE.x+9,3.6,STORE.z-3.6,STORE.x-9,3.6,STORE.z-3.6,C('#cdeffb'),1,{glow:true,bias:-.2});
  sign(STORE.x,8.2,STORE.z-4,'★ SUNNY MART ★','#ffffff','#0e8a5f',1.5);
  // Hotel Coral + Café Sol landmarks for quests
  building(HOTEL.x,HOTEL.z+5,22,15,30,C('#f6d8e8'),{flat:true,shop:'HOTEL CORAL',signBg:'#7a4a9e',awning:C('#7a4a9e')});
  building(CAFE.x,CAFE.z+5,18,13,10,C('#ffe5c4'),{shop:'CAFÉ SOL',signBg:'#b04a5a',awning:C('#b04a5a')});
  for(let i=0;i<5;i++){const x=CAFE.x-8+i*4;cyl(x,CAFE.z-6,.12,2.6,C('#8a97a3'),{n:5,cap:false});
    cone(x,CAFE.z-6,2,2.6,1.1,C(i%2?'#ff8c66':'#ffd166'),8);bench(x,CAFE.z-4.4,Math.PI);}
  // clock tower at the plaza
  box(0,44,9,9,34,C('#f2e3c4'),{});prismRoof(0,44,11,11,34,7,C('#4e7d8a'));
  cyl(0,44,.3,5,C('#33505e'),{n:6,y0:40,cap:false});
  quad(-3,26,39.4,3,26,39.4,3,32,39.4,-3,32,39.4,C('#ffffff'),1,{glow:true,bias:-.2});
  sign(0,38.5,39,'TURTLE BAY','#ffffff','#0e5a74',1.3);
  // market stalls along the plaza
  for(let i=0;i<6;i++){const x=-27+i*11,z=-13.5;
    box(x,z,6,3.4,2.2,C('#a9744f'),{});
    quad(x-3.6,4.6,z-2.6,x+3.6,4.6,z-2.6,x+3.6,5.6,z+2.2,x-3.6,5.6,z+2.2,C(pick(['#e4572e','#ffd166','#37b96a','#ff6b9d','#4cc9f0'])),1.05);
    for(let p=0;p<6;p++)box(x-2.4+p,z-1,.8,.8,.8,C(pick(['#ff8c42','#ffd166','#7bc950','#ff6b6b','#c77dff'])),{y0:2.2,collide:false});}
  sign(0,8,-15,'MORNING MARKET','#ffffff','#c47b2e',1.1);
  // beach umbrellas, towels, lifeguard tower, volleyball
  for(let i=0;i<14;i++){const x=-190+i*27+rr(-5,5),z=rr(-52,-44);
    cyl(x,z,.1,2.8,C('#f4f7f7'),{n:5,cap:false});
    cone(x,z,2.6,2.8,1,C(pick(['#ff6b6b','#ffd166','#4cc9f0','#ff9fbe','#95d5b2'])),9);
    flat(x-1.4,z+1.6,x+1.4,z+4.6,.04,C(pick(['#ff8fab','#90e0ef','#ffe66d','#b8f1cc'])));}
  box(96,-46,4,4,6,C('#ffffff'),{});prismRoof(96,-46,5.4,5.4,6,1.8,C('#e4572e'));
  sign(96,8.6,-48.4,'LIFEGUARD','#ffffff','#c0392b',.9);
  for(const sx of[-1,1])cyl(120+sx*7,-47,.12,3,C('#8a97a3'),{n:5,cap:false});
  quad(113,1.6,-47,127,1.6,-47,127,3,-47,113,3,-47,C('#ffffff'),1,{a:.45});
  // palms along promenade + street trees + lamps at intersections
  for(let x=-196;x<=196;x+=17){if(Math.abs(x-60)>9)palm(x+rr(-2,2),-39.5,rr(.95,1.25));}
  for(const x of ROADS_X)for(const z of ROADS_Z){lamp(x-9,z-9);lamp(x+9,z+9);}
  for(let i=0;i<46;i++){const x=pick(ROADS_X)+pick([-11,11]),z=rr(-14,142);if(rnd()<.5)tree(x,z,rr(.8,1.15));else palm(x,z,rr(.8,1.05));}
  // mountains + windmill north
  for(let i=0;i<9;i++){const x=-260+i*66,h=52+((i*37)%44);
    face([[x-52,0,215],[x+52,0,215],[x,h,238]],C(i%2?'#5d8a72':'#4e7d66'),.9);
    face([[x-13,h*.72,228],[x+13,h*.72,228],[x,h,238]],C('#f4f9f7'),1);}
  cyl(-176,150,4.5,17,C('#f2e3c4'),{n:10,collide:true});cone(-176,150,5.6,17,5,C('#c65d4e'),10);
  sign(-176,24,144,'WINDMILL HILL','#ffffff','#5a6e46',1);
  // ferris wheel supports (wheel itself is dynamic)
  for(const s of[-1,1]){quad(FERRIS.x+s*11,0,FERRIS.z,FERRIS.x+s*10,0,FERRIS.z+1,FERRIS.x,19,FERRIS.z,FERRIS.x,19,FERRIS.z,C('#e8eef2'),.9);}
  box(FERRIS.x,FERRIS.z,16,7,4.5,C('#ff8fab'),{});sign(FERRIS.x,7,FERRIS.z-4.2,'FERRIS WHEEL','#ffffff','#d6608a',1.25);
  // lighthouse tower (striped) + keeper cottage
  cyl(LIGHTHOUSE.x,LIGHTHOUSE.z,4.6,26,C('#ffffff'),{n:14,y0:1,stripe:C('#e4572e'),collide:true});
  cyl(LIGHTHOUSE.x,LIGHTHOUSE.z,3.4,4.4,C('#ffe9a8'),{n:12,y0:27,glow:true});
  cone(LIGHTHOUSE.x,LIGHTHOUSE.z,4.6,31.4,4.6,C('#33505e'),12);
  building(LIGHTHOUSE.x+13,LIGHTHOUSE.z+4,11,9,6,C('#fff3d6'),{shop:null});
  sign(LIGHTHOUSE.x,36,LIGHTHOUSE.z,'LIGHTHOUSE','#ffffff','#c0392b',1.2);
  // boats in the harbour (static hulls; bobbing sailboats are dynamic)
  for(let i=0;i<5;i++){const x=-158+i*17,z=-76-(i%2)*12;
    box(x,z,9,3.6,2.2,C(pick(['#e4572e','#4cc9f0','#ffd166','#95d5b2','#ff8fab'])),{y0:-.4,collide:false});
    cyl(x,z,.14,8,C('#8a97a3'),{n:5,y0:1.6,cap:false});
    face([[x,9.4,z],[x,2.4,z],[x+4.6,2.4,z]],C('#ffffff'),1);}
})();

/* ---------- Sunny Mart interior (built far away at 600,600) ---------- */
const IN={x:600,z:600};
const inColliders=[];
(function interior(){
  const{x,z}=IN;
  flat(x-15,z-11,x+15,z+11,0,C('#e8e2d2'),{bias:.5});
  for(let i=0;i<10;i++)for(let j=0;j<7;j++)if((i+j)%2)flat(x-15+i*3,z-11+j*3.14,x-12+i*3,z-7.86+j*3.14,.03,C('#d8e6dd'));
  // walls (inside faces) + ceiling beams
  quad(x-15,0,z+11,x+15,0,z+11,x+15,7,z+11,x-15,7,z+11,C('#fdf6e3'),.92);
  quad(x+15,0,z-11,x-15,0,z-11,x-15,7,z-11,x+15,7,z-11,C('#eaf4ec'),.8);
  quad(x-15,0,z-11,x-15,0,z+11,x-15,7,z+11,x-15,7,z-11,C('#f3ecd9'),.85);
  quad(x+15,0,z+11,x+15,0,z-11,x+15,7,z-11,x+15,7,z+11,C('#e2efe4'),.75);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)
    flat(x-15+i*5,z-11+j*5.5,x-10+i*5,z-5.5+j*5.5,7.4,C('#ffffff'),{bias:.5});
  for(let i=-2;i<=2;i++)box(x+i*6,z,1,22,.5,C('#ffe9a8'),{y0:6.7,collide:false});
  sign(x,6.1,z+10.4,'★ SUNNY MART ★','#ffffff','#0e8a5f',1.15);
  // shelf aisles with colourful products
  const prod=['#ff6b6b','#ffd166','#4cc9f0','#95d5b2','#ff9fbe','#c77dff','#ff8c42','#90e0ef'];
  for(const ax of[-9.5,-3.5,2.5]){
    box(x+ax,z+1,2.2,13,3.4,C('#f4f7f7'),{collide:false});
    inColliders.push({x1:x+ax-1.3,x2:x+ax+1.3,z1:z-5.7,z2:z+7.7});
    for(let lvl=0;lvl<3;lvl++)for(let p=0;p<11;p++){
      const pz=z-4.6+p*1.12,pc=C(prod[((p+lvl*3+((ax*10)|0))%8+8)%8]);
      box(x+ax-1.25,pz,.55,.8,.95,pc,{y0:.55+lvl*1.12,collide:false});
      box(x+ax+1.25,pz,.55,.8,.95,C(prod[(p+lvl+4)%8]),{y0:.55+lvl*1.12,collide:false});
    }
    sign(x+ax,4.3,z-5.4,ax<-6?'SNACKS':ax<0?'DRINKS':'FRESH','#ffffff','#0e8a5f',.85);
  }
  // glowing fridges along the back wall
  for(let i=0;i<5;i++){const fx=x-12+i*5.4;
    box(fx,z+9.6,4.6,1.8,5,C('#dff6ff'),{collide:false});
    quad(fx-1.9,.5,z+8.65,fx+1.9,.5,z+8.65,fx+1.9,4.6,z+8.65,fx-1.9,4.6,z+8.65,C('#bfeaff'),1,{glow:true,bias:-.2});
    for(let p=0;p<4;p++)box(fx-1.4+p*.95,z+8.4,.6,.5,1.1,C(prod[(i+p)%8]),{y0:1.4,collide:false});}
  inColliders.push({x1:x-14.5,x2:x+11,z1:z+8.4,z2:z+11});
  // checkout counter + register + parcel stack
  box(x+10.5,z+4,7,2.6,2.3,C('#0e8a5f'),{collide:false});
  inColliders.push({x1:x+6.8,x2:x+14.2,z1:z+2.6,z2:z+5.4});
  box(x+12.6,z+4,1.7,1.3,1.2,C('#33505e'),{y0:2.3,collide:false});
  quad(x+11.9,3.1,z+3.3,x+13.3,3.1,z+3.3,x+13.3,4,z+3.3,x+11.9,4,z+3.3,C('#bfeaff'),1,{glow:true,bias:-.2});
  for(let i=0;i<4;i++)box(x+12.4,z+6.8-(i%2)*1.6,1.7,1.5,1.2,C('#d9a05b'),{y0:Math.floor(i/2)*1.25,collide:false});
  sign(x+7.6,5.4,z+2.4,'CHECKOUT','#ffffff','#0e8a5f',.8);
  // entrance mat + posters + plant
  flat(x+8,z-11,x+13,z-8.6,.05,C('#0e8a5f'));
  sign(x+10.5,4.6,z-10.4,'EXIT →','#ffffff','#33505e',1);
  for(let i=0;i<3;i++)quad(x-14.8,2.6,z-6+i*5,x-14.8,2.6,z-2.6+i*5,x-14.8,5.4,z-2.6+i*5,x-14.8,5.4,z-6+i*5,
    C(['#ffd166','#ff9fbe','#90e0ef'][i]),.9,{glow:true,bias:-.15});
  cyl(x-13,z-9,1,1.4,C('#c65d4e'),{n:9});cone(x-13,z-9,1.5,1.4,2.6,C('#37a866'),9);
})();

/* ---------- game state ---------- */
const G={
  mode:'title',inside:false,time:10.2,day:1,coins:35,energy:82,level:1,xp:0,
  quest:0,qCount:0,questTimer:0,msg:'',msgT:0,dialog:null,mapOpen:false,help:false,
  camYaw:0,camPitch:.34,camDist:17,driveView:0,muted:false,shake:0,flash:0,
  rod:false,coffee:0,snacks:0,photoDone:{},shellsGot:0,starsGot:0,fishGot:0,deliveries:0,
  fishing:0,fishBite:0,passenger:false,raceT:0,started:false,playT:0,
};
const player={x:2,z:-16,y:0,vy:0,yaw:0,speed:0,walk:0,inCar:false,inBoat:false,swim:false};
const car={x:11,z:-31,yaw:Math.PI/2,speed:0,steer:0,color:C('#e4572e')};
const boat={x:-96,z:-72,yaw:-.6,speed:0};
const keys={};let mouseDrag=null;
const NPC_DEFS=[['Mia','#ff6b9d','store'],['Leo','#4cc9f0','cafe'],['Sofia','#ffd166','beach'],['Ben','#95d5b2','harbor'],
 ['Ava','#c77dff','plaza'],['Noah','#ff8c42','hotel'],['Luna','#90e0ef','ferris'],['Eli','#f4a261','market'],
 ['Ivy','#7bc950','park'],['Sam','#e76f9a','pier'],['Zoe','#64dfdf','beach'],['Max','#b8b8ff','tower'],
 ['Ruby','#ff5d5d','market'],['Finn','#5ec8a8','lighthouse']];
const npcs=NPC_DEFS.map((d,i)=>({name:d[0],color:C(d[1]),home:d[2],
  x:0,z:0,yaw:rr(0,TAU),t:rr(0,20),walk:rr(0,6),tx:0,tz:0,speed:rr(1.6,2.6)}));
const HOME_POS={cafe:[-18,-2],beach:[30,-46],harbor:[-112,-44],plaza:[-6,-8],hotel:[-56,-18],ferris:[-140,-36],
 market:[8,-16],park:[-35,45],pier:[-34,-66],tower:[8,36],lighthouse:[52,-122],store:[0,0]};
for(const n of npcs){const h=HOME_POS[n.home]||[0,0];n.x=h[0]+rr(-6,6);n.z=h[1]+rr(-4,4);n.tx=n.x;n.tz=n.z;}
const mia={name:'Mia',color:C('#ff6b9d'),x:IN.x+11.2,z:IN.z+1.6,yaw:Math.PI,walk:0};
const traffic=[];
for(let i=0;i<9;i++){const horiz=i<6;traffic.push({horiz,road:horiz?pick(ROADS_Z):pick(ROADS_X),
  pos:rr(-180,180),dir:rnd()<.5?1:-1,lane:3.1,speed:rr(9,15),color:C(pick(['#4cc9f0','#ffd166','#95d5b2','#ff8fab','#c77dff','#f4f7f7','#ff8c42']))});}
const shells=[],stars=[];
for(let i=0;i<14;i++)shells.push({x:-185+i*28+rr(-6,6),z:rr(-54,-43),got:false,ph:rr(0,TAU)});
for(const[x,z,y]of[[0,44,43],[-152,-44,26],[60,-132,34],[-176,150,24],[96,-46,9],[-34,-90,4],[140,120,20],[-126,-52,16]])
  stars.push({x,z,y,got:false,ph:rr(0,TAU)});
const PHOTO_SPOTS=[{id:'lighthouse',name:'Lighthouse',x:60,z:-112},{id:'ferris',name:'Ferris Wheel',x:-132,z:-38},
 {id:'tower',name:'Clock Tower',x:0,z:24},{id:'harbor',name:'Harbor Cranes',x:-112,z:-36},{id:'windmill',name:'Windmill Hill',x:-160,z:132}];
const RACE_PTS=[[0,-28],[70,-28],[70,20],[0,20],[-70,20],[-70,-28]];

/* ---------- the Wandering Turtle: this town sails on a giant sea turtle ---------- */
(function turtle(){
  // shell rim: huge curved plates ringing the town island
  for(let i=0;i<26;i++){const a=i/26*TAU;
    const cx=Math.sin(a)*228,cz=38+Math.cos(a)*196;
    if(cz<-58)continue; // keep the beach open to the sea
    const c=C(i%2?'#3f7d5a':'#4c8a63');
    face([[cx-16,-2,cz],[cx+16,-2,cz],[cx+11,13,cz+Math.cos(a)*-7],[cx-11,13,cz+Math.cos(a)*-7]],c,.95);
    face([[cx-11,13,cz+Math.cos(a)*-7],[cx+11,13,cz+Math.cos(a)*-7],[cx,20,cz+Math.cos(a)*-13]],mix(c,C('#ffd166'),.22),1.05);
  }
  // the turtle's head, surfacing south-west, watching the town
  const hx=-196,hz=-118;
  cyl(hx,hz,17,13,C('#4c9a6e'),{n:16,y0:-7,top:C('#5cab7d')});
  cyl(hx+4,hz-13,9,8,C('#5cab7d'),{n:14,y0:-4,top:C('#6fbc8c')});
  for(const s of[-1,1]){box(hx+s*7.5,hz-19,3.4,1.6,3.4,C('#12242e'),{y0:4.6,collide:false});
    box(hx+s*7.5,hz-19.9,1.2,.5,1.2,C('#ffffff'),{y0:6.4,collide:false});}
  quad(hx-6,1.8,hz-21.6,hx+6,1.8,hz-21.6,hx+4,3.4,hz-21.8,hx-4,3.4,hz-21.8,C('#2e6b4a'),1);
  cone(hx,hz+2,10,6,9,C('#3f7d5a'),12); // shell crest on the head
  sign(hx,17,hz-6,'OLD MOTHER TURTLE','#ffffff','#2e6b4a',1.3);
  // giant flippers paddling east and west
  for(const s of[-1,1]){const fx=s*252,fz=-66;
    face([[fx-s*30,-3,fz+16],[fx+s*26,-6,fz-6],[fx+s*34,-8,fz-34],[fx-s*8,-4,fz-26]],C('#4c9a6e'),.95);
    face([[fx-s*30,-3,fz+16],[fx-s*8,-4,fz-26],[fx-s*34,-2,fz-8]],C('#5cab7d'),1);}
  // two great sail masts: the town literally sets sail
  for(const[mx,mz]of[[-96,96],[118,96]]){
    cyl(mx,mz,1.1,58,C('#7a5638'),{n:9,collide:true});
    face([[mx,56,mz],[mx,20,mz],[mx+30,24,mz]],C('#fff6e0'),1);
    face([[mx,52,mz],[mx,26,mz],[mx-22,29,mz]],C('#ffb3a7'),.92);
    face([[mx,56,mz],[mx+13,53.4,mz],[mx,50.8,mz]],C('#e4572e'),1); // pennant
    sign(mx+8,44,mz-1,'✦','#c0392b','#fff6e0',2.2);
  }
  // floating islets with waterfalls, drifting above the bay
  window.__islets=[[-150,64,-150,20],[150,78,-170,26],[30,92,-210,32],[-40,58,190,18],[190,66,60,16]];
  for(const[ix,iy,iz,ir]of window.__islets){
    cyl(ix,iz,ir,5,C('#79c46a'),{n:14,y0:iy,top:C('#8fce74')});
    cone(ix,iz,ir*.92,iy-16,16,C('#8a7a68'),12);
    quad(ix-ir*.24,iy-26,iz+ir*.8,ix+ir*.24,iy-26,iz+ir*.8,ix+ir*.24,iy+2,iz+ir*.8,ix-ir*.24,iy+2,iz+ir*.8,C('#bfeaff'),1,{a:.55,glow:true});
    cone(ix-ir*.4,iz,4,iy+5,7,C('#2f8f57'),9);cone(ix+ir*.45,iz+ir*.2,3.4,iy+5,6,C('#37a866'),9);
  }
  // cable-car line: clock tower -> windmill hill (rideable)
  sign(14,10,36,'CABLE CAR','#ffffff','#7a4a9e',1.1);
  box(14,36,7,7,6,C('#c9b8ff'),{});prismRoof(14,36,8.4,8.4,6,2.4,C('#7a4a9e'));
})();
/* tide + wind state: the town's signature mechanics */
G.tide=0;G.wind=0;G.windT=40;G.ribbons=[];G.bells=0;G.riding=0;G.rideT=0;
const BELLS=[{x:0,z:36,name:'Plaza Bell'},{x:-152,z:-36,name:'Ferris Bell'},{x:60,z:-120,name:'Lighthouse Bell'},{x:-176,z:142,name:'Windmill Bell'}];
for(const b of BELLS){cyl(b.x,b.z,.5,7,C('#8a6a3a'),{n:7,collide:true});
  cone(b.x,b.z,1.7,5.4,2.2,C('#ffd166'),10);sign(b.x,9,b.z,'🔔 '+b.name,'#ffffff','#8a6a3a',.85);}

/* ---------- quests: a chain that tours the whole turtle ---------- */
const QUESTS=[
 {title:'A Parcel for the Lighthouse',desc:'Enter Sunny Mart and talk to Mia (E)',target:()=>[STORE.doorX,STORE.doorZ]},
 {title:'A Parcel for the Lighthouse',desc:'Deliver the moon parcel to the lighthouse keeper — drive the bridge!',target:()=>[52,-122]},
 {title:'Tide Pearls',desc:'Collect 5 tide pearls on the beach before the tide returns',target:()=>{const s=shells.find(s=>!s.got);return s?[s.x,s.z]:[0,-48];}},
 {title:'Taxi for Luna',desc:'Pick Luna up at Hotel Coral (in your car)',target:()=>[-56,-20]},
 {title:'Taxi for Luna',desc:'Drive Luna to the Ferris Wheel',target:()=>[-140,-36]},
 {title:'Ring the Tide Bells',desc:'Ring 4 tide bells so the turtle sets sail (E at each bell)',target:()=>{const b=BELLS[G.bells]||BELLS[3];return[b.x,b.z];}},
 {title:'Harbour Sprint',desc:'Race through 6 checkpoint rings around town',target:()=>RACE_PTS[Math.min(G.qCount,5)]},
 {title:'Postcards of Turtle Bay',desc:'Photograph 3 landmarks (Q at a viewpoint)',target:()=>{const p=PHOTO_SPOTS.find(p=>!G.photoDone[p.id]);return p?[p.x,p.z]:[0,0];}},
 {title:'Pier Fishing',desc:'Catch 3 fish from Turtle Pier (E to cast, E again when it bites!)',target:()=>[PIER.x,PIER.z]},
 {title:'Free Roam — Turtle Bay',desc:'Deliveries, fishing, photos, stars… the turtle sails on!',target:()=>[0,-16]},
];
function questTarget(){return QUESTS[G.quest].target();}
function say(t,sec=4){G.msg=t;G.msgT=sec;}
function reward(coins,xp,text){G.coins+=coins;G.xp+=xp;G.flash=1;sfx('coin');
  if(G.xp>=G.level*120){G.level++;say(`⭐ Level ${G.level}! ${text}  +${coins} coins`,5);}
  else say(`${text}  +${coins} coins`,5);}
function advanceQuest(){G.quest=Math.min(G.quest+1,QUESTS.length-1);G.qCount=0;G.raceT=0;sfx('quest');}

/* ---------- tiny synth audio (all generated, no files) ---------- */
let AC=null,engineOsc=null,engineGain=null;
function audio(){if(AC||G.muted)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}}
function tone(f,d=.16,type='sine',v=.12,slide=0){if(!AC||G.muted)return;const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),AC.currentTime+d);
  g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);
  o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}
function sfx(kind){if(!AC)return;
  if(kind==='coin'){tone(988,.1,'square',.06);setTimeout(()=>tone(1319,.18,'square',.06),70);}
  else if(kind==='quest'){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.22,'triangle',.11),i*95));}
  else if(kind==='bell'){tone(1568,1.4,'sine',.16);tone(2093,1,'sine',.07);}
  else if(kind==='splash'){tone(300,.3,'sine',.08,-180);}
  else if(kind==='horn'){tone(392,.35,'square',.07);tone(494,.35,'square',.05);}
  else if(kind==='pop'){tone(660,.09,'triangle',.1,240);}
  else if(kind==='fish'){tone(880,.12,'triangle',.1);setTimeout(()=>tone(1175,.2,'triangle',.1),110);}}
function engineSound(on,speed){if(!AC)return;
  if(on&&!engineOsc){engineOsc=AC.createOscillator();engineGain=AC.createGain();
    engineOsc.type='sawtooth';engineGain.gain.value=.025;
    const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=420;
    engineOsc.connect(f).connect(engineGain).connect(AC.destination);engineOsc.start();}
  if(engineOsc){engineOsc.frequency.value=55+Math.abs(speed)*4.2;
    engineGain.gain.value=on?.022+Math.abs(speed)*.0007:0;}}

/* ---------- renderer ---------- */
let cam={x:0,y:14,z:-52,yaw:0,pitch:.3,fov:820};
let dynFaces=[],dynLabels=[];
function dface(p,c,s=1,o={}){dynFaces.push({p,c,s,glow:!!o.glow,a:o.a??1,bias:o.bias||0});}
function dbox(cx,cy,cz,w,h,d,yaw,c,o={}){
  const cs=Math.cos(yaw),sn=Math.sin(yaw),hw=w/2,hd=d/2;
  const P=(lx,ly,lz)=>[cx+lx*cs+lz*sn,cy+ly,cz-lx*sn+lz*cs];
  const top=o.top||c;
  dface([P(-hw,h,-hd),P(hw,h,-hd),P(hw,h,hd),P(-hw,h,hd)],top,1.1,o);
  dface([P(-hw,0,-hd),P(hw,0,-hd),P(hw,h,-hd),P(-hw,h,-hd)],c,1,o);
  dface([P(hw,0,hd),P(-hw,0,hd),P(-hw,h,hd),P(hw,h,hd)],c,.55,o);
  dface([P(hw,0,-hd),P(hw,0,hd),P(hw,h,hd),P(hw,h,-hd)],c,.82,o);
  dface([P(-hw,0,hd),P(-hw,0,-hd),P(-hw,h,-hd),P(-hw,h,hd)],c,.68,o);
}
function dsphere(cx,cy,cz,r,c){
  for(let i=0;i<8;i++){const a1=i/8*TAU,a2=(i+1)/8*TAU;
    dface([[cx+Math.sin(a1)*r,cy,cz+Math.cos(a1)*r],[cx+Math.sin(a2)*r,cy,cz+Math.cos(a2)*r],[cx,cy+r,cz]],c,.95);
    dface([[cx+Math.sin(a2)*r,cy,cz+Math.cos(a2)*r],[cx+Math.sin(a1)*r,cy,cz+Math.cos(a1)*r],[cx,cy-r,cz]],c,.7);}
}
function drawCharacter(x,y,z,yaw,color,walk,moving,scale=1,hat='#e4572e'){
  const s=scale,sw=moving?Math.sin(walk)*.55:0,bob=moving?Math.abs(Math.sin(walk))*.14:Math.sin(G.playT*2+x)*.03;
  const skin=C('#f2c49b'),pants=C('#33505e');
  for(const side of[-1,1]){
    const lx=side*.34*s,lz=(side<0?sw:-sw)*s;
    const cs=Math.cos(yaw),sn=Math.sin(yaw);
    dbox(x+lx*cs+lz*sn,y+bob,z-lx*sn+lz*cs,.52*s,1.5*s,.52*s,yaw,pants);
    dbox(x+lx*cs+(lz+.18*s)*sn,y+bob,z-lx*sn+(lz+.18*s)*cs,.56*s,.34*s,.95*s,yaw,C('#f4f7f7'));
  }
  dbox(x,y+1.45*s+bob,z,1.25*s,1.55*s,.78*s,yaw,color);                       // torso
  dbox(x-Math.sin(yaw)*.55*s,y+1.7*s+bob,z-Math.cos(yaw)*.55*s,1.0*s,1.25*s,.45*s,yaw,C('#ffd166')); // backpack
  for(const side of[-1,1]){
    const lx=side*.85*s,lz=(side<0?-sw:sw)*.8*s,cs=Math.cos(yaw),sn=Math.sin(yaw);
    dbox(x+lx*cs+lz*sn,y+1.55*s+bob,z-lx*sn+lz*cs,.42*s,1.35*s,.42*s,yaw,color);
    dbox(x+lx*cs+lz*sn,y+1.18*s+bob,z-lx*sn+lz*cs,.44*s,.4*s,.44*s,yaw,skin);
  }
  dsphere(x,y+3.55*s+bob,z,.62*s,skin);                                      // head
  dbox(x,y+3.95*s+bob,z,1.15*s,.34*s,1.15*s,yaw,C(hat));                     // cap
  dbox(x+Math.sin(yaw)*.75*s,y+3.82*s+bob,z+Math.cos(yaw)*.75*s,.95*s,.14*s,.8*s,yaw,C(hat));
  // soft shadow
  const gy=groundY(x,z);
  dface([[x-1.1,gy+.06,z-1.1],[x+1.1,gy+.06,z-1.1],[x+1.1,gy+.06,z+1.1],[x-1.1,gy+.06,z+1.1]],C('#1d3a2a'),1,{a:.28,bias:-.3});
}
function drawCar(x,y,z,yaw,color,steer=0,taxi=false){
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  const L=(lx,lz)=>[x+lx*cs+lz*sn,z-lx*sn+lz*cs];
  dface([[x-2.6,y+.07,z-2.6],[x+2.6,y+.07,z-2.6],[x+2.6,y+.07,z+2.6],[x-2.6,y+.07,z+2.6]],C('#1d2a33'),1,{a:.3,bias:-.3});
  dbox(x,y+.55,z,3.4,1.15,6.4,yaw,color,{top:mix(color,C('#ffffff'),.15)});
  dbox(x-Math.sin(yaw)*.2,y+1.65,z-Math.cos(yaw)*.2,3.0,1.25,3.4,yaw,C('#8fd4ee'),{top:color,glow:true});
  for(const[lx,lz]of[[-1.75,2.05],[1.75,2.05],[-1.75,-2.05],[1.75,-2.05]]){
    const[wx,wz]=L(lx,lz);
    dbox(wx,y+.1,wz,.75,1.15,1.15,yaw+(lz>0?steer:0),C('#1c242c'));
    dbox(wx,y+.42,wz,.82,.55,.55,yaw+(lz>0?steer:0),C('#dfe7ea'));
  }
  for(const side of[-1,1]){const[hx,hz]=L(side*1.15,3.25);
    dbox(hx,y+.95,hz,.85,.5,.22,yaw,C('#fff3b0'),{glow:true});}
  const[tx,tz]=L(0,-3.25);dbox(tx,y+.95,tz,2.4,.42,.2,yaw,C('#ff5d5d'),{glow:true});
  if(taxi){dbox(x,y+3.0,z,1.7,.62,.9,yaw,C('#ffd166'),{glow:true});
    dynLabels.push({x,y:y+4.3,z,text:'TAXI',c:'#5a4300',bg:'#ffd166',size:.8});}
}
function skyColors(){
  const t=G.time; // 0..24
  const day=clamp(Math.sin((t-6)/12*Math.PI),0,1);
  const dusk=clamp(1-Math.abs(t-18.6)/1.9,0,1)+clamp(1-Math.abs(t-6.2)/1.6,0,1)*.7;
  const top=mix(mix(C('#0a1830'),C('#2e7dc6'),day),C('#5a4a8a'),clamp(dusk,0,1)*.55);
  const hor=mix(mix(C('#16283f'),C('#bfe8f7'),day),C('#ff9e64'),clamp(dusk,0,1));
  return{day,dusk:clamp(dusk,0,1),top,hor,dark:1-day};
}
function render(){
  const sky=skyColors();
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,css(sky.top));g.addColorStop(.62,css(sky.hor));g.addColorStop(1,css(mix(sky.hor,C('#1b7fa8'),.35)));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // sun / moon / stars / clouds (screen-space sky, parallax by yaw)
  const sunA=(G.time-6)/12*Math.PI;
  const sunX=W/2+Math.cos(sunA)*430-(cam.yaw%TAU)*36,sunY=430-Math.sin(sunA)*360;
  if(sky.day>.02){const rg=ctx.createRadialGradient(sunX,sunY,8,sunX,sunY,150);
    rg.addColorStop(0,'rgba(255,244,190,.95)');rg.addColorStop(.25,'rgba(255,205,110,.55)');rg.addColorStop(1,'rgba(255,180,90,0)');
    ctx.fillStyle=rg;ctx.fillRect(sunX-160,sunY-160,320,320);
    ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(sunX,sunY,34,0,TAU);ctx.fill();}
  if(sky.dark>.25){ctx.fillStyle='rgba(255,255,255,.9)';
    for(let i=0;i<110;i++){const sx=(i*173.3)%W,sy=(i*97.7)%330;
      ctx.globalAlpha=sky.dark*(.35+.65*((i*37)%10)/10);ctx.fillRect(sx,sy,2.2,2.2);}
    ctx.globalAlpha=1;ctx.fillStyle='#f4f1de';ctx.beginPath();ctx.arc(1080,92,27,0,TAU);ctx.fill();
    ctx.fillStyle=css(sky.top);ctx.beginPath();ctx.arc(1094,84,23,0,TAU);ctx.fill();}
  ctx.fillStyle=sky.dusk>.35?`rgba(255,205,180,${.16+.3*sky.day})`:`rgba(255,255,255,${.12+.42*sky.day})`;
  for(let i=0;i<9;i++){const cx=((i*331+G.playT*(3+i))%(W+340))-170,cy=52+(i*53)%170,s=1+(i%3)*.45;
    for(const[ox,oy,r]of[[0,0,34],[36,6,26],[-38,8,24],[8,-14,26]]){
      ctx.beginPath();ctx.ellipse(cx+ox*s,cy+oy*s,r*s,r*.52*s,0,0,TAU);ctx.fill();}}
  // birds
  ctx.strokeStyle=`rgba(30,50,66,${.25+.55*sky.day})`;ctx.lineWidth=2.4;
  for(let i=0;i<7;i++){const bx=((i*211+G.playT*22)%(W+120))-60,by=110+(i*47)%150+Math.sin(G.playT*2+i)*7;
    const f=Math.sin(G.playT*9+i*2)*6;
    ctx.beginPath();ctx.moveTo(bx-13,by+f);ctx.quadraticCurveTo(bx,by-6,bx,by);
    ctx.quadraticCurveTo(bx,by-6,bx+13,by+f);ctx.stroke();}
  buildDynamic(sky);
  // project + painter sort
  const F=[Math.sin(cam.yaw)*Math.cos(cam.pitch),-Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)];
  const R=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)];
  const U=[F[1]*R[2]-F[2]*R[1],F[2]*R[0]-F[0]*R[2],F[0]*R[1]-F[1]*R[0]];
  const fog=mix(sky.hor,C('#ffffff'),.12),amb=.34+.66*sky.day+.18*sky.dusk;
  const drawList=[];
  const consider=(f)=>{
    let sx=0,sy=0,sz=0;const pts=[];
    for(const p of f.p){
      const dx=p[0]-cam.x,dy=p[1]-cam.y,dz=p[2]-cam.z;
      if(dx*dx+dz*dz>340*340)return;
      const cz=dx*F[0]+dy*F[1]+dz*F[2];
      if(cz<1.2)return;
      const cx=dx*R[0]+dy*R[1]+dz*R[2],cy=dx*U[0]+dy*U[1]+dz*U[2];
      pts.push([W/2+cx/cz*cam.fov,H/2-cy/cz*cam.fov]);sz+=cz;
    }
    drawList.push({pts,z:sz/f.p.length+(f.bias||0),f});
  };
  for(const f of staticFaces)consider(f);
  for(const f of dynFaces)consider(f);
  drawList.sort((a,b)=>b.z-a.z);
  for(const d of drawList){
    const f=d.f;let c=f.c;
    if(f.glow&&sky.dark>.15)c=mix(c,C('#ffca7a'),sky.dark*.75);
    const fogT=clamp((d.z-135)/330,0,.72);
    const ambF=f.glow?Math.max(amb,.92):amb;
    c=mix([c[0]*f.s*ambF,c[1]*f.s*ambF,c[2]*f.s*ambF],fog,fogT);
    ctx.fillStyle=css(c,f.a);ctx.beginPath();
    ctx.moveTo(d.pts[0][0],d.pts[0][1]);
    for(let i=1;i<d.pts.length;i++)ctx.lineTo(d.pts[i][0],d.pts[i][1]);
    ctx.closePath();ctx.fill();
  }
  // labels (signs + name tags)
  const allLabels=labels.concat(dynLabels);
  const lab=[];
  for(const l of allLabels){
    const dx=l.x-cam.x,dy=l.y-cam.y,dz=l.z-cam.z;
    const cz=dx*F[0]+dy*F[1]+dz*F[2];
    if(cz<4||cz>230)continue;
    const cx=dx*R[0]+dy*R[1]+dz*R[2],cy=dx*U[0]+dy*U[1]+dz*U[2];
    lab.push({x:W/2+cx/cz*cam.fov,y:H/2-cy/cz*cam.fov,z:cz,l});
  }
  lab.sort((a,b)=>b.z-a.z);
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const{x,y,z,l}of lab){
    const fs=clamp(560/z*l.size,9,30);
    if(fs<10&&z>120)continue;
    ctx.font=`800 ${fs}px system-ui,sans-serif`;
    const tw=ctx.measureText(l.text).width+fs*.9;
    ctx.fillStyle=l.bg;roundRect(x-tw/2,y-fs*.72,tw,fs*1.44,fs*.34);ctx.fill();
    ctx.fillStyle=l.c;ctx.fillText(l.text,x,y+1);
  }
  dynFaces=[];dynLabels=[];
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}

function buildDynamic(sky){
  const t=G.playT;
  if(!G.inside){
    // animated sea sheen + tide line
    const tideY=-.55+G.tide*.42;
    for(let x=-260;x<260;x+=44)for(let z=-210;z<-56;z+=38){
      const w=.5+.5*Math.sin(t*1.3+x*.05+z*.09),z2=Math.min(z+38,-56);
      dface([[x,tideY,z],[x+44,tideY,z],[x+44,tideY,z2],[x,tideY,z2]],
        mix(C('#17779e'),C('#2ea8c9'),w*.55),1,{a:.55,bias:.55});
    }
    for(let i=0;i<26;i++){const x=-240+((i*67+t*9)%480),z=-62-(i*37)%120;
      dface([[x,tideY+.08,z],[x+7,tideY+.08,z],[x+7,tideY+.08,z+1.1],[x,tideY+.08,z+1.1]],C('#dff6ff'),1,{a:.5,bias:-.2});}
    // ferris wheel
    const fx=FERRIS.x,fy=23,fz=FERRIS.z,R=17,rot=t*.16;
    for(let i=0;i<12;i++){const a=rot+i/12*TAU,a2=rot+(i+1)/12*TAU;
      const px=fx+Math.cos(a)*R*.74,py=fy+Math.sin(a)*R,pz=fz+Math.cos(a)*R*.74;
      const qx=fx+Math.cos(a2)*R*.74,qy=fy+Math.sin(a2)*R,qz=fz+Math.cos(a2)*R*.74;
      dface([[fx,fy,fz],[px,py,pz],[qx,qy,qz]],C('#ffe5ec'),1,{a:.34,glow:true});
      dface([[px,py,pz],[qx,qy,qz],[fx+(qx-fx)*.86,fy+(qy-fy)*.86,fz+(qz-fz)*.86],
             [fx+(px-fx)*.86,fy+(py-fy)*.86,fz+(pz-fz)*.86]],C('#ffffff'),1,{a:.96,glow:true});
      dbox(px,py-2.3,pz,4.1,3.7,3.6,0,C(['#ff6b9d','#ffd166','#4cc9f0','#95d5b2','#c77dff','#ff8c42'][i%6]),{glow:sky.dark>.3});
      dbox(px,py-.4,pz,.5,.8,.5,0,C('#33505e'));
    }
    dsphere(fx,fy,fz,2.2,C('#ffd166'));
    // lighthouse beam at dusk/night
    if(sky.dark>.12){const a=t*.55;
      for(const s of[0,Math.PI]){const ex=LIGHTHOUSE.x+Math.sin(a+s)*95,ez=LIGHTHOUSE.z+Math.cos(a+s)*95;
        dface([[LIGHTHOUSE.x,29.5,LIGHTHOUSE.z],[ex,7,ez],[ex,15,ez]],C('#fff3b0'),1,{a:.20*sky.dark,glow:true});}}
    // sailboats bobbing + hot-air balloons + sky lanterns
    for(let i=0;i<4;i++){const x=-120+i*62+Math.sin(t*.12+i)*9,z=-118-(i%2)*34,y=Math.sin(t*1.2+i*2)*.5;
      dbox(x,y,z,8,2,3.2,i,C(['#e4572e','#4cc9f0','#ffd166','#95d5b2'][i]));
      dface([[x,y+11,z],[x,y+1.6,z],[x+5.4,y+1.6,z]],C('#ffffff'),1);
      dface([[x,y+10,z],[x-4,y+1.6,z],[x,y+1.6,z]],C('#ffe5ec'),.9);}
    for(let i=0;i<4;i++){const x=-190+((i*131+t*4.5)%400),y=74+(i*17)%30+Math.sin(t*.5+i)*3,z=-60+(i*71)%190;
      dsphere(x,y,z,7.5,C(['#ff6b6b','#c77dff','#4cc9f0','#ffd166'][i]));
      dbox(x,y-10.5,z,3.4,2.8,3.4,0,C('#8a5a2e'));}
    if(sky.dark>.2)for(let i=0;i<22;i++){const x=-200+((i*83+t*6)%420),y=16+(i*29)%34+Math.sin(t+i)*1.6,z=-90+(i*47)%230;
      dbox(x,y,z,1.1,1.5,1.1,t+i,C('#ffb35c'),{glow:true});}
    // bunting across the plaza
    for(let s=0;s<3;s++)for(let i=0;i<14;i++){const x=-30+i*4.6,z=-16+s*11,y=8.6-Math.sin(i/13*Math.PI)*1.7;
      dface([[x,y,z],[x+2.1,y-.2,z],[x+1.05,y-1.9,z]],C(['#ff6b9d','#ffd166','#4cc9f0','#95d5b2'][i%4]),1);}
    // collectibles: tide pearls (shells), golden stars, wind ribbons
    for(const s of shells){if(s.got)continue;const bob=Math.sin(t*2.4+s.ph)*.35;
      dsphere(s.x,.75+bob,s.z,.85,C('#ffd6e8'));
      dface([[s.x-1.7,.12,s.z-1.7],[s.x+1.7,.12,s.z-1.7],[s.x+1.7,.12,s.z+1.7],[s.x-1.7,.12,s.z+1.7]],C('#ff9fbe'),1,{a:.4,bias:-.25});}
    for(const s of stars){if(s.got)continue;const bob=Math.sin(t*2+s.ph)*.6;
      dbox(s.x,s.y+bob,s.z,1.7,1.7,.5,t*1.6,C('#ffd700'),{glow:true});
      dbox(s.x,s.y+bob,s.z,.5,2.5,.5,t*1.6,C('#ffe66d'),{glow:true});}
    for(const r of G.ribbons){if(r.got)continue;
      dbox(r.x,r.y+Math.sin(t*3+r.ph)*.7,r.z,2.4,.65,.65,t*2.4+r.ph,C('#7bf1d3'),{glow:true});
      dbox(r.x,r.y+Math.sin(t*3+r.ph)*.7,r.z,.65,2.4,.65,t*2.4+r.ph,C('#c8fff2'),{glow:true});}
    // quest beacon + ground ring
    const[tx,tz]=questTarget(),ty=groundY(tx,tz);
    const pulse=.5+.5*Math.sin(t*3.4);
    dface([[tx-1.6,ty,tz],[tx+1.6,ty,tz],[tx+.7,ty+30,tz],[tx-.7,ty+30,tz]],C('#ffd700'),1,{a:.34+.2*pulse,glow:true});
    dface([[tx,ty,tz-1.6],[tx,ty,tz+1.6],[tx,ty+30,tz+.7],[tx,ty+30,tz-.7]],C('#ffe66d'),1,{a:.3+.18*pulse,glow:true});
    const rr2=3.4+pulse*1.1;
    for(let i=0;i<14;i++){const a1=i/14*TAU,a2=(i+1)/14*TAU;
      dface([[tx+Math.sin(a1)*rr2,ty+.18,tz+Math.cos(a1)*rr2],[tx+Math.sin(a2)*rr2,ty+.18,tz+Math.cos(a2)*rr2],
             [tx+Math.sin(a2)*(rr2+.8),ty+.18,tz+Math.cos(a2)*(rr2+.8)],[tx+Math.sin(a1)*(rr2+.8),ty+.18,tz+Math.cos(a1)*(rr2+.8)]],
             C('#ffd700'),1,{a:.85,glow:true,bias:-.3});}
    dynLabels.push({x:tx,y:ty+9.5+Math.sin(t*2.6)*.8,z:tz,text:'★',c:'#7a5200',bg:'#ffd700',size:1.5});
    // race checkpoint rings
    if(G.quest===6){const[rx,rz]=RACE_PTS[Math.min(G.qCount,5)];
      for(let i=0;i<16;i++){const a1=i/16*TAU,a2=(i+1)/16*TAU;
        dface([[rx+Math.cos(a1)*5,4.6+Math.sin(a1)*5,rz],[rx+Math.cos(a2)*5,4.6+Math.sin(a2)*5,rz],
               [rx+Math.cos(a2)*5.9,4.6+Math.sin(a2)*5.9,rz],[rx+Math.cos(a1)*5.9,4.6+Math.sin(a1)*5.9,rz]],
               C('#7bf1d3'),1,{a:.9,glow:true});}}
    // cable car gondola
    const ct=(Math.sin(t*.07)+1)/2,gx=lerp(14,-168,ct),gy=lerp(11,30,ct)+Math.sin(ct*Math.PI)*-4,gz=lerp(36,142,ct);
    dface([[14,12.5,36],[-168,31.5,142],[-168,31.9,142],[14,12.9,36]],C('#33505e'),1,{a:.8});
    dbox(gx,gy,gz,4.6,3.6,4.6,.6,C('#c77dff'),{glow:sky.dark>.3});
    dbox(gx,gy+3.6,gz,.5,2.6,.5,0,C('#33505e'));
    // traffic + NPCs
    for(const c of traffic){
      const x=c.horiz?c.pos:c.road+c.dir*c.lane,z=c.horiz?c.road-c.dir*c.lane:c.pos;
      const yaw=c.horiz?(c.dir>0?Math.PI/2:-Math.PI/2):(c.dir>0?0:Math.PI);
      drawCar(x,groundY(x,z),z,yaw,c.color);
      if(sky.dark>.25){const fx=x+Math.sin(yaw)*9,fz=z+Math.cos(yaw)*9;
        dface([[x,1.2,z],[fx-2.6,.15,fz],[fx+2.6,.15,fz]],C('#fff3b0'),1,{a:.22,glow:true,bias:-.2});}
    }
    for(const n of npcs){
      if(dist2(n.x,n.z,player.x,player.z)>150*150)continue;
      drawCharacter(n.x,groundY(n.x,n.z),n.z,n.yaw,n.color,n.walk,n.moving,.96,pickHat(n.name));
      if(dist2(n.x,n.z,player.x,player.z)<26*26)
        dynLabels.push({x:n.x,y:groundY(n.x,n.z)+5.1,z:n.z,text:n.name,c:'#17324a',bg:'rgba(255,255,255,.92)',size:.72});
    }
    // parked / driven car + boat
    drawCar(car.x,groundY(car.x,car.z),car.z,car.yaw,car.color,car.steer,G.quest===3||G.quest===4);
    const by=Math.sin(t*1.6)*.35;
    dbox(boat.x,by,boat.z,4.4,1.8,10,boat.yaw,C('#f4f7f7'),{top:C('#c65d4e')});
    dbox(boat.x,by+1.7,boat.z,3.4,1.5,4.6,boat.yaw,C('#4cc9f0'));
    dface([[boat.x,by+10.5,boat.z],[boat.x,by+2.6,boat.z],[boat.x+Math.sin(boat.yaw+1.2)*5.6,by+2.6,boat.z+Math.cos(boat.yaw+1.2)*5.6]],C('#ffffff'),1);
    if(G.passenger&&player.inCar)drawCharacter(car.x+Math.cos(car.yaw)*1.05,groundY(car.x,car.z)+.72,car.z-Math.sin(car.yaw)*1.05,car.yaw,C('#ffd166'),0,false,.82,'#d6608a');
  }else{
    drawCharacter(mia.x,0,mia.z,mia.yaw,mia.color,0,false,1,'#0e8a5f');
    dynLabels.push({x:mia.x,y:5.2,z:mia.z,text:'Mia',c:'#ffffff',bg:'#0e8a5f',size:.8});
    const[tx,tz]=questTarget();
    if(G.quest===0)dynLabels.push({x:mia.x,y:7.2+Math.sin(t*2.6)*.5,z:mia.z,text:'★',c:'#7a5200',bg:'#ffd700',size:1.4});
  }
  // player
  const driving=player.inCar||player.inBoat;
  if(!driving||G.driveView===0&&player.inCar){
    if(player.inCar)drawCharacter(car.x-Math.cos(car.yaw)*1.05,groundY(car.x,car.z)+.72,car.z+Math.sin(car.yaw)*1.05,car.yaw,C('#2e7dc6'),0,false,.82);
    else if(!player.inBoat)drawCharacter(player.x,player.y,player.z,player.yaw,C('#2e7dc6'),player.walk,player.speed>.4,1);
  }
  if(G.fishing>0){ // rod + line + bobber
    const fx=player.x+Math.sin(player.yaw)*7,fz=player.z+Math.cos(player.yaw)*7;
    dface([[player.x,player.y+3,player.z],[fx,player.y+5.4,fz],[fx+.14,player.y+5.4,fz]],C('#5a4632'),1);
    dface([[fx,player.y+5.4,fz],[fx,-.2,fz],[fx+.1,-.2,fz]],C('#ffffff'),1,{a:.75});
    dsphere(fx,-.1+Math.sin(t*3)*.22,fz,.42,C(G.fishBite>0?'#ffd700':'#ff5d5d'));
  }
}
function pickHat(name){return['#e4572e','#33505e','#ffd166','#d6608a','#0e8a5f'][name.charCodeAt(0)%5];}

/* ---------- gameplay ---------- */
function collide(x,z,r,inside){
  const list=inside?inColliders:colliders;
  for(const c of list){
    if(x>c.x1-r&&x<c.x2+r&&z>c.z1-r&&z<c.z2+r){
      const dl=x-(c.x1-r),dr=(c.x2+r)-x,dn=z-(c.z1-r),df=(c.z2+r)-z;
      const m=Math.min(dl,dr,dn,df);
      if(m===dl)x=c.x1-r;else if(m===dr)x=c.x2+r;else if(m===dn)z=c.z1-r;else z=c.z2+r;
    }}
  if(inside){x=clamp(x,IN.x-14,IN.x+14);z=clamp(z,IN.z-10,IN.z+10);}
  else{x=clamp(x,-212,212);z=clamp(z,-152,182);}
  return[x,z];
}
function near(x,z,r){return dist2(player.x,player.z,x,z)<r*r;}
function interactPrompt(){
  if(G.inside){
    if(near(mia.x,mia.z,5.2))return G.quest===0?'E — Talk to Mia about the parcel':'E — Talk to Mia · buy: 1 Snack $6 · 2 Coffee $9 · 3 Fishing rod $40';
    if(near(IN.x+10.5,IN.z-9.4,4))return'E — Leave Sunny Mart';
    return'Walk to Mia at the checkout · 1/2/3 buy snack / coffee / rod';
  }
  if(player.inCar)return'E — Get out · V — dashboard view · H — horn · Space — handbrake drift';
  if(player.inBoat)return'E — Dock the boat · sail anywhere on the bay';
  if(near(car.x,car.z,5.2))return'E — Drive your car';
  if(near(boat.x,boat.z,7)&&inWater(player.x,player.z)||near(-96,-58,6))return'E — Sail the boat';
  if(near(STORE.doorX,STORE.doorZ,4.6))return'E — Enter Sunny Mart';
  if(near(14,36,7))return'E — Ride the cable car to Windmill Hill';
  for(const b of BELLS)if(near(b.x,b.z,4.6))return`E — Ring the ${b.name}`;
  if(near(PIER.x,PIER.z,7))return G.rod?(G.fishing?'E — Reel in!':'E — Cast your fishing rod'):'You need a fishing rod (Sunny Mart, $40)';
  for(const p of PHOTO_SPOTS)if(near(p.x,p.z,9))return`Q — Photograph the ${p.name}${G.photoDone[p.id]?' ✓':''}`;
  for(const n of npcs)if(near(n.x,n.z,4.2))return`E — Chat with ${n.name}`;
  return'';
}
const NPC_LINES={
 Mia:'The turtle hums when the tide turns. Listen — that low note is her dreaming.',
 Leo:'Best coffee on a moving island. We roast it while she swims!',
 Sofia:'Tide pearls wash up at low tide. The gulls guard the good ones.',
 Ben:'Harbour cranes, sail masts — same thing here. Everything on Turtle Bay sails.',
 Ava:'Ring all four tide bells and she sets sail. The wind ribbons are worth chasing!',
 Noah:'Hotel Coral, room with a view of… wherever she swims next.',
 Luna:'The ferris wheel at sunset, trust me. Take my photo up there one day.',
 Eli:'Market opens when she surfaces. Fresh fish, still surprised.',
 Ivy:'The shell rim keeps the storms out. Old Mother looks after us.',
 Sam:'Fish bite best off the pier at dawn. Rod from Sunny Mart, patience from you.',
 Zoe:'I counted her freckles once. Lost count at the lighthouse.',
 Max:'Cable car to Windmill Hill — best view of her head from up there.',
 Ruby:'Flowers grow faster on a turtle. Science. Probably.',
 Finn:'Keeper says the lighthouse beam guides her, not the ships. Sweet, right?'};
function doInteract(){
  audio();
  if(G.inside){
    if(near(mia.x,mia.z,5.2)){
      if(G.quest===0){G.dialog={who:'Mia',text:'You made it! This moon parcel goes to the lighthouse keeper before the tide bells. Your car is outside — mind the bridge, and say hi to Old Mother on the way!'};
        advanceQuest();reward(10,20,'Parcel accepted');}
      else G.dialog={who:'Mia',text:NPC_LINES.Mia+'  (1 Snack $6 · 2 Coffee $9 · 3 Rod $40)'};
      return;}
    if(near(IN.x+10.5,IN.z-9.4,4.4)){G.inside=false;player.x=STORE.doorX;player.z=STORE.doorZ-2.5;player.yaw=Math.PI;sfx('pop');return;}
    return;
  }
  if(player.inCar){player.inCar=false;car.speed=0;player.x=car.x+Math.cos(car.yaw)*3.4;player.z=car.z-Math.sin(car.yaw)*3.4;
    player.y=groundY(player.x,player.z);engineSound(false,0);return;}
  if(player.inBoat){player.inBoat=false;boat.speed=0;player.x=-96;player.z=-54;player.y=0;say('Docked at the harbour.');return;}
  if(near(car.x,car.z,5.4)){player.inCar=true;say('Driving! WASD · Space drift · V dashboard · E get out');sfx('pop');return;}
  if(near(boat.x,boat.z,8)||near(-96,-58,6.5)){player.inBoat=true;boat.x=-96;boat.z=-72;say('Sailing! WASD to steer the bay. E to dock.');return;}
  if(near(STORE.doorX,STORE.doorZ,4.8)){G.inside=true;player.x=IN.x+10.5;player.z=IN.z-8.6;player.y=0;player.yaw=0;sfx('pop');return;}
  if(near(14,36,7.5)){G.riding=1;G.rideT=0;say('🚡 Cable car to Windmill Hill — enjoy the view of Old Mother!');sfx('bell');return;}
  for(const b of BELLS)if(near(b.x,b.z,4.8)){
    sfx('bell');G.flash=.7;
    if(G.quest===5&&BELLS[G.bells]===b){G.bells++;reward(15,25,`${b.name} rung (${G.bells}/4)`);
      if(G.bells>=4){startWind();advanceQuest();say('🔔 All four bells! Old Mother sets sail — chase the wind ribbons!',6);}}
    else say(`🔔 ${b.name} rings across the shell.`);
    return;}
  if(near(PIER.x,PIER.z,7.5)){
    if(!G.rod){say('You need a fishing rod — Sunny Mart sells one for $40.');return;}
    if(!G.fishing){G.fishing=1;G.fishBite=0;G.fishWait=rr(2.2,5);sfx('splash');say('🎣 Cast! Wait for the golden bobber…');}
    else if(G.fishBite>0){G.fishing=0;G.fishGot++;sfx('fish');
      const big=rnd()<.25;reward(big?34:16,20,big?'🐠 A golden turtlefish!':'🐟 Caught a silver sprat!');
      if(G.quest===8){G.qCount++;if(G.qCount>=3){advanceQuest();reward(40,50,'Fishing quest complete');}}}
    else{G.fishing=0;say('Too soon — the fish slipped away. Cast again (E).');}
    return;}
  for(const n of npcs)if(near(n.x,n.z,4.4)){G.dialog={who:n.name,text:NPC_LINES[n.name]||'Lovely day on the turtle!'};return;}
}
function buy(n){
  if(!G.inside)return;
  if(n===1){if(G.coins>=6){G.coins-=6;G.energy=clamp(G.energy+45,0,100);say('🍙 Snack eaten. Energy restored!');sfx('coin');}else say('Not enough coins for a snack ($6).');}
  if(n===2){if(G.coins>=9){G.coins-=9;G.coffee=45;G.energy=clamp(G.energy+18,0,100);say('☕ Coffee! Speed boost for 45 seconds.');sfx('coin');}else say('Not enough coins for coffee ($9).');}
  if(n===3){if(G.rod)say('You already own a fishing rod.');else if(G.coins>=40){G.coins-=40;G.rod=true;say('🎣 Fishing rod bought! Head to Turtle Pier.');sfx('quest');}else say('Rod costs $40 — do a delivery first!');}
}
function takePhoto(){
  for(const p of PHOTO_SPOTS)if(near(p.x,p.z,10)){
    G.flash=1;sfx('pop');
    if(!G.photoDone[p.id]){G.photoDone[p.id]=true;reward(22,30,`📸 Postcard: ${p.name}`);
      if(G.quest===7){G.qCount=Object.keys(G.photoDone).length;
        if(G.qCount>=3){advanceQuest();reward(40,50,'Postcard quest complete');}}}
    else say(`📸 ${p.name} — already in your album.`);
    return;}
  say('No landmark viewpoint here. Look for the ★ or check the map (M).');
}
function startWind(){
  G.wind=32;G.ribbons=[];
  for(let i=0;i<10;i++)G.ribbons.push({x:rr(-170,170),y:rr(3,9),z:rr(-50,130),got:false,ph:rr(0,TAU)});
  say('🌬️ Sail wind! Golden ribbons are streaming over town — grab them for coins!',6);
}
function update(dt){
  G.playT+=dt;
  if(G.mode!=='play')return;
  G.time+=dt/95;if(G.time>=24){G.time-=24;G.day++;}
  G.tide=Math.sin((G.time-6)/12*TAU)*.9;
  if(G.msgT>0)G.msgT-=dt;
  if(G.flash>0)G.flash=Math.max(0,G.flash-dt*2.2);
  if(G.coffee>0)G.coffee-=dt;
  G.energy=clamp(G.energy-dt*.22,4,100);
  // wind events
  G.windT-=dt;
  if(G.wind>0){G.wind-=dt;if(G.wind<=0)say('The sails rest. Old Mother drifts on.');}
  else if(G.windT<=0){startWind();G.windT=rr(95,150);}
  // NPCs stroll between home spots
  for(const n of npcs){
    const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz);
    n.moving=d>1.2;
    if(n.moving){n.yaw=angLerp(n.yaw,Math.atan2(dx,dz),dt*4);
      n.x+=Math.sin(n.yaw)*n.speed*dt;n.z+=Math.cos(n.yaw)*n.speed*dt;n.walk+=dt*7;}
    else{n.t-=dt;if(n.t<=0){const h=HOME_POS[n.home]||[0,0];
      n.tx=clamp(h[0]+rr(-26,26),-200,200);n.tz=clamp(h[1]+rr(-16,16),-50,150);n.t=rr(2,7);}}
  }
  for(const c of traffic){c.pos+=c.dir*c.speed*dt;if(c.pos>205)c.pos=-205;if(c.pos<-205)c.pos=205;}
  // cable-car ride
  if(G.riding){
    G.rideT+=dt/16;const t=clamp(G.rideT,0,1);
    player.x=lerp(14,-168,t);player.z=lerp(36,142,t);
    player.y=lerp(11,30,t)+Math.sin(t*Math.PI)*-4-3.4;
    G.camYaw=angLerp(G.camYaw,Math.atan2(-182,106),dt*1.4);
    if(t>=1){G.riding=0;player.x=-168;player.z=136;player.y=groundY(player.x,player.z);
      reward(12,20,'🚡 Windmill Hill reached');}
  }
  const fwd=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
  const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  if(player.inCar){
    const accel=fwd>0?26:fwd<0?(car.speed>1?-34:-13):0;
    car.speed+=accel*dt;car.speed-=car.speed*(keys.Space?.9:.32)*dt;
    car.speed=clamp(car.speed,-13,42);
    const steerT=side*clamp(1.15-Math.abs(car.speed)/46,.42,1.15);
    car.steer=lerp(car.steer,steerT,dt*7);
    if(Math.abs(car.speed)>.4)car.yaw+=car.steer*dt*clamp(Math.abs(car.speed)/9,0,1.5)*Math.sign(car.speed)*(keys.Space?1.55:1);
    car.x+=Math.sin(car.yaw)*car.speed*dt;car.z+=Math.cos(car.yaw)*car.speed*dt;
    [car.x,car.z]=collide(car.x,car.z,2.5,false);
    if(inWater(car.x,car.z)){car.speed*=.94;say('💦 The car is bogging in the shallows — reverse out!');}
    player.x=car.x;player.z=car.z;player.y=groundY(car.x,car.z);player.yaw=car.yaw;
    G.camYaw=angLerp(G.camYaw,car.yaw,dt*2.6);
    G.shake=clamp(Math.abs(car.speed)/42,0,1)*.14;
    engineSound(true,car.speed);
  }else if(player.inBoat){
    boat.speed+=fwd*13*dt;boat.speed-=boat.speed*.45*dt;boat.speed=clamp(boat.speed,-7,21);
    boat.yaw+=side*dt*.85*clamp(Math.abs(boat.speed)/7,0,1.3)*Math.sign(boat.speed||1);
    boat.x=clamp(boat.x+Math.sin(boat.yaw)*boat.speed*dt,-250,250);
    boat.z=clamp(boat.z+Math.cos(boat.yaw)*boat.speed*dt,-215,-58);
    if(dist2(boat.x,boat.z,60,-132)<30*30){boat.speed*=.9;}
    player.x=boat.x;player.z=boat.z;player.y=1.6;player.yaw=boat.yaw;
    G.camYaw=angLerp(G.camYaw,boat.yaw,dt*2.2);
    engineSound(false,0);
  }else if(!G.riding){
    engineSound(false,0);
    const run=keys.ShiftLeft||keys.ShiftRight;
    let sp=(run?11.5:6.4)*(G.coffee>0?1.45:1)*(G.energy<18?.72:1);
    player.swim=!G.inside&&inWater(player.x,player.z);
    if(player.swim)sp*=.48;
    if(fwd||side){
      const moveYaw=Math.atan2(
        Math.sin(G.camYaw)*fwd+Math.cos(G.camYaw)*side,
        Math.cos(G.camYaw)*fwd-Math.sin(G.camYaw)*side);
      player.yaw=angLerp(player.yaw,moveYaw,dt*11);
      player.speed=lerp(player.speed,sp,dt*8);
      player.walk+=dt*(run?11:8.2);
      if(run)G.energy=clamp(G.energy-dt*1.5,4,100);
    }else player.speed=lerp(player.speed,0,dt*9);
    player.x+=Math.sin(player.yaw)*player.speed*dt;
    player.z+=Math.cos(player.yaw)*player.speed*dt;
    [player.x,player.z]=collide(player.x,player.z,.95,G.inside);
    const gy=G.inside?0:groundY(player.x,player.z)+(player.swim?-.7:0);
    if(keys.Space&&player.y<=gy+.05&&!player.swim){player.vy=8.6;sfx('pop');}
    player.vy-=24*dt;player.y+=player.vy*dt;
    if(player.y<gy){player.y=gy;player.vy=0;}
    G.shake=0;
  }
  // fishing timer
  if(G.fishing){G.fishWait-=dt;
    if(G.fishWait<=0&&G.fishBite<=0){G.fishBite=1.15;say('🎣 IT BITES! Press E now!');sfx('fish');}
    if(G.fishBite>0){G.fishBite-=dt;if(G.fishBite<=0){G.fishing=0;say('It got away… cast again (E).');}}}
  // pickups
  if(!G.inside){
    for(const s of shells)if(!s.got&&near(s.x,s.z,2.6)){s.got=true;G.shellsGot++;reward(7,10,'🐚 Tide pearl');
      if(G.quest===2){G.qCount++;if(G.qCount>=5){advanceQuest();reward(35,45,'Tide pearls complete — Luna needs a taxi!');}}}
    for(const s of stars)if(!s.got&&dist2(player.x,player.z,s.x,s.z)<30&&Math.abs(player.y+3-s.y)<7){
      s.got=true;G.starsGot++;reward(30,40,'⭐ Golden star found!');}
    for(const r of G.ribbons)if(!r.got&&near(r.x,r.z,4.2)){r.got=true;reward(12,14,'🌬️ Wind ribbon');G.coffee=Math.max(G.coffee,10);}
  }
  // quest triggers
  const[tx,tz]=questTarget(),td=Math.hypot(player.x-tx,player.z-tz);
  if(G.quest===1&&td<7){advanceQuest();G.deliveries++;reward(80,70,'📦 Moon parcel delivered to the keeper!');}
  else if(G.quest===3&&td<8&&player.inCar){G.passenger=true;advanceQuest();say('🚕 Luna hops in: "Ferris wheel, please — sunset waits for no one!"');}
  else if(G.quest===4&&td<10&&player.inCar){G.passenger=false;advanceQuest();G.deliveries++;reward(65,60,'🚕 Luna delivered to the Ferris Wheel');}
  else if(G.quest===6){G.raceT+=dt;
    if(td<8){G.qCount++;sfx('pop');say(`🏁 Checkpoint ${G.qCount}/6 · ${G.raceT.toFixed(1)}s`);
      if(G.qCount>=6){const bonus=G.raceT<75?90:G.raceT<105?60:35;advanceQuest();reward(bonus,70,'🏁 Harbour Sprint finished!');}}}
  // camera
  const target=player.inCar?car:player.inBoat?boat:player;
  const dist=G.driveView===1&&player.inCar?0.1:G.camDist+(player.inCar?7:0)+(player.inBoat?9:0);
  const pitch=G.driveView===1&&player.inCar?.06:G.camPitch;
  cam.yaw=G.camYaw;cam.pitch=pitch;
  cam.fov=820+(player.inCar?Math.abs(car.speed)*3.2:0);
  cam.x=target.x-Math.sin(G.camYaw)*Math.cos(pitch)*dist;
  cam.z=target.z-Math.cos(G.camYaw)*Math.cos(pitch)*dist;
  cam.y=(player.inCar?groundY(car.x,car.z):player.y)+3.4+Math.sin(pitch)*dist;
  if(G.inside){cam.x=clamp(cam.x,IN.x-14.2,IN.x+14.2);cam.z=clamp(cam.z,IN.z-10.2,IN.z+10.2);cam.y=clamp(cam.y,2.2,6.6);}
  else cam.y=Math.max(cam.y,groundY(cam.x,cam.z)+2.2);
  if(G.shake>0){cam.x+=Math.sin(G.playT*47)*G.shake;cam.y+=Math.cos(G.playT*53)*G.shake*.6;}
}

/* ---------- HUD ---------- */
function panel(x,y,w,h,fill='rgba(10,32,48,.72)'){ctx.fillStyle=fill;roundRect(x,y,w,h,14);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=1.4;ctx.stroke();}
function routePoints(){
  const[tx,tz]=questTarget();const pts=[[player.x,player.z]];
  if(tz<-90&&tx>30){pts.push([60,-28],[60,-112]);}
  else if(!G.inside){
    const rz=ROADS_Z.reduce((a,b)=>Math.abs(b-player.z)<Math.abs(a-player.z)?b:a);
    const rx=ROADS_X.reduce((a,b)=>Math.abs(b-tx)<Math.abs(a-tx)?b:a);
    pts.push([player.x,rz],[rx,rz],[rx,tz]);
  }
  pts.push([tx,tz]);return pts;
}
function drawMinimap(x,y,w,h,big=false){
  panel(x-6,y-6,w+12,h+12,'rgba(8,38,58,.82)');
  const mx=wx=>x+(wx+225)/450*w,mz=wz=>y+(190-wz)/365*h;
  ctx.save();roundRect(x,y,w,h,10);ctx.clip();
  ctx.fillStyle='#79c46a';ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#1b8ab5';ctx.fillRect(x,mz(-52),w,y+h-mz(-52));
  ctx.fillStyle='#f2ddae';ctx.fillRect(x,mz(-40),w,mz(-54)-mz(-40));
  // turtle shell rim hint
  ctx.strokeStyle='rgba(46,107,74,.85)';ctx.lineWidth=big?7:4;
  ctx.beginPath();ctx.ellipse(mx(0),mz(38),w*.5,h*.52,0,Math.PI*.95,Math.PI*2.05);ctx.stroke();
  ctx.fillStyle='#4c9a6e';ctx.beginPath();ctx.ellipse(mx(-196),mz(-118),w*.045,h*.05,0,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=big?5:2.6;
  for(const rz of ROADS_Z){ctx.beginPath();ctx.moveTo(mx(-205),mz(rz));ctx.lineTo(mx(205),mz(rz));ctx.stroke();}
  for(const rx of ROADS_X){ctx.beginPath();ctx.moveTo(mx(rx),mz(-36));ctx.lineTo(mx(rx),mz(150));ctx.stroke();}
  ctx.strokeStyle='#e4572e';ctx.lineWidth=big?5:3;
  ctx.beginPath();ctx.moveTo(mx(60),mz(-36));ctx.lineTo(mx(60),mz(-118));ctx.stroke();
  // route
  if(!G.inside){ctx.strokeStyle='#ffd700';ctx.lineWidth=big?5:3.4;ctx.setLineDash([8,6]);
    ctx.lineDashOffset=-G.playT*26;ctx.beginPath();
    routePoints().forEach((p,i)=>i?ctx.lineTo(mx(p[0]),mz(p[1])):ctx.moveTo(mx(p[0]),mz(p[1])));
    ctx.stroke();ctx.setLineDash([]);}
  const marks=[[STORE.x,STORE.z,'S','#0e8a5f'],[LIGHTHOUSE.x,LIGHTHOUSE.z,'L','#c0392b'],[FERRIS.x,FERRIS.z,'F','#d6608a'],
    [0,44,'T','#0e5a74'],[-176,150,'W','#5a6e46'],[HARBOR.x,HARBOR.z,'H','#33505e'],[PIER.x,PIER.z,'P','#8a5a2e'],[HOTEL.x,HOTEL.z,'H','#7a4a9e']];
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const[wx,wz,e,col]of marks){ctx.fillStyle=col;ctx.beginPath();
    ctx.arc(mx(wx),mz(wz),big?14:10,0,TAU);ctx.fill();
    ctx.fillStyle='#fff';ctx.font=`900 ${big?16:12}px system-ui`;ctx.fillText(e,mx(wx),mz(wz)+1);}
  if(big){ctx.fillStyle='#17324a';ctx.font='800 17px system-ui';
    for(const[wx,wz,t]of[[26,-24,'Sunny Mart'],[60,-146,'Lighthouse'],[-152,-58,'Ferris'],[0,58,'Clock Tower'],
      [-176,164,'Windmill'],[-112,-30,'Harbor'],[-196,-96,'Old Mother 🐢']])ctx.fillText(t,mx(wx),mz(wz));}
  const[tx,tz]=questTarget();
  if(!G.inside){ctx.fillStyle='#ffd700';ctx.beginPath();ctx.arc(mx(tx),mz(tz),big?11:8,0,TAU);ctx.fill();
    ctx.fillStyle='#7a5200';ctx.font=`900 ${big?17:13}px system-ui`;ctx.fillText('★',mx(tx),mz(tz)+1);}
  // player arrow
  const px=mx(player.x),py=mz(player.z),pa=player.yaw;
  ctx.save();ctx.translate(px,py);ctx.rotate(pa);
  ctx.fillStyle='#ffffff';ctx.strokeStyle='#0e5a74';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();ctx.restore();
  ctx.fillStyle='#fff';ctx.font='900 15px system-ui';ctx.textAlign='left';
  ctx.fillText('N ↑  TURTLE BAY',x+4,y-14);
}
function fmtTime(){const h=Math.floor(G.time),m=Math.floor((G.time-h)*60);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;}
function drawHUD(){
  const sky=skyColors();
  // objective card
  panel(18,16,430,118);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.fillStyle='#ffd700';ctx.font='900 25px system-ui';
  ctx.fillText('🐢 TURTLE BAY',36,48);
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.font='700 14px system-ui';
  ctx.fillText('the town that sails on Old Mother',238,48);
  const q=QUESTS[G.quest];
  ctx.fillStyle='#fff';ctx.font='800 19px system-ui';ctx.fillText('★ '+q.title,36,78);
  ctx.fillStyle='rgba(255,255,255,.88)';ctx.font='600 15.5px system-ui';
  wrapText(q.desc,36,101,396,19,2);
  // status pills
  const pills=[`🪙 ${G.coins}`,`⭐ Lv ${G.level}`,`🕐 ${fmtTime()}`,G.tide>0.25?'🌊 High tide':G.tide<-0.25?'🐚 Low tide':'🌊 Tide turning'];
  let px=18;ctx.font='800 16px system-ui';
  for(const p of pills){const w=ctx.measureText(p).width+30;panel(px,146,w,36,'rgba(10,32,48,.66)');
    ctx.fillStyle='#fff';ctx.fillText(p,px+15,170);px+=w+9;}
  // energy bar
  panel(18,192,210,30,'rgba(10,32,48,.66)');
  ctx.fillStyle='rgba(255,255,255,.25)';roundRect(66,201,148,12,6);ctx.fill();
  ctx.fillStyle=G.energy<25?'#ff6b6b':'#7bf1a8';roundRect(66,201,148*G.energy/100,12,6);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='800 14px system-ui';ctx.fillText('⚡',34,212);
  if(G.wind>0){panel(18,232,250,34,'rgba(14,90,116,.78)');ctx.fillStyle='#c8fff2';
    ctx.font='800 15px system-ui';ctx.fillText(`🌬️ Sail wind! ${Math.ceil(G.wind)}s`,34,255);}
  drawMinimap(W-252,34,228,196);
  // distance to objective
  const[tx,tz]=questTarget();
  if(!G.inside){const d=Math.round(Math.hypot(player.x-tx,player.z-tz));
    panel(W-252,246,228,36,'rgba(10,32,48,.66)');
    ctx.fillStyle='#ffd700';ctx.font='800 16px system-ui';ctx.textAlign='center';
    ctx.fillText(`★ objective · ${d} m`,W-138,270);ctx.textAlign='left';}
  // controls hint
  panel(18,H-58,520,42,'rgba(10,32,48,.55)');
  ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='600 14.5px system-ui';
  ctx.fillText('WASD move · Shift run · Space jump/drift · E interact · Q photo · M map · drag mouse camera',34,H-31);
  // prompt / message / dialog
  const prompt=G.mode==='play'?interactPrompt():'';
  if(prompt&&!G.dialog){ctx.font='800 18px system-ui';const w=ctx.measureText(prompt).width+44;
    panel(W/2-w/2,H-122,w,46,'rgba(14,90,116,.88)');
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(prompt,W/2,H-93);ctx.textAlign='left';}
  if(G.msgT>0){ctx.font='800 19px system-ui';const w=Math.min(900,ctx.measureText(G.msg).width+48);
    panel(W/2-w/2,H-182,w,48,'rgba(122,82,0,.88)');
    ctx.fillStyle='#fff8dc';ctx.textAlign='center';ctx.fillText(G.msg,W/2,H-151);ctx.textAlign='left';}
  if(G.dialog){panel(W/2-430,H-190,860,118,'rgba(10,32,48,.9)');
    ctx.fillStyle='#ffd700';ctx.font='900 21px system-ui';ctx.fillText(G.dialog.who,W/2-398,H-152);
    ctx.fillStyle='#fff';ctx.font='600 19px system-ui';wrapText(G.dialog.text,W/2-398,H-122,796,25,3);
    ctx.fillStyle='rgba(255,255,255,.6)';ctx.font='700 14px system-ui';
    ctx.fillText('press E / click to continue',W/2+210,H-86);}
  // speedometer / dashboard
  if(player.inCar||player.inBoat){
    const kmh=Math.round(Math.abs(player.inCar?car.speed:boat.speed)*3.6);
    if(player.inCar&&G.driveView===1)drawDashboard(kmh);
    else{panel(W-196,H-150,178,92,'rgba(10,32,48,.72)');
      ctx.fillStyle='#fff';ctx.font='900 44px system-ui';ctx.textAlign='center';
      ctx.fillText(kmh,W-107,H-96);
      ctx.font='700 15px system-ui';ctx.fillStyle='rgba(255,255,255,.75)';
      ctx.fillText(player.inBoat?'km/h · sailing':'km/h',W-107,H-70);ctx.textAlign='left';}
  }
  if(G.mapOpen){ctx.fillStyle='rgba(6,24,38,.72)';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#fff';ctx.font='900 34px system-ui';ctx.textAlign='center';
    ctx.fillText('🐢 TURTLE BAY — MAP OF THE WANDERING TOWN',W/2,58);ctx.textAlign='left';
    drawMinimap(W/2-430,86,860,540,true);
    ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='700 17px system-ui';ctx.textAlign='center';
    ctx.fillText('★ = quest route · M to close · ring 4 tide bells to make her sail',W/2,668);ctx.textAlign='left';}
  if(G.help){ctx.fillStyle='rgba(6,24,38,.78)';ctx.fillRect(0,0,W,H);
    panel(W/2-380,110,760,500,'rgba(10,40,60,.95)');
    ctx.fillStyle='#ffd700';ctx.font='900 32px system-ui';ctx.fillText('How to play Turtle Bay',W/2-340,168);
    ctx.fillStyle='#fff';ctx.font='600 19px system-ui';
    const lines=['WASD / arrows — walk, drive, sail','Shift — run · Space — jump / handbrake drift',
     'E — talk, enter shop, drive, sail, ring bells, fish','Q — photograph landmarks · M — big map',
     'V — dashboard view · H — horn · N — mute · mouse drag — camera, wheel — zoom',
     '','Earn coins: deliveries, taxi fares, races, fishing, photos,',
     'tide pearls, golden stars and wind ribbons.',
     'Spend them at Sunny Mart: snacks, coffee, a fishing rod.',
     'Ring the 4 tide bells and Old Mother sets sail!'];
    lines.forEach((l,i)=>ctx.fillText(l,W/2-340,214+i*34));}
  if(G.flash>0){ctx.fillStyle=`rgba(255,255,240,${G.flash*.55})`;ctx.fillRect(0,0,W,H);}
  // vignette
  const vg=ctx.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*.95);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(4,18,30,.34)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function drawDashboard(kmh){
  ctx.fillStyle='#16242f';ctx.beginPath();
  ctx.moveTo(0,H);ctx.lineTo(0,H-150);ctx.quadraticCurveTo(W/2,H-235,W,H-150);ctx.lineTo(W,H);ctx.closePath();ctx.fill();
  ctx.fillStyle='#22384a';roundRect(W/2-330,H-168,660,54,24);ctx.fill();
  // steering wheel
  ctx.save();ctx.translate(W/2-255,H-92);ctx.rotate(car.steer*1.5);
  ctx.strokeStyle='#0d161e';ctx.lineWidth=26;ctx.beginPath();ctx.arc(0,0,104,0,TAU);ctx.stroke();
  ctx.strokeStyle='#33505e';ctx.lineWidth=17;ctx.beginPath();ctx.arc(0,0,104,0,TAU);ctx.stroke();
  ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(-100,18);ctx.lineTo(100,18);ctx.moveTo(0,20);ctx.lineTo(0,100);ctx.stroke();
  ctx.fillStyle='#e4572e';ctx.beginPath();ctx.arc(0,16,30,0,TAU);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='900 24px system-ui';ctx.textAlign='center';ctx.fillText('🐢',0,25);
  ctx.restore();
  // gauges
  for(const[gx,label,val,max]of[[W/2+95,'km/h',kmh,160],[W/2+285,'tide',Math.round((G.tide+1)*50),100]]){
    ctx.fillStyle='#0d161e';ctx.beginPath();ctx.arc(gx,H-108,76,0,TAU);ctx.fill();
    ctx.strokeStyle='#4cc9f0';ctx.lineWidth=4;ctx.stroke();
    const a=Math.PI*.75+clamp(val/max,0,1)*Math.PI*1.5;
    ctx.strokeStyle='#ffd700';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(gx,H-108);
    ctx.lineTo(gx+Math.cos(a)*58,H-108+Math.sin(a)*58);ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='900 34px system-ui';ctx.textAlign='center';
    ctx.fillText(val,gx,H-78);ctx.font='700 15px system-ui';ctx.fillText(label,gx,H-56);}
  ctx.textAlign='left';
}
function wrapText(text,x,y,maxW,lh,maxLines){
  const words=text.split(' ');let line='',lines=0;
  for(const w of words){const test=line?line+' '+w:w;
    if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,y+lines*lh);line=w;lines++;
      if(lines>=maxLines)return;}
    else line=test;}
  if(line&&lines<maxLines)ctx.fillText(line,x,y+lines*lh);
}
function drawTitle(){
  ctx.fillStyle='rgba(6,28,44,.42)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';
  ctx.font='900 96px system-ui';
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillText('🐢 TURTLE BAY',W/2+4,196);
  const g=ctx.createLinearGradient(0,110,0,205);
  g.addColorStop(0,'#fff8dc');g.addColorStop(1,'#ffd166');
  ctx.fillStyle=g;ctx.fillText('🐢 TURTLE BAY',W/2,192);
  ctx.fillStyle='#eaf7ff';ctx.font='800 30px system-ui';
  ctx.fillText('the open-world town that sails on a giant sea turtle',W/2,244);
  ctx.font='600 21px system-ui';ctx.fillStyle='rgba(255,255,255,.92)';
  ctx.fillText('Walk · drive · sail · deliver · fish · photograph · ring the tide bells',W/2,292);
  const pulse=.5+.5*Math.sin(G.playT*3.4);
  panel(W/2-215,338,430,74,`rgba(14,138,95,${.82+.16*pulse})`);
  ctx.fillStyle='#fff';ctx.font='900 31px system-ui';
  ctx.fillText('▶  CLICK OR PRESS ENTER',W/2,386);
  ctx.font='600 18px system-ui';ctx.fillStyle='rgba(255,255,255,.88)';
  ctx.fillText('WASD move · E interact · Q photo · M map · drag mouse for camera',W/2,462);
  ctx.fillText('First job: Mia at Sunny Mart has a moon parcel for the lighthouse ★',W/2,496);
  ctx.textAlign='left';
}

/* ---------- input ---------- */
function startGame(){if(G.mode==='title'){G.mode='play';audio();say('★ Follow the golden route to Sunny Mart — Mia has a job for you!',6);}}
addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  keys[e.code]=true;audio();
  if(e.code==='Enter')startGame();
  if(G.mode!=='play')return;
  if(e.code==='KeyE'){if(G.dialog)G.dialog=null;else doInteract();}
  if(e.code==='KeyQ')takePhoto();
  if(e.code==='KeyM')G.mapOpen=!G.mapOpen;
  if(e.code==='KeyH'&&player.inCar)sfx('horn');
  if(e.code==='KeyN'){G.muted=!G.muted;say(G.muted?'🔇 Sound off':'🔊 Sound on');}
  if(e.code==='KeyV'&&player.inCar){G.driveView=(G.driveView+1)%2;say(G.driveView?'🏎️ Dashboard view':'Third-person view');}
  if(e.code==='Digit1')buy(1);if(e.code==='Digit2')buy(2);if(e.code==='Digit3')buy(3);
  if(e.code==='KeyP'||e.code==='Escape'){G.help=!G.help;}
});
addEventListener('keyup',e=>keys[e.code]=false);
cv.addEventListener('mousedown',e=>{audio();startGame();
  if(G.dialog){G.dialog=null;return;}
  mouseDrag={x:e.clientX,y:e.clientY};});
addEventListener('mousemove',e=>{if(!mouseDrag)return;
  G.camYaw-=(e.clientX-mouseDrag.x)*.0052;
  G.camPitch=clamp(G.camPitch+(e.clientY-mouseDrag.y)*.0035,-.08,1.15);
  mouseDrag={x:e.clientX,y:e.clientY};});
addEventListener('mouseup',()=>mouseDrag=null);
addEventListener('wheel',e=>{G.camDist=clamp(G.camDist+Math.sign(e.deltaY)*2.2,8,34);},{passive:true});
cv.addEventListener('touchstart',e=>{audio();startGame();
  mouseDrag={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
cv.addEventListener('touchmove',e=>{if(!mouseDrag)return;
  G.camYaw-=(e.touches[0].clientX-mouseDrag.x)*.006;
  G.camPitch=clamp(G.camPitch+(e.touches[0].clientY-mouseDrag.y)*.004,-.08,1.15);
  mouseDrag={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});

/* ---------- screenshot staging (?shot=town|bridge|store|sunset) ---------- */
function stageShot(name){
  G.mode='play';G.started=true;
  for(let i=0;i<240;i++){G.playT+=1/60;
    for(const n of npcs){n.walk+=.12;n.x+=Math.sin(n.yaw)*n.speed/60;n.z+=Math.cos(n.yaw)*n.speed/60;}
    for(const c of traffic){c.pos+=c.dir*c.speed/60;if(c.pos>205)c.pos=-205;if(c.pos<-205)c.pos=205;}}
  if(name==='town'){
    G.time=10.4;G.quest=1;G.coins=145;G.level=3;G.energy=88;
    player.x=18;player.z=-30;player.y=0;player.yaw=-.5;car.x=30;car.z=-31;car.yaw=Math.PI/2;
    G.camYaw=.52;G.camPitch=.56;G.camDist=88;
    say('🐢 Turtle Bay from above — deliver the moon parcel to the lighthouse!',9);
  }else if(name==='bridge'){
    G.time=15.7;G.quest=1;G.coins=160;G.level=3;G.energy=80;
    player.inCar=true;car.x=60;car.z=-68;car.yaw=Math.PI;car.speed=24;car.steer=.14;
    player.x=car.x;player.z=car.z;G.camYaw=Math.PI+.13;G.camPitch=.25;G.camDist=20;
    say('🌉 Crossing the shell bridge to the lighthouse',9);
  }else if(name==='store'){
    G.time=11.2;G.quest=0;G.coins=85;G.level=2;G.energy=92;
    G.inside=true;player.x=IN.x+1.2;player.z=IN.z-6;player.y=0;player.yaw=.62;
    G.camYaw=.62;G.camPitch=.30;G.camDist=14;
    G.dialog={who:'Mia · Sunny Mart',text:'This moon parcel goes to the lighthouse keeper! Grab a snack for the road — and ring the tide bells if you pass them. 🔔'};
  }else if(name==='sunset'){
    G.time=18.3;G.quest=5;G.bells=1;G.coins=230;G.level=4;G.energy=76;
    startWind();G.msg='🌅 Golden hour on Old Mother — ring the tide bells to set sail!';G.msgT=9;
    player.x=-92;player.z=-44;player.y=0;player.yaw=-1.52;player.speed=6;player.walk=2.2;
    car.x=-80;car.z=-25;car.yaw=-Math.PI/2;
    G.camYaw=-1.50;G.camPitch=.13;G.camDist=23;
  }
  update(0.001);
  if(name==='town'){cam.x=-86;cam.y=104;cam.z=-158;cam.yaw=.58;cam.pitch=.60;cam.fov=690;}
}
if(SHOT)stageShot(SHOT);

/* ---------- headless self-test (?test=1) ---------- */
function selfTest(){
  const log=[];
  G.mode='play';
  const step=(label,fn)=>{fn();log.push(label+':OK');};
  step('walk',()=>{keys.KeyW=true;for(let i=0;i<90;i++)update(1/60);keys.KeyW=false;
    if(!(player.z>-16))throw new Error('player did not walk north z='+player.z);});
  step('enter-store',()=>{player.x=STORE.doorX;player.z=STORE.doorZ;doInteract();
    if(!G.inside)throw new Error('not inside');});
  step('talk-mia-quest',()=>{player.x=mia.x;player.z=mia.z-3;doInteract();
    if(G.quest!==1)throw new Error('quest='+G.quest);});
  step('buy-snack',()=>{const c=G.coins;buy(1);if(G.coins!==c-6)throw new Error('coins');});
  step('exit-store',()=>{player.x=IN.x+10.5;player.z=IN.z-9.4;doInteract();if(G.inside)throw new Error('still inside');});
  step('drive',()=>{player.x=car.x+2;player.z=car.z;doInteract();if(!player.inCar)throw new Error('not in car');
    keys.KeyW=true;for(let i=0;i<240;i++)update(1/60);keys.KeyW=false;
    if(Math.abs(car.speed)<3&&Math.hypot(car.x-11,car.z+31)<4)throw new Error('car did not move');});
  step('deliver-lighthouse',()=>{car.x=52;car.z=-122;player.x=52;player.z=-122;update(1/60);
    if(G.quest!==2)throw new Error('quest='+G.quest);});
  step('collect-pearls',()=>{player.inCar=false;car.speed=0;for(let i=0;i<5;i++){player.x=shells[i].x;player.z=shells[i].z;update(1/60);}
    if(G.quest!==3)throw new Error('quest='+G.quest);});
  step('render',()=>{render();drawHUD();});
  window.__test={ok:true,log,quest:G.quest,coins:G.coins,faces:staticFaces.length};
  document.title='TEST-OK '+log.join(' ');
}
if(TEST){try{selfTest();}catch(err){window.__test={ok:false,error:String(err&&err.message||err)};
  document.title='TEST-FAIL '+window.__test.error;}}

/* ---------- main loop ---------- */
let last=performance.now();
function frame(now){
  const dt=clamp((now-last)/1000,0,.05);last=now;
  if(G.mode==='title'){
    G.playT+=dt;G.time=10.6+Math.sin(G.playT*.05)*.4;
    const a=G.playT*.045;
    cam.x=Math.sin(a)*150;cam.z=-30+Math.cos(a)*120;cam.y=52;
    cam.yaw=Math.atan2(0-cam.x,10-cam.z);cam.pitch=.42;cam.fov=820;
    for(const c of traffic){c.pos+=c.dir*c.speed*dt;if(c.pos>205)c.pos=-205;if(c.pos<-205)c.pos=205;}
    for(const n of npcs){n.walk+=dt*7;n.x+=Math.sin(n.yaw)*n.speed*dt;n.z+=Math.cos(n.yaw)*n.speed*dt;}
    render();drawTitle();
  }else{
    if(!SHOT)update(dt);
    render();drawHUD();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
