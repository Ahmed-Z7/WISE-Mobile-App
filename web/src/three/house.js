// The WISE home as a lit architectural model. One engine for the onboarding, the house page and the dashboard.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ROOMS } from '../../../src/data/hazards';

const W = 6, D = 4.2, CX = W / 2, CZ = D / 2, WALL = 1.25, T = 0.09;
const STATUS = { safe: '#1FC98E', warning: '#F5A524', danger: '#F0453A', offline: '#7F90B3' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Where each unit hangs, in floor-plan coordinates. */
export const UNIT_SPOTS = {
  gas: { room: 'kitchen', at: [5.9, 0.98, 1.53], turn: Math.PI / 2 },
  water: { room: 'bathroom', at: [2.95, 0.34, 4.06], turn: 0 },
  fire: { room: 'living', at: [3.33, 0.6, 0.72], turn: Math.PI / 2 },
  temp: { room: 'bedroom', at: [1.9, 0.92, 4.06], turn: 0 },
  power: { room: 'utility', at: [5.86, 0.9, 3.55], turn: Math.PI / 2 },
};
const GATEWAY = [4.62, 0.86, 4.0];
const STOVE = [5.6, 0.52, 0.95];

const mats = new Map();
function mat(color, extra) {
  const key = color + JSON.stringify(extra || '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...extra }));
  return mats.get(key);
}

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function buildHome(root, dot) {
  const parts = {};
  const place = (mesh, x, y, z) => { mesh.position.set(x - CX, y, z - CZ); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); return mesh; };
  /** A box by its corner on the plan: x, z, bottom y, width, height, depth. */
  const box = (x, z, y, w, h, d, color, round = 0.025, extra) =>
    place(new THREE.Mesh(round ? new RoundedBoxGeometry(w, h, d, 3, Math.min(round, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), mat(color, extra)), x + w / 2, y + h / 2, z + d / 2);
  const tube = (points, radius, color, extra) =>
    place(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.02), points.length * 14, radius, 10), mat(color, extra)), 0, 0, 0).position.set(-CX, 0, -CZ);
  const can = (x, z, y, r, h, color, extra, r2 = r) => place(new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 32), mat(color, extra)), x, y + h / 2, z);

  // plinth and floors
  box(-0.32, -0.32, -0.2, W + 0.64, 0.2, D + 0.64, '#16305F', 0.05);
  const FLOOR = { living: '#B98F66', kitchen: '#B9C4D4', bedroom: '#A9805C', bathroom: '#93AECB', utility: '#8794A9' };
  const floors = {};
  for (const r of ROOMS) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.04, r.d), new THREE.MeshStandardMaterial({ color: FLOOR[r.id], roughness: 0.8, emissive: '#000' }));
    place(f, r.x + r.w / 2, 0.02, r.z + r.d / 2); f.castShadow = false; f.userData.room = r.id; floors[r.id] = f;
  }
  const seam = (x, z, w, d, color) => box(x, z, 0.0405, w, 0.002, d, color, 0).castShadow = false;
  for (let z = 0.3; z < 2.4; z += 0.3) seam(0, z, 3.4, 0.012, '#94704E');
  for (let z = 2.7; z < 4.2; z += 0.3) seam(0, z, 2.6, 0.012, '#87643F');
  for (let x = 3.83; x < 6; x += 0.43) seam(x, 0, 0.012, 2.4, '#9AA8BC');
  for (let z = 0.4; z < 2.4; z += 0.4) seam(3.4, z, 2.6, 0.012, '#9AA8BC');
  for (let x = 2.87; x < 4.2; x += 0.27) seam(x, 2.4, 0.01, 1.8, '#7E9AB8');
  for (let z = 2.67; z < 4.2; z += 0.27) seam(2.6, z, 1.6, 0.01, '#7E9AB8');

  // walls: outer ones sink when they stand between the viewer and the rooms
  const white = '#DCE5F2', walls = [];
  const wall = (nx, nz, build) => {
    const g = new THREE.Group(); root.add(g);
    const add = (x, z, y, w, h, d, color = white, extra) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
      m.position.set(x + w / 2 - CX, y + h / 2, z + d / 2 - CZ); m.castShadow = m.receiveShadow = true; g.add(m); return m;
    };
    build(add); walls.push({ g, nx, nz, k: 1 });
  };
  const glass = { emissive: '#1D4E94', emissiveIntensity: 0.5, roughness: 0.2 };
  /** A wall along x (or z) with one window. */
  const withWindow = (add, along, fixed, from, to, w0, w1) => {
    const p = (a, b, y, h, t = T, color, extra, off = 0) => (along === 'x' ? add(a, fixed + off, y, b - a, h, t, color, extra) : add(fixed + off, a, y, t, h, b - a, color, extra));
    p(from, w0, 0, WALL); p(w1, to, 0, WALL); p(w0, w1, 0, 0.5); p(w0, w1, 1.05, WALL - 1.05);
    p(w0, w1, 0.5, 0.55, 0.02, '#17396F', glass, T / 2 - 0.01);
    p((w0 + w1) / 2 - 0.015, (w0 + w1) / 2 + 0.015, 0.5, 0.55, 0.05, white, undefined, T / 2 - 0.025);
    p(w0, w1, 0.76, 0.03, 0.05, white, undefined, T / 2 - 0.025);
  };
  wall(0, 1, add => { withWindow(add, 'x', D, -T, 2.6, 0.5, 1.4); withWindow(add, 'x', D, 2.6, W + T, 3.4, 3.9); });
  wall(1, 0, add => { withWindow(add, 'z', W, 0, 2.4, 0.2, 0.62); add(W, 2.4, 0, T, WALL, 1.8); });
  wall(0, -1, add => { withWindow(add, 'x', -T, -T, 3.4, 0.7, 1.9); withWindow(add, 'x', -T, 3.4, W + T, 4.1, 4.9); });
  wall(-1, 0, add => { withWindow(add, 'z', -T, 0, 2.4, 0.7, 1.6); withWindow(add, 'z', -T, 2.4, D, 2.9, 3.6); });
  const IN = '#C6D2E4', H = 0.8;
  [[3.36, 0, 0.08, 1.35], [3.36, 2.05, 0.08, 0.35], [2.56, 2.4, 0.08, 1.8], [4.16, 2.4, 0.08, 1.8]].forEach(([x, z, w, d]) => box(x, z, 0, w, H, d, IN, 0.01));
  [[0, 1.55], [2.2, 0.75], [3.6, 0.6]].forEach(([x, w]) => box(x, 2.36, 0, w, H, 0.08, IN, 0.01));
  box(1.55, 2.36, 0, 0.66, 0, 0.08, IN, 0); box(4.75, 2.36, 0, 1.25, H, 0.08, IN, 0.01);

  // living room
  box(0.55, 0.75, 0.042, 2.1, 0.012, 1.25, '#294F8C', 0);
  box(0.95, 1.72, 0.05, 1.7, 0.22, 0.56, '#2F6FC4', 0.06); box(0.95, 2.1, 0.2, 1.7, 0.36, 0.18, '#2A63B0', 0.07);
  box(0.82, 1.72, 0.08, 0.17, 0.34, 0.56, '#2A63B0', 0.06); box(2.61, 1.72, 0.08, 0.17, 0.34, 0.56, '#2A63B0', 0.06);
  box(1.05, 1.98, 0.26, 0.32, 0.26, 0.12, '#F2C46D', 0.05); box(2.2, 1.98, 0.26, 0.32, 0.26, 0.12, '#EDF2FA', 0.05);
  box(1.3, 1.05, 0.2, 0.95, 0.05, 0.42, '#7A5434', 0.02); [[1.34, 1.09], [2.17, 1.09], [1.34, 1.39], [2.17, 1.39]].forEach(([x, z]) => box(x, z, 0.04, 0.04, 0.17, 0.04, '#5B3D25', 0));
  box(0.95, 0.12, 0.04, 1.6, 0.24, 0.3, '#6B4A2F', 0.02); box(1.15, 0.22, 0.32, 1.2, 0.66, 0.05, '#0A1220', 0.015); box(1.7, 0.2, 0.27, 0.1, 0.06, 0.1, '#0A1220', 0);
  can(0.3, 0.35, 0.04, 0.12, 0.2, '#E8EEF7'); for (let i = 0; i < 7; i++) { const leaf = place(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), mat('#2F7D5B')), 0.3 + Math.cos(i * 2.4) * 0.1, 0.36 + i * 0.05, 0.35 + Math.sin(i * 2.4) * 0.1); leaf.scale.set(1, 0.55, 0.6); leaf.rotation.y = i * 2.4; }
  can(3.1, 2.05, 0.04, 0.09, 0.02, '#26364F'); can(3.1, 2.05, 0.05, 0.012, 0.85, '#26364F');
  const lamp = can(3.1, 2.05, 0.86, 0.17, 0.2, '#FFE2B0', { emissive: '#FFB85C', emissiveIntensity: 1.1 }, 0.1);

  // kitchen: a counter along the far wall, stove in the middle
  const wood = '#E9EEF6', top = '#33435C';
  box(5.36, 0.04, 0.04, 0.62, 0.44, 0.62, wood); box(5.36, 1.25, 0.04, 0.62, 0.44, 0.5, wood);
  box(5.34, 0.03, 0.48, 0.64, 0.05, 0.62, top, 0.01); box(5.34, 1.25, 0.48, 0.64, 0.05, 0.51, top, 0.01);
  box(5.35, 0.66, 0.04, 0.63, 0.47, 0.58, '#97A3B5', 0.02, { metalness: 0.35, roughness: 0.45 }); box(5.325, 0.72, 0.1, 0.03, 0.26, 0.46, '#111A2A', 0.01); box(5.31, 0.72, 0.4, 0.02, 0.025, 0.46, '#DCE5F2', 0);
  box(5.36, 0.68, 0.51, 0.6, 0.012, 0.54, '#1B2536', 0);
  [0, 1, 2].forEach(i => { const k = can(5.32, 0.78 + i * 0.12, 0.44, 0.018, 0.02, '#26364F'); k.rotation.z = Math.PI / 2; });
  box(5.62, 0.72, 1.05, 0.36, 0.09, 0.46, '#AEBACB', 0.02, { metalness: 0.4, roughness: 0.4 }); box(5.76, 0.86, 1.13, 0.2, 0.12, 0.18, '#AEBACB', 0.01, { metalness: 0.4, roughness: 0.4 });
  box(5.42, 1.8, 0.04, 0.55, 1.08, 0.52, '#EDF2FA', 0.04); box(5.405, 1.86, 0.7, 0.02, 0.24, 0.025, '#7D8CA3', 0); box(5.415, 1.8, 0.62, 0.01, 0.012, 0.52, '#A9B6C9', 0);
  box(5.5, 0.18, 0.505, 0.34, 0.03, 0.36, '#9AA8BC', 0.01, { metalness: 0.5, roughness: 0.35 }); tube([[5.88, 0.52, 0.36], [5.88, 0.7, 0.36], [5.74, 0.7, 0.36], [5.74, 0.64, 0.36]], 0.014, '#C3CEDD', { metalness: 0.7, roughness: 0.25 });
  can(4.2, 1.25, 0.36, 0.36, 0.035, '#8A6240'); can(4.2, 1.25, 0.04, 0.04, 0.33, '#6B4A2F');
  [[3.75, 1.25], [4.65, 1.25], [4.2, 0.72]].forEach(([x, z]) => { can(x, z, 0.24, 0.13, 0.03, '#2F6FC4'); can(x, z, 0.04, 0.02, 0.2, '#26364F'); });

  // the gas line and its valve
  tube([[5.92, 1.05, 2.3], [5.92, 0.62, 2.3], [5.92, 0.62, 1.55], [5.92, 0.62, 1.2], [5.92, 0.62, 0.95]], 0.022, '#E2B53C', { metalness: 0.3, roughness: 0.45 });
  const valve = (x, y, z, color) => {
    const g = new THREE.Group(); g.position.set(x - CX, y, z - CZ); root.add(g);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.11), mat('#20304A')));
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.17), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35 })); h.position.x = -0.055; g.add(h);
    return { g, h, k: 0 };
  };
  parts.gasValve = valve(5.88, 0.62, 1.4, '#1FC98E');

  // bedroom
  box(0.25, 2.62, 0.04, 1.25, 0.2, 1.45, '#6B4A2F', 0.03); box(0.29, 2.66, 0.22, 1.17, 0.14, 1.38, '#EDF2FA', 0.06); box(0.27, 2.64, 0.26, 1.21, 0.13, 0.86, '#4B79B8', 0.06);
  box(0.25, 4.05, 0.04, 1.25, 0.6, 0.08, '#6B4A2F', 0.03); box(0.38, 3.68, 0.34, 0.46, 0.1, 0.28, '#fff', 0.05); box(0.94, 3.68, 0.34, 0.46, 0.1, 0.28, '#fff', 0.05);
  box(1.6, 3.8, 0.04, 0.32, 0.3, 0.32, '#7A5434', 0.02); can(1.76, 3.96, 0.34, 0.05, 0.12, '#FFE2B0', { emissive: '#FFB85C', emissiveIntensity: 0.9 });
  box(2.06, 2.7, 0.04, 0.48, 1.02, 0.85, '#8A6240', 0.02); box(2.045, 3.12, 0.08, 0.01, 0.94, 0.012, '#5B3D25', 0);

  // bathroom
  box(3.42, 2.55, 0.04, 0.7, 0.36, 1.1, '#F6F9FE', 0.09); box(3.5, 2.63, 0.36, 0.54, 0.045, 0.94, '#A8D0F2', 0.02, { roughness: 0.15 });
  box(2.72, 3.72, 0.04, 0.46, 0.36, 0.4, '#EDF2FA', 0.02); box(2.7, 3.7, 0.4, 0.5, 0.05, 0.44, '#F6F9FE', 0.02);
  can(3.62, 3.92, 0.04, 0.13, 0.26, '#F6F9FE', undefined, 0.17); box(3.46, 4.02, 0.2, 0.32, 0.34, 0.14, '#F6F9FE', 0.03);
  tube([[2.68, 0.1, 3.0], [2.68, 0.1, 3.95], [2.68, 0.3, 4.1], [2.9, 0.3, 4.12]], 0.018, '#3E93E8', { metalness: 0.3, roughness: 0.4 });
  parts.waterValve = valve(2.7, 0.12, 3.4, '#1FC98E');

  // utility: breaker panel, washer, gateway
  box(5.3, 2.55, 0.04, 0.6, 0.62, 0.58, '#EDF2FA', 0.03);
  const drum = place(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 32), mat('#7D8CA3')), 5.29, 0.33, 2.84); drum.rotation.y = Math.PI / 2;
  box(5.88, 3.4, 0.62, 0.1, 0.5, 0.36, '#5E6F8A', 0.01); for (let i = 0; i < 4; i++) box(5.865, 3.44 + i * 0.075, 0.74, 0.02, 0.09, 0.05, '#0E1A2E', 0);
  box(4.32, 3.86, 0.04, 0.62, 0.78, 0.3, '#7A5434', 0.02);
  const hub = box(4.5, 3.9, 0.82, 0.3, 0.07, 0.2, '#0E2550', 0.02, { emissive: '#2F80E0', emissiveIntensity: 0.25 });
  can(4.55, 4.06, 0.86, 0.008, 0.2, '#C3CEDD'); can(4.75, 4.06, 0.86, 0.008, 0.2, '#C3CEDD');

  // units on the walls
  parts.units = {};
  for (const [id, s] of Object.entries(UNIT_SPOTS)) {
    const g = new THREE.Group(); g.position.set(s.at[0] - CX, s.at[1], s.at[2] - CZ); g.rotation.y = s.turn; root.add(g);
    const pcb = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.2, 0.035, 2, 0.012), mat('#0F4E9E', { emissive: '#0B3F86', emissiveIntensity: 0.6 })); g.add(pcb);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.02), mat('#C9D1DC', { metalness: 0.5, roughness: 0.4 })); chip.position.set(-0.045, 0.03, -0.024); g.add(chip);
    const relay = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), mat('#0B1320')); relay.position.set(0.06, -0.04, -0.028); g.add(relay);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshBasicMaterial({ color: STATUS.safe })); led.position.set(0.075, 0.055, -0.028); g.add(led);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: STATUS.safe, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false })); halo.scale.setScalar(0.5); halo.position.copy(led.position); g.add(halo);
    parts.units[id] = { g, led, halo, color: new THREE.Color(STATUS.safe) };
  }

  // the pot of milk
  const steel = mat('#D3DAE4', { metalness: 0.55, roughness: 0.32 });
  const pot = new THREE.Group(); pot.position.set(STOVE[0] - CX, STOVE[1] + 0.035, STOVE[2] - CZ); root.add(pot);
  const prof = [[0, 0], [0.128, 0], [0.142, 0.014], [0.142, 0.19], [0.152, 0.2], [0.146, 0.204], [0.134, 0.19], [0.134, 0.016], [0, 0.016]].map(p => new THREE.Vector2(...p));
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), steel); shell.castShadow = true; pot.add(shell);
  [-1, 1].forEach(s => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 20, Math.PI), mat('#1B2536')); h.position.set(0, 0.15, s * 0.142); h.rotation.set(Math.PI / 2, 0, s > 0 ? 0 : Math.PI); pot.add(h); });
  const cream = new THREE.MeshStandardMaterial({ color: '#FFFDF6', roughness: 0.35, emissive: '#FFF6E2', emissiveIntensity: 0.22 });
  const milk = new THREE.Mesh(new THREE.SphereGeometry(0.133, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), cream); pot.add(milk);
  const foam = []; for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.007 + (i * 7 % 6) * 0.0022, 12, 8), cream); const a = i * 2.399, r = 0.126 * Math.sqrt(i / 60); b.userData = { a, r, p: i * 1.7 }; pot.add(b); foam.push(b); }
  const spill = milkSheet(cream); pot.add(spill);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.143, 0.018, 10, 48), cream); lip.rotation.x = Math.PI / 2; lip.position.y = 0.2; pot.add(lip);
  const puddle = new THREE.Mesh(puddleShape(), cream); puddle.position.y = -0.03; pot.add(puddle);
  const flames = []; for (let i = 0; i < 18; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.07, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#4FA8FF' : '#86CBFF', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    const a = (i / 18) * Math.PI * 2; f.position.set(Math.cos(a) * 0.112, 0.0, Math.sin(a) * 0.112); f.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); pot.add(f); flames.push(f);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 8, 36), mat('#0E1624')); ring.rotation.x = Math.PI / 2; ring.position.y = -0.02; pot.add(ring);
  const flameLight = new THREE.PointLight('#4FA8FF', 0.5, 1.2); flameLight.position.set(-0.15, 0.02, 0); pot.add(flameLight);
  Object.assign(parts, { floors, walls, lamp, hub, pot, milk, foam, spill, lip, puddle, flames, flameLight });
  return parts;
}

/** Milk running down the pot in one sheet, with uneven fingers and a rounded lower edge. */
function milkSheet(material) {
  const N = 144, M = 14, geo = new THREE.CylinderGeometry(1, 1, 1, N, M, true), pos = geo.attributes.position, mesh = new THREE.Mesh(geo, material);
  const finger = a => 0.7 + 0.16 * Math.sin(a * 3 + 0.6) + 0.13 * Math.sin(a * 5 + 1.9) + 0.05 * Math.sin(a * 9 + 0.4);
  mesh.userData = { over: 0, flow(over) {
    mesh.userData.over = over; mesh.visible = over > 0.02;
    for (let j = 0, n = 0; j <= M; j++) for (let i = 0; i <= N; i++, n++) {
      const a = ((i % N) / N) * Math.PI * 2, u = j / M, len = Math.min(0.215, 0.24 * finger(a) * over), bead = Math.exp(-(((u - 0.86) / 0.12) ** 2));
      const r = 0.1435 + 0.006 * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2) + 0.007 * bead * over - (u === 1 ? 0.0065 : 0);
      pos.setXYZ(n, Math.sin(a) * r, 0.204 - len * u, Math.cos(a) * r);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  } };
  mesh.userData.flow(0); return mesh;
}

/** Spilt milk: a thin pool with a wandering edge. */
function puddleShape() {
  const s = new THREE.Shape();
  for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2, q = 0.2 + 0.022 * Math.sin(a * 3 + 1) + 0.014 * Math.sin(a * 5) + 0.01 * Math.sin(a * 8 + 2); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 3 }).rotateX(-Math.PI / 2);
}

/** A cloud of soft dots that fills a room box. */
function cloud(root, dot, n, size, color, blending) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity: 0, depthWrite: false, blending }));
  points.frustumCulled = false; root.add(points);
  return { points, pos: geo.attributes.position, seed: Array.from({ length: n }, (_, i) => [Math.random(), Math.random(), Math.random(), i / n]) };
}

const VIEWS = {
  home: { at: [0, 0.1, 0], dist: 14.6, el: 0.74 },
  stove: { at: [STOVE[0] - CX, STOVE[1] + 0.12, STOVE[2] - CZ], dist: 2.5, el: 0.42 },
  hub: { at: [GATEWAY[0] - CX, 0.7, GATEWAY[2] - CZ], dist: 5, el: 0.6 },
  ...Object.fromEntries(ROOMS.map(r => [r.id, { at: [r.x + r.w / 2 - CX, 0.35, r.z + r.d / 2 - CZ], dist: r.id === 'living' ? 7.4 : 6.2, el: 0.78 }])),
};

const START = {
  view: 'home', az: -0.7, spin: true,
  units: {},               // hazard id -> status
  gas: 0, water: 0, fire: 0, heat: 0, spark: 0,
  gasClosed: false, waterClosed: false,
  milk: 0, flame: 0,       // milk: 0 calm, 1 boiled over
  links: 0,                // light travelling from the units to the gateway
  dark: 0,                 // power cut / aftermath
  cut: [],                 // rooms whose electricity is off
};

export class House {
  constructor(host, { onPick, onFrame, labels = [], calm = false } = {}) {
    Object.assign(this, { host, onPick, onFrame, calm });
    this.state = { ...START }; this.now = { ...START, units: {} };
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    host.prepend(r.domElement);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.dot = softDot(); this.p = buildHome(this.root, this.dot);
    this.sky = new THREE.HemisphereLight('#A9C6F5', '#1A2D52', 1.25); this.scene.add(this.sky);
    this.moon = new THREE.DirectionalLight('#E3EDFF', 1.9); this.moon.position.set(-5, 9, -3.5); this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048); Object.assign(this.moon.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); this.moon.shadow.bias = -0.0006; this.moon.shadow.normalBias = 0.02; this.scene.add(this.moon);
    this.lamps = [[1.9, 1.15, 1.2], [4.7, 1.25, 1.1], [1.7, 0.9, 3.7]].map(([x, y, z]) => { const l = new THREE.PointLight('#FFC27A', 2.2, 3.4, 1.6); l.position.set(x - CX, y, z - CZ); this.scene.add(l); return l; });
    this.alarm = new THREE.PointLight('#F0453A', 0, 4.5, 1.2); this.scene.add(this.alarm);
    this.flash = new THREE.PointLight('#FFB45C', 0, 12, 1); this.flash.position.set(STOVE[0] - CX - 0.4, 0.9, STOVE[2] - CZ); this.scene.add(this.flash);

    this.gasFog = cloud(this.root, this.dot, 170, 0.62, '#B7D63A', THREE.NormalBlending);
    this.fire = cloud(this.root, this.dot, 90, 0.34, '#FF8A2A', THREE.AdditiveBlending);
    this.smoke = cloud(this.root, this.dot, 60, 0.7, '#8C97A8', THREE.NormalBlending);
    this.steam = cloud(this.root, this.dot, 26, 0.16, '#FFFFFF', THREE.NormalBlending);
    this.sparks = cloud(this.root, this.dot, 36, 0.09, '#BFE6FF', THREE.AdditiveBlending);
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.MeshStandardMaterial({ color: '#3E9BF0', transparent: true, opacity: 0.8, roughness: 0.08, metalness: 0.1 }));
    this.pool.rotation.x = -Math.PI / 2; this.pool.position.set(3.02 - CX, 0.05, 3.3 - CZ); this.root.add(this.pool);

    // a room without power sits in its own shadow
    this.shades = ROOMS.map(r => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w - 0.02, 1.22, r.d - 0.02), new THREE.MeshBasicMaterial({ color: '#030A1C', transparent: true, opacity: 0, depthWrite: false }));
      m.position.set(r.x + r.w / 2 - CX, 0.66, r.z + r.d / 2 - CZ); m.renderOrder = 5; m.visible = false; m.raycast = () => {}; this.root.add(m); return { id: r.id, m };
    });

    // paths from every unit to the gateway, then up to the cloud
    this.paths = Object.entries(UNIT_SPOTS).map(([id, s]) => {
      const a = new THREE.Vector3(s.at[0] - CX, s.at[1], s.at[2] - CZ), b = new THREE.Vector3(GATEWAY[0] - CX, GATEWAY[1], GATEWAY[2] - CZ), m = a.clone().lerp(b, 0.5); m.y = 1.75;
      return { id, curve: new THREE.QuadraticBezierCurve3(a, m, b) };
    });
    this.paths.push({ id: 'cloud', curve: new THREE.LineCurve3(new THREE.Vector3(GATEWAY[0] - CX, 1.05, GATEWAY[2] - CZ), new THREE.Vector3(GATEWAY[0] - CX, 2.9, GATEWAY[2] - CZ)) });
    this.paths.forEach(p => {
      p.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p.curve.getPoints(40)), new THREE.LineBasicMaterial({ color: '#4FC3FF', transparent: true, opacity: 0, depthWrite: false })); this.root.add(p.line);
      p.dots = [0, 0.5].map(off => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: '#8FDBFF', transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.2); s.userData.off = off; this.root.add(s); return s; });
    });

    this.az = START.az; this.at = new THREE.Vector3(...VIEWS.home.at); this.dist = VIEWS.home.dist; this.el = VIEWS.home.el; this.drag = 0;
    this.labels = labels; this.t0 = performance.now(); this.last = this.t0;
    this.bind(); this.resize();
  }

  set(patch) { this.state = { ...this.state, ...patch, units: { ...(patch.units || this.state.units) } }; if (patch.az !== undefined) this.drag = 0; }
  /** Jump to the target values without easing. */
  snap() { this.settle = true; }

  bind() {
    const el = this.renderer.domElement, ray = new THREE.Raycaster(), v = new THREE.Vector2();
    el.style.touchAction = 'pan-y'; let down = null;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.host);
    this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.play(); }); this.io.observe(this.host);
    this.onVis = () => this.play(); document.addEventListener('visibilitychange', this.onVis);
    el.addEventListener('pointerdown', e => { down = { x: e.clientX, drag: this.drag, moved: false }; });
    el.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 5) { if (!down.moved) { down.moved = true; el.setPointerCapture(e.pointerId); } this.drag = down.drag + dx * 0.006; this.touched = performance.now(); } });
    const up = e => {
      if (down && !down.moved && e.type === 'pointerup' && this.onPick) {
        const b = el.getBoundingClientRect(); v.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(v, this.cam);
        const hit = ray.intersectObjects(Object.values(this.p.floors), false)[0]; if (hit) this.onPick(hit.object.userData.room);
      }
      down = null;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (!this.running) this.draw(performance.now());
  }
  play() {
    const on = this.seen && !document.hidden; if (on === this.running) return; this.running = on;
    if (on) { this.last = performance.now(); const loop = t => { if (!this.running) return; this.draw(t); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
    else cancelAnimationFrame(this.raf);
  }

  draw(ms) {
    const t = this.calm ? 0 : (ms - this.t0) / 1000, dt = Math.min(0.05, Math.max(0, (ms - this.last) / 1000)); this.last = ms;
    const S = this.state, N = this.now, P = this.p, k = this.settle || this.calm ? 1 : 1 - Math.exp(-dt * 3.2);
    this.onFrame?.(t, dt);
    for (const key of ['gas', 'water', 'fire', 'heat', 'spark', 'milk', 'flame', 'links', 'dark']) N[key] += (S[key] - N[key]) * k;

    // camera
    const V = VIEWS[S.view] || VIEWS.home, narrow = clamp(1.25 / this.cam.aspect, 1, 1.9);
    const sway = S.spin && !this.calm ? Math.sin(t * 0.14) * (S.view === 'home' ? 0.3 : 0.1) : 0;
    this.at.lerp(new THREE.Vector3(...V.at), k * 0.8); this.dist += (V.dist * (S.view === 'stove' ? clamp(narrow, 1, 1.35) : narrow) * (S.zoom || 1) - this.dist) * k * 0.8; this.el += (V.el - this.el) * k * 0.8;
    this.az += (S.az + sway - this.drag - this.az) * (this.settle ? 1 : Math.min(1, k * 1.4));
    this.cam.position.set(this.at.x + Math.sin(this.az) * Math.cos(this.el) * this.dist, this.at.y + Math.sin(this.el) * this.dist, this.at.z - Math.cos(this.az) * Math.cos(this.el) * this.dist);
    this.cam.lookAt(this.at);
    for (const w of P.walls) { const facing = w.nx * Math.sin(this.az) - w.nz * Math.cos(this.az); w.k += ((facing > 0.12 ? 0.13 : 1) - w.k) * k; w.g.scale.y = w.k; }

    // rooms and units
    const worst = {}, rank = { safe: 0, warning: 1, danger: 2 };
    for (const [id, u] of Object.entries(P.units)) {
      const st = S.units[id] || 'safe', room = UNIT_SPOTS[id].room; worst[room] = st;
      u.color.lerp(new THREE.Color(STATUS[st]), k); u.led.material.color.copy(u.color); u.halo.material.color.copy(u.color);
      const beat = rank[st] ? 0.5 + 0.5 * Math.sin(t * (st === 'danger' ? 9 : 4)) : 0.5; u.halo.scale.setScalar((rank[st] ? 0.75 + 0.5 * beat : 0.42)); u.halo.material.opacity = 0.55 + 0.4 * beat * !!rank[st];
    }
    let alarmRoom = null;
    for (const r of ROOMS) {
      const st = worst[r.id] || 'safe', m = P.floors[r.id].material, beat = 0.6 + 0.4 * Math.sin(t * (st === 'danger' ? 6 : 2.6));
      m.emissive.lerp(new THREE.Color(st === 'safe' ? '#000000' : STATUS[st]), k); m.emissiveIntensity = st === 'safe' ? 0.2 : 0.55 * beat;
      if (st === 'danger') alarmRoom = r;
    }
    if (alarmRoom) this.alarm.position.set(alarmRoom.x + alarmRoom.w / 2 - CX, 1.2, alarmRoom.z + alarmRoom.d / 2 - CZ);
    this.alarm.intensity += ((alarmRoom ? 5 + 3 * Math.sin(t * 6) : 0) - this.alarm.intensity) * Math.max(k, 0.12);

    // valves turn a quarter and change colour
    for (const [v, closed, axis] of [[P.gasValve, S.gasClosed], [P.waterValve, S.waterClosed]]) { v.k += ((closed ? 1 : 0) - v.k) * Math.min(1, k * 1.6); v.h.rotation.x = v.k * Math.PI / 2; const c = v.k > 0.5 ? '#F0453A' : '#1FC98E'; v.h.material.color.set(c); v.h.material.emissive.set(c); }

    // milk and flame
    const milk = N.milk, over = clamp((milk - 0.55) / 0.45), rise = 0.1 + 0.095 * clamp(milk / 0.55);
    P.milk.position.y = rise; P.milk.scale.set(1, 0.05 + 0.62 * clamp((milk - 0.25) / 0.5) * (1 - over * 0.2), 1);
    P.foam.forEach(b => { const q = clamp((milk - 0.15) / 0.4), h = P.milk.scale.y * 0.133 * Math.sqrt(Math.max(0, 1 - (b.userData.r / 0.133) ** 2)); b.position.set(Math.cos(b.userData.a) * b.userData.r, rise + h - 0.004 + 0.003 * Math.sin(t * 5 + b.userData.p) * q, Math.sin(b.userData.a) * b.userData.r); b.scale.setScalar(0.01 + q); });
    if (Math.abs(over - P.spill.userData.over) > 0.002) P.spill.userData.flow(over); P.lip.visible = over > 0.02; P.lip.scale.set(1, 1, 0.3 + over * 0.7);
    P.puddle.visible = over > 0.3; P.puddle.scale.setScalar(Math.max(0.01, clamp((over - 0.3) / 0.7))); P.puddle.scale.y = 1;
    const fl = N.flame; P.flames.forEach((f, i) => { f.visible = fl > 0.03; f.scale.set(1, fl * (0.85 + 0.25 * Math.sin(t * 19 + i * 2.1)), 1); f.material.opacity = 0.9 * fl; }); P.flameLight.intensity = 0.7 * fl;

    // hazards
    this.fill(this.steam, (s, i) => { const u = (s[3] + t * 0.22) % 1; return [STOVE[0] - CX + (s[0] - 0.5) * 0.16 + Math.sin(t + i) * 0.02, STOVE[1] + 0.24 + u * 0.5, STOVE[2] - CZ + (s[1] - 0.5) * 0.16]; }, 0.17 * fl * clamp(milk * 2.5));
    const g = N.gas, reach = 0.25 + 0.75 * g;
    this.fill(this.gasFog, (s, i) => [STOVE[0] - CX - s[0] * 2.05 * reach + Math.sin(t * 0.5 + i) * 0.06, 0.32 + s[1] * (0.35 + 0.6 * g) + Math.sin(t * 0.7 + i * 1.3) * 0.04, STOVE[2] - CZ + (s[2] - 0.42) * 2.1 * reach + Math.cos(t * 0.4 + i) * 0.06], 0.3 * clamp(g * 1.4));
    const f = N.fire, fx = 2.9 - CX, fz = 1.6 - CZ;
    this.fill(this.fire, (s, i) => { const u = (s[3] * 7 + t * (0.7 + s[0] * 0.5)) % 1, spread = (1 - u) * 0.34; return [fx + (s[0] - 0.5) * spread * 2, 0.1 + u * (0.4 + 0.55 * f), fz + (s[1] - 0.5) * spread * 2]; }, 0.7 * f);
    this.fill(this.smoke, (s, i) => { const u = (s[3] + t * 0.13) % 1; return [fx + (s[0] - 0.5) * (0.4 + u * 1.7), 0.7 + u * 0.95, fz + (s[1] - 0.5) * (0.4 + u * 1.5)]; }, 0.22 * f);
    this.fill(this.sparks, (s, i) => { const u = (s[3] * 5 + t * 1.9) % 1, a = s[0] * 6.28; return [5.8 - CX - u * 0.5 * s[1], 0.86 + Math.sin(a) * u * 0.4 - u * u * 0.4, 3.58 - CZ + Math.cos(a) * u * 0.45]; }, N.spark * (0.6 + 0.4 * Math.sin(t * 31)));
    this.pool.visible = N.water > 0.02; this.pool.scale.setScalar(0.15 + 0.75 * N.water);
    this.lamps[2].color.set(N.heat > 0.4 ? '#FF6A3A' : '#FFC27A'); this.lamps[2].intensity = (2.2 + 6 * N.heat) * (1 - N.dark);

    // data on its way to the gateway
    this.paths.forEach((p, i) => { const hot = rank[S.units[p.id]]; p.line.material.opacity = 0.34 * N.links; p.line.material.color.set(hot ? STATUS[S.units[p.id]] : '#4FC3FF'); p.dots.forEach(d => { const u = (t * (hot ? 0.75 : 0.28) + d.userData.off + i * 0.13) % 1; p.curve.getPoint(u, d.position); d.material.opacity = N.links * Math.sin(u * Math.PI); d.material.color.set(hot ? STATUS[S.units[p.id]] : '#8FDBFF'); }); });
    P.hub.material.emissiveIntensity = 0.25 + N.links * (0.5 + 0.3 * Math.sin(t * 4));

    // night, power cut, flash
    this.shades.forEach(({ id, m }) => { m.material.opacity += ((S.cut.includes(id) ? 0.72 : 0) - m.material.opacity) * k; m.visible = m.material.opacity > 0.01; });
    const lit = 1 - N.dark; this.lamps[0].intensity = 2.2 * lit; this.lamps[1].intensity = 2.6 * lit; this.sky.intensity = 0.28 + 0.97 * lit; this.moon.intensity = 0.5 + 1.4 * lit; P.lamp.material.emissiveIntensity = 1.1 * lit;
    this.flash.intensity *= Math.exp(-dt * 2.6);

    this.renderer.render(this.scene, this.cam);
    this.settle = false; this.tag();
  }
  boom() { this.flash.intensity = 60; }
  fill(c, at, opacity) {
    c.points.visible = opacity > 0.004; c.points.material.opacity = opacity; if (!c.points.visible) return;
    c.seed.forEach((s, i) => { const [x, y, z] = at(s, i); c.pos.setXYZ(i, x, y, z); }); c.pos.needsUpdate = true;
  }
  /** Keep the HTML labels over their unit: labels = [{ id, el }]. */
  tag() {
    const w = this.host.clientWidth, h = this.host.clientHeight, v = new THREE.Vector3(), put = [];
    for (const { id, el } of this.labels) {
      const at = id === 'hub' ? GATEWAY : UNIT_SPOTS[id].at; v.set(at[0] - CX, at[1] + 0.2, at[2] - CZ).project(this.cam);
      const bw = el.offsetWidth, bh = el.offsetHeight; let x = clamp((v.x * 0.5 + 0.5) * w, bw / 2 + 6, w - bw / 2 - 6), y = (-v.y * 0.5 + 0.5) * h;
      for (const q of put) if (Math.abs(q.x - x) < (q.w + bw) / 2 + 6 && Math.abs(q.y - y) < bh + 4) y = q.y - bh - 5;
      put.push({ x, y, w: bw }); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; el.style.opacity = Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.1 ? 0 : 1;
    }
  }
  dispose() {
    this.running = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener('visibilitychange', this.onVis);
    this.scene.traverse(o => { o.geometry?.dispose(); if (o.material && ![...mats.values()].includes(o.material)) o.material.dispose(); });
    mats.forEach(m => m.dispose()); mats.clear(); this.dot.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
