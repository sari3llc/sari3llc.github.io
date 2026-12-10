
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildKitchen,makeMaterials} from './model.js';

const viewport=document.getElementById('viewport');
const loader=document.getElementById('loading');
const heading=document.getElementById('model-title');
const subtitle=document.getElementById('model-subtitle');
const viewInfo=document.getElementById('view-info');
const modelSpecs={
  A:{
    title:'MODEL A · COFFEE KIOSK',
    subtitle:'Two service openings · espresso, ice and refrigeration',
    application:'Coffee / espresso / beverage service',
    equipment:'Espresso station, refrigeration, wash sinks and ventless oven concept',
    note:'Two serving windows and an integrated staff-entry door.'
  },
  B:{
    title:'MODEL B · HOT KITCHEN',
    subtitle:'Hot cookline · hood, suppression and service window',
    application:'Brewery / taproom / hot-food service',
    equipment:'Range, griddle, fryer, prep, sinks, refrigerator and hood concept',
    note:'Type I hood and roof systems are indicative and subject to engineering.'
  }
};
let renderer;
try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
}catch(err){
  loader.textContent='This device could not start the 3D renderer. Try Safari or Chrome with hardware acceleration enabled.';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.24;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=null;
try{
  const generator=new THREE.PMREMGenerator(renderer);
  const room=new RoomEnvironment();
  scene.environment=generator.fromScene(room,.045).texture;
  room.dispose();generator.dispose();
}catch(err){console.warn('Environment lighting fallback:',err);}
const camera=new THREE.PerspectiveCamera(37,1,.035,120);
camera.position.set(-8,6,10);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.dampingFactor=.075;
controls.enablePan=false;
controls.minDistance=1;
controls.maxDistance=25;
controls.minPolarAngle=.08;
controls.maxPolarAngle=Math.PI*.53;
controls.rotateSpeed=.55;
controls.zoomSpeed=.70;
controls.target.set(0,1.8,0);
const ambient=new THREE.HemisphereLight(0xd8ecfc,0x62615d,2.0);scene.add(ambient);
const sunlight=new THREE.DirectionalLight(0xfff2df,4.0);
sunlight.position.set(-5,11,8);
sunlight.castShadow=true;
sunlight.shadow.mapSize.set(1024,1024);
sunlight.shadow.camera.left=-11;
sunlight.shadow.camera.right=11;
sunlight.shadow.camera.top=11;
sunlight.shadow.camera.bottom=-11;
sunlight.shadow.camera.near=1;
sunlight.shadow.camera.far=32;
sunlight.shadow.bias=-.00035;
sunlight.shadow.normalBias=.035;
scene.add(sunlight);
const skyFill=new THREE.DirectionalLight(0xcde4ff,2.2);
skyFill.position.set(7,6,-5);scene.add(skyFill);
const frontFill=new THREE.DirectionalLight(0xffffff,1.1);frontFill.position.set(0,4,9);scene.add(frontFill);

// The outdoor base is real 3D geometry, independent of the kitchen model.
const groundMat=new THREE.MeshStandardMaterial({color:'#a2a8a9',roughness:.93,metalness:0});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),groundMat);
ground.rotation.x=-Math.PI/2;ground.position.y=.065;ground.receiveShadow=true;scene.add(ground);
const pad=new THREE.Mesh(new THREE.BoxGeometry(9.25,.14,5.35),new THREE.MeshStandardMaterial({color:'#c5c7c4',roughness:.91}));
pad.position.set(0,.17,0);pad.receiveShadow=true;scene.add(pad);
const borderMaterial=new THREE.MeshStandardMaterial({color:'#999e9d',roughness:.92});
for(const x of [-4.55,4.55]){
  const curb=new THREE.Mesh(new THREE.BoxGeometry(.08,.10,5.20),borderMaterial);
  curb.position.set(x,.27,0);curb.receiveShadow=true;scene.add(curb);
}
for(const z of [-2.57,2.57]){
  const curb=new THREE.Mesh(new THREE.BoxGeometry(9.12,.10,.08),borderMaterial);
  curb.position.set(0,.27,z);curb.receiveShadow=true;scene.add(curb);
}
const mats=makeMaterials(THREE);
let currentModel='A',currentView='exterior',currentFinish='realistic',kitchen=null;
let raf=0, frames=0;
function frame(){
  raf=0;
  if(!renderer)return;
  controls.update();
  renderer.render(scene,camera);
  if(frames-->0)requestFrame();
}
function requestFrame(n=1){
  frames=Math.max(frames,n);
  if(!raf)raf=requestAnimationFrame(frame);
}
controls.addEventListener('change',()=>requestFrame(18));

function disposeKitchen(obj){
  if(!obj)return;
  scene.remove(obj.root);
  obj.root.traverse(node=>{
    if(node.geometry)node.geometry.dispose();
    if(node.material && !Object.values(mats.realistic).includes(node.material) && !Object.values(mats.clay).includes(node.material)){
      if(node.material.map)node.material.map.dispose();
      node.material.dispose();
    }
  });
}
function applyFinish(){
  if(!kitchen)return;
  const set=currentFinish==='realistic'?mats.realistic:mats.clay;
  kitchen.root.traverse(node=>{
    if(node.isMesh&&node.userData.key&&set[node.userData.key])node.material=set[node.userData.key];
  });
  document.querySelectorAll('[data-finish]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.finish===currentFinish)));
  requestFrame(3);
}
function setModel(name){
  if(name!=='A'&&name!=='B')return;
  disposeKitchen(kitchen);
  currentModel=name;
  kitchen=buildKitchen(THREE,name,mats);
  scene.add(kitchen.root);
  const spec=modelSpecs[name];
  heading.textContent=spec.title;
  subtitle.textContent=spec.subtitle;
  document.getElementById('spec-application').textContent=spec.application;
  document.getElementById('spec-equipment').textContent=spec.equipment;
  document.getElementById('spec-note').textContent=spec.note;
  document.querySelectorAll('[data-model]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.model===name)));
  applyFinish();
  setView(currentView);
}
const presets={
  exterior:{position:[-8,6.0,9.0],target:[0,1.68,0],label:'Complete exterior · orbit to inspect service openings'},
  cutaway:{position:[-7.3,7.9,8.4],target:[0,1.55,0],label:'Cutaway · roof and front wall removed for a clear view'},
  interior:{position:[2.20,1.94,.07],target:[-1.52,1.80,0],label:'Interior camera · drag to inspect equipment'},
  plan:{position:[.001,14,.001],target:[0,0,0],label:'Top plan · roof and walls hidden to reveal layout'}
};
function setView(name){
  if(!presets[name]||!kitchen)return;
  currentView=name;
  kitchen.shellFront.visible=(name==='exterior'||name==='interior');
  kitchen.shellEnds.visible=(name==='exterior'||name==='interior');
  kitchen.shellBack.visible=(name!=='plan');
  kitchen.roof.visible=(name==='exterior'||name==='interior');
  kitchen.exterior.visible=(name==='exterior');
  kitchen.interior.visible=true;
  const c=presets[name],mobile=window.innerWidth<700;
  controls.enabled=name!=='plan';
  controls.enableZoom=name!=='plan';
  controls.minDistance=name==='interior'?.25:2.0;
  controls.maxDistance=name==='interior'?9:24;
  camera.up.set(0,1,0);
  camera.position.set(...c.position);
  controls.target.set(...c.target);
  if(name==='plan'){
    camera.up.set(0,0,-1);
    camera.position.set(0.001,13,0.001);
    camera.lookAt(controls.target);
  }else if(mobile&&name!=='interior'){
    const delta=camera.position.clone().sub(controls.target).multiplyScalar(1.38);
    camera.position.copy(controls.target).add(delta);
  }
  controls.update();
  document.querySelectorAll('[data-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===name)));
  viewInfo.textContent=c.label;
  requestFrame(35);
}
document.querySelectorAll('[data-model]').forEach(button=>button.addEventListener('click',()=>setModel(button.dataset.model)));
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>setView(button.dataset.view)));
document.querySelectorAll('[data-finish]').forEach(button=>button.addEventListener('click',()=>{currentFinish=button.dataset.finish;applyFinish();}));
document.getElementById('reset').addEventListener('click',()=>setView(currentView));
document.getElementById('fullscreen').addEventListener('click',()=>{
  const target=document.querySelector('.viewer');
  if(document.fullscreenElement){document.exitFullscreen?.();}
  else target.requestFullscreen?.().catch(()=>{});
});
function resize(){
  if(!renderer)return;
  const width=Math.max(1,viewport.clientWidth),height=Math.max(1,viewport.clientHeight);
  renderer.setSize(width,height,false);
  camera.aspect=width/height;camera.updateProjectionMatrix();
  requestFrame(20);
}
window.addEventListener('resize',resize);
if(window.ResizeObserver)new ResizeObserver(resize).observe(viewport);
window.addEventListener('visibilitychange',()=>{if(!document.hidden)requestFrame(15)});
setModel('A');
resize();
loader.hidden=true;
requestFrame(35);
