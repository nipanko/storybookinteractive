/* ============================================================
   The mini-game's 3D stage (three.js, MIT licence).
   It only draws inside the "mix a molecule" box: the atoms you pick float in 3D,
   then snap together into the molecule. The rest of the site does not depend on it.
   ============================================================ */
import * as THREE from 'three';

const canvas = document.getElementById('stageCanvas');
const box = document.getElementById('stage');
const gsap = window.gsap;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer = null;
if (canvas && box) {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) { /* no WebGL: the game still works, with the formula shown as text */ }
}

if (renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.z = 9;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a28ad, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 6);
  scene.add(key);

  // logo colours: white, pinks and blues, with gold for sodium
  const ATOM = {
    H: { r: 0.42, color: 0xffffff },
    C: { r: 0.62, color: 0x3a37d6 },
    N: { r: 0.6, color: 0x6a8dff },
    O: { r: 0.62, color: 0xe23d8b },
    Na: { r: 0.78, color: 0xf4d35e },
    Cl: { r: 0.72, color: 0x8b6cef },
  };
  const T = 1.1 / Math.sqrt(3);
  const MOLECULE = {
    H2O: { atoms: [['O', 0, 0.15, 0], ['H', -0.78, -0.48, 0], ['H', 0.78, -0.48, 0]], bonds: [[0, 1, 1], [0, 2, 1]] },
    CO2: { atoms: [['C', 0, 0, 0], ['O', -1.3, 0, 0], ['O', 1.3, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] },
    NaCl: { atoms: [['Na', -0.72, 0, 0], ['Cl', 0.76, 0, 0]], bonds: [] },
    CH4: { atoms: [['C', 0, 0, 0], ['H', T, T, T], ['H', T, -T, -T], ['H', -T, T, -T], ['H', -T, -T, T]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
    NH3: { atoms: [['N', 0, 0.2, 0], ['H', 0, -0.32, 0.92], ['H', 0.8, -0.32, -0.46], ['H', -0.8, -0.32, -0.46]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
    O2: { atoms: [['O', -0.66, 0, 0], ['O', 0.66, 0, 0]], bonds: [[0, 1, 2]] },
  };
  const sphere = new THREE.SphereGeometry(1, 40, 28);
  const mats = {};
  for (const k in ATOM) mats[k] = new THREE.MeshStandardMaterial({ color: ATOM[k].color, roughness: 0.35, metalness: 0.05 });
  const bondMat = new THREE.MeshStandardMaterial({ color: 0xc9cdfa, roughness: 0.5 });
  const UP = new THREE.Vector3(0, 1, 0);

  const atomMesh = (sym) => {
    const m = new THREE.Mesh(sphere, mats[sym]);
    m.scale.setScalar(ATOM[sym].r);
    return m;
  };
  const bondMesh = (a, b, offset) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, dir.length(), 14), bondMat);
    m.position.copy(a).add(b).multiplyScalar(0.5).add(offset);
    m.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    return m;
  };
  function buildMolecule(name) {
    const def = MOLECULE[name];
    const g = new THREE.Group();
    const pts = def.atoms.map(([sym, x, y, z]) => {
      const m = atomMesh(sym);
      m.position.set(x, y, z);
      g.add(m);
      return m.position;
    });
    def.bonds.forEach(([i, j, order]) => {
      const side = new THREE.Vector3(0, 0.15, 0);
      if (order === 2) g.add(bondMesh(pts[i], pts[j], side), bondMesh(pts[i], pts[j], side.clone().negate()));
      else g.add(bondMesh(pts[i], pts[j], new THREE.Vector3()));
    });
    return g;
  }

  const spin = new THREE.Group();
  spin.position.y = 0.45; // leaves room for the formula under it
  scene.add(spin);
  let loose = [];
  let molecule = null;
  const pop = (obj, to) => {
    if (!gsap || still) { obj.scale.setScalar(to); return; }
    obj.scale.setScalar(0.001);
    gsap.to(obj.scale, { x: to, y: to, z: to, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
  };
  const clear = () => {
    loose.forEach((m) => spin.remove(m));
    loose = [];
    if (molecule) { spin.remove(molecule); molecule = null; }
  };

  window.SB3D = {
    setAtoms(list) {
      const grew = list.length > loose.length;
      clear();
      loose = list.map((sym, i) => {
        const m = atomMesh(sym);
        const a = (i / Math.max(list.length, 1)) * Math.PI * 2 + 0.5;
        const ring = list.length === 1 ? 0 : 1.1 + list.length * 0.07;
        m.position.set(Math.cos(a) * ring, Math.sin(a) * ring, 0);
        m.userData = { y0: m.position.y, phase: i * 1.3, to: ATOM[sym].r };
        spin.add(m);
        return m;
      });
      if (grew && loose.length) pop(loose[loose.length - 1], loose[loose.length - 1].userData.to);
    },
    showMolecule(name) {
      clear();
      molecule = buildMolecule(name);
      spin.add(molecule);
      spin.rotation.set(0, 0, 0);
      pop(molecule, 1.35);
    },
    clear,
  };

  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.9 ? 11 : 9; // step back in a tall, narrow box
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box);
  resize();

  let onScreen = false;
  new IntersectionObserver((e) => { onScreen = e[0].isIntersecting; }, { rootMargin: '60px' }).observe(box);

  const clock = new THREE.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    if (!onScreen || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = still ? 0 : clock.elapsedTime;
    if (!still) spin.rotation.y += dt * 0.6;
    spin.rotation.x = Math.sin(t * 0.5) * 0.2;
    loose.forEach((m) => { m.position.y = m.userData.y0 + Math.sin(t * 1.6 + m.userData.phase) * 0.12; });
    renderer.render(scene, camera);
  })();
}
