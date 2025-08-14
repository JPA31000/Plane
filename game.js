// game.js — Quiz Avion 3D (Three.js, isométrique)
// Corrections: utilise la lib globale THREE (pas d'import invalide), petit refactor onHit.

const THREE = window.THREE; // <-- important

// ---------- Paramètres ----------
const GAME = {
  timeLimit: 60,               // secondes pour terminer les 10 questions
  projectileSpeed: 30,         // unités/s
  playerSpeed: 10,             // unités/s (plan horizontal)
  penaltyWrong: 3,             // secondes perdues par mauvaise réponse
  rewardRight: 5,              // points
  maxOptions: 3,               // réponses par question
  worldSize: 40,
  useExternalJSON: true,       // charger questions.json si présent
};

// ---------- Éléments UI ----------
const elScore   = document.getElementById('score');
const elTimer   = document.getElementById('timer');
const elQIndex  = document.getElementById('qIndex');
const elQTotal  = document.getElementById('qTotal');
const elQText   = document.getElementById('questionText');
const btnShoot  = document.getElementById('btnShoot');
const btnPause  = document.getElementById('btnPause');
const btnRestart= document.getElementById('btnRestart');

// Reticule
const reticle = document.createElement('div');
reticle.id = 'reticle';
document.body.appendChild(reticle);

// ---------- Scène ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xBFE6FF);

// Lumières
const hemi = new THREE.HemisphereLight(0xffffff, 0x88ccee, 0.8);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1a6, 1.0);
sun.position.set(50, 80, 20);
sun.castShadow = true;
scene.add(sun);

// Rendu
const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.getElementById('game').appendChild(renderer.domElement);

// Caméra ORTHO (iso)
const frustum = 12;
let aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.OrthographicCamera(
  -frustum*aspect, frustum*aspect, frustum, -frustum, 0.1, 200
);
const ISO = {
  x: THREE.MathUtils.degToRad(35.264),
  y: THREE.MathUtils.degToRad(45)
};
camera.position.set(30, 30, 30);
camera.rotation.order = 'YXZ';
camera.rotation.y = -ISO.y;
camera.rotation.x = -ISO.x;
camera.lookAt(0,0,0);

// Sol
const groundGeo = new THREE.PlaneGeometry(GAME.worldSize, GAME.worldSize, 32, 32);
const groundMat = new THREE.MeshLambertMaterial({ color: 0xdff4ff });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI/2;
ground.receiveShadow = true;
scene.add(ground);

// Montagnes low-poly
function addMountainRing() {
  const group = new THREE.Group();
  for(let i=0;i<16;i++){
    const h = 3 + Math.random()*5;
    const r = 0.8 + Math.random()*1.4;
    const geo = new THREE.ConeGeometry(r, h, 5);
    const mat = new THREE.MeshLambertMaterial({ color: 0xcbe0ff });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(
      (Math.random()<.5?-1:1)*(GAME.worldSize/2 + Math.random()*10),
      h/2 - .5,
      (Math.random()<.5?-1:1)*(GAME.worldSize/2 + Math.random()*10),
    );
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  scene.add(group);
}
addMountainRing();

// Nuages
function makeCloud(x,y,z){
  const g = new THREE.Group();
  const puff = (dx,dy,dz,s,c)=> {
    const geo = new THREE.SphereGeometry(s, 8, 8);
    const mat = new THREE.MeshLambertMaterial({ color:c||0xffffff });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(dx,dy,dz);
    m.castShadow=true; m.receiveShadow=true;
    g.add(m);
  };
  puff(0,0,0,1.5,0xffffff); puff(1.2,0.2,0,1.1,0xfafafa); puff(-1,-0.1,0.2,0.9,0xf5f7ff);
  g.position.set(x,y,z);
  return g;
}
for(let i=0;i<10;i++){
  scene.add(makeCloud(
    THREE.MathUtils.randFloatSpread(GAME.worldSize*1.2),
    6+Math.random()*5,
    THREE.MathUtils.randFloatSpread(GAME.worldSize*1.2)
  ));
}

// ---------- Avion joueur ----------
const player = new THREE.Group();
scene.add(player);

function buildPlane(){
  const hasCapsule = !!THREE.CapsuleGeometry;
  const bodyGeo = hasCapsule ? new THREE.CapsuleGeometry(0.6, 2.0, 4, 8)
                             : new THREE.CylinderGeometry(0.6,0.6,2.2,12);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4ac2ff, metalness:0.1, roughness:0.6 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.8, 16), new THREE.MeshStandardMaterial({color:0xff6e8e}));
  nose.position.set(0,0,1.5);
  nose.rotation.x = Math.PI/2;
  nose.castShadow=true;

  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4,0.1,0.6), new THREE.MeshStandardMaterial({color:0xfff1a6}));
  wing.position.set(0,0,0);
  wing.castShadow=true; wing.receiveShadow=true;

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.7,0.1,0.5), new THREE.MeshStandardMaterial({color:0xfff1a6}));
  tail.position.set(0,0,-1.2);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.05,0.5,0.4), new THREE.MeshStandardMaterial({color:0xff6e8e}));
  tailFin.position.set(0,0.25,-1.1);

  player.add(body,nose,wing,tail,tailFin);
  player.position.set(0,1.2,0);
  player.rotation.y = Math.PI;
}
buildPlane();

// ---------- Contrôles ----------
const keys = {};
window.addEventListener('keydown',e=>{
  keys[e.key.toLowerCase()] = true;
  if(e.code==='Space'){ shoot(); }
});
window.addEventListener('keyup',e=>{ keys[e.key.toLowerCase()] = false; });
btnShoot.addEventListener('click', ()=> shoot());

// Viser
let aimPoint = new THREE.Vector3(0,1.2,5);
const raycaster = new THREE.Raycaster();
function updateAimFromPointer(clientX, clientY){
  const ndc = new THREE.Vector2(
    (clientX / window.innerWidth) * 2 - 1,
    -(clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const plane = new THREE.Plane(new THREE.Vector3(0,1,0), -1.2); // y=1.2
  const hit = new THREE.Vector3();
  raycaster.ray.intersectPlane(plane, hit);
  if(hit) aimPoint.copy(hit);
}
window.addEventListener('mousemove', (e)=> updateAimFromPointer(e.clientX,e.clientY), {passive:true});
window.addEventListener('touchmove', (e)=> {
  const t = e.touches[0]; if(t) updateAimFromPointer(t.clientX, t.clientY);
},{passive:true});

// ---------- Projectiles ----------
const projectiles = [];
const projGeo = new THREE.SphereGeometry(0.12, 8, 8);
const projMat = new THREE.MeshStandardMaterial({ color: 0xff5e7e, emissive:0x221111 });
function shoot(){
  if(state.paused || state.over) return;
  const dir = new THREE.Vector3().subVectors(aimPoint, player.position).setY(0).normalize();
  if(dir.lengthSq()<1e-6) dir.set(0,0,1);
  const m = new THREE.Mesh(projGeo, projMat);
  m.position.copy(player.position).add(new THREE.Vector3(0,0.2,0)).addScaledVector(dir, 0.8);
  m.castShadow = true;
  scene.add(m);
  projectiles.push({ mesh:m, vel: dir.multiplyScalar(GAME.projectileSpeed) });
  blip(660, 0.05);
}

// ---------- Réponses (cibles) ----------
const optionGroups = [];
function makeTextTexture(text, colorBg, colorText="#123255"){
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  c.width = 512; c.height = 256;
  ctx.fillStyle = colorBg; ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle = colorText;
  ctx.font = "bold 34px system-ui,Segoe UI,Roboto";
  ctx.textAlign = "center"; ctx.textBaseline="middle";
  wrapText(ctx, text, c.width/2, c.height/2, 440, 40);
  return new THREE.CanvasTexture(c);
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight){
  const words = text.split(' ');
  let line = '', lines=[], test;
  for (let n=0;n<words.length;n++){
    test = line + words[n] + ' ';
    if (ctx.measureText(test).width > maxWidth && n>0){ lines.push(line); line = words[n] + ' '; }
    else line = test;
  }
  lines.push(line);
  const startY = y - (lines.length-1)*lineHeight/2;
  lines.forEach((ln,i)=> ctx.fillText(ln.trim(), x, startY + i*lineHeight));
}
function makeBalloonAnswer(text, color, tag){
  const group = new THREE.Group(); group.userData.tag = tag;

  const bal = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 16),
                             new THREE.MeshStandardMaterial({ color, roughness:0.5, metalness:0.1 }));
  bal.position.y = 2.4; bal.castShadow = true;

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.6,6),
                              new THREE.MeshStandardMaterial({color:0x8d6e63}));
  rope.position.y = 1.6/2 + 0.4;

  const tex = makeTextTexture(text, "#ffffff");
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.3), new THREE.MeshBasicMaterial({ map:tex }));
  panel.position.y = 0.4; panel.castShadow = true; panel.receiveShadow = true;

  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.8,0.4,0.8), new THREE.MeshStandardMaterial({color:0xd2a679}));
  basket.position.y = 0.2; basket.castShadow = true; basket.receiveShadow = true;

  group.add(bal, rope, panel, basket);
  group.traverse(o=>o.userData.target = true);
  group.userData.isAnswer = true;
  group.userData.baseY = group.position.y;
  return group;
}
function layoutOptions(answerTexts){
  optionGroups.forEach(g=> scene.remove(g));
  optionGroups.length = 0;

  const colors = [0xff7aa2, 0x7be57a, 0xffd54f];
  const radius = 6;
  for(let i=0;i<answerTexts.length;i++){
    const g = makeBalloonAnswer(answerTexts[i], colors[i%colors.length], `opt${i}`);
    const angle = THREE.MathUtils.degToRad(60 + i*60);
    g.position.set(
      player.position.x + Math.cos(angle)*radius,
      1.2,
      player.position.z + Math.sin(angle)*radius
    );
    g.rotation.y = -ISO.y;
    scene.add(g);
    optionGroups.push(g);
  }
}

// ---------- Questions ----------
const builtInQuestions = [
  { q: "Quelle surface porte la plus grande traînée à basse vitesse ?", options: ["Fuselage","Empennage horizontal","Ailes avec volets sortis"], correctIndex: 2, explain: "Les volets augmentent la portance mais aussi fortement la traînée." },
  { q: "Instrument mesurant l'altitude par pression statique ?", options: ["Anémomètre","Altimètre","Variomètre"], correctIndex: 1, explain: "L'altimètre utilise la pression statique calibrée." },
  { q: "Angle entre corde de l'aile et l’air relatif ?", options: ["Allongement","Angle d’attaque","Dièdre"], correctIndex: 1, explain: "L'angle d’attaque détermine portance/stall." },
  { q: "Quel phénomène cause un décrochage ?", options: ["Vitesse trop élevée","Angle d’attaque excessif","Dièdre négatif"], correctIndex: 1, explain: "Au-delà d’un AoA critique, l’écoulement se sépare." },
  { q: "Le palonnier contrôle principalement…", options: ["Le roulis","Le lacet","Le tangage"], correctIndex: 1, explain: "Le palonnier agit sur la gouverne de direction." },
  { q: "Quel nuage annonce souvent un front chaud ?", options: ["Cirrostratus","Cumulonimbus","Cumulus humilis"], correctIndex: 0, explain: "Les Cirrostratus voilent le ciel avant un front chaud." },
  { q: "Le rapport portance/traînée maximum correspond…", options: ["à la vitesse de finesse max","à VNE","au décrochage"], correctIndex: 0, explain: "Finesse max = meilleur plané (L/D max)." },
  { q: "Quel matériau est courant pour les hélices légères modernes ?", options: ["Acier plein","Composite","Plomb"], correctIndex: 1, explain: "Les composites offrent rigidité et faible masse." },
  { q: "Quel code transpondeur pour détresse générale (Mode A) ?", options: ["7700","7600","7500"], correctIndex: 0, explain: "7700 détresse, 7600 panne radio, 7500 acte illicite." },
  { q: "Quel bord sort vers le bas lors d’un virage coordonné ?", options: ["Aileron intérieur","Aileron extérieur","Aucun"], correctIndex: 0, explain: "On abaisse l’aileron du côté du virage." }
];

let QUESTIONS = builtInQuestions.slice();

// Optionnel: charger questions.json si présent (si file://, le fetch peut être bloqué → on ignore)
(async function tryLoadJSON(){
  if(!GAME.useExternalJSON) { initGame(); return; }
  try{
    const res = await fetch('questions.json', {cache:'no-store'});
    if(res.ok){
      const data = await res.json();
      if(Array.isArray(data) && data.length){ QUESTIONS = data; }
    }
  }catch(e){ /* silencieux si absent / CORS */ }
  initGame();
})();

// ---------- État ----------
const state = {
  score: 0,
  timeLeft: GAME.timeLimit,
  idx: 0,
  paused: false,
  over: false,
  levelFloatingT: 0
};

function initGame(){
  elQTotal.textContent = QUESTIONS.length;
  state.score=0; state.timeLeft=GAME.timeLimit; state.idx=0; state.over=false; state.paused=false;
  elScore.textContent = state.score;
  elTimer.textContent = state.timeLeft;
  elQIndex.textContent = 1;
  loadQuestion();

  btnPause.onclick = ()=>{
    state.paused = !state.paused;
    btnPause.textContent = state.paused ? "▶️ Reprendre" : "⏸️ Pause";
  };
  btnRestart.onclick = ()=> { btnRestart.style.display="none"; initGame(); };
}

// ---------- Gestion des questions ----------
let currentCorrect = 0;
function loadQuestion(){
  const q = QUESTIONS[state.idx];
  elQText.innerHTML = q.q;
  currentCorrect = q.correctIndex;
  layoutOptions(q.options);
}

// ---------- Audio bip minimal ----------
let ac;
function blip(freq=500, dur=0.08){
  try{
    ac = ac || new (window.AudioContext||window.webkitAudioContext)();
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type='square'; o.frequency.value=freq;
    g.gain.value=0.08; o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime+dur);
  }catch(e){}
}

// ---------- Boucle ----------
let last = performance.now();
function tick(now){
  const dt = Math.min((now - last)/1000, 0.05);
  last = now;
  if(!state.paused && !state.over){
    update(dt);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---------- Update ----------
function update(dt){
  // Timer
  state.timeLeft -= dt;
  if(state.timeLeft <= 0){
    state.timeLeft = 0; gameOver(false);
  }
  elTimer.textContent = Math.ceil(state.timeLeft);

  // Déplacement
  const v = new THREE.Vector3(
    (keys['d']||keys['arrowright']?1:0) - (keys['q']||keys['arrowleft']?1:0),
    0,
    (keys['s']||keys['arrowdown']?1:0) - (keys['z']||keys['arrowup']?1:0)
  ).normalize().multiplyScalar(GAME.playerSpeed*dt);
  player.position.add(v);

  // Orienter vers la visée
  const toAim = new THREE.Vector3().subVectors(aimPoint, player.position).setY(0);
  if(toAim.lengthSq()>1e-4){
    player.rotation.y = Math.atan2(toAim.x, toAim.z) + Math.PI;
  }

  // Projectiles
  for(let i=projectiles.length-1;i>=0;i--){
    const p = projectiles[i];
    p.mesh.position.addScaledVector(p.vel, dt);
    if(Math.abs(p.mesh.position.x)>GAME.worldSize || Math.abs(p.mesh.position.z)>GAME.worldSize){
      scene.remove(p.mesh); projectiles.splice(i,1); continue;
    }
    for(const g of optionGroups){
      const d = p.mesh.position.distanceTo(g.position);
      if(d < 1.2){
        handleHit(g);
        scene.remove(p.mesh); projectiles.splice(i,1);
        break;
      }
    }
  }

  // Flottement
  state.levelFloatingT += dt;
  optionGroups.forEach((g,idx)=>{
    g.position.y = 1.2 + Math.sin(state.levelFloatingT*2 + idx)*0.1;
    g.rotation.y = -ISO.y + Math.sin(state.levelFloatingT*1.5 + idx)*0.05;
  });
}

// ---------- Hit + feedback ----------
function handleHit(group){
  const idx = optionGroups.indexOf(group);
  if(idx === -1) return;
  const isCorrect = (idx === currentCorrect);
  popParticles(group.position, isCorrect ? 0x15c26b : 0xff6740);
  toast(isCorrect ? "✅ Correct !" : "❌ Mauvaise réponse", isCorrect);

  if(isCorrect){
    blip(880,0.06);
    state.score += GAME.rewardRight;
    elScore.textContent = state.score;

    // Explication courte
    const expl = QUESTIONS[state.idx]?.explain;
    if(expl){ flashExplain(expl); }

    nextQuestion();
  }else{
    blip(180,0.1);
    state.timeLeft = Math.max(0, state.timeLeft - GAME.penaltyWrong);
  }
}

// Particules
function popParticles(pos, color){
  const N=16, geo = new THREE.SphereGeometry(0.06,6,6);
  for(let i=0;i<N;i++){
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, emissive:0x111111}));
    m.position.copy(pos);
    scene.add(m);
    const dir = new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random()*2);
    const life = 0.4 + Math.random()*0.4;
    const birth = performance.now();
    (function animate(){
      const t = (performance.now()-birth)/1000;
      if(t>life){ scene.remove(m); return; }
      m.position.addScaledVector(dir, 0.02);
      m.scale.setScalar(1 - t/life);
      requestAnimationFrame(animate);
    })();
  }
}

// Toast
let toastDiv;
function toast(text, ok){
  if(!toastDiv){
    toastDiv = document.createElement('div'); toastDiv.id='toast';
    document.body.appendChild(toastDiv);
  }
  toastDiv.textContent = text;
  toastDiv.className = ok ? 'toast-ok' : 'toast-ko';
  toastDiv.style.display = 'block';
  setTimeout(()=> toastDiv.style.display='none', 750);
}

// Explication courte
function flashExplain(text){
  const old = elQText.innerHTML;
  elQText.innerHTML = `${old}<div style="opacity:.85;margin-top:.4rem"><em>${text}</em></div>`;
  setTimeout(()=> { /* conserve la question courante */ }, 1);
}

// ---------- Questions / Fin ----------
function nextQuestion(){
  state.idx++;
  if(state.idx >= QUESTIONS.length){
    gameOver(true);
  }else{
    elQIndex.textContent = state.idx+1;
    loadQuestion();
  }
}
function gameOver(win){
  state.over = true; state.paused = true;
  elQText.innerHTML = win
    ? `🎉 Bravo ! Score final: ${state.score}.`
    : `⏰ Temps écoulé. Score final: ${state.score}.`;
  btnRestart.style.display = 'inline-block';
}

// ---------- Resize ----------
window.addEventListener('resize', onResize);
function onResize(){
  aspect = window.innerWidth / window.innerHeight;
  camera.left   = -frustum*aspect;
  camera.right  =  frustum*aspect;
  camera.top    =  frustum;
  camera.bottom = -frustum;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ---------- Mobile: bouton tir ----------
btnShoot.addEventListener('touchstart', (e)=>{ e.preventDefault(); shoot(); }, {passive:false});
