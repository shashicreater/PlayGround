import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = (s) => document.querySelector(s);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9caeaa);
scene.fog = new THREE.FogExp2(0x9caeaa, 0.0026);
const renderer = new THREE.WebGLRenderer({ canvas: $('#world'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 900);
camera.position.set(0, 8, 17);
const hemi = new THREE.HemisphereLight(0xdce9ed, 0x4a5144, 1.55); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6bd, 2.7); sun.position.set(-80, 110, 30); sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536); sun.shadow.camera.left = -120; sun.shadow.camera.right = 120; sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120; sun.shadow.bias = -.00025; scene.add(sun);
const fill = new THREE.DirectionalLight(0xc8d7e5, .65); fill.position.set(100, 50, -100); scene.add(fill);
const mats = {};
function mat(name, color, roughness=.8, extra={}) { return mats[name] ||= new THREE.MeshStandardMaterial({ color, roughness, ...extra }); }
const groundMat = mat('ground', 0x82927c), roadMat = mat('road', 0x414a49), sidewalkMat = mat('sidewalk', 0xb9b8a8), lineMat = mat('line', 0xd5cba9, .8, {emissive:0x28251b}), glassMat = mat('glass', 0x9eb7b4, .27, {metalness:.18}), darkGlass = mat('darkglass', 0x314648, .25, {metalness:.2}), trimMat = mat('trim', 0xd4c9b4), foliageMat = mat('foliage', 0x627b5d), trunkMat = mat('trunk', 0x625448), signMat = mat('sign', 0x435b4c);
const boxGeo = new THREE.BoxGeometry(1,1,1), sphereGeo = new THREE.SphereGeometry(1,12,10), cylinderGeo = new THREE.CylinderGeometry(.5,.5,1,12);
function box(parent, name, pos, size, material, cast=false, receive=false) { const m=new THREE.Mesh(boxGeo,material); m.name=name; m.position.set(...pos); m.scale.set(...size); m.castShadow=cast; m.receiveShadow=receive; parent.add(m); return m; }
function group(parent, pos=[0,0,0]) { const g=new THREE.Group(); g.position.set(...pos); parent.add(g); return g; }
const world = new THREE.Group(); scene.add(world);
box(world,'City ground',[0,-.55,0],[420,1,420],groundMat,false,true);
const cityBounds=[];
const windowMatrices=[]; const windowTints=[];
const treeMatrices=[]; const treeLeafMatrices=[]; const treeLeaf2Matrices=[];
function addWindow(x,y,z,sx,sy,sz,lit=false){const o=new THREE.Object3D();o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.updateMatrix();windowMatrices.push(o.matrix.clone());windowTints.push(lit?0xf0d49e:0xa6c0bf);}
// Roads, sidewalks, intersections and quiet side-streets.
for(let v=-160;v<=160;v+=32){
  box(world,'East-west street',[0,-.035,v],[420,.12,9],roadMat,false,true);
  box(world,'North-south street',[v,-.03,0],[9,.13,420],roadMat,false,true);
  box(world,'Sidewalk',[0,.01,v-5.1],[420,.12,1.15],sidewalkMat,false,true);
  box(world,'Sidewalk',[0,.01,v+5.1],[420,.12,1.15],sidewalkMat,false,true);
  box(world,'Sidewalk',[v-5.1,.01,0],[1.15, .12,420],sidewalkMat,false,true);
  box(world,'Sidewalk',[v+5.1,.01,0],[1.15, .12,420],sidewalkMat,false,true);
}
for(let v=-160;v<160;v+=32){for(let u=-160;u<160;u+=32){
  for(let n=0;n<3;n++){
    const seed=(u*19+v*37+n*71+100000)|0; const rand=()=>{let x=Math.sin(seed+n*5+Math.random()*1e-4)*10000;return x-Math.floor(x)};
    const x=u+10+rand()*12, z=v+10+rand()*12, w=6+rand()*5, d=6+rand()*5, h=8+rand()*30;
    const palette=[0xc3b9a5,0xb7b9af,0x9eaaa5,0xcac1b2,0xaab8b4,0xb39f8b,0x9aaba3];
    const color=palette[Math.floor(rand()*palette.length)]; const wallMat=new THREE.MeshStandardMaterial({color,roughness:.87});
    const b=box(world,'Building',[x,h/2,z],[w,h,d],wallMat,true,true); b.castShadow=true;
    const roof=box(world,'Roofline',[x,h+.15,z],[w+.28,.3,d+.28],mat('roof'+color,color===0xb39f8b?0x786e62:0x69716b),true,true);
    cityBounds.push({x,z,rx:w/2+.8,rz:d/2+.8});
    // Real-looking punched window panels, laid flat on each exterior facade.
    const rows=Math.floor((h-2)/3.2), colsX=Math.max(2,Math.floor(w/2.5)), colsZ=Math.max(2,Math.floor(d/2.5));
    for(let fy=1.5;fy<h-1;fy+=3.1){
      for(let i=0;i<colsX;i++){
        const wx=x-w/2+(i+.5)*w/colsX;
        for(const side of [-1,1]) addWindow(wx,fy,z+side*(d/2+.012),Math.min(1.05,w/colsX*.57),1.25,.04,fy>h*.55&&rand()>.8);
      }
      for(let i=0;i<colsZ;i++){
        const wz=z-d/2+(i+.5)*d/colsZ;
        for(const side of [-1,1]) addWindow(x+side*(w/2+.012),fy,wz,.04,1.25,Math.min(1.05,d/colsZ*.57),false);
      }
    }
    if(rand()>.5) box(world,'Rooftop plant',[x+(rand()-.5)*w*.5,h+.65,z+(rand()-.5)*d*.5],[1.4,.7,1.3],mat('roofplant',0x667268),true);
  }
  // Courtyard greenery and street trees on every block.
  for(let i=0;i<5;i++){const tx=u+8+Math.random()*16,tz=v+8+Math.random()*16; if(Math.random()>.45) makeTree(tx,tz,.8+Math.random()*.55);}
}}
// road center dashes share one instanced draw call for mobile-friendly rendering.
const dashMatrices=[];const dashObject=new THREE.Object3D();
for(let v=-160;v<=160;v+=32){for(let p=-205;p<205;p+=18){dashObject.position.set(p,.045,v);dashObject.scale.set(5,.025,.11);dashObject.rotation.set(0,0,0);dashObject.updateMatrix();dashMatrices.push(dashObject.matrix.clone());dashObject.position.set(v,.045,p);dashObject.scale.set(.11,.025,5);dashObject.updateMatrix();dashMatrices.push(dashObject.matrix.clone());}}
const dashes=new THREE.InstancedMesh(boxGeo,lineMat,dashMatrices.length);dashMatrices.forEach((m,i)=>dashes.setMatrixAt(i,m));world.add(dashes);
const windowInstances=new THREE.InstancedMesh(boxGeo,glassMat,windowMatrices.length);windowMatrices.forEach((m,i)=>{windowInstances.setMatrixAt(i,m);windowInstances.setColorAt(i,new THREE.Color(windowTints[i]));});windowInstances.instanceMatrix.needsUpdate=true;world.add(windowInstances);

function makeTree(x,z,scale=1){
  const t=new THREE.Object3D();t.position.set(x,1.4*scale,z);t.scale.set(.32*scale,2.8*scale,.32*scale);t.updateMatrix();treeMatrices.push(t.matrix.clone());
  const c=new THREE.Object3D();c.position.set(x,3.1*scale,z);c.scale.set(1.5*scale,1.6*scale,1.5*scale);c.updateMatrix();treeLeafMatrices.push(c.matrix.clone());
  const c2=new THREE.Object3D();c2.position.set(x-.42*scale,3.3*scale,z+.23*scale);c2.scale.set(.95*scale,1.05*scale,.95*scale);c2.updateMatrix();treeLeaf2Matrices.push(c2.matrix.clone());
}
// a broad river promenade to the west and a grassy urban park.
const waterMat=new THREE.MeshStandardMaterial({color:0x547f84,roughness:.28,metalness:.16,transparent:true,opacity:.94});
box(world,'Harbor water',[-188,-.15,0],[36,.2,420],waterMat,false,false);
for(let z=-190;z<200;z+=18)box(world,'Promenade light',[-168,.3,z],[.22,2.1,.22],mat('lamplight',0xe4cf9f,.4,{emissive:0x55452c}),false);
box(world,'Riverside promenade',[-165,.1,0],[7,.3,420],mat('promenade',0xb7b4a1));
// Park island in the southeast.
box(world,'Central park lawn',[49,-.02,49],[22,.18,22],mat('parkgrass',0x91a27e),false,true);
for(const [x,z] of [[42,43],[55,45],[44,56],[57,57],[50,39]]) makeTree(x,z,1.25);
for(let i=0;i<7;i++)box(world,'Park path',[40+i*3,.1,49],[.09,.04,19],mat('path',0xd1c9b0));
function instanced(geometry,material,matrices,shadows=true){const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=shadows;mesh.receiveShadow=shadows;world.add(mesh);}
instanced(cylinderGeo,trunkMat,treeMatrices);instanced(sphereGeo,foliageMat,treeLeafMatrices);instanced(sphereGeo,mat('foliage2',0x718365),treeLeaf2Matrices);
// Downtown skyline silhouettes beyond the playable district.
for(let i=0;i<30;i++){const angle=i/30*Math.PI*2,r=205+Math.random()*16,h=30+Math.random()*65;const x=Math.sin(angle)*r,z=Math.cos(angle)*r;box(world,'Distant tower',[x,h/2-1,z],[9+Math.random()*9,h,9+Math.random()*8],mat('skyline'+i,0x697b7b),false);}
// Distinctive neighborhood landmarks with storefront glazing and warm signs.
function landmark(name,x,z,w,h,d,color,sign){const g=group(world,[x,0,z]);box(g,name,[0,h/2,0],[w,h,d],mat('landmark'+name,color),true,true);box(g,'Canopy',[0,2.7,d/2+.24],[w*.92,.28,.7],mat('canopy'+name,0x344a43),true);box(g,'Shop glass',[0,1.45,d/2+.018],[w*.66,1.65,.045],darkGlass);box(g,'Sign',[0,h-.6,d/2+.06],[w*.72,.52,.12],signMat);box(g,'Sign highlight',[0,h-.6,d/2+.13],[w*.65,.025,.02],mat('signlight'+name,0xe3d5a9,.3,{emissive:0x51452c}));
 const label=document.createElement('canvas');label.width=512;label.height=128;const ctx=label.getContext('2d');ctx.clearRect(0,0,512,128);ctx.font='700 54px Manrope, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f0e2bd';ctx.fillText(sign,256,64);const tex=new THREE.CanvasTexture(label);tex.colorSpace=THREE.SRGBColorSpace;const sm=new THREE.Mesh(new THREE.PlaneGeometry(w*.65,.43),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));sm.position.set(0,h-.6,d/2+.145);g.add(sm);return g;}
landmark('Café Morrow',-43,12,12,8,9,0xc3b69e,'MORROW');landmark('Harbor Market',-122,44,14,9,10,0x9cae9e,'MARKET');landmark('Solace Hotel',43,-42,15,20,12,0xc0ad98,'SOLACE');landmark('Studio Lane',75,11,11,9,9,0xb6b8aa,'STUDIO');
// Player character: custom low-poly silhouette dressed in a warm city jacket.
const avatar=group(scene,[0,0,3]);
const skin=mat('skin',0xdaa982), jacket=mat('jacket',0xc77e55), pants=mat('pants',0x34434a), shoe=mat('shoe',0xddd2bb), hair=mat('hair',0x3c3028);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.63,4,8),jacket);torso.position.y=1.28;torso.castShadow=true;avatar.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),skin);head.position.y=2.06;head.castShadow=true;avatar.add(head);
const haircap=new THREE.Mesh(new THREE.SphereGeometry(.285,12,8,0,Math.PI*2,0,Math.PI*.52),hair);haircap.position.y=2.13;avatar.add(haircap);
const legs=[];for(let s of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.55,3,7),pants);leg.position.set(s*.17,.49,0);leg.castShadow=true;avatar.add(leg);legs.push(leg);const foot=box(avatar,'Sneaker',[s*.17,.13,.09],[.26,.15,.4],shoe,true);}
const arms=[];for(let s of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.48,3,7),jacket);arm.position.set(s*.42,1.34,0);arm.rotation.z=s*-.16;arm.castShadow=true;avatar.add(arm);arms.push(arm);}
// Compact personal coupe with glass canopy, headlamps and four animated wheels.
const car=group(scene,[4,0,3]);const carPaint=mat('carpaint',0x71877a,.3,{metalness:.5});
box(car,'Coupe body',[0,.66,0],[2.25,.67,4.35],carPaint,true,true);box(car,'Hood',[0,.98,-1.25],[2.05,.25,1.35],carPaint,true);box(car,'Cabin',[0,1.32,.15],[1.68,.78,2.15],darkGlass,true);box(car,'Roof',[0,1.76,.25],[1.62,.13,1.68],mat('carroof',0x64776d,.28,{metalness:.4}),true);
for(const x of [-1,1]){box(car,'Door handle',[x*1.14,.85,.25],[.03,.07,.35],trimMat);box(car,'Headlight',[x*.75,.82,-2.19],[.48,.18,.06],mat('headlamp',0xf3e7c2,.24,{emissive:0x8c7847}));box(car,'Tail light',[x*.76,.82,2.19],[.38,.19,.05],mat('taillamp',0x9e5149,.3,{emissive:0x39120c}));}
const wheels=[];for(const x of [-1.12,1.12])for(const z of [-1.4,1.4]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.2,16),mat('rubber',0x222727,.9));w.rotation.z=Math.PI/2;w.position.set(x,.43,z);w.castShadow=true;car.add(w);wheels.push(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.205,12),mat('hub',0xb7b9ac,.35,{metalness:.65}));hub.rotation.z=Math.PI/2;hub.position.set(x,.43,z);car.add(hub);}
car.visible=false;
// A tiny destination beacon floats at the waterfront market.
const marker= new THREE.Mesh(new THREE.OctahedronGeometry(.42,0),new THREE.MeshBasicMaterial({color:0xf0d89f}));marker.position.set(-122,2.1,44);scene.add(marker);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.055,8,32),new THREE.MeshBasicMaterial({color:0xf0d89f,transparent:true,opacity:.75}));ring.rotation.x=Math.PI/2;ring.position.set(-122,.25,44);scene.add(ring);
const saved=JSON.parse(localStorage.getItem('everywhere-save')||'{}');
const state={credits:saved.credits??2450,level:saved.level??3,xp:saved.xp??30,accepted:!!saved.accepted,complete:!!saved.complete,driving:false,weather:saved.weather||'Clear',muted:true,elapsed:0,toastTimer:0,settings:saved.settings||'High',dayMinutes:9*60+41, yaw:0, speed:0,keys:{},joy:{x:0,y:0},walk:0,nearby:null,jumpY:0,jumpVelocity:0};
function save(){localStorage.setItem('everywhere-save',JSON.stringify({credits:state.credits,level:state.level,xp:state.xp,accepted:state.accepted,complete:state.complete,settings:state.settings,weather:state.weather}));}
function hydrateSaveUI(){
  $('#wallet').innerHTML=`${state.credits.toLocaleString()} <small>CR</small>`;
  $('#level').textContent=String(state.level).padStart(2,'0');
  if(state.accepted){$('#mission-action').textContent='IN PROGRESS';$('#mission-action').disabled=true;$('#mission-description').textContent='Take the parcel to Harbor Market';$('#destination-name').textContent='HARBOR MARKET';$('#progress-fill').style.width='25%';$('#progress-label').textContent='0 / 1';}
  if(state.complete){$('#mission-action').textContent='COMPLETED ✓';$('#mission-action').disabled=true;$('#progress-fill').style.width='100%';$('#progress-label').textContent='1 / 1';}
}
hydrateSaveUI();
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),2500);}
function ping(freq=580){if(state.muted)return;try{const ac=ping.ac||(ping.ac=new AudioContext());const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.035,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.17);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.18);}catch{}}
function setCredits(n){state.credits=Math.max(0,n);$('#wallet').innerHTML=`${state.credits.toLocaleString()} <small>CR</small>`;save();}
function updateLevel(){const next=100;$('#level').textContent=String(state.level).padStart(2,'0');if(state.xp>=next){state.xp-=next;state.level++;toast(`Level up! You're now level ${state.level}.`);save();}}
function openModal(html){$('#modal-content').innerHTML=html;$('#modal-backdrop').classList.add('open');}
function closeModal(){$('#modal-backdrop').classList.remove('open');}
$('#modal-close').onclick=closeModal;$('#modal-backdrop').addEventListener('click',e=>{if(e.target.id==='modal-backdrop')closeModal();});
function interactSpot(spot){
  if(spot==='market'&&state.accepted&&!state.complete&&distanceTo(-122,44)<5){state.complete=true;state.accepted=false;setCredits(state.credits+250);state.xp+=35;updateLevel();save();$('#mission-action').textContent='COMPLETED ✓';$('#mission-action').disabled=true;$('#progress-fill').style.width='100%';$('#progress-label').textContent='1 / 1';toast('Parcel delivered · +250 credits');ping(740);return;}
  if(spot==='cafe')openModal(`<span class="section-kicker">CAFÉ MORROW</span><h2>A good cup, on us.</h2><p>Take a quiet moment at your neighborhood café. Barista Mae waves as she hands over a warm oat latte.</p><div class="choice-list"><button class="choice" data-cafe="coffee"><span class="choice-icon">☕</span><span><b>Order a house latte</b><small>Little treat · complimentary today</small></span><strong>FREE</strong></button><button class="choice" data-cafe="chat"><span class="choice-icon">✧</span><span><b>Chat with Mae</b><small>Meet the people who make this place</small></span><strong>♥</strong></button></div>`);
  else if(spot==='market')openModal(`<span class="section-kicker">HARBOR MARKET</span><h2>Fresh from the neighborhood.</h2><p>Local produce, warm bread, and good conversation. Pick up a little something for home.</p><div class="choice-list"><button class="choice" data-market="snack"><span class="choice-icon">🥐</span><span><b>Fresh-baked pastry</b><small>Enjoy on your walk</small></span><strong>15 CR</strong></button><button class="choice" data-market="flowers"><span class="choice-icon">✿</span><span><b>Market flowers</b><small>A bright spot for your home</small></span><strong>35 CR</strong></button></div>`);
  else if(spot==='home')openModal(`<span class="section-kicker">YOUR NEXT CHAPTER</span><h2>A place to call yours.</h2><p>Start saving for a cozy two-bedroom in the West District. Home ownership is a journey — make this city your own.</p><div class="choice-list"><button class="choice" data-home="save"><span class="choice-icon">⌂</span><span><b>West District townhouse</b><small>2 bed · garden courtyard · save toward it</small></span><strong>24,000 CR</strong></button></div>`);
  else if(spot==='park')openModal(`<span class="section-kicker">CENTRAL PARK</span><h2>Make room to breathe.</h2><p>Jog the loop, stretch in the sunshine, or simply sit beneath the old plane trees. This city is yours to discover.</p><button class="modal-action" data-park="run">START A PARK RUN · +40 XP</button>`);
}
document.addEventListener('click',e=>{
 const cafe=e.target.closest('[data-cafe]');if(cafe){closeModal();toast(cafe.dataset.cafe==='coffee'?'Mae made your day ☕':'Mae: “The river is lovely this time of day.”');state.xp+=5;updateLevel();ping();}
 const market=e.target.closest('[data-market]');if(market){const cost=market.dataset.market==='snack'?15:35;if(state.credits<cost){toast('Not quite enough credits yet. Try a delivery job!');return;}setCredits(state.credits-cost);closeModal();toast('Added to your tote · enjoy!');ping(620);}
 const home=e.target.closest('[data-home]');if(home){closeModal();toast('Home savings goal added to your life plan.');}
 const park=e.target.closest('[data-park]');if(park){closeModal();state.xp+=40;updateLevel();toast('A refreshing run · +40 XP');ping(680);save();}
});
function distanceTo(x,z){return Math.hypot(player.position.x-x,player.position.z-z);}
const player=avatar;
const spots=[{id:'cafe',x:-43,z:12,name:'Café Morrow'},{id:'market',x:-122,z:44,name:'Harbor Market'},{id:'home',x:43,z:-42,name:'Solace Hotel'},{id:'park',x:49,z:49,name:'Central Park'}];
function acceptMission(){if(state.complete){toast('You’ve already made today count. Come back tomorrow.');return;}if(state.accepted){toast('Head for Harbor Market to drop off your parcel.');return;}state.accepted=true;save();$('#mission-action').textContent='IN PROGRESS';$('#mission-title').textContent='A little detour';$('#mission-description').textContent='Take the parcel to Harbor Market';$('#destination-name').textContent='HARBOR MARKET';$('#mission-action').disabled=true;toast('Parcel picked up · Harbor Market is marked on your map');ping(700);}
$('#mission-action').onclick=acceptMission;$('#navigate').onclick=()=>{state.yaw=Math.atan2(-122-player.position.x,44-player.position.z);toast('Route set · follow the market marker toward the river.');};
function setDriving(on){state.driving=on;car.visible=on;avatar.visible=!on;if(on){car.position.copy(player.position);car.rotation.y=player.rotation.y;state.speed=0;toast('You’re in your coupe · W to drive, S to reverse');}else{player.position.copy(car.position);player.rotation.y=car.rotation.y;toast('Back on foot · take your time');}ping(440);}
$('#quick-vehicle').onclick=()=>setDriving(!state.driving);$('#touch-vehicle').onclick=()=>setDriving(!state.driving);
$('#wallet-add').onclick=()=>openModal(`<span class="section-kicker">A LIFE WELL LIVED</span><h2>Earn it your way.</h2><p>Everyday adventures bring everyday rewards. No shortcuts, no pay-to-win — just a city full of ways to earn.</p><div class="choice-list"><button class="choice" data-job="delivery"><span class="choice-icon">↗</span><span><b>Courier delivery</b><small>One quick parcel run</small></span><strong>250 CR</strong></button><button class="choice" data-job="sightseeing"><span class="choice-icon">⌖</span><span><b>Explore a new place</b><small>Visit a local landmark</small></span><strong>75 CR</strong></button></div>`);
document.addEventListener('click',e=>{const job=e.target.closest('[data-job]');if(!job)return;closeModal();if(job.dataset.job==='delivery')acceptMission();else{setCredits(state.credits+75);state.xp+=10;updateLevel();toast('New place discovered · +75 credits');save();}});
function openSettings(){openModal(`<span class="section-kicker">YOUR EXPERIENCE</span><h2>Make it yours.</h2><p>Fine-tune the city to feel just right on your device.</p><label class="setting-row"><span>Graphics quality</span><select id="quality-select"><option>Low</option><option>Medium</option><option>High</option><option>Ultra</option></select></label><label class="setting-row"><span>Weather</span><select id="weather-select"><option>Clear</option><option>Rain</option><option>Fog</option><option>Storm</option></select></label><label class="setting-row"><span>Camera sensitivity</span><input id="sensitivity" type="range" min="2" max="10" value="5"></label><p style="font-size:9px;margin-bottom:0">Your progress saves automatically on this device.</p>`);$('#quality-select').value=state.settings;$('#weather-select').value=state.weather;$('#quality-select').onchange=e=>setQuality(e.target.value);$('#weather-select').onchange=e=>setWeather(e.target.value);}
function setQuality(q){state.settings=q;const dpr=q==='Low'?.85:q==='Medium'?1:q==='High'?1.4:1.75;renderer.setPixelRatio(Math.min(devicePixelRatio,dpr));sun.castShadow=q!=='Low';renderer.shadowMap.enabled=q!=='Low';renderer.setSize(innerWidth,innerHeight);save();toast(`${q} graphics selected`);}
const rainCount=520,rainPositions=new Float32Array(rainCount*3);for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*95;rainPositions[i*3+1]=Math.random()*40;rainPositions[i*3+2]=(Math.random()-.5)*95;}
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xc9dce0,size:.09,transparent:true,opacity:.65}));rain.visible=false;scene.add(rain);
function setWeather(w){state.weather=w;const props={Clear:['☀','Clear skies','22°','A perfect day to wander',0x9caeaa,0.0026],Rain:['☂','Soft rain','17°','The city wears a silver sheen',0x78898d,0.005],Fog:['◌','Morning mist','14°','Take the scenic, slower route',0xadb7b4,0.007],Storm:['ϟ','Passing storm','16°','A little thunder in the distance',0x66747a,0.006]};const p=props[w];$('#weather-icon').textContent=p[0];$('#weather-name').textContent=p[1];$('#temperature').textContent=p[2];$('#weather-detail').textContent=p[3];scene.background.setHex(p[4]);scene.fog.color.setHex(p[4]);scene.fog.density=p[5];rain.visible=w==='Rain'||w==='Storm';hemi.intensity=w==='Storm'?.8:1.55;toast(`${p[1]} · atmosphere updated`);}
$('#settings-btn').onclick=openSettings;
function openMissionBoard(){openModal(`<span class="section-kicker">MAKE TODAY YOURS</span><h2>Little things add up.</h2><p>Pick a gentle challenge and let the day unfold.</p><div class="choice-list"><button class="choice" data-board="delivery"><span class="choice-icon">↗</span><span><b>A little detour</b><small>Deliver a parcel to Harbor Market · ~5 min</small></span><strong>250 CR</strong></button><button class="choice" data-board="explore"><span class="choice-icon">⌖</span><span><b>Find your green space</b><small>Take a breather in Central Park</small></span><strong>75 CR</strong></button><button class="choice" data-board="drive"><span class="choice-icon">⌁</span><span><b>Sunday driver</b><small>Take your coupe for a spin</small></span><strong>120 CR</strong></button></div>`);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-board]');if(!b)return;const id=b.dataset.board;closeModal();if(id==='delivery')acceptMission();else if(id==='explore'){setCredits(state.credits+75);state.xp+=10;updateLevel();toast('Central Park discovered · +75 credits');}else{if(!state.driving)setDriving(true);setCredits(state.credits+120);toast('Sunday driver · +120 credits');}save();});
function openWardrobe(){openModal(`<span class="section-kicker">WARDROBE</span><h2>Show up as you.</h2><p>Comfortable, confident, completely yours. Your outfit is always free to change.</p><div class="shop-grid"><div class="shop-item"><div class="swatch" style="background:linear-gradient(135deg,#c9825a,#9f654c)"></div><b>Terracotta</b><button data-style="terracotta">WEAR</button></div><div class="shop-item"><div class="swatch" style="background:linear-gradient(135deg,#698678,#384d47)"></div><b>Garden walk</b><button data-style="garden">WEAR</button></div><div class="shop-item"><div class="swatch" style="background:linear-gradient(135deg,#78869a,#414e5e)"></div><b>Blue hour</b><button data-style="blue">WEAR</button></div></div>`);}
document.addEventListener('click',e=>{const s=e.target.closest('[data-style]');if(!s)return;const c={terracotta:0xc77e55,garden:0x738a72,blue:0x74849b}[s.dataset.style];jacket.color.setHex(c);closeModal();toast('A fresh look, just for today.');ping();});
function openGarage(){openModal(`<span class="section-kicker">YOUR GARAGE</span><h2>Take the scenic route.</h2><p>Your personal coupe is ready. More ways to get around unlock as your life in the city grows.</p><div class="choice-list"><button class="choice" data-garage="coupe"><span class="choice-icon">⌁</span><span><b>Juniper S · Personal coupe</b><small>Sage green · smooth city handling</small></span><strong>OWNED</strong></button><button class="choice" data-garage="bike"><span class="choice-icon">♧</span><span><b>City bicycle</b><small>Quiet, healthy, and free to rent</small></span><strong>25 CR</strong></button></div>`);}
document.addEventListener('click',e=>{const g=e.target.closest('[data-garage]');if(!g)return;closeModal();if(g.dataset.garage==='bike'){if(state.credits<25){toast('Earn some credits to rent a bicycle.');return;}setCredits(state.credits-25);toast('Bicycle rental unlocked · coming up at the corner stand!');}else setDriving(!state.driving);});
function openSocial(){openModal(`<span class="section-kicker">COMMUNITY</span><h2>A city feels better together.</h2><p>You're sharing the city with 1,284 other residents. This preview is your own local save — invite friends when online play is available.</p><div class="choice-list"><div class="choice"><span class="friend f1">M</span><span><b>Maya · Old Town</b><small>Browsing the bookshop</small></span><strong>ONLINE</strong></div><div class="choice"><span class="friend f2">A</span><span><b>Alex · River Walk</b><small>Out for a morning run</small></span><strong>ONLINE</strong></div></div><button class="modal-action" id="say-hi">WAVE HELLO</button>`);setTimeout(()=>{const b=$('#say-hi');if(b)b.onclick=()=>{closeModal();toast('Maya waves back 👋');ping(660);}},0);}
function openMap(){openModal(`<span class="section-kicker">WEST DISTRICT</span><h2>There is more around the corner.</h2><p>Old Town · Harbor Walk · Central Park · West District. Use WASD to stroll through the neighborhood, or take your coupe out for a drive.</p><div class="choice-list"><button class="choice" data-waypoint="cafe"><span class="choice-icon">☕</span><span><b>Café Morrow</b><small>West District · cozy corner café</small></span><strong>120 m</strong></button><button class="choice" data-waypoint="market"><span class="choice-icon">✦</span><span><b>Harbor Market</b><small>Riverside · local goods & warm bread</small></span><strong>0.8 km</strong></button><button class="choice" data-waypoint="park"><span class="choice-icon">♧</span><span><b>Central Park</b><small>Green space · open all day</small></span><strong>0.5 km</strong></button></div>`);}
document.addEventListener('click',e=>{const w=e.target.closest('[data-waypoint]');if(!w)return;const target=spots.find(s=>s.id===w.dataset.waypoint);state.yaw=Math.atan2(target.x-player.position.x,target.z-player.position.z);closeModal();toast(`Route set · ${target.name}`);});
$('#social-open').onclick=openSocial;$('#expand-map').onclick=openMap;$('#map-toggle').onclick=openMap;$('#neighborhood-info').onclick=()=>openModal(`<span class="section-kicker">WEST DISTRICT</span><h2>Where the city slows down.</h2><p>Old Town's brick lanes meet the open river here. Grab a coffee, follow the promenade, and see where the afternoon takes you.</p><p><strong>Local favorites</strong><br>Café Morrow · Harbor Market · Central Park</p>`);
$('.rail-button[data-tab="missions"]').onclick=openMissionBoard;$('.rail-button[data-tab="wardrobe"]').onclick=openWardrobe;$('.rail-button[data-tab="garage"]').onclick=openGarage;

// Main render loop. Keep movement and camera updates tied to the frame time so
// they remain consistent across high-refresh and lower-powered devices.
const clock = new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);

  const k=state.keys;
  const move=(k.w||k.ArrowUp?1:0)-(k.s||k.ArrowDown?1:0)+(state.joy.y?-state.joy.y:0);
  const turn=(k.d||k.ArrowRight?1:0)-(k.a||k.ArrowLeft?1:0)+(state.joy.x||0);
  if(state.driving){
    state.speed+=(move||0)*22*dt;
    state.speed*=Math.pow(.985,dt*60);
    state.speed=Math.max(-8,Math.min(18,state.speed));
    car.rotation.y+=turn*1.7*dt*(state.speed<-.1?-1:1);
    car.position.x+=Math.sin(car.rotation.y)*state.speed*dt;
    car.position.z+=Math.cos(car.rotation.y)*state.speed*dt;
    car.position.x=Math.max(-198,Math.min(198,car.position.x));
    car.position.z=Math.max(-198,Math.min(198,car.position.z));
    for(const wheel of wheels)wheel.rotation.x-=state.speed*dt*2;
  }else{
    if(state.keys.jump&&state.jumpY===0){state.jumpVelocity=6.2;}
    if(state.jumpY>0||state.jumpVelocity>0){state.jumpVelocity-=15*dt;state.jumpY+=state.jumpVelocity*dt;if(state.jumpY<0){state.jumpY=0;state.jumpVelocity=0;}}
    player.position.y=state.jumpY;
    if(move||turn){
      state.yaw+=turn*1.8*dt;
      player.position.x+=Math.sin(state.yaw)*move*6*dt;
      player.position.z+=Math.cos(state.yaw)*move*6*dt;
      player.position.x=Math.max(-198,Math.min(198,player.position.x));
      player.position.z=Math.max(-198,Math.min(198,player.position.z));
      player.rotation.y=state.yaw;
      for(const leg of legs)leg.rotation.x=Math.sin(performance.now()*.012)*.28;
      for(const arm of arms)arm.rotation.x=-Math.sin(performance.now()*.012)*.18;
    }else{
      for(const leg of legs)leg.rotation.x*=.82;
      for(const arm of arms)arm.rotation.x*=.82;
    }
  }

  const target=state.driving?car.position:player.position;
  const desired=new THREE.Vector3(target.x-Math.sin(state.yaw)*10,target.y+7,target.z-Math.cos(state.yaw)*10);
  camera.position.lerp(desired,1-Math.pow(.001,dt));
  camera.lookAt(target.x,target.y+1.5,target.z);

  if(rain.visible){
    rain.position.copy(camera.position);rain.position.y-=8;
    const p=rain.geometry.attributes.position;
    for(let i=1;i<p.count*3;i+=3){p.array[i]-=22*dt;if(p.array[i]<-5)p.array[i]+=40;}
    p.needsUpdate=true;
  }

  const targetPos=state.driving?car.position:player.position;
  let nearest=null,nearestDistance=14;
  for(const spot of spots){const d=distanceTo(spot.x,spot.z);if(d<nearestDistance){nearest=spot.id;nearestDistance=d;}}
  state.nearby=nearest;
  const prompt=$('#interaction-prompt');
  if(prompt){prompt.classList.toggle('show',!!nearest);prompt.querySelector('span:last-child').textContent=nearest==='market'?'Deliver / shop':nearest==='cafe'?'Visit café':nearest==='park'?'Visit park':'View residence';}
  const bottomSpot=$('#spot-name');if(bottomSpot&&nearest){const spot=spots.find(s=>s.id===nearest);bottomSpot.innerHTML=`${spot.name} <span>· ${Math.max(5,Math.round(nearestDistance*10))} m</span>`;}
  marker.rotation.y+=dt*.8;marker.position.y=2.1+Math.sin(performance.now()*.002)*.25;
  ring.position.copy(marker.position);ring.position.y=.25;
  renderer.render(scene,camera);
}
setWeather(state.weather||'Clear');
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

addEventListener('keydown',e=>{state.keys[e.key.toLowerCase()]=true;if(e.key===' ') {e.preventDefault();state.keys.jump=true;}if(e.key.toLowerCase()==='e'){if(state.nearby)interactSpot(state.nearby);}if(e.key.toLowerCase()==='v')setDriving(!state.driving);});
addEventListener('keyup',e=>{state.keys[e.key.toLowerCase()]=false;state.keys.jump=false;});

const joy=$('#joystick'),knob=joy?.querySelector('.joy-knob');
if(joy&&knob){
  let active=false;
  const updateJoy=e=>{const r=joy.getBoundingRect?.()||joy.getBoundingClientRect();const p=e.touches?.[0]||e;const dx=p.clientX-(r.left+r.width/2),dy=p.clientY-(r.top+r.height/2);const m=Math.hypot(dx,dy),limit=r.width*.32;const x=dx/(m>limit?m/limit:1),y=dy/(m>limit?m/limit:1);state.joy.x=x/limit;state.joy.y=y/limit;knob.style.transform=`translate(${x}px,${y}px)`;};
  joy.addEventListener('pointerdown',e=>{active=true;joy.setPointerCapture(e.pointerId);updateJoy(e);});
  joy.addEventListener('pointermove',e=>{if(active)updateJoy(e);});
  joy.addEventListener('pointerup',()=>{active=false;state.joy.x=0;state.joy.y=0;knob.style.transform='translate(0,0)';});
}
$('#touch-jump')?.addEventListener('pointerdown',()=>{state.keys.jump=true;});
$('#touch-jump')?.addEventListener('pointerup',()=>{state.keys.jump=false;});
$('#touch-interact')?.addEventListener('pointerdown',()=>{if(state.nearby)interactSpot(state.nearby);});

animate();

