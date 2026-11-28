/**
 * logo-nabil.js — 3D Dark Chrome NABIL Logo
 * Drop-in component untuk navbar nabil-vercell.
 *
 * Butuh di <head> SEBELUM script ini dimuat:
 *   1. <script type="importmap"> ... three ... </script>
 *   2. <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
 *
 * Taruh <div id="nabil-logo"></div> di navbar, lalu:
 *   <script type="module" src="logo-nabil.js"></script>
 */

import * as THREE          from 'three';
import { FontLoader }      from 'three/addons/loaders/FontLoader.js';
import { TextGeometry }    from 'three/addons/geometries/TextGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ── TUNABLE ─────────────────────────────────────────────────────
const LOGO_W       = 190;   // lebar canvas (px)
const LOGO_H       = 52;    // tinggi canvas (px) — pas dengan nav padding:16px
const CHROME_COLOR = 0x1c1c22;
const CAM_Z        = 5.6;
const CONTAINER_ID = 'nabil-logo';
// ─────────────────────────────────────────────────────────────────

function initLogo(el) {
  /* ── Renderer ──────────────────────────────────────────────── */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(LOGO_W, LOGO_H);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace  = THREE.SRGBColorSpace;
  renderer.toneMapping       = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0); // transparent → sesuai bg navbar
  el.appendChild(renderer.domElement);

  /* ── Scene & Camera ────────────────────────────────────────── */
  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, LOGO_W / LOGO_H, 0.1, 60);
  camera.position.set(0, 0, CAM_Z);

  /* ── Env map (chrome reflection) ──────────────────────────── */
  const pmrem  = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  /* ── Lighting ──────────────────────────────────────────────── */
  scene.add(new THREE.AmbientLight(0xffffff, 0.2));

  const key = new THREE.DirectionalLight(0xffffff, 3.0);
  key.position.set(4, 7, 5);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x2244ff, 1.0);
  fill.position.set(-6, -3, 4);
  scene.add(fill);

  const rim = new THREE.PointLight(0x88aaff, 18, 20);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  /* ── Build 3D text ─────────────────────────────────────────── */
  const masterGroup = new THREE.Group();
  scene.add(masterGroup);

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.0 });

  new FontLoader().load(
    'https://unpkg.com/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json',
    (font) => {
      const matFront = new THREE.MeshStandardMaterial({
        color: CHROME_COLOR, metalness: 1.0, roughness: 0.06, envMapIntensity: 2.5,
      });
      const matSide = new THREE.MeshStandardMaterial({
        color: 0x0a0a0f, metalness: 0.95, roughness: 0.20, envMapIntensity: 1.4,
      });

      const charGroups = [];
      let totalW = 0;
      const spacing = 0.09;

      'NABIL'.split('').forEach((ch) => {
        const geo = new TextGeometry(ch, {
          font, size: 1.0, height: 0.28,
          curveSegments: 12,
          bevelEnabled: true, bevelThickness: 0.038,
          bevelSize: 0.022, bevelSegments: 5,
        });
        geo.computeBoundingBox();
        const w = geo.boundingBox.max.x - geo.boundingBox.min.x;
        geo.center();

        const mesh  = new THREE.Mesh(geo, [matFront, matSide]);
        const pivot = new THREE.Group();
        pivot.add(mesh);
        pivot.position.x = totalW + w / 2;
        totalW += w + spacing;
        masterGroup.add(pivot);
        charGroups.push(pivot);
      });

      masterGroup.position.x = -totalW / 2 + spacing / 2;

      /* ── GSAP Timeline ───────────────────────────────────────── */
      // Phase 1: Hero slam entry
      tl.from(charGroups.map(g => g.position), {
        y: 4, z: -2, duration: 0.72, ease: 'power4.out', stagger: 0.07,
      }, 0)
      .from(charGroups.map(g => g.rotation), {
        x: -Math.PI, duration: 0.88, ease: 'expo.out', stagger: 0.07,
      }, 0)
      .from(charGroups.map(g => g.scale), {
        x: 0.3, y: 0.3, z: 0.3, duration: 0.75,
        ease: 'elastic.out(1.0,0.5)', stagger: 0.055,
      }, 0)
      // Phase 2: Push-in
      .to(camera.position, { z: CAM_Z - 0.9, duration: 1.0, ease: 'power2.inOut' }, 0.4)
      // Phase 3: Rim pulse
      .to(rim, { intensity: 38, duration: 0.3, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.1)
      // Phase 4: Turntable
      .to(masterGroup.rotation, { y: Math.PI * 2, duration: 1.05, ease: 'expo.inOut' }, 1.9)
      .to(camera.position, { z: CAM_Z, duration: 1.05, ease: 'power2.inOut' }, 2.0)
      // Phase 5: Exit fall
      .to(charGroups.map(g => g.position), {
        y: -5, duration: 0.42, ease: 'power4.in', stagger: 0.035,
      }, 3.1)
      // Reset (hidden during fall)
      .set(camera.position,      { z: CAM_Z }, 3.65)
      .set(masterGroup.rotation, { y: 0 },     3.65);
    }
  );

  /* ── Idle float + render loop ────────────────────────────── */
  let t = 0;
  (function loop() {
    requestAnimationFrame(loop);
    t += 0.007;
    masterGroup.position.y = Math.sin(t * 0.65) * 0.03;
    renderer.render(scene, camera);
  })();
}

/* ── Mount ──────────────────────────────────────────────────── */
const container = document.getElementById(CONTAINER_ID);
if (container) {
  initLogo(container);
} else {
  console.warn('[logo-nabil] #nabil-logo tidak ditemukan di DOM.');
}
