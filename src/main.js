import './style.css';
import * as THREE from 'three';

// VERBO: REBOTAR ---------------------------------------------------------------
const deltaModeContainer = document.getElementById("wheel-deltaMode");
const deltaYContainer = document.getElementById("wheel-deltaY");
const deltaTotalContainer = document.getElementById("wheel-deltaTotal");
const directionContainer = document.getElementById("wheel-direction");
const speedContainer = document.getElementById("wheel-speed");
const epsContainer = document.getElementById("wheel-eps");     




// Variables y constantes 
let wheelData = {
  deltaMode: 0,   
  deltaY: 0,      
  deltaTotal: 0,  
  direction: 0,   
  speed: 0,       
  eps: 0          
};

let deltaFrame = 0;          
let ultimoGesto = -Infinity; 
let eventos = 0;            
let ventana = performance.now();

const PX_POR_LINEA = 16;
const UNIDADES = ["px", "líneas", "páginas"];

// Física 
const G = 9.8;                 
const VEL_EQUILIBRIO = 600;    
const EMPUJE_MAX = 3;         
const ARRASTRE = 0.9;          
const SUAVIZADO = 8;           
const RADIO = 0.5;
const ALTURA_MAX = 6;

let bola = { y: RADIO, vy: 0, aplastado: 0 };



// Funciones
function map(valor, inMin, inMax, outMin, outMax) {
  const t = (valor - inMin) / (inMax - inMin);
  return outMin + t * (outMax - outMin);
}

function clamp(valor, min, max) {
  return Math.min(max, Math.max(min, valor));
}

function texto(contenedor, valor) {
  if (contenedor) contenedor.innerText = valor;
}



// Escena 
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.id = "escena";
document.body.appendChild(renderer.domElement);

const FONDO = 0x0d0e13;
const scene = new THREE.Scene();
scene.background = new THREE.Color(FONDO);
scene.fog = new THREE.Fog(FONDO, 9, 24);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3.2, 10);
camera.lookAt(0, 2.6, 0);

// Luces
scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x1a1410, 0.6));
const sol = new THREE.DirectionalLight(0xffffff, 1.4);
sol.position.set(3, 10, 4);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
sol.shadow.camera.left = -4;
sol.shadow.camera.right = 4;
sol.shadow.camera.top = 4;
sol.shadow.camera.bottom = -4;
scene.add(sol);

// Suelo
const suelo = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.95 })
);
suelo.rotation.x = -Math.PI / 2;
suelo.receiveShadow = true;
scene.add(suelo);

// Anillo en el suelo
const anillo = new THREE.Mesh(
  new THREE.RingGeometry(0.55, 0.6, 64),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })
);
anillo.rotation.x = -Math.PI / 2;
anillo.position.y = 0.01;
scene.add(anillo);

// Línea de techo
const techo = new THREE.Mesh(
  new THREE.RingGeometry(1.2, 1.22, 64),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, side: THREE.DoubleSide })
);
techo.rotation.x = -Math.PI / 2;
techo.position.y = ALTURA_MAX + RADIO;
scene.add(techo);

// Textura
function texturaBasket() {
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");

  // piel naranja
  ctx.fillStyle = "#d9601f";
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 26000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.10)" : "rgba(255,190,140,0.10)";
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }

  // costuras
  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";

  ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();

  [0, 0.5, 1].forEach((u) => {
    ctx.beginPath(); ctx.moveTo(u * W, 0); ctx.lineTo(u * W, H); ctx.stroke();
  });

  [0.25, 0.75].forEach((centro) => {
    ctx.beginPath();
    for (let y = 0; y <= H; y += 4) {
      const lat = (y / H - 0.5) * Math.PI;
      const x = (centro + 0.17 * Math.cos(lat) * Math.sign(centro - 0.5)) * W;
      if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

const COLOR_APAGADO = new THREE.Color(0x000000); 
const COLOR_CALIDO = new THREE.Color(0xff8a3d);  
const materialBola = new THREE.MeshStandardMaterial({
  map: texturaBasket(),
  roughness: 0.7,
  emissive: COLOR_APAGADO.clone(),
  emissiveIntensity: 0.35
});

const esfera = new THREE.Group();
const balon = new THREE.Mesh(new THREE.SphereGeometry(RADIO, 64, 48), materialBola);
balon.castShadow = true;
balon.rotation.z = 0.4; 
esfera.add(balon);
scene.add(esfera);

const luzBola = new THREE.PointLight(0xffb347, 0, 6);
scene.add(luzBola);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});



// Gesto: contar (solo en el evento) 
// No hay scroll que leer: la página no se mueve. Pero el gesto sí llega, en el evento wheel.
document.addEventListener("wheel", (eventData) => {
  updateWheelData(eventData);
}, { passive: true });

function updateWheelData(eventData) {
  // 1 · deltaMode: lee la unidad ANTES de usar deltaY
  wheelData.deltaMode = eventData.deltaMode;

  // 2 · deltaY en píxeles
  let factor = 1;
  if (wheelData.deltaMode === 1) factor = PX_POR_LINEA;
  if (wheelData.deltaMode === 2) factor = window.innerHeight;

  wheelData.deltaY = eventData.deltaY * factor;

  // 3 · delta acumulado: con signo, abajo suma y arriba resta
  wheelData.deltaTotal += wheelData.deltaY;

  deltaFrame += wheelData.deltaY;
  eventos++;

  // 5 · dirección
  if (wheelData.deltaY > 0) wheelData.direction = 1;
  else if (wheelData.deltaY < 0) wheelData.direction = -1;
  if (wheelData.deltaY !== 0) ultimoGesto = performance.now();
}

function updateDOMContainers() {
  texto(deltaModeContainer, `${wheelData.deltaMode} (${UNIDADES[wheelData.deltaMode]})`);
  texto(deltaYContainer, Math.round(wheelData.deltaY));
  texto(deltaTotalContainer, Math.round(wheelData.deltaTotal));
  texto(directionContainer, wheelData.direction);
  texto(speedContainer, Math.round(wheelData.speed) + " px/s");
  texto(epsContainer, wheelData.eps);
}



// Física
function updateFisica(dt) {

  const gravedad = -G;

  const empuje = clamp(wheelData.speed / VEL_EQUILIBRIO, -EMPUJE_MAX, EMPUJE_MAX) * G;

  const arrastre = -bola.vy * ARRASTRE;

  bola.vy += (gravedad + empuje + arrastre) * dt;
  bola.y += bola.vy * dt;

  // Choque con el suelo
  if (bola.y < RADIO) {
    const impacto = -bola.vy;
    bola.y = RADIO;
    bola.vy = impacto > 1 ? impacto * 0.3 : 0;
    bola.aplastado = Math.max(bola.aplastado, clamp(impacto / 14, 0, 0.55));
  }

  // Techo
  if (bola.y > ALTURA_MAX) {
    bola.y = ALTURA_MAX;
    bola.vy = Math.min(bola.vy, 0);
  }

  bola.aplastado *= Math.exp(-dt * 6);

  return empuje;
}

function updateEscena(dt, empuje) {
  const altura01 = clamp(map(bola.y, RADIO, ALTURA_MAX, 0, 1), 0, 1);

  // Posición y deformación: se estira al moverse, se aplasta al chocar
  esfera.position.y = bola.y - RADIO * bola.aplastado;
  const estirado = clamp(Math.abs(bola.vy) / 25, 0, 0.25);
  const sy = 1 + estirado - bola.aplastado;
  const sxz = 1 - estirado * 0.5 + bola.aplastado * 0.7;
  esfera.scale.set(sxz, sy, sxz);

  balon.rotation.x += (bola.vy / RADIO) * dt * 0.5;
  balon.rotation.y += (wheelData.speed / VEL_EQUILIBRIO) * dt * 2;

  // Brillo
  materialBola.emissive.copy(COLOR_APAGADO).lerp(COLOR_CALIDO, altura01);
  luzBola.position.copy(esfera.position);
  luzBola.intensity = altura01 * 3;

  // Anillo
  const sAnillo = 1 + altura01 * 1.5;
  anillo.scale.set(sAnillo, sAnillo, 1);
  anillo.material.opacity = 0.35 - altura01 * 0.25;
}



// Loop de animación 
let tPrevio = performance.now();

function animate(t) {
  let dt = clamp((t - tPrevio) / 1000, 0.001, 0.05);
  tPrevio = t;

  const instantanea = deltaFrame / dt;
  wheelData.speed += (instantanea - wheelData.speed) * (1 - Math.exp(-dt * SUAVIZADO));
  if (Math.abs(wheelData.speed) < 1) wheelData.speed = 0;
  deltaFrame = 0;

  if (t - ultimoGesto > 150) {
    wheelData.direction = 0;
    wheelData.deltaY = 0;
  }

  if (t - ventana >= 1000) {
    wheelData.eps = Math.round(eventos / ((t - ventana) / 1000));
    eventos = 0;
    ventana = t;
  }

  const empuje = updateFisica(dt);
  updateEscena(dt, empuje);
  updateDOMContainers();

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
