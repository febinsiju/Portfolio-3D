/* ===== THREE.JS 3D SCENE ===== */
let scene, camera, renderer;
let mainObject, mainGlow;
let orbiters = [];
let particlesGeo, particlesMat, particleSystem;
let connectionLines;
let mouseX = 0, mouseY = 0;
let targetRotX = 0, targetRotY = 0;
let isDragging = false;
let prevX, prevY;
let dragRotX = 0, dragRotY = 0;
let autoRotate = true;
let clickParticles = [];
let isExploding = false;
let explodeProgress = 0;
let orbiterData = [];

function init() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x08080d, 0.035);

  const container = document.getElementById('three-container');
  const w = container.clientWidth;
  const h = container.clientHeight;

  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 1000);
  camera.position.set(0, 0, 9);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  container.appendChild(renderer.domElement);

  const ambient = new THREE.AmbientLight(0x222244, 0.6);
  scene.add(ambient);

  const dir = new THREE.DirectionalLight(0xffffff, 1.2);
  dir.position.set(5, 8, 6);
  scene.add(dir);

  const pl1 = new THREE.PointLight(0x48dbfb, 3, 20);
  pl1.position.set(-4, 3, 5);
  scene.add(pl1);

  const pl2 = new THREE.PointLight(0xff9ff3, 3, 20);
  pl2.position.set(4, -3, 5);
  scene.add(pl2);

  const pl3 = new THREE.PointLight(0xff6b6b, 2, 15);
  pl3.position.set(0, 5, 3);
  scene.add(pl3);

  createMainObject();
  createOrbiters();
  createParticles();
  createConnectionLines();
  animate();
}

function createMainObject() {
  const geo = new THREE.TorusKnotGeometry(1.1, 0.35, 180, 24);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x48dbfb,
    metalness: 0.1,
    roughness: 0.15,
    emissive: 0x48dbfb,
    emissiveIntensity: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.2,
    transparent: true,
    opacity: 0.95,
  });
  mainObject = new THREE.Mesh(geo, mat);
  scene.add(mainObject);

  const glowGeo = new THREE.TorusKnotGeometry(1.25, 0.45, 64, 16);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x48dbfb,
    transparent: true,
    opacity: 0.08,
    wireframe: true,
  });
  mainGlow = new THREE.Mesh(glowGeo, glowMat);
  scene.add(mainGlow);
}

function createOrbiters() {
  const colors = [0x48dbfb, 0xff9ff3, 0xff6b6b, 0xfeca57, 0x55efc4, 0xa29bfe];
  const geometries = [
    new THREE.IcosahedronGeometry(0.25, 0),
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.TetrahedronGeometry(0.28, 0),
    new THREE.BoxGeometry(0.25, 0.25, 0.25),
    new THREE.DodecahedronGeometry(0.2, 0),
    new THREE.ConeGeometry(0.2, 0.35, 6),
  ];

  for (let i = 0; i < 20; i++) {
    const geo = geometries[i % geometries.length];
    const mat = new THREE.MeshPhysicalMaterial({
      color: colors[i % colors.length],
      metalness: 0.3,
      roughness: 0.3,
      emissive: colors[i % colors.length],
      emissiveIntensity: 0.15,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(geo, mat);

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = 2.2 + Math.random() * 1.5;

    mesh.position.set(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi)
    );

    const data = {
      theta, phi, radius,
      speed: 0.15 + Math.random() * 0.25,
      rotSpeed: 0.01 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
      orbitSpeed: 0.002 + Math.random() * 0.004,
      orbitTilt: (Math.random() - 0.5) * 0.5,
    };

    mesh.userData = data;
    orbiterData.push(data);
    scene.add(mesh);
    orbiters.push(mesh);
  }
}

function createParticles() {
  const count = 1200;
  const positions = new Float32Array(count * 3);
  const colorsArr = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 5;

    const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.15, 0.8, 0.5 + Math.random() * 0.3);
    colorsArr[i * 3] = c.r;
    colorsArr[i * 3 + 1] = c.g;
    colorsArr[i * 3 + 2] = c.b;
  }

  particlesGeo = new THREE.BufferGeometry();
  particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particlesGeo.setAttribute('color', new THREE.BufferAttribute(colorsArr, 3));

  particlesMat = new THREE.PointsMaterial({
    size: 0.06,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  particleSystem = new THREE.Points(particlesGeo, particlesMat);
  scene.add(particleSystem);
}

function createConnectionLines() {
  const positions = [];
  const count = 60;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = 1.8;
    positions.push(Math.cos(angle) * r, Math.sin(angle) * r * 0.6, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0x48dbfb,
    transparent: true,
    opacity: 0.08,
  });
  connectionLines = new THREE.LineLoop(geo, mat);
  scene.add(connectionLines);
}

function animate() {
  requestAnimationFrame(animate);
  const time = Date.now() * 0.001;

  if (isExploding) {
    explodeProgress += 0.02;
    if (explodeProgress >= 1) {
      isExploding = false;
      explodeProgress = 0;
    }
  }

  if (autoRotate && !isDragging) {
    targetRotY += 0.004;
    mainObject.rotation.x = Math.sin(time * 0.2) * 0.2;
    mainObject.rotation.y = targetRotY;
    mainGlow.rotation.x = mainObject.rotation.x;
    mainGlow.rotation.y = mainObject.rotation.y;
  } else if (!isDragging) {
    targetRotX += (mouseY * 0.4 - targetRotX) * 0.05;
    targetRotY += (mouseX * 0.4 - targetRotY) * 0.05;
    mainObject.rotation.x = dragRotX + targetRotX;
    mainObject.rotation.y = dragRotY + targetRotY;
    mainGlow.rotation.x = mainObject.rotation.x;
    mainGlow.rotation.y = mainObject.rotation.y;
  }

  if (isExploding) {
    const s = 1 + explodeProgress * 0.3;
    const o = 1 - explodeProgress * 0.5;
    mainObject.scale.set(s, s, s);
    mainObject.material.opacity = Math.max(0.3, o);
    mainGlow.scale.set(s * 1.1, s * 1.1, s * 1.1);
    mainGlow.material.opacity = Math.max(0.02, 0.08 * (1 - explodeProgress));
  } else {
    mainObject.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
    mainObject.material.opacity += (0.95 - mainObject.material.opacity) * 0.1;
    mainGlow.material.opacity += (0.08 - mainGlow.material.opacity) * 0.1;
  }

  mainObject.position.y = Math.sin(time * 0.5) * 0.2;
  mainGlow.position.y = mainObject.position.y;

  const glowPulse = 0.06 + Math.sin(time * 1.5) * 0.03;
  mainGlow.material.opacity = glowPulse;

  const lightPos = Math.sin(time * 0.3) * 3;
  scene.children.forEach(c => {
    if (c.isPointLight) {
      c.position.x += (Math.sin(time * 0.2 + c.id) * 3 - c.position.x) * 0.01;
      c.position.z += (Math.cos(time * 0.2 + c.id) * 4 - c.position.z) * 0.01;
    }
  });

  orbiters.forEach((m, i) => {
    const d = orbiterData[i];
    d.theta += d.orbitSpeed;
    d.phi += d.orbitSpeed * 0.3;

    const r = d.radius + Math.sin(time * d.speed + d.phase) * 0.3;
    m.position.x = r * Math.sin(d.phi) * Math.cos(d.theta);
    m.position.y = r * Math.sin(d.phi) * Math.sin(d.theta) + Math.sin(time * d.speed + d.phase) * 0.2;
    m.position.z = r * Math.cos(d.phi);

    m.rotation.x += d.rotSpeed;
    m.rotation.y += d.rotSpeed * 1.5;
    m.rotation.z += d.rotSpeed * 0.7;
  });

  const pos = particleSystem.geometry.attributes.position.array;
  for (let i = 0; i < pos.length / 3; i++) {
    pos[i * 3 + 1] += Math.sin(time + i * 0.01) * 0.0002;
    pos[i * 3] += Math.cos(time * 0.5 + i * 0.01) * 0.0002;
  }
  particleSystem.geometry.attributes.position.needsUpdate = true;

  connectionLines.rotation.x = Math.sin(time * 0.15) * 0.3;
  connectionLines.rotation.y += 0.002;
  connectionLines.rotation.z = Math.cos(time * 0.1) * 0.2;

  const clPos = connectionLines.geometry.attributes.position.array;
  const count = clPos.length / 3;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + time * 0.05;
    const r = 1.8 + Math.sin(time + i * 0.5) * 0.3;
    clPos[i * 3] = Math.cos(angle) * r;
    clPos[i * 3 + 1] = Math.sin(angle) * r * 0.6;
    clPos[i * 3 + 2] = Math.sin(time * 0.5 + i * 0.3) * 0.3;
  }
  connectionLines.geometry.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
}

function explodeMainObject() {
  isExploding = true;
  explodeProgress = 0;
}

/* ===== RESIZE ===== */
function onResize() {
  const container = document.getElementById('three-container');
  const w = container.clientWidth;
  const h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

window.addEventListener('resize', onResize);

/* ===== MOUSE / DRAG ===== */
window.addEventListener('mousemove', (e) => {
  mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  mouseY = (e.clientY / window.innerHeight) * 2 - 1;

  const glow = document.getElementById('cursor-glow');
  glow.style.left = e.clientX + 'px';
  glow.style.top = e.clientY + 'px';

  if (!isDragging && !autoRotate) {
    targetRotX = (e.clientY / window.innerHeight) * 2 - 1;
    targetRotY = (e.clientX / window.innerWidth) * 2 - 1;
  }
});

window.addEventListener('mousedown', (e) => {
  autoRotate = false;
  isDragging = true;
  prevX = e.clientX;
  prevY = e.clientY;
});

window.addEventListener('mouseup', () => {
  isDragging = false;
});

window.addEventListener('mousemove', (e) => {
  if (isDragging) {
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    dragRotY += dx * 0.01;
    dragRotX += dy * 0.01;
    prevX = e.clientX;
    prevY = e.clientY;
    mainObject.rotation.x = dragRotX;
    mainObject.rotation.y = dragRotY;
    mainGlow.rotation.x = dragRotX;
    mainGlow.rotation.y = dragRotY;
    document.getElementById('drag-hint').style.opacity = '0';
  }
});

/* ===== TOUCH ===== */
window.addEventListener('touchstart', (e) => {
  autoRotate = false;
  isDragging = true;
  const t = e.touches[0];
  prevX = t.clientX;
  prevY = t.clientY;
  document.getElementById('drag-hint').style.opacity = '0';
}, { passive: true });

window.addEventListener('touchmove', (e) => {
  if (isDragging) {
    const t = e.touches[0];
    const dx = t.clientX - prevX;
    const dy = t.clientY - prevY;
    dragRotY += dx * 0.01;
    dragRotX += dy * 0.01;
    prevX = t.clientX;
    prevY = t.clientY;
    mainObject.rotation.x = dragRotX;
    mainObject.rotation.y = dragRotY;
    mainGlow.rotation.x = dragRotX;
    mainGlow.rotation.y = dragRotY;
  }
}, { passive: true });

window.addEventListener('touchend', () => { isDragging = false; }, { passive: true });

/* ===== CLICK EXPLODE ===== */
document.getElementById('three-container').addEventListener('click', (e) => {
  if (!isDragging) explodeMainObject();
});

/* ===== TYPEWRITER ===== */
function typeWriter() {
  const el = document.getElementById('typed-name');
  const name = 'Febin Siju';
  let i = 0;
  function type() {
    if (i < name.length) {
      el.textContent += name.charAt(i);
      i++;
      setTimeout(type, 120 + Math.random() * 80);
    }
  }
  setTimeout(type, 600);
}
typeWriter();

/* ===== SCROLL REVEAL ===== */
function revealOnScroll() {
  const reveals = document.querySelectorAll('.reveal');
  reveals.forEach(el => {
    const top = el.getBoundingClientRect().top;
    const windowH = window.innerHeight;
    if (top < windowH - 80) {
      el.classList.add('visible');
    }
  });
}

window.addEventListener('scroll', revealOnScroll);
window.addEventListener('load', revealOnScroll);

/* ===== SKILL BAR ANIMATION ===== */
function animateSkillBars() {
  const fills = document.querySelectorAll('.skill-fill');
  fills.forEach(el => {
    const rect = el.getBoundingClientRect();
    const windowH = window.innerHeight;
    if (rect.top < windowH - 60 && !el.classList.contains('animated')) {
      el.classList.add('animated');
      const w = el.getAttribute('data-width');
      el.style.width = w + '%';
    }
  });
}

window.addEventListener('scroll', animateSkillBars);
window.addEventListener('load', animateSkillBars);

/* ===== COUNT-UP STATS ===== */
function animateCounters() {
  const nums = document.querySelectorAll('.stat-num');
  nums.forEach(el => {
    const rect = el.getBoundingClientRect();
    const windowH = window.innerHeight;
    if (rect.top < windowH - 60 && !el.classList.contains('counted')) {
      el.classList.add('counted');
      const target = parseInt(el.getAttribute('data-target'));
      let current = 0;
      const step = Math.ceil(target / 40);
      const interval = setInterval(() => {
        current += step;
        if (current >= target) {
          current = target;
          clearInterval(interval);
        }
        el.textContent = current;
      }, 40);
    }
  });
}

window.addEventListener('scroll', animateCounters);
window.addEventListener('load', animateCounters);

/* ===== 3D TILT CARDS ===== */
document.querySelectorAll('.tilt-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--mouse-x', e.clientX - rect.left + 'px');
    card.style.setProperty('--mouse-y', e.clientY - rect.top + 'px');
    card.style.transform = `perspective(600px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(600px) rotateY(0deg) rotateX(0deg) translateY(0px)';
  });
});

init();
