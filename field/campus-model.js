import * as THREE from "./assets/three.module.min.js";
import { modelProfiles } from "./model-profiles.js";

/* ==========================================================================
   THE LIVING CAMPUS — Three.js + Custom GLSL Energy-Flow & Contact Shadow 3D
   Phase 3 WOW Choreography: ARCHITECTURE -> ENERGY -> INTERVENTION -> IMPACT
   ========================================================================== */

const CONTACT_SHADOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CONTACT_SHADOW_FRAG = /* glsl */ `
  uniform float uSpread;
  uniform float uOpacity;
  uniform vec2 uHalfSize;
  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(12.0, 8.0);
    float blur = 0.48 + uSpread * 1.25;
    float d = sdRoundBox(p, uHalfSize, 0.35);
    float alpha = (1.0 - smoothstep(-0.25, blur, d)) * uOpacity * (1.0 - uSpread * 0.4);
    gl_FragColor = vec4(0.02, 0.04, 0.07, clamp(alpha, 0.0, 0.74));
  }
`;

const ENERGY_FLOW_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ENERGY_FLOW_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uShift;
  uniform float uHeat;
  uniform float uBoost;
  uniform float uOpacity;
  uniform vec3 uColorBase;
  uniform vec3 uColorSaved;
  uniform vec3 uColorHeat;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float coord = vWorldPos.y * 1.55 + (vWorldPos.x + vWorldPos.z) * 0.44;
    float travel = fract(coord - uTime * uFlowSpeed);
    float pulse = smoothstep(0.04, 0.36, travel) * (1.0 - smoothstep(0.42, 0.92, travel));
    float harmonic = 0.5 + 0.5 * sin(coord * 6.2831 - uTime * uFlowSpeed * 4.0);
    float core = 0.34 + (0.66 + uBoost * 0.45) * pulse + uBoost * 0.18 * harmonic;

    vec3 activeCol = mix(uColorBase, uColorSaved, clamp(uShift, 0.0, 1.0));
    activeCol = mix(activeCol, uColorHeat, clamp(uHeat, 0.0, 1.0));

    float edgeGlow = 1.0 - abs(vUv.y - 0.5) * 1.45;
    float alpha = clamp(core * edgeGlow * uOpacity, 0.0, 0.98);
    gl_FragColor = vec4(activeCol * (0.95 + (0.6 + uBoost * 0.5) * pulse), alpha);
  }
`;

export function createModel(stage, controls = {}) {
  const trackedGeometries = new Set();
  const trackedMaterials = new Set();
  const trackGeo = (g) => { trackedGeometries.add(g); return g; };
  const trackMat = (m) => { trackedMaterials.add(m); return m; };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
  } catch {
    stage.removeAttribute("data-ready");
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  let maxDpr = Math.min(window.devicePixelRatio || 1, 1.25);
  renderer.setPixelRatio(maxDpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7.2, 7.2, 4.2, -4.2, 0.1, 110);

  const hemi = new THREE.HemisphereLight(0xd9f2ff, 0x0d1a26, 1.88);
  const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.55);
  keyLight.position.set(5.4, 11.2, 7.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(512, 512);
  keyLight.shadow.camera.left = keyLight.shadow.camera.bottom = -11;
  keyLight.shadow.camera.right = keyLight.shadow.camera.top = 11;
  keyLight.shadow.bias = -0.0004;

  const cyanRim = new THREE.DirectionalLight(0x22d3ee, 1.38);
  cyanRim.position.set(-8.5, 4.2, -6.2);

  const emeraldFill = new THREE.DirectionalLight(0x34d399, 0.76);
  emeraldFill.position.set(-3.2, 2.0, 7.5);
  scene.add(hemi, keyLight, cyanRim, emeraldFill);

  const stdMat = (color, extra = {}) =>
    trackMat(new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.08, ...extra }));

  const plinthMat = stdMat(0x111a26, { roughness: 0.86, metalness: 0.15 });
  const plinthTrimMat = stdMat(0x1f3044, { roughness: 0.65, metalness: 0.22 });
  const plazaMat = stdMat(0x1c2a3a, { roughness: 0.78 });
  const walkwayMat = stdMat(0x293b50, { roughness: 0.7 });
  const contextMassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162231,
      roughness: 0.9,
      transparent: true,
      opacity: 0.68
    })
  );
  const bollardPoleMat = stdMat(0x3b5068, { metalness: 0.35 });
  const bollardLampMat = stdMat(0x67e8f9, {
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 0.85,
    roughness: 0.3
  });
  const trunkMat = stdMat(0x4a3f37, { roughness: 0.9 });
  const canopyMat = stdMat(0x255e49, { roughness: 0.76 });

  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const cylGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.068, 1, 7));
  const icoGeo = trackGeo(new THREE.IcosahedronGeometry(1, 1));
  const planeGeo = trackGeo(new THREE.PlaneGeometry(12, 8));
  const ringGeo = trackGeo(new THREE.RingGeometry(0.55, 0.62, 48));
  const clockGeo = trackGeo(new THREE.CircleGeometry(0.22, 24));

  const energyFlowMat = trackMat(
    new THREE.ShaderMaterial({
      vertexShader: ENERGY_FLOW_VERT,
      fragmentShader: ENERGY_FLOW_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uFlowSpeed: { value: 0.85 },
        uShift: { value: 0.5 },
        uHeat: { value: 0.0 },
        uBoost: { value: 0.0 },
        uOpacity: { value: 0.44 },
        uColorBase: { value: new THREE.Color(0x22d3ee) },
        uColorSaved: { value: new THREE.Color(0x34d399) },
        uColorHeat: { value: new THREE.Color(0xf59e0b) }
      }
    })
  );

  const contactShadowMat = trackMat(
    new THREE.ShaderMaterial({
      vertexShader: CONTACT_SHADOW_VERT,
      fragmentShader: CONTACT_SHADOW_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uSpread: { value: 0 },
        uOpacity: { value: 0.62 },
        uHalfSize: { value: new THREE.Vector2(3.8, 1.95) }
      }
    })
  );

  const wireMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16
    })
  );

  const contextWireMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x2a4058,
      transparent: true,
      opacity: 0.35
    })
  );

  const ground = new THREE.Group();
  scene.add(ground);

  function addBlock(parent, material, x, y, z, w, h, d, castShadow = true) {
    const mesh = new THREE.Mesh(boxGeo, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    parent.add(mesh);
    return mesh;
  }

  addBlock(ground, plinthMat, 0, -0.24, 0, 14.4, 0.44, 9.4, false);
  addBlock(ground, plinthTrimMat, 0, -0.01, 0, 14.46, 0.035, 9.46, false);
  addBlock(ground, plazaMat, 0, 0.025, 0.25, 11.2, 0.05, 5.6, false);
  addBlock(ground, walkwayMat, 0, 0.055, 2.95, 7.6, 0.04, 0.72, false);
  addBlock(ground, walkwayMat, 0, 0.058, 1.95, 2.2, 0.04, 1.35, false);
  for (let i = 0; i < 4; i++) {
    addBlock(ground, plinthTrimMat, 4.75, 0.055, 1.15 + i * 0.36, 1.25, 0.05, 0.2, false);
  }

  const contactShadow = new THREE.Mesh(planeGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.062, 0.05);
  ground.add(contactShadow);

  const grid = new THREE.GridHelper(20, 40, 0x26425c, 0x182a3c);
  grid.position.y = -0.46;
  grid.material.transparent = true;
  grid.material.opacity = 0.34;
  trackedMaterials.add(grid.material);
  trackedGeometries.add(grid.geometry);
  scene.add(grid);

  const neighborSpecs = [
    [-5.7, 0.55, -2.6, 1.9, 1.1, 2.4],
    [5.8, 0.7, -2.4, 2.0, 1.4, 2.5],
    [-5.6, 0.42, 2.5, 1.6, 0.84, 1.7],
    [0.2, 0.48, -3.55, 4.4, 0.96, 1.15]
  ];
  const neighborIMesh = new THREE.InstancedMesh(boxGeo, contextMassMat, neighborSpecs.length);
  const tmpMat4 = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  neighborSpecs.forEach(([x, y, z, w, h, d], idx) => {
    tmpPos.set(x, y, z);
    tmpScale.set(w, h, d);
    tmpMat4.compose(tmpPos, tmpQuat, tmpScale);
    neighborIMesh.setMatrixAt(idx, tmpMat4);
    const edgeGeo = trackGeo(new THREE.EdgesGeometry(trackGeo(new THREE.BoxGeometry(w, h, d))));
    const lines = new THREE.LineSegments(edgeGeo, contextWireMat);
    lines.position.set(x, y, z);
    ground.add(lines);
  });
  neighborIMesh.instanceMatrix.needsUpdate = true;
  ground.add(neighborIMesh);

  const treeCoords = [
    [-4.55, 2.05, 1.15], [-5.05, 0.85, 0.95], [-4.65, -0.95, 1.25],
    [4.65, -0.92, 1.18], [5.15, 0.95, 1.05], [4.92, 2.38, 1.28],
    [-3.15, 3.35, 0.88], [3.15, 3.35, 0.94], [-2.55, -2.55, 1.04], [2.75, -2.55, 1.1]
  ];
  const trunkIMesh = new THREE.InstancedMesh(cylGeo, trunkMat, treeCoords.length);
  const canopyIMesh = new THREE.InstancedMesh(icoGeo, canopyMat, treeCoords.length * 2);
  trunkIMesh.castShadow = true;
  canopyIMesh.castShadow = true;
  canopyIMesh.receiveShadow = true;

  treeCoords.forEach(([x, z, s], i) => {
    tmpPos.set(x, 0.44 * s, z);
    tmpScale.set(s, 0.88 * s, s);
    tmpMat4.compose(tmpPos, tmpQuat, tmpScale);
    trunkIMesh.setMatrixAt(i, tmpMat4);

    for (let layer = 0; layer < 2; layer++) {
      const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.7 + layer);
      tmpPos.set(x + (layer - 0.5) * 0.12 * s, (0.78 + layer * 0.22) * s, z);
      tmpScale.set((0.36 - layer * 0.06) * s, (0.44 - layer * 0.07) * s, (0.36 - layer * 0.06) * s);
      tmpMat4.compose(tmpPos, rot, tmpScale);
      canopyIMesh.setMatrixAt(i * 2 + layer, tmpMat4);
    }
  });
  trunkIMesh.instanceMatrix.needsUpdate = true;
  canopyIMesh.instanceMatrix.needsUpdate = true;
  ground.add(trunkIMesh, canopyIMesh);

  const bollardCoords = [[-2.8, 2.55], [-1.4, 2.55], [1.4, 2.55], [2.8, 2.55]];
  const bollardPoles = new THREE.InstancedMesh(boxGeo, bollardPoleMat, bollardCoords.length);
  const bollardHeads = new THREE.InstancedMesh(boxGeo, bollardLampMat, bollardCoords.length);
  bollardCoords.forEach(([x, z], i) => {
    tmpMat4.compose(new THREE.Vector3(x, 0.16, z), tmpQuat, new THREE.Vector3(0.05, 0.22, 0.05));
    bollardPoles.setMatrixAt(i, tmpMat4);
    tmpMat4.compose(new THREE.Vector3(x, 0.29, z), tmpQuat, new THREE.Vector3(0.08, 0.05, 0.08));
    bollardHeads.setMatrixAt(i, tmpMat4);
  });
  bollardPoles.instanceMatrix.needsUpdate = true;
  bollardHeads.instanceMatrix.needsUpdate = true;
  ground.add(bollardPoles, bollardHeads);

  const crates = new THREE.Group();
  ground.add(crates);
  const crateMats = [
    stdMat(0x34d399, { emissive: new THREE.Color(0x059669), emissiveIntensity: 0.25 }),
    stdMat(0x22d3ee, { emissive: new THREE.Color(0x0891b2), emissiveIntensity: 0.25 }),
    stdMat(0xf59e0b, { emissive: new THREE.Color(0xb45309), emissiveIntensity: 0.2 })
  ];
  const parcels = [];
  for (let n = 0; n < 10; n++) {
    const parcel = addBlock(
      crates,
      crateMats[0],
      -0.8 + (n % 5) * 0.34,
      0.17,
      2.2 + Math.floor(n / 5) * 0.34,
      0.22,
      0.22,
      0.22
    );
    parcels.push(parcel);
  }

  const glassBaseline = new THREE.Color(0xfcd34d);
  const glassSaved = new THREE.Color(0x34d399);
  const glassCyan = new THREE.Color(0x38bdf8);
  const glassHeat = new THREE.Color(0xf97316);
  const roofHeat = new THREE.Color(0xea580c);

  const models = new Map();
  let activeModel = null;

  function buildCampus(id, profile) {
    const building = new THREE.Group();
    const floors = [];
    const windows = [];
    const risers = [];
    const heightStep = profile.floors > 4 ? 0.62 : 0.86;

    const wall = stdMat(profile.wall, { roughness: 0.68 });
    const trim = stdMat(profile.trim, { roughness: 0.52, metalness: 0.16 });
    const slabPlateMat = stdMat(0x162638, { roughness: 0.58, metalness: 0.22 });
    const roofNormal = new THREE.Color(profile.roof);
    const roofMat = stdMat(profile.roof, { roughness: 0.64 });
    const pvMat = stdMat(0x0e2a47, {
      roughness: 0.28,
      metalness: 0.52,
      emissive: new THREE.Color(0x082f49),
      emissiveIntensity: 0.22
    });
    const clockFace = stdMat(0xf8fafc, { emissive: new THREE.Color(0xe2e8f0), emissiveIntensity: 0.2 });

    function addPane(floor, x, z, width, height, idx, glass, isSide = false) {
      const mesh = addBlock(
        floor,
        glass,
        x,
        heightStep * 0.5,
        z,
        isSide ? 0.046 : width,
        height,
        isSide ? width : 0.046,
        false
      );
      mesh.receiveShadow = false;
      if (idx === 0) windows.push({ glass, floor: floors.length - 1, index: idx });
    }

    for (let level = 0; level < profile.floors; level++) {
      const floor = new THREE.Group();
      floors.push(floor);
      building.add(floor);

      for (const [x, z, w, d, levels = profile.floors] of profile.wings) {
        if (level >= levels) continue;
        const glazed = profile.accent === "glass";

        addBlock(floor, slabPlateMat, x, 0.03, z, w + 0.05, 0.06, d + 0.05, false);
        addBlock(floor, wall, x, heightStep * 0.47, z, w, heightStep * 0.84, d);
        addBlock(floor, trim, x, heightStep * 0.93, z, w + 0.13, heightStep * 0.11, d + 0.13);

        if (profile.accent !== "glass") {
          addBlock(floor, trim, x, heightStep * 0.78, z + d / 2 + 0.05, w + 0.08, 0.035, 0.11, false);
        }

        const wGeo = trackGeo(new THREE.EdgesGeometry(trackGeo(new THREE.BoxGeometry(w + 0.06, heightStep * 0.92, d + 0.06))));
        const wLines = new THREE.LineSegments(wGeo, wireMat);
        wLines.position.set(x, heightStep * 0.48, z);
        floor.add(wLines);

        // Front & back GLSL energy-flow perimeter conduits on each floor plate
        for (const sideZ of [-1, 1]) {
          const conduit = new THREE.Mesh(boxGeo, energyFlowMat);
          conduit.position.set(x, heightStep * 0.08, z + sideZ * (d / 2 + 0.055));
          conduit.scale.set(w * 0.95, 0.048, 0.036);
          floor.add(conduit);
        }

        if (level === levels - 1) {
          addBlock(floor, roofMat, x, heightStep + 0.02, z, w + 0.16, 0.085, d + 0.16);
          if (w > 2.3) {
            addBlock(floor, pvMat, x - w * 0.15, heightStep + 0.082, z - 0.12, w * 0.48, 0.038, d * 0.5, false);
          }
        }

        const bays = Math.max(2, Math.round(w / (glazed ? 0.44 : 0.78)));
        const row = Array.from({ length: 4 }, (_, index) => {
          const glass = stdMat(0xfcd34d, {
            roughness: 0.28,
            metalness: 0.22,
            emissive: new THREE.Color(0xfcd34d),
            emissiveIntensity: 0.26
          });
          windows.push({ glass, floor: level, index: index * 5 + level * 2 });
          return glass;
        });

        for (let i = 0; i < bays; i++) {
          const slot = w / bays;
          const xp = x - w / 2 + slot * (i + 0.5);
          const paneW = slot * (glazed ? 0.88 : 0.74);
          const paneH = heightStep * (glazed ? 0.75 : 0.5);
          addPane(floor, xp, z + d / 2 + 0.024, paneW, paneH, i + 1, row[i % 4]);
          addPane(floor, xp, z - d / 2 - 0.024, paneW, paneH, i + 1, row[(i + 1) % 4]);
        }
        for (const side of [-1, 1]) {
          addPane(floor, x + side * (w / 2 + 0.024), z, d * (glazed ? 0.82 : 0.68), heightStep * 0.5, 1, row[2], true);
        }
      }

      if (profile.accent === "entry") {
        const atriumGlass = stdMat(0x38bdf8, {
          roughness: 0.22,
          metalness: 0.35,
          emissive: new THREE.Color(0x0ea5e9),
          emissiveIntensity: 0.3
        });
        windows.push({ glass: atriumGlass, floor: level, index: level });
        addBlock(floor, trim, 0, heightStep * 0.5, 1.88, 1.82, heightStep * 0.94, 0.32);
        addBlock(floor, atriumGlass, 0, heightStep * 0.5, 2.06, 1.44, heightStep * 0.78, 0.05, false);
        if (level === 0) {
          addBlock(floor, trim, 0, heightStep * 0.84, 2.34, 2.55, 0.085, 0.86);
          addBlock(floor, trim, -1.05, heightStep * 0.42, 2.66, 0.09, heightStep * 0.84, 0.09);
          addBlock(floor, trim, 1.05, heightStep * 0.42, 2.66, 0.09, heightStep * 0.84, 0.09);
        }
      }

      if (profile.accent === "clock" && level === profile.floors - 1) {
        addBlock(floor, trim, 2.95, 0.42, 1.88, 1.1, 0.76, 0.2);
        const clock = new THREE.Mesh(clockGeo, clockFace);
        clock.position.set(2.95, 0.46, 1.99);
        floor.add(clock);
        addBlock(floor, plinthMat, 2.95, 0.52, 2.0, 0.026, 0.14, 0.016, false);
        addBlock(floor, plinthMat, 3.01, 0.46, 2.0, 0.12, 0.025, 0.016, false);
      }
    }

    profile.wings.forEach(([rx, rz]) => {
      const riser = new THREE.Mesh(boxGeo, energyFlowMat);
      riser.position.set(rx, 1.2, rz);
      riser.scale.set(0.14, profile.floors * heightStep, 0.14);
      building.add(riser);
      risers.push(riser);
    });

    const heatMarkers = [];
    const heatAnchor = new THREE.Group();
    building.add(heatAnchor);
    const [hx, hz] = profile.wings[0];
    for (let n = 0; n < 3; n++) {
      const hMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      const halo = new THREE.Mesh(ringGeo, hMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(hx, 0.12 + n * 0.22, hz);
      halo.scale.setScalar(1 + n * 0.42);
      heatAnchor.add(halo);
      heatMarkers.push(halo);
    }

    const footprintHalf =
      id === "vku"
        ? new THREE.Vector2(3.85, 1.95)
        : id === "jnu"
          ? new THREE.Vector2(3.65, 2.35)
          : new THREE.Vector2(3.95, 1.85);

    scene.add(building);
    return {
      building,
      floors,
      windows,
      risers,
      heightStep,
      roofMat,
      roofNormal,
      heatAnchor,
      heatMarkers,
      footprintHalf
    };
  }

  const view = {
    angle: 0.68,
    elev: 7.4,
    zoom: 1.0,
    spread: 0,
    heat: 0,
    light: 0.35,
    reuse: 0,
    wire: 0.18,
    flow: 0.44,
    shift: 0.5,
    boost: 0
  };

  let split = false;
  let wireForced = false;
  let reelActive = false;
  let manualOverride = false;
  let lastScrollProgress = -1;
  let mode = "lighting";
  let reusePlan = { keep: 60, elsewhere: 20 };
  let width = 0;
  let height = 0;
  let needsPaint = false;
  let lost = false;
  let disposed = false;
  let isInViewport = true;
  let drag = null;
  let layerAnimation = null;
  let spinAnimation = null;
  let spreadAnimation = null;
  let reelTimeline = null;
  let rafLoopId = null;
  let lastTick = performance.now();
  let slowFrames = 0;

  const gl = renderer.domElement;
  gl.setAttribute("aria-hidden", "true");
  stage.append(gl);

  function shouldAnimateContinuously() {
    if (disposed || lost || document.hidden || !isInViewport) return false;
    if (controls.motion?.matches) return false;
    return reelActive || view.flow > 0.22 || view.spread > 0.02 || view.heat > 0.05;
  }

  // Throttle rendering while the page is being scrolled so fast scrollbar drags stay responsive.
  let lastScrollAt = 0, lastRenderAt = 0;
  window.addEventListener("scroll", () => { lastScrollAt = performance.now(); }, { passive: true });

  function paint(now = performance.now()) {
    needsPaint = false;
    if (disposed || lost || !width || !height || !activeModel) return;
    if (now - lastScrollAt < 150 && now - lastRenderAt < 100) {
      rafLoopId = requestAnimationFrame(paint);
      return;
    }
    lastRenderAt = now;

    const dt = Math.min(0.1, (now - lastTick) / 1000);
    lastTick = now;

    if (dt > 0.026 && maxDpr > 1.05 && shouldAnimateContinuously()) {
      slowFrames++;
      if (slowFrames > 18) {
        maxDpr = 1.0;
        renderer.setPixelRatio(1.0);
        slowFrames = 0;
      }
    } else {
      slowFrames = Math.max(0, slowFrames - 1);
    }

    const {
      floors,
      windows,
      risers,
      heightStep,
      heatAnchor,
      heatMarkers,
      roofMat,
      roofNormal,
      footprintHalf
    } = activeModel;

    const totalStack = floors.length * heightStep + (floors.length - 1) * view.spread;
    floors.forEach((floor, i) => {
      floor.position.y = 0.09 + i * (heightStep + view.spread);
    });
    risers.forEach((riser) => {
      riser.position.y = 0.09 + totalStack * 0.5;
      riser.scale.y = Math.max(0.2, totalStack);
    });

    contactShadowMat.uniforms.uSpread.value = view.spread;
    contactShadowMat.uniforms.uHalfSize.value.copy(footprintHalf);

    const effShift = mode === "lighting" ? Math.max(view.shift, view.light) : view.shift;
    energyFlowMat.uniforms.uTime.value = controls.motion?.matches ? 1.2 : now * 0.001;
    energyFlowMat.uniforms.uShift.value = effShift;
    energyFlowMat.uniforms.uHeat.value = view.heat;
    energyFlowMat.uniforms.uBoost.value = view.boost;
    energyFlowMat.uniforms.uFlowSpeed.value =
      mode === "heat" ? 0.85 + view.heat * 1.45 : 1.18 - effShift * 0.45 + view.boost * 0.7;
    energyFlowMat.uniforms.uOpacity.value = Math.min(0.98, view.flow + view.spread * 0.92 + view.boost * 0.25);

    wireMat.opacity = wireForced ? 0.84 : Math.min(0.86, view.wire + view.spread * 1.15);

    heatAnchor.position.y = 0.16 + totalStack;
    roofMat.color.copy(roofNormal).lerp(roofHeat, view.heat * 0.78);

    windows.forEach(({ glass, floor, index }) => {
      if (mode === "heat") {
        glass.color.copy(glassBaseline).lerp(glassHeat, 0.35 + view.heat * 0.65);
        glass.emissive.copy(glass.color);
        glass.emissiveIntensity = 0.22 + view.heat * 0.58;
      } else if (mode === "lighting") {
        const threshold = effShift * 26;
        const upgraded = (index % 14) + floor * 2.4 < threshold;
        glass.color.copy(upgraded ? glassSaved : glassBaseline);
        glass.emissive.copy(upgraded ? glassSaved : glassBaseline);
        glass.emissiveIntensity = (upgraded ? 0.38 : 0.2 + (index % 3) * 0.06) + view.boost * 0.24;
      } else {
        glass.color.copy(glassCyan);
        glass.emissive.copy(glassCyan);
        glass.emissiveIntensity = 0.24 + view.boost * 0.18;
      }
    });

    heatMarkers.forEach((halo, i) => {
      halo.visible = view.heat > 0.02;
      halo.material.opacity = view.heat * (0.85 - i * 0.2);
      halo.scale.setScalar(0.85 + i * 0.35 + view.heat * 0.32);
    });

    crates.visible = view.reuse > 0.02;
    parcels.forEach((crate, i) => {
      const percent = i * 10 + 5;
      const target =
        percent <= reusePlan.keep ? 0 : percent <= reusePlan.keep + reusePlan.elsewhere ? 1 : 2;
      const destination = target * 1.12;
      crate.position.x = -2.05 + (i % 5) * 0.31 + destination * view.reuse;
      crate.position.z = 2.15 + Math.floor(i / 5) * 0.36 + (target === 1 ? 0.28 : 0);
      crate.material = crateMats[target];
      crate.scale.y = 0.12 + view.reuse * 0.14;
    });

    const radius = 14.2 / Math.max(0.72, view.zoom);
    camera.position.set(
      Math.sin(view.angle) * radius,
      view.elev / Math.max(0.8, view.zoom * 0.95),
      Math.cos(view.angle) * radius
    );
    camera.lookAt(0, 1.38 + view.spread * (floors.length - 1) * 0.44, 0);
    renderer.render(scene, camera);
    stage.dataset.ready = "true";
    stage.dataset.floorsSplit = String(split);
    stage.dataset.wireframe = String(wireForced || wireMat.opacity > 0.5);

    if (shouldAnimateContinuously()) {
      rafLoopId = requestAnimationFrame(paint);
    } else {
      rafLoopId = null;
    }
  }

  function queue() {
    if (needsPaint || lost || disposed) return;
    if (rafLoopId) return;
    needsPaint = true;
    rafLoopId = requestAnimationFrame(paint);
  }

  function resize() {
    if (disposed) return;
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    const ratio = width / height;
    const halfWidth = Math.max(6.4, ratio * 4.35) / Math.max(0.75, view.zoom);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfWidth / ratio;
    camera.bottom = -halfWidth / ratio;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    queue();
  }

  function easeTo(values, duration = 0.55) {
    if (controls.motion?.matches || !globalThis.gsap) {
      Object.assign(view, values);
      resize();
      queue();
      return null;
    }
    return gsap.to(view, {
      ...values,
      duration,
      ease: "power3.out",
      onUpdate: () => {
        if ("zoom" in values) resize();
        else queue();
      }
    });
  }

  controls.spin?.addEventListener("click", () => {
    stopReel();
    manualOverride = true;
    spinAnimation?.kill();
    spinAnimation = easeTo({ angle: view.angle + Math.PI / 4 }, 0.55);
  });

  controls.floors?.addEventListener("click", () => {
    stopReel();
    manualOverride = true;
    split = !split;
    controls.floors.setAttribute("aria-pressed", String(split));
    controls.floors.textContent = split ? "Join floors" : "Separate floors";
    spreadAnimation?.kill();
    spreadAnimation = easeTo({ spread: split ? 0.44 : 0, flow: split ? 0.92 : 0.44 }, 0.6);
  });

  controls.wire?.addEventListener("click", () => {
    manualOverride = true;
    wireForced = !wireForced;
    controls.wire.setAttribute("aria-pressed", String(wireForced));
    queue();
  });

  gl.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    stopReel();
    manualOverride = true;
    spinAnimation?.kill();
    drag = { x: event.clientX, angle: view.angle };
    gl.setPointerCapture(event.pointerId);
  });
  gl.addEventListener("pointermove", (event) => {
    if (!drag) return;
    view.angle = drag.angle + (event.clientX - drag.x) * 0.009;
    queue();
  });
  gl.addEventListener("pointerup", () => { drag = null; });
  gl.addEventListener("pointercancel", () => { drag = null; });

  stage.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      manualOverride = true;
      view.angle += event.key === "ArrowLeft" ? -0.24 : 0.24;
      queue();
    }
  });

  gl.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    if (rafLoopId) cancelAnimationFrame(rafLoopId);
    rafLoopId = null;
    stage.removeAttribute("data-ready");
    gl.hidden = true;
    if (controls.spin?.parentElement) controls.spin.parentElement.hidden = true;
  });

  gl.addEventListener("webglcontextrestored", () => {
    lost = false;
    gl.hidden = false;
    if (controls.spin?.parentElement) controls.spin.parentElement.hidden = false;
    resize();
  });

  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  let io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(
      (entries) => {
        isInViewport = entries.some((e) => e.isIntersecting);
        if (isInViewport) queue();
      },
      { rootMargin: "120px" }
    );
    io.observe(stage);
  }

  const onVis = () => {
    if (!document.hidden && isInViewport) {
      lastTick = performance.now();
      queue();
    }
  };
  document.addEventListener("visibilitychange", onVis);

  if (controls.spin?.parentElement) controls.spin.parentElement.hidden = false;
  resize();

  function setStoryProgress(progress) {
    if (reelActive) return;
    const p = Math.max(0, Math.min(1, progress));
    if (manualOverride) {
      if (lastScrollProgress >= 0 && Math.abs(p - lastScrollProgress) > 0.045) {
        manualOverride = false;
      } else {
        return;
      }
    }
    lastScrollProgress = p;

    let target;
    if (p < 0.25) {
      const t = p / 0.25;
      target = {
        angle: 0.62 + t * 0.22,
        elev: 6.4 + t * 1.1,
        zoom: 1.0 + t * 0.04,
        spread: 0,
        wire: 0.14 + t * 0.1,
        flow: 0.25 + t * 0.18,
        boost: 0
      };
      split = false;
    } else if (p < 0.5) {
      const t = (p - 0.25) / 0.25;
      target = {
        angle: 0.84 + t * 0.44,
        elev: 7.5 + t * 2.1,
        zoom: 1.04 + t * 0.07,
        spread: t * 0.46,
        wire: 0.24 + t * 0.62,
        flow: 0.43 + t * 0.54,
        boost: t * 0.35
      };
      split = t > 0.45;
    } else if (p < 0.75) {
      const t = (p - 0.5) / 0.25;
      target = {
        angle: 1.28 + t * 0.38,
        elev: 9.6 - t * 0.8,
        zoom: 1.11 + t * 0.05,
        spread: 0.46 - t * 0.14,
        wire: 0.86 - t * 0.22,
        flow: 0.97,
        boost: 0.35 + Math.sin(t * Math.PI) * 0.45
      };
      split = true;
    } else {
      const t = (p - 0.75) / 0.25;
      target = {
        angle: 1.66 + t * 0.36,
        elev: 8.8 - t * 1.7,
        zoom: 1.16 - t * 0.12,
        spread: 0.32 * (1 - t),
        wire: 0.64 * (1 - t) + 0.16,
        flow: 0.97 - t * 0.38,
        boost: 0.2 * (1 - t)
      };
      split = t < 0.55;
    }

    if (controls.floors) {
      controls.floors.setAttribute("aria-pressed", String(split));
      controls.floors.textContent = split ? "Join floors" : "Separate floors";
    }
    Object.assign(view, target);
    resize();
    queue();
  }

  // Phase 3 WOW Pass: 10-second choreographed reel (ARCHITECTURE -> ENERGY -> INTERVENTION -> IMPACT)
  function playReel(onStageBeat, onDone, onProgress) {
    stopReel();
    reelActive = true;
    manualOverride = false;

    if (controls.motion?.matches || !globalThis.gsap) {
      // Reduced-motion accessible discrete 4-beat stepper (no continuous camera spin)
      const discreteBeats = [
        ["architecture", 0.0, 0.25, { angle: 0.78, elev: 6.8, zoom: 1.03, spread: 0, wire: 0.18, flow: 0.35, shift: 0.1, boost: 0 }],
        ["energy", 0.35, 0.5, { angle: 1.15, elev: 8.8, zoom: 1.08, spread: 0.44, wire: 0.85, flow: 0.92, shift: 0.25, boost: 0.2 }],
        ["intervention", 0.72, 0.75, { angle: 1.15, elev: 8.8, zoom: 1.08, spread: 0.32, wire: 0.62, flow: 0.92, shift: 1.0, boost: 0.35 }],
        ["impact", 1.0, 1.0, { angle: 0.82, elev: 7.1, zoom: 1.04, spread: 0, wire: 0.2, flow: 0.58, shift: 1.0, boost: 0 }]
      ];
      let stepIdx = 0;
      const timers = [];
      const applyBeat = () => {
        if (!reelActive) return;
        const [bName, ratio, prog, vals] = discreteBeats[stepIdx];
        split = vals.spread > 0.1;
        if (controls.floors) {
          controls.floors.setAttribute("aria-pressed", String(split));
          controls.floors.textContent = split ? "Join floors" : "Separate floors";
        }
        Object.assign(view, vals);
        onStageBeat?.(bName, ratio);
        onProgress?.(prog, bName);
        resize();
        queue();
        stepIdx++;
        if (stepIdx < discreteBeats.length) {
          timers.push(setTimeout(applyBeat, 900));
        } else {
          timers.push(
            setTimeout(() => {
              reelActive = false;
              onDone?.();
            }, 600)
          );
        }
      };
      reelTimeline = { kill: () => timers.forEach(clearTimeout) };
      applyBeat();
      return reelTimeline;
    }

    let currentBeat = "architecture";
    onStageBeat?.("architecture", 0);
    onProgress?.(0, "architecture");

    const tl = gsap.timeline({
      onUpdate: () => {
        const p = tl.progress();
        onProgress?.(p, currentBeat);
        resize();
        queue();
      },
      onComplete: () => {
        reelActive = false;
        reelTimeline = null;
        split = false;
        if (controls.floors) {
          controls.floors.setAttribute("aria-pressed", "false");
          controls.floors.textContent = "Separate floors";
        }
        onProgress?.(1, "impact");
        onDone?.();
      }
    });

    // Beat 1 (0.0s -> 2.3s): ARCHITECTURE — Heroic low-angle architectural sweep
    tl.to(view, {
      angle: 0.92,
      elev: 6.3,
      zoom: 1.06,
      spread: 0,
      wire: 0.16,
      flow: 0.3,
      shift: 0.1,
      boost: 0.1,
      duration: 2.3,
      ease: "power2.inOut"
    })
      // Beat 2 (2.3s -> 5.1s): ENERGY — Dramatic vertical floor separation + CAD wireframe & GLSL conduits
      .call(() => {
        currentBeat = "energy";
        split = true;
        if (controls.floors) {
          controls.floors.setAttribute("aria-pressed", "true");
          controls.floors.textContent = "Join floors";
        }
        onStageBeat?.("energy", 0.35);
      })
      .to(view, {
        angle: 1.42,
        elev: 9.6,
        zoom: 1.12,
        spread: 0.48,
        wire: 0.88,
        flow: 0.98,
        shift: 0.22,
        boost: 0.55,
        duration: 2.8,
        ease: "power3.inOut"
      })
      // Beat 3 (5.1s -> 7.7s): INTERVENTION — Harmonic energy-flow surge converts 40W amber bays -> 24W emerald
      .call(() => {
        currentBeat = "intervention";
        onStageBeat?.("intervention", 0.72);
      })
      .to(view, {
        angle: 1.88,
        elev: 8.6,
        zoom: 1.15,
        spread: 0.34,
        wire: 0.64,
        flow: 0.98,
        shift: 1.0,
        boost: 0.85,
        duration: 2.6,
        ease: "power2.inOut"
      })
      // Beat 4 (7.7s -> 10.0s): IMPACT — Clean architectural re-assembly + resolved emerald glow
      .call(() => {
        currentBeat = "impact";
        split = false;
        if (controls.floors) {
          controls.floors.setAttribute("aria-pressed", "false");
          controls.floors.textContent = "Separate floors";
        }
        onStageBeat?.("impact", 1.0);
      })
      .to(view, {
        angle: 2.32,
        elev: 7.0,
        zoom: 1.04,
        spread: 0,
        wire: 0.2,
        flow: 0.58,
        shift: 1.0,
        boost: 0.0,
        duration: 2.3,
        ease: "power3.out"
      });

    reelTimeline = tl;
    queue();
    return tl;
  }

  function stopReel() {
    reelActive = false;
    if (reelTimeline) {
      reelTimeline.kill();
      reelTimeline = null;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopReel();
    layerAnimation?.kill();
    spinAnimation?.kill();
    spreadAnimation?.kill();
    if (rafLoopId) cancelAnimationFrame(rafLoopId);
    ro.disconnect();
    io?.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    trackedGeometries.forEach((g) => g.dispose());
    trackedMaterials.forEach((m) => m.dispose());
    trackedGeometries.clear();
    trackedMaterials.clear();
    renderer.dispose();
    gl.remove();
  }

  return {
    setCampus(id) {
      const profile = modelProfiles[id];
      if (!profile || disposed) return;
      if (activeModel) activeModel.building.visible = false;
      if (!models.has(id)) models.set(id, buildCampus(id, profile));
      activeModel = models.get(id);
      activeModel.building.visible = true;
      queue();
    },
    update(cues) {
      if (!cues || disposed) return;
      mode = cues.mode;
      if (mode === "reuse") reusePlan = cues;
      layerAnimation?.kill();
      const targetShift =
        typeof cues.shift === "number"
          ? cues.shift
          : mode === "lighting"
            ? Math.min(1, ((cues.count || 0) * Math.max(0, (cues.before ?? 40) - (cues.after ?? 24))) / (220 * 16))
            : mode === "reuse"
              ? Math.min(1, ((cues.keep || 0) + (cues.elsewhere || 0)) / 100)
              : 0.25;
      layerAnimation = easeTo(
        {
          heat: mode === "heat" ? Math.max(0, Math.min(1, (cues.delta || 0) / 6)) : 0,
          light: mode === "lighting" ? Math.min(1, (cues.count || 0) / 300) : 0,
          reuse: mode === "reuse" ? 1 : 0,
          shift: targetShift
        },
        0.38
      );
    },
    setShift(ratio) {
      if (disposed) return;
      view.shift = Math.max(0, Math.min(1, ratio));
      queue();
    },
    setStoryProgress,
    playReel,
    stopReel,
    isReelActive: () => reelActive,
    dispose
  };
}
