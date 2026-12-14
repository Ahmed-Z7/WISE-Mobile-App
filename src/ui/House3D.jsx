// The home is the interface: a blueprint-style 3D model of the home, rooms lit by their status, one beacon per unit.
import { useEffect, useRef } from 'preact/hooks';
import * as THREE from 'three';
import { ROOMS, STATUS } from '../data/hazards';

const W = 6, D = 4.2, CX = W / 2, CZ = D / 2, WALL = 1.45, RIDGE = 2.45;
const CYAN = new THREE.Color('#4FC3FF');
const COL = Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, new THREE.Color(v.color)]));

const FURNITURE = {
  living:   [[0.35, 0.25, 1.7, 0.55, 0.38], [1.0, 1.15, 0.9, 0.55, 0.2], [2.55, 0.3, 0.55, 1.4, 0.38], [0.2, 2.0, 1.4, 0.2, 0.55]],
  kitchen:  [[0.1, 0.1, 2.4, 0.55, 0.5], [2.0, 0.65, 0.5, 1.3, 0.5], [0.8, 1.35, 0.9, 0.6, 0.42]],
  bedroom:  [[0.25, 0.25, 1.3, 1.25, 0.3], [0.25, 0.25, 1.3, 0.25, 0.5], [1.85, 0.15, 0.55, 0.45, 0.5]],
  bathroom: [[0.1, 0.1, 0.62, 1.25, 0.32], [1.0, 1.25, 0.45, 0.42, 0.4]],
  utility:  [[1.45, 0.35, 0.2, 0.7, 0.85], [0.2, 0.2, 0.7, 0.6, 0.6], [0.25, 1.05, 0.6, 0.55, 0.65]],
};

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function edges(geo, opacity, color = CYAN) {
  return new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
}
function lines(points, opacity) {
  const g = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(p[0] - CX, p[1], p[2] - CZ)));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity, depthWrite: false }));
}

function build(scene) {
  const tex = glowTexture();
  const root = new THREE.Group(); scene.add(root);

  // ground glow + base plate
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 7.5), new THREE.MeshBasicMaterial({ map: tex, color: '#2F80E0', transparent: true, opacity: .28, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.09; root.add(glow);
  const baseGeo = new THREE.BoxGeometry(W + 0.5, 0.12, D + 0.5);
  const base = new THREE.Mesh(baseGeo, new THREE.MeshStandardMaterial({ color: '#041029', roughness: .9 }));
  base.position.y = -0.06; root.add(base);
  const be = edges(baseGeo, .28); be.position.copy(base.position); root.add(be);

  // blueprint grid on the plate
  const gpts = [];
  for (let x = -0.25; x <= W + 0.25 + 1e-6; x += 0.35) gpts.push([x, 0.002, -0.25], [x, 0.002, D + 0.25]);
  for (let z = -0.25; z <= D + 0.25 + 1e-6; z += 0.35) gpts.push([-0.25, 0.002, z], [W + 0.25, 0.002, z]);
  root.add(lines(gpts, .05));

  // rooms
  const floors = {}, pickables = [];
  for (const r of ROOMS) {
    const geo = new THREE.BoxGeometry(r.w - 0.05, 0.05, r.d - 0.05);
    const mat = new THREE.MeshStandardMaterial({ color: '#0A1D42', roughness: .55, metalness: .1, emissive: CYAN.clone(), emissiveIntensity: .05 });
    const m = new THREE.Mesh(geo, mat); m.position.set(r.x + r.w / 2 - CX, 0.025, r.z + r.d / 2 - CZ); m.userData.room = r.id;
    root.add(m); pickables.push(m);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(r.w - 0.1, r.d - 0.1), new THREE.MeshBasicMaterial({ map: tex, color: CYAN.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(m.position.x, 0.06, m.position.z); root.add(fl);
    floors[r.id] = { mesh: m, mat, flare: fl, status: 'safe', amt: .05 };
    for (const [fx, fz, fw, fd, fh0] of FURNITURE[r.id] || []) {
      const fh = fh0 * 0.62;
      const g = new THREE.BoxGeometry(fw, fh, fd);
      const f = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#0F2A5C', roughness: .75, transparent: true, opacity: .8 }));
      f.position.set(r.x + fx + fw / 2 - CX, 0.05 + fh / 2, r.z + fz + fd / 2 - CZ); f.userData.room = r.id;
      root.add(f); pickables.push(f);
      const e = edges(g, .14); e.position.copy(f.position); root.add(e);
    }
  }

  // interior partitions (low, cut-away)
  const P = 0.55, part = [];
  const seg = (x1, z1, x2, z2, h) => part.push([x1, 0, z1], [x2, 0, z2], [x1, h, z1], [x2, h, z2], [x1, 0, z1], [x1, h, z1], [x2, 0, z2], [x2, h, z2]);
  seg(3.4, 0, 3.4, 1.4, P); seg(3.4, 2.0, 3.4, 2.4, P); seg(0, 2.4, 1.6, 2.4, P); seg(2.2, 2.4, 6, 2.4, P);
  seg(2.6, 2.4, 2.6, 4.2, P); seg(4.2, 2.4, 4.2, 4.2, P);
  root.add(lines(part, .32));

  // exterior glass walls: back and left walls visible, front/right as outline only
  const wallMat = new THREE.MeshBasicMaterial({ color: '#4FC3FF', transparent: true, opacity: .045, side: THREE.DoubleSide, depthWrite: false });
  const wallBack = new THREE.Mesh(new THREE.PlaneGeometry(W, WALL), wallMat); wallBack.position.set(0, WALL / 2, D / 2); root.add(wallBack);
  const wallLeft = new THREE.Mesh(new THREE.PlaneGeometry(D, WALL), wallMat); wallLeft.rotation.y = Math.PI / 2; wallLeft.position.set(W / 2, WALL / 2, 0); root.add(wallLeft);
  const ext = [];
  const corners = [[0, 0], [W, 0], [W, D], [0, D]];
  corners.forEach(([x, z], i) => { const [x2, z2] = corners[(i + 1) % 4]; ext.push([x, 0, z], [x2, 0, z2], [x, WALL, z], [x2, WALL, z2], [x, 0, z], [x, WALL, z]); });
  root.add(lines(ext, .5));
  // gable roof outline (ridge along x)
  const roof = [[0, WALL, 0], [0, RIDGE, CZ], [0, RIDGE, CZ], [0, WALL, D], [W, WALL, 0], [W, RIDGE, CZ], [W, RIDGE, CZ], [W, WALL, D], [0, RIDGE, CZ], [W, RIDGE, CZ]];
  root.add(lines(roof, .38));
  // rafters, very faint
  const raf = []; for (let x = 0.75; x < W; x += 0.75) raf.push([x, WALL, 0], [x, RIDGE, CZ], [x, RIDGE, CZ], [x, WALL, D]);
  root.add(lines(raf, .08));

  // scanning ring (slow, quiet sign the system is watching)
  const scan = new THREE.Mesh(new THREE.RingGeometry(3.85, 3.9, 96), new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: .0, side: THREE.DoubleSide, depthWrite: false }));
  scan.rotation.x = -Math.PI / 2; scan.position.y = 0.01; root.add(scan);

  return { root, floors, pickables, tex, scan };
}

/**
 * props: units [{id, room, status, text, value}], onRoom(id), reduceMotion, interactive, focus(room id|null)
 */
export function House3D({ units = [], onRoom, reduceMotion = false, interactive = true, height, showHint = true, showLegend = true }) {
  const host = useRef(), labelsRef = useRef(), hintRef = useRef();
  const live = useRef({ units, onRoom, reduceMotion });
  live.current = { units, onRoom, reduceMotion };

  useEffect(() => {
    const el = host.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
    catch { el.classList.add('no-gl'); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.prepend(renderer.domElement);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight('#9DB8E8', 1.4));
    const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(-4, 9, -6); scene.add(key);
    const rim = new THREE.DirectionalLight('#4FC3FF', 0.8); rim.position.set(6, 3, 8); scene.add(rim);
    const H = build(scene);

    // beacons
    const beacons = new Map();
    const orbGeo = new THREE.SphereGeometry(0.1, 24, 16);
    function beacon(id) {
      let b = beacons.get(id); if (b) return b;
      const g = new THREE.Group();
      const orb = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: COL.safe.clone() }));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: H.tex, color: COL.safe.clone(), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.setScalar(0.75);
      const stemG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0)]);
      const stem = new THREE.Line(stemG, new THREE.LineBasicMaterial({ color: COL.safe.clone(), transparent: true, opacity: .35 }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.22, 48), new THREE.MeshBasicMaterial({ color: COL.safe.clone(), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      g.add(orb, halo, stem); H.root.add(g, ring);
      const tag = document.createElement('div'); tag.className = 'tag'; tag.innerHTML = '<i></i><span></span><b></b>';
      labelsRef.current.appendChild(tag);
      b = { g, orb, halo, stem, ring, tag, status: '', y: 1.05, phase: Math.random() * 6, w: 0, h: 0 };
      beacons.set(id, b); return b;
    }

    // camera rig
    let az = -0.62, azVel = 0, el0 = 0.86, dist = 13.2, lastInteract = 0, dragging = false, down = null, swayBase = az;
    function size() {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      dist = 13.9 * Math.max(1, 1.15 / cam.aspect);
      cam.updateProjectionMatrix(); needs = true;
    }
    let needs = true;
    const ro = new ResizeObserver(size); ro.observe(el); size();

    const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
    const onDown = e => { if (!interactive) return; down = { x: e.clientX, y: e.clientY, az }; dragging = false; azVel = 0; lastInteract = performance.now(); };
    const onMove = e => {
      if (!down) return; const dx = e.clientX - down.x;
      if (!dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - down.y)) { dragging = true; try { el.setPointerCapture(e.pointerId); } catch {} }
      if (dragging) { const n = down.az + dx * 0.0085; azVel = n - az; az = n; lastInteract = performance.now(); needs = true; hintRef.current && (hintRef.current.style.opacity = 0); }
    };
    const onUp = e => {
      if (!down) return;
      if (!dragging) {
        const r = el.getBoundingClientRect(); v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(v2, cam);
        const hit = ray.intersectObjects(H.pickables, false)[0];
        if (hit && live.current.onRoom) live.current.onRoom(hit.object.userData.room);
      }
      down = null; swayBase = az; lastInteract = performance.now();
    };
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', () => { down = null; });

    let visible = true, raf = 0;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }, { threshold: 0.01 }); io.observe(el);
    const onVis = () => { if (!document.hidden) loop(); }; document.addEventListener('visibilitychange', onVis);

    const tmp = new THREE.Vector3(), t00 = performance.now();
    let tPrev = 0;
    function loop() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    }
    function frame() {
      if (!visible || document.hidden) return;
      const t = (performance.now() - t00) / 1000; tPrev = t;
      const { units, reduceMotion } = live.current;
      const animate = !reduceMotion;

      // inertia + idle sway
      if (!down && Math.abs(azVel) > 1e-4) { az += azVel; azVel *= 0.92; needs = true; swayBase = az; }
      if (animate && !down && performance.now() - lastInteract > 3500) { az += ((swayBase + Math.sin(t * 0.16) * 0.28) - az) * 0.02; needs = true; }

      // units -> rooms
      const byRoom = {};
      units.forEach(u => { (byRoom[u.room] = byRoom[u.room] || []).push(u); });
      for (const k in byRoom) byRoom[k].sort((a, b) => STATUS[b.status].rank - STATUS[a.status].rank);
      const roomStatus = {};
      for (const r of ROOMS) {
        const list = byRoom[r.id] || [];
        roomStatus[r.id] = list.reduce((w, u) => (STATUS[u.status].rank > STATUS[w].rank ? u.status : w), list.length ? 'offline' : 'none');
        if (list.some(u => u.status === 'safe') && roomStatus[r.id] === 'offline') roomStatus[r.id] = 'safe';
      }
      const anyDanger = Object.values(roomStatus).includes('danger');
      for (const r of ROOMS) {
        const f = H.floors[r.id], s = roomStatus[r.id];
        const c = s === 'none' ? CYAN : COL[s] || CYAN;
        let target = s === 'danger' ? 0.55 : s === 'warning' ? 0.32 : s === 'offline' ? 0.04 : s === 'none' ? 0.02 : 0.07;
        if (anyDanger && s !== 'danger') target *= 0.4;
        let flare = s === 'danger' ? 0.55 : s === 'warning' ? 0.3 : 0;
        if (animate && s === 'danger') { const p = 0.5 + 0.5 * Math.sin(t * Math.PI * 2); target *= 0.55 + 0.45 * p; flare *= 0.5 + 0.5 * p; needs = true; }
        else if (animate && s === 'warning') { const p = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 2.4); target *= 0.75 + 0.25 * p; flare *= 0.7 + 0.3 * p; needs = true; }
        f.mat.emissive.lerp(c, 0.15); f.amt += (target - f.amt) * 0.15; f.mat.emissiveIntensity = f.amt;
        f.flare.material.color.lerp(c, 0.15); f.flare.material.opacity += (flare - f.flare.material.opacity) * 0.15;
      }
      if (animate) { H.scan.scale.setScalar(0.35 + ((t * 0.12) % 1) * 0.85); H.scan.material.opacity = 0.16 * (1 - ((t * 0.12) % 1)); needs = true; }

      // beacons
      const seen = new Set();
      for (const r of ROOMS) {
        const list = byRoom[r.id] || [];
        list.forEach((u, i) => {
          const b = beacon(u.id); seen.add(u.id); b.lead = i === 0;
          const off = (i - (list.length - 1) / 2) * 0.55;
          const x = r.x + r.w / 2 - CX + off, z = r.z + r.d / 2 - CZ - 0.15;
          const hot = u.status === 'danger' || u.status === 'warning';
          const bob = animate ? Math.sin(t * 1.4 + b.phase) * 0.04 : 0;
          b.g.position.set(x, b.y + bob, z);
          b.stem.scale.y = b.y + bob - 0.05;
          const c = COL[u.status] || COL.safe;
          b.orb.material.color.lerp(c, 0.2); b.halo.material.color.lerp(c, 0.2); b.stem.material.color.lerp(c, 0.2); b.ring.material.color.lerp(c, 0.2);
          const hs = u.status === 'danger' ? 1.25 : u.status === 'warning' ? 1.0 : u.status === 'offline' ? 0.45 : 0.72;
          b.halo.scale.setScalar(hs * (animate && hot ? 1 + 0.15 * Math.sin(t * (u.status === 'danger' ? 6.28 : 2.6)) : 1));
          b.halo.material.opacity = u.status === 'offline' ? 0.25 : 0.6;
          b.ring.position.set(x, 0.065, z);
          if (animate && hot) {
            const period = u.status === 'danger' ? 1 : 2.4, k = ((t + b.phase) % period) / period;
            b.ring.scale.setScalar(1 + k * (u.status === 'danger' ? 5 : 3.5)); b.ring.material.opacity = 0.7 * (1 - k);
          } else b.ring.material.opacity = 0;
          if (b.status !== u.status + '|' + u.text + '|' + u.value) {
            b.status = u.status + '|' + u.text + '|' + u.value;
            b.tag.style.setProperty('--c', STATUS[u.status].color);
            b.tag.classList.toggle('hot', hot);
            b.tag.children[1].textContent = u.text; b.tag.children[2].textContent = u.value || '';
            b.w = b.tag.offsetWidth; b.h = b.tag.offsetHeight;
          }
          if (animate) needs = true;
        });
      }
      for (const [id, b] of beacons) if (!seen.has(id)) { H.root.remove(b.g, b.ring); b.tag.remove(); beacons.delete(id); }

      if (needs) {
        const e = el0;
        cam.position.set(Math.sin(az) * Math.cos(e) * dist, Math.sin(e) * dist + 0.6, -Math.cos(az) * Math.cos(e) * dist);
        cam.lookAt(0, 0.3, 0);
        renderer.render(scene, cam);
        // labels with simple collision avoidance (more urgent wins)
        const w = el.clientWidth, h = el.clientHeight, placed = [];
        const order = [...beacons.entries()].filter(([, b]) => { if (!b.lead) b.tag.style.opacity = 0; return b.lead; }).sort((a, b) => rank(b[1]) - rank(a[1]));
        for (const [, b] of order) {
          tmp.copy(b.g.position); tmp.y += 0.2; tmp.project(cam);
          const sx = (tmp.x * 0.5 + 0.5) * w, sy = (-tmp.y * 0.5 + 0.5) * h - 4;
          const rect = { l: sx - b.w / 2, r: sx + b.w / 2, t: sy - b.h, b: sy };
          const clash = placed.some(p => !(rect.r < p.l - 4 || rect.l > p.r + 4 || rect.b < p.t - 2 || rect.t > p.b + 2));
          b.tag.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
          b.tag.style.opacity = clash ? 0 : 1;
          if (!clash) placed.push(rect);
        }
        needs = false;
      }
      raf = requestAnimationFrame(frame);
    }
    const rank = b => STATUS[b.status.split('|')[0]]?.rank ?? 0;
    loop();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis);
      beacons.forEach(b => b.tag.remove());
      scene.traverse(o => { o.geometry && o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } });
      H.tex.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return (
    <div class="stage" ref={host} style={height ? { height: height + 'px' } : null}>
      <div class="labels" ref={labelsRef} />
      {showHint && interactive && <div class="stage-hint" ref={hintRef}>Drag to turn · tap a room</div>}
      {showLegend && <div class="stage-legend">
        {['safe', 'warning', 'danger'].map(s => <span key={s} style={{ '--c': STATUS[s].color }}><i />{STATUS[s].label}</span>)}
      </div>}
    </div>
  );
}
