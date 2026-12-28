import * as THREE from "./assets/three.module.min.js";
import { buildCampusModel, createMaterials } from "./campus-buildings.js";
import { modelProfiles } from "./model-profiles.js";

const TAU = Math.PI * 2;
const AUTO_ROTATE_SPEED = 0.32; // radians per second
const WHEEL_TURN_PX = 1400; // wheel travel for one full turn
const WHEEL_EASE = 14;
const GLIDE_DECAY = 3.2; // how quickly the spin left by a drag fades, per second
const ELEVATION = { min: 0.06, max: 1.25, rest: 0.34 };
const SUN_OFFSET = new THREE.Vector3(-38, 62, 58);
const LIT_SHARE = 0.55; // share of panes that take the scenario colour

// What each step of the story shows: storeys apart, and how strongly panes carry the energy layer.
const STEPS = [
  { spread: 0, tint: 0 },
  { spread: 1, tint: 1, baseline: true },
  { spread: 0, tint: 1 },
  { spread: 0, tint: 1 },
  { spread: 0, tint: 0 }
];

const TINT = {
  baseline: new THREE.Color(0xffc247),
  saved: new THREE.Color(0x2fe0a0),
  heat: new THREE.Color(0xf4602a),
  reuse: new THREE.Color(0x7fd8f0)
};
const CRATE_COLORS = [0x34d399, 0x22b8d6, 0xf59e0b]; // kept, reused elsewhere, recycled

/** Stable 0..1 value per pane, so the same windows light up every time. */
const paneNoise = (i, salt) => {
  const n = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

function createEnvironment(renderer) {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const add = (color, side, [x, y, z], [w, h, d]) => {
    const mesh = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color, side }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    room.add(mesh);
  };
  add(new THREE.Color(0.55, 0.62, 0.62), THREE.BackSide, [0, 5, 0], [30, 20, 30]);
  add(new THREE.Color(7, 7, 6.6), THREE.FrontSide, [0, 14.5, 0], [12, 0.3, 12]);
  add(new THREE.Color(4, 4.4, 4.6), THREE.FrontSide, [-14, 7, 4], [0.3, 7, 10]);
  add(new THREE.Color(3, 3.2, 3.4), THREE.FrontSide, [8, 6, 14], [9, 6, 0.3]);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.04);
  generator.dispose();
  box.dispose();
  room.children.forEach((mesh) => mesh.material.dispose());
  return texture;
}

/**
 * Orbit stage for the campus buildings.
 * options.motion: reduced-motion media query. options.onAngle(degrees) follows every rotation.
 * options.onDrag() fires when the visitor starts to drag the model.
 * options.onAutoRotate(on) and options.onSpread(on) mirror state the stage changes by itself.
 */
export function createModel(stage, options = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch {
    return null; // the poster image stays visible
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // only the storeys move, so shadows are redrawn on demand

  const scene = new THREE.Scene();
  scene.environment = createEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);

  scene.add(new THREE.HemisphereLight(0xe6f6f0, 0x8a9a8a, 0.8));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 28, bottom: -26, near: 1, far: 200 });
  const fill = new THREE.DirectionalLight(0xdbf2ea, 0.7);
  fill.position.set(60, 25, 5);
  scene.add(sun, sun.target, fill);

  const materials = createMaterials();
  const plateMaterial = new THREE.MeshBasicMaterial({ color: 0x4be3ae, transparent: true });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const crateMaterials = CRATE_COLORS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
  const crates = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const crate = new THREE.Mesh(unitBox, crateMaterials[0]);
    crate.castShadow = crate.receiveShadow = true;
    crate.scale.setScalar(0.62);
    crates.add(crate);
  }
  scene.add(crates);

  const models = new Map();
  let active = null;
  const view = { angle: 0.62, elevation: ELEVATION.rest, spread: 0, tint: 0, shift: 0.5, heat: 0 };
  let step = 0;
  let cues = { mode: "lighting", count: 0 };
  let autoRotate = false;
  let drag = null;
  let glide = 0; // radians per second, left over from the last drag
  let wheelArmed = false; // the visitor moved the mouse onto the model, rather than the page scrolling it under the pointer
  let wheelTurned = 0; // radians turned by the wheel in the current direction
  let wheelLeft = 0; // radians still to ease through
  let width = 0;
  let height = 0;
  let distance = 60;
  const focus = new THREE.Vector3();
  let frame = 0;
  let lastTick = 0;
  let visible = true;
  let lost = false;
  let disposed = false;
  let tintKey = "";
  let angleTween = null;
  let stateTween = null;

  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  stage.append(canvas);

  function queue() {
    if (!frame && !lost && !disposed && visible) frame = requestAnimationFrame(paint);
  }

  function load(id) {
    const profile = modelProfiles[id];
    const { site, levels, panes } = buildCampusModel(id, profile.cuts, materials, queue);
    const group = new THREE.Group();
    group.add(site, ...levels);
    const plates = [];
    levels.slice(1).forEach((level, i) => {
      for (const [x0, x1, z0, z1] of profile.plates) {
        const plate = new THREE.Mesh(unitBox, plateMaterial);
        plate.position.set((x0 + x1) / 2, profile.cuts[i] - 0.05, (z0 + z1) / 2);
        plate.scale.set(x1 - x0 + 0.3, 0.1, z1 - z0 + 0.3);
        level.add(plate);
        plates.push(plate);
      }
    });
    scene.add(group);
    return { profile, group, levels, panes, plates };
  }

  /**
   * Distance and target height that keep the whole model in frame from every side, so orbiting never zooms.
   * Tries a range of target heights and keeps the one that lets the camera come closest.
   */
  function fitCamera() {
    if (!active || !width || !height) return;
    const { site, footprint, top, gap } = active.profile;
    const roof = top + view.spread * gap * (active.levels.length - 1);
    const corners = ([x0, x1, z0, z1], y) => [[x0, y, z0], [x1, y, z0], [x0, y, z1], [x1, y, z1]];
    const points = [...corners(site, -1.1), ...corners(footprint, roof)];
    const centerX = (site[0] + site[1]) / 2;
    const centerZ = (site[2] + site[3]) / 2;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.95;
    const tanH = tanV * camera.aspect;
    const sin = Math.sin(view.elevation);
    const cos = Math.cos(view.elevation);
    let best = Infinity;
    for (let t = 0; t <= 16; t++) {
      const y = (roof * t) / 16;
      let needed = 0;
      for (let i = 0; i < 24; i++) {
        const turn = (i / 24) * TAU;
        for (const [px, py, pz] of points) {
          const x = px - centerX;
          const z = pz - centerZ;
          const across = x * Math.cos(turn) - z * Math.sin(turn);
          const toward = x * Math.sin(turn) + z * Math.cos(turn);
          const depth = toward * cos + (py - y) * sin;
          const up = (py - y) * cos - toward * sin;
          needed = Math.max(needed, Math.abs(across) / tanH + depth, Math.abs(up) / tanV + depth);
        }
      }
      if (needed < best) {
        best = needed;
        focus.set(centerX, y, centerZ);
      }
    }
    distance = best;
  }

  function paintPanes() {
    const lighting = cues.mode === "lighting";
    const saved = STEPS[step].baseline ? 0 : lighting ? Math.max(view.shift, Math.min(1, (cues.count || 0) / 300)) : view.shift;
    const key = [active.profile.name, view.tint.toFixed(2), saved.toFixed(2), view.heat.toFixed(2), cues.mode, step].join();
    if (key === tintKey) return;
    tintKey = key;
    const base = new THREE.Color();
    const target = new THREE.Color();
    active.panes.forEach(({ mesh, base: colors }, salt) => {
      for (let i = 0; i < mesh.count; i++) {
        base.fromArray(colors, i * 3);
        if (view.tint && paneNoise(i, salt) < LIT_SHARE) {
          target.copy(TINT.baseline);
          if (!STEPS[step].baseline) {
            if (cues.mode === "heat") target.lerp(TINT.heat, 0.3 + view.heat * 0.7);
            else if (paneNoise(i, salt + 31) < saved) target.copy(lighting ? TINT.saved : TINT.reuse);
          }
          base.lerp(target, view.tint * 0.86);
        }
        mesh.setColorAt(i, base);
      }
      mesh.instanceColor.needsUpdate = true;
    });
  }

  function layOutCrates() {
    crates.visible = cues.mode === "reuse" && (step === 2 || step === 3);
    if (!crates.visible) return;
    const [x, z] = active.profile.crates;
    const stacked = [0, 0, 0];
    crates.children.forEach((crate, i) => {
      const percent = i * 10 + 5;
      const pile = percent <= (cues.keep || 0) ? 0 : percent <= (cues.keep || 0) + (cues.elsewhere || 0) ? 1 : 2;
      const n = stacked[pile]++;
      crate.material = crateMaterials[pile];
      crate.position.set(x + pile * 2.1 + (n % 2) * 0.68, 0.36 + Math.floor(n / 4) * 0.64, z + (Math.floor(n / 2) % 2) * 0.68);
    });
  }

  function applyState() {
    if (!active) return;
    active.levels.forEach((level, i) => { level.position.y = i * view.spread * active.profile.gap; });
    active.plates.forEach((plate) => { plate.visible = view.spread > 0.01; });
    plateMaterial.opacity = Math.min(1, view.spread * 1.2);
    paintPanes();
    layOutCrates();
    fitCamera();
    renderer.shadowMap.needsUpdate = true;
    queue();
  }

  function paint(now) {
    frame = 0;
    if (disposed || lost || !active || !width || !height) return;
    const seconds = Math.min(0.05, Math.max(0, now - lastTick) / 1000);
    if (wheelLeft) {
      const part = Math.abs(wheelLeft) < 0.002 ? wheelLeft : wheelLeft * (1 - Math.exp(-WHEEL_EASE * seconds));
      view.angle += part;
      wheelLeft -= part;
      reportAngle();
    }
    if ((autoRotate || glide) && !drag) {
      view.angle += seconds * (autoRotate ? AUTO_ROTATE_SPEED : glide);
      glide *= Math.exp(-GLIDE_DECAY * seconds);
      if (Math.abs(glide) < 0.03) glide = 0;
      reportAngle();
    }
    lastTick = now;
    camera.position.set(
      focus.x + Math.sin(view.angle) * Math.cos(view.elevation) * distance,
      focus.y + Math.sin(view.elevation) * distance,
      focus.z + Math.cos(view.angle) * Math.cos(view.elevation) * distance
    );
    camera.lookAt(focus);
    renderer.render(scene, camera);
    stage.dataset.ready = "true";
    if (autoRotate || glide || wheelLeft) queue();
  }

  /** The side each campus shows first, which the dial calls 0°. */
  const home = () => THREE.MathUtils.degToRad(active?.profile.home ?? 0);

  function reportAngle() {
    const turned = view.angle - home();
    options.onAngle?.((((turned % TAU) + TAU) % TAU) * (180 / Math.PI));
  }

  function resetView() {
    glide = 0;
    wheelLeft = 0;
    angleTween?.kill();
    view.angle = home();
    view.elevation = ELEVATION.rest;
    reportAngle();
  }

  function setAutoRotate(on) {
    glide = 0;
    if (autoRotate === on) return;
    autoRotate = on;
    angleTween?.kill();
    lastTick = performance.now();
    options.onAutoRotate?.(on);
    queue();
  }

  function animate(values, duration, onUpdate) {
    if (options.motion?.matches || !globalThis.gsap) {
      Object.assign(view, values);
      onUpdate();
      return null;
    }
    return globalThis.gsap.to(view, { ...values, duration, ease: "power3.inOut", onUpdate });
  }

  function animateState(values) {
    stateTween?.kill();
    stateTween = animate(values, 0.7, applyState);
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (disposed || !width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    fitCamera();
    queue();
  }

  // Drag sideways to orbit and up/down to tilt. Vertical swipes on touch keep scrolling the page.
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    setAutoRotate(false);
    angleTween?.kill();
    wheelLeft = 0;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, angle: view.angle, elevation: view.elevation, moves: [] };
    options.onDrag?.();
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    view.angle = drag.angle - ((event.clientX - drag.x) / width) * TAU; // a full-width drag is one full turn
    drag.moves = [...drag.moves.filter((move) => event.timeStamp - move.time < 100), { time: event.timeStamp, angle: view.angle }];
    if (event.pointerType !== "touch") {
      view.elevation = THREE.MathUtils.clamp(drag.elevation + (event.clientY - drag.y) * 0.005, ELEVATION.min, ELEVATION.max);
      fitCamera();
    }
    reportAngle();
    queue();
  });
  // Letting go mid-swing keeps the building turning for a moment, like a turntable.
  canvas.addEventListener("pointerup", (event) => {
    if (drag?.id !== event.pointerId) return;
    const [first] = drag.moves;
    const swing = event.timeStamp - (first?.time ?? 0);
    const paused = event.timeStamp - (drag.moves.at(-1)?.time ?? 0) > 60;
    if (!paused && swing > 0) glide = THREE.MathUtils.clamp(((view.angle - first.angle) / swing) * 1000, -4, 4);
    drag = null;
    lastTick = performance.now();
    queue();
  });
  canvas.addEventListener("pointercancel", () => { drag = null; });
  canvas.addEventListener("dblclick", () => {
    setAutoRotate(false);
    resetView();
    fitCamera();
    queue();
  });

  // The wheel turns the building once the mouse has moved onto it. After one full turn in a direction the
  // wheel scrolls the page again, so the model never traps the visitor.
  stage.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" && (event.movementX || event.movementY)) wheelArmed = true;
  });
  stage.addEventListener("pointerleave", () => {
    wheelArmed = false;
    wheelTurned = 0;
  });
  stage.addEventListener("wheel", (event) => {
    if (!wheelArmed || event.ctrlKey || drag) return; // ctrl + wheel is the browser's zoom
    const pixels = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * (event.deltaMode === 1 ? 33 : 1);
    if (!pixels) return;
    const turn = (pixels / WHEEL_TURN_PX) * TAU;
    if (turn * wheelTurned < 0) wheelTurned = 0;
    if (Math.abs(wheelTurned) >= TAU) return;
    event.preventDefault();
    wheelTurned += turn;
    setAutoRotate(false);
    angleTween?.kill();
    if (options.motion?.matches) {
      view.angle += turn;
      reportAngle();
    } else {
      if (!wheelLeft) lastTick = performance.now();
      wheelLeft += turn;
    }
    queue();
  }, { passive: false });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.hidden = true;
    stage.removeAttribute("data-ready");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    canvas.hidden = false;
    scene.environment = createEnvironment(renderer);
    renderer.shadowMap.needsUpdate = true;
    resize();
  });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastTick = performance.now();
    queue();
  }, { rootMargin: "120px" });
  visibilityObserver.observe(stage);

  resize();
  reportAngle();

  return {
    setCampus(id) {
      if (disposed || !modelProfiles[id]) return;
      if (!models.has(id)) models.set(id, load(id));
      if (active !== models.get(id)) {
        if (active) active.group.visible = false;
        active = models.get(id);
        active.group.visible = true;
        resetView();
      }
      const [x0, x1, z0, z1] = active.profile.site;
      sun.target.position.set((x0 + x1) / 2, active.profile.top / 2, (z0 + z1) / 2);
      sun.position.copy(sun.target.position).add(SUN_OFFSET);
      applyState();
    },
    /** Scenario inputs from the Energy Shift lab. */
    update(next) {
      if (disposed || !next) return;
      cues = next;
      if (typeof next.shift === "number") view.shift = next.shift;
      view.heat = next.mode === "heat" ? THREE.MathUtils.clamp((next.delta || 0) / 6, 0, 1) : 0;
      applyState();
    },
    setShift(ratio) {
      if (disposed) return;
      view.shift = THREE.MathUtils.clamp(ratio, 0, 1);
      applyState();
    },
    setStep(index) {
      if (disposed || !STEPS[index]) return;
      step = index;
      const { spread, tint } = STEPS[index];
      options.onSpread?.(spread > 0);
      animateState({ spread, tint });
    },
    setSpread(on) {
      options.onSpread?.(on);
      animateState({ spread: on ? 1 : 0, tint: STEPS[step].tint });
    },
    setWireframe(on) {
      // Flat-shaded foliage has no usable normals as lines and would turn black, so it stays solid.
      Object.values(materials).forEach((material) => { material.wireframe = on && !material.flatShading; });
      queue();
    },
    /** degrees: 0 is the side the campus shows first, 90 a quarter turn to its right. */
    setAngle(degrees, smooth = false) {
      wheelLeft = 0;
      setAutoRotate(false);
      angleTween?.kill();
      let target = home() + THREE.MathUtils.degToRad(degrees);
      if (smooth) target = view.angle + Math.atan2(Math.sin(target - view.angle), Math.cos(target - view.angle));
      const follow = () => { reportAngle(); queue(); };
      if (smooth) angleTween = animate({ angle: target }, 0.8, follow);
      else { view.angle = target; follow(); }
    },
    setAutoRotate,
    dispose() {
      if (disposed) return;
      disposed = true;
      angleTween?.kill();
      stateTween?.kill();
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      scene.traverse((object) => {
        object.geometry?.dispose();
        if (object.isInstancedMesh) object.dispose();
        for (const material of [object.material].flat()) {
          material?.map?.dispose();
          material?.dispose();
        }
      });
      scene.environment.dispose();
      renderer.dispose();
      canvas.remove();
    }
  };
}
