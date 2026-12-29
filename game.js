import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
scene.background = new THREE.Color('#a9cbd0');
scene.fog = new THREE.Fog('#a9cbd0', 105, 430);

scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x586348, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
sun.position.set(-55, 85, -35);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xc3e6ee, .7); fill.position.set(45, 28, 12); scene.add(fill);
const mat = (color, roughness=.65, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mats = {
  road: mat('#333c3d', .92), shoulder: mat('#787b6f'), grass: mat('#75856b'), line: mat('#ece7d7', .48), yellow: mat('#d4b952'),
  bark: mat('#57483b'), leaf: mat('#335646'), leaf2: mat('#486c4e'), building: mat('#c5b7a0'), roof: mat('#725a4a'), glass: mat('#a8c6c7', .28, .12),
  wheel: mat('#171a1a', .82), trim: mat('#24292b', .35), light: new THREE.MeshStandardMaterial({color:'#fff4cf', emissive:'#ffd67a', emissiveIntensity:2}), tail: new THREE.MeshStandardMaterial({color:'#d44135', emissive:'#ab2117', emissiveIntensity:1.6})
};
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 1300), mats.grass);
ground.rotation.x = -Math.PI/2; ground.position.set(0,-.14,-430); scene.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(15, 1100), mats.road);
road.rotation.x = -Math.PI/2; road.position.set(0,0,-410); scene.add(road);
for (const x of [-7.8,7.8]) { const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(1.7,1100),mats.shoulder); shoulder.rotation.x=-Math.PI/2; shoulder.position.set(x,-.035,-410); scene.add(shoulder); }
for (const x of [-7.6,7.6]) { const edge = new THREE.Mesh(new THREE.BoxGeometry(.11,.06,1100),mats.line); edge.position.set(x,.04,-410); scene.add(edge); }

const dashes=[];
for(let lane=0;lane<2;lane++) for(let i=0;i<42;i++){
  const d=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,3.8),mats.line);
  d.position.set(lane===0?-2.5:2.5,.025,-i*12-3); scene.add(d); dashes.push(d);
}
const rails=[];
for(const side of [-1,1]){
  const rail=new THREE.Mesh(new THREE.BoxGeometry(.14,.28,1100),mat('#a3a99b',.4,.4)); rail.position.set(side*8.9,.45,-410); scene.add(rail);
  for(let i=0;i<90;i++){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,.65,.14),mat('#c4c6b8',.5,.25));post.position.set(side*8.9,.25,-i*12);scene.add(post);}
}
// Soft layered ridgelines sit on the horizon, with tree and village pools along the shoulders.
for(let row=0;row<3;row++){
  const mountainMat=mat(['#78958a','#8ca69a','#a7b9a7'][row]);
  for(let i=0;i<9;i++){
    const h=12+((i*17+row*11)%16), w=28+((i*23)%22);
    const peak=new THREE.Mesh(new THREE.ConeGeometry(w,h,5),mountainMat);
    peak.position.set(-160+i*40+(row%2)*18,h*.43,-260-row*55); peak.rotation.y=i*.4; scene.add(peak);
  }
}
function makeTree(x,z,scale=1){
  const group=new THREE.Group(); group.position.set(x,0,z); group.scale.setScalar(scale);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.25,2.4,6),mats.bark); trunk.position.y=1.2; group.add(trunk);
  for(let j=0;j<3;j++){const cone=new THREE.Mesh(new THREE.ConeGeometry(1.2-j*.19,2.1,7),j===1?mats.leaf2:mats.leaf);cone.position.y=2.1+j*.82;group.add(cone);}
  scene.add(group); return group;
}
function makeBuilding(x,z,scale=1){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);
  const w=4+Math.random()*3,h=4+Math.random()*5,d=4+Math.random()*4;
  const base=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats.building);base.position.y=h/2;g.add(base);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(w*.72,1.8,4),mats.roof);roof.position.y=h+.9;roof.rotation.y=Math.PI/4;g.add(roof);
  for(let y=1.5;y<h-1;y+=1.7)for(let s of [-1,1]){const win=new THREE.Mesh(new THREE.PlaneGeometry(.65,.85),mats.glass);win.position.set(s*w*.23,y,d/2+.012);g.add(win);}
  scene.add(g);return g;
}
const scenery=[];
for(let i=0;i<68;i++){
  let side=i%2?1:-1,z=-i*16-15;
  if(i%5===0) scenery.push(makeBuilding(side*(14+Math.random()*9),z, .72+Math.random()*.55));
  else scenery.push(makeTree(side*(12+Math.random()*18),z,.7+Math.random()*.75));
}

const carDefs=[
 {name:'GT COUPE',meta:'TWIN TURBO · RWD',color:'#d6ed65',type:'sport',top:270},
 {name:'VOLT RS',meta:'ELECTRIC · AWD',color:'#6bd1c6',type:'sport',top:290},
 {name:'NOVA GT',meta:'V8 · MID ENGINE',color:'#ef7051',type:'super',top:310},
 {name:'LUXE S',meta:'V6 · GRAND TOURER',color:'#c7c9d4',type:'luxury',top:245},
 {name:'TRAIL X',meta:'HYBRID · ALL TERRAIN',color:'#a7794b',type:'suv',top:220}
];
let selected=0, player, carMaterial, cameraMode=0;
function makeCar(def,traffic=false){
 const g=new THREE.Group();
 const bodyMat=new THREE.MeshPhysicalMaterial({color:def.color,metalness:.58,roughness:.25,clearcoat:.85,clearcoatRoughness:.2});
 const body=new THREE.Mesh(new THREE.BoxGeometry(1.85,.56,4.05),bodyMat);body.position.y=.69;g.add(body);
 const hood=new THREE.Mesh(new THREE.BoxGeometry(1.72,.22,1.22),bodyMat);hood.position.set(0,.98,-1.23);g.add(hood);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.38,.68,1.83),mat('#27383a',.19,.18)); cabin.position.set(0,1.19,.18);g.add(cabin);
 const windshield=new THREE.Mesh(new THREE.BoxGeometry(1.29,.49,.06),mat('#8eb6bf',.22,.13));windshield.position.set(0,1.22,-.76);windshield.rotation.x=-.19;g.add(windshield);
 const front=new THREE.Mesh(new THREE.BoxGeometry(1.52,.12,.08),mats.light);front.position.set(0,.71,-2.04);g.add(front);
 const back=new THREE.Mesh(new THREE.BoxGeometry(1.46,.13,.08),mats.tail);back.position.set(0,.72,2.04);g.add(back);
 const wheelGeo=new THREE.CylinderGeometry(.38,.38,.25,14);wheelGeo.rotateZ(Math.PI/2);
 const wheels=[];for(const x of [-.97,.97])for(const z of [-1.25,1.3]){const w=new THREE.Mesh(wheelGeo,mats.wheel);w.position.set(x,.4,z);g.add(w);wheels.push(w);}
 if(def.type==='super'){const spoiler=new THREE.Mesh(new THREE.BoxGeometry(1.5,.08,.28),bodyMat);spoiler.position.set(0,1.18,1.72);g.add(spoiler);}
 if(def.type==='suv'){g.scale.y=1.18;}
 g.userData={wheels,bodyMat,def};
 return g;
}
player=makeCar(carDefs[selected]);player.position.set(0,0,1.7);scene.add(player);
const trafficColors=['#e8e4d8','#627c88','#c3533d','#303b43','#b7bdad','#dbac55'];
const traffic=[];
for(let i=0;i<12;i++){
 const def={color:trafficColors[i%trafficColors.length],type:i%5===0?'suv':'sedan'};
 const mesh=makeCar(def,true);mesh.scale.setScalar(i%5===0?1.12:.9);mesh.position.set([-5,0,5][i%3],0,-60-i*37-Math.random()*28);scene.add(mesh);
 traffic.push({mesh,speed:Math.random()*.42+.5,lane:[-5,0,5][i%3]});
}
let targetX=0,speed=0,distance=0,paused=false,steer=0,keys={};
let weather='sunny', soundOn=true, audio=null, engineOsc=null, engineGain=null;
const rainCount=460,rainPositions=new Float32Array(rainCount*3),rainGeo=new THREE.BufferGeometry();
for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*36;rainPositions[i*3+1]=Math.random()*18;rainPositions[i*3+2]=-Math.random()*260+12;}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:'#c5dbe4',size:.085,transparent:true,opacity:.65}));rain.visible=false;scene.add(rain);

function swapPlayer(){const old=player;player=makeCar(carDefs[selected]);player.position.copy(old.position);scene.remove(old);old.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==mats.wheel&&o.material!==mats.light&&o.material!==mats.tail)o.material.dispose();}});scene.add(player);const def=carDefs[selected];$('carName').textContent=def.name;$('carMeta').textContent=def.meta;$('carIndex').textContent=`0${selected+1} / 05`;$('carChip').textContent=def.name;$('driveMode').textContent=def.type==='suv'?'TOUR':def.type==='luxury'?'CRUISE':'SPORT';$('carThumb').style.setProperty('--car-color',def.color);toast(`${def.name} SELECTED`);}
function toast(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),1500);}
function setWeather(mode){weather=mode;const settings={sunny:{bg:'#a9cbd0',fog:'#a9cbd0',density:.00235,exposure:1.1},rain:{bg:'#667a80',fog:'#71878a',density:.006,exposure:.82},fog:{bg:'#b7c2bd',fog:'#c0c9c1',density:.012,exposure:1.05},night:{bg:'#101b2c',fog:'#172638',density:.0048,exposure:.62}}[mode];scene.background.set(settings.bg);scene.fog.color.set(settings.fog);scene.fog.density=settings.density;scene.fog.near=mode==='sunny'?105:28;scene.fog.far=mode==='fog'?180:430;renderer.toneMappingExposure=settings.exposure;rain.visible=mode==='rain';sun.intensity=mode==='night'?.35:mode==='rain'?1.1:3.2;fill.intensity=mode==='night'?.5:.7;document.body.dataset.weather=mode;$('weatherMode').textContent=mode.toUpperCase();$('weatherLabel').textContent=mode==='sunny'?'CLEAR SKIES':mode.toUpperCase();$('weatherMenu').classList.remove('open');toast(`${mode.toUpperCase()} CONDITIONS`);}
function setPaused(value){paused=value;$('pauseOverlay').classList.toggle('show',paused);$('pauseBtn').classList.toggle('active',paused);$('driveStatus').textContent=paused?'PAUSED':'FREE DRIVE';}
function setCamera(){cameraMode=(cameraMode+1)%3;$('cameraLabel').textContent=['CHASE','CLOSE','HOOD'][cameraMode];toast(`${$('cameraLabel').textContent} CAMERA`);}
function initAudio(){if(!soundOn)return;if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();engineOsc=audio.createOscillator();engineGain=audio.createGain();const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;engineOsc.type='sawtooth';engineOsc.frequency.value=42;engineGain.gain.value=.018;engineOsc.connect(filter);filter.connect(engineGain);engineGain.connect(audio.destination);engineOsc.start();}if(audio.state==='suspended')audio.resume();}
function horn(){initAudio();if(!audio||!soundOn)return;const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(370,audio.currentTime);o.frequency.exponentialRampToValueAtTime(300,audio.currentTime+.28);g.gain.setValueAtTime(.09,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.32);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.34);toast('A FRIENDLY HELLO');}
function bindHold(id,fn,release){const el=$(id);const down=e=>{e.preventDefault();el.classList.add('pressed');fn();};const up=()=>{el.classList.remove('pressed');release?.();};el.addEventListener('pointerdown',down);window.addEventListener('pointerup',up);el.addEventListener('pointerleave',up);}
bindHold('leftBtn',()=>{steer=-1;targetX=Math.max(-5.4,targetX-1.25);},()=>steer=0);
bindHold('rightBtn',()=>{steer=1;targetX=Math.min(5.4,targetX+1.25);},()=>steer=0);
bindHold('accelerateBtn',()=>{keys.accelerate=true;initAudio();},()=>keys.accelerate=false);
bindHold('brakeBtn',()=>keys.brake=true,()=>keys.brake=false);
$('pauseBtn').addEventListener('click',()=>setPaused(!paused));$('resumeBtn').addEventListener('click',()=>setPaused(false));$('cameraBtn').addEventListener('click',setCamera);
$('weatherBtn').addEventListener('click',()=>$('weatherMenu').classList.toggle('open'));
document.querySelectorAll('[data-weather]').forEach(b=>b.addEventListener('click',()=>setWeather(b.dataset.weather)));
$('prevCar').addEventListener('click',()=>{selected=(selected+carDefs.length-1)%carDefs.length;swapPlayer();});$('nextCar').addEventListener('click',()=>{selected=(selected+1)%carDefs.length;swapPlayer();});
$('soundBtn').addEventListener('click',()=>{soundOn=!soundOn;$('soundBtn').classList.toggle('active',!soundOn);if(!soundOn&&engineGain)engineGain.gain.setTargetAtTime(0,audio.currentTime,.08);else{initAudio();if(engineGain)engineGain.gain.setTargetAtTime(.018,audio.currentTime,.1);}toast(soundOn?'SOUND ON':'SOUND OFF');});
$('hornBtn').addEventListener('click',horn);
$('scene').addEventListener('dblclick',horn);
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();if(e.repeat)return;if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a'){keys.left=true;targetX=Math.max(-5.4,targetX-1.2);}if(e.key==='ArrowRight'||e.key.toLowerCase()==='d'){keys.right=true;targetX=Math.min(5.4,targetX+1.2);}if(e.key==='ArrowUp'||e.key.toLowerCase()==='w'){keys.accelerate=true;initAudio();}if(e.key==='ArrowDown'||e.key.toLowerCase()==='s')keys.brake=true;if(e.key===' '){setPaused(!paused);}if(e.key.toLowerCase()==='c')setCamera();if(e.key.toLowerCase()==='h')horn();});
window.addEventListener('keyup',e=>{if(['ArrowLeft','a','ArrowRight','d'].includes(e.key)||['a','d'].includes(e.key.toLowerCase())){keys.left=false;keys.right=false;}if(['ArrowUp','w'].includes(e.key)||['w'].includes(e.key.toLowerCase()))keys.accelerate=false;if(['ArrowDown','s'].includes(e.key)||['s'].includes(e.key.toLowerCase()))keys.brake=false;});

const clock=new THREE.Clock();let uiTimer=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(!paused){
 const maxSpeed=carDefs[selected].top/3.6;
 if(keys.accelerate)speed=Math.min(maxSpeed,speed+dt*9.5);else speed=Math.max(26/3.6,speed-dt*.48);
 if(keys.brake)speed=Math.max(0,speed-dt*18);
 const speedKmh=Math.round(speed*3.6);
 if(engineOsc&&audio&&soundOn){engineOsc.frequency.setTargetAtTime(37+speedKmh*.55,audio.currentTime,.08);engineGain.gain.setTargetAtTime(.012+speedKmh/15000,audio.currentTime,.12);}
 distance+=speed*dt/1000;
 player.position.x=THREE.MathUtils.damp(player.position.x,targetX,5.5,dt);
 player.rotation.z=THREE.MathUtils.damp(player.rotation.z,-(targetX-player.position.x)*.025,6,dt);
 player.rotation.y=THREE.MathUtils.damp(player.rotation.y,-(targetX-player.position.x)*.024,5,dt);
 for(const w of player.userData.wheels)w.rotation.x-=speed*dt*1.6;
 const worldMotion=speed*dt;
 for(const d of dashes){d.position.z+=worldMotion;if(d.position.z>12)d.position.z-=504;}
 for(const obj of scenery){obj.position.z+=worldMotion;if(obj.position.z>30){obj.position.z-=1088;}}
 for(const t of traffic){const m=t.mesh;m.position.z+=(speed-t.speed*28)*dt;if(m.position.z>18){m.position.z=-280-Math.random()*130;t.lane=[-5,0,5][Math.floor(Math.random()*3)];m.position.x=t.lane;}
   const dx=Math.abs(m.position.x-player.position.x),dz=Math.abs(m.position.z-player.position.z);
   if(dx<1.8&&dz<5){const safeLanes=[-5,0,5].filter(x=>Math.abs(x-m.position.x)>2);targetX=THREE.MathUtils.damp(targetX,safeLanes.reduce((a,b)=>Math.abs(a-player.position.x)<Math.abs(b-player.position.x)?a:b),1.6,dt);m.position.z+=worldMotion*.5;}
   for(const w of m.userData.wheels)w.rotation.x+=worldMotion*.5;
 }
 for(let i=0;i<rainCount;i++){rainPositions[i*3+1]-=dt*32;rainPositions[i*3+2]+=dt*speed*.5;if(rainPositions[i*3+1]<0){rainPositions[i*3+1]=18;rainPositions[i*3+2]=-Math.random()*260;}}
 rainGeo.attributes.position.needsUpdate=true;
 const chaseOffset=cameraMode===0?new THREE.Vector3(player.position.x*.25,5.5,12):cameraMode===1?new THREE.Vector3(player.position.x*.4,3.4,8):new THREE.Vector3(0,2.05,3.7);
 const camTarget=new THREE.Vector3(player.position.x,0,0).add(chaseOffset);camera.position.lerp(camTarget,1-Math.exp(-dt*3.2));camera.lookAt(player.position.x*.36,1.15,-16);
 uiTimer+=dt;if(uiTimer>.12){uiTimer=0;$('speed').textContent=String(speedKmh).padStart(3,'0');$('speedFill').style.width=`${Math.min(100,speedKmh/carDefs[selected].top*100)}%`;$('distance').textContent=distance.toFixed(1);}
 }
 renderer.render(scene,camera);
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));});
setWeather('sunny');swapPlayer();animate();
