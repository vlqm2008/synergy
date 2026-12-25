// Browser-side Roof Footprint Segmentation (Multi-scale ONNX + Edge/Vegetation-Filtered Connected Color Segmentation)
// Building footprints are screening suggestions only. Never snaps to or consults OSM during detection.
let segmenter = null;
let rawPrediction = null;

async function loadSegmenter() {
  await library("ort.wasm.min.js");
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = new URL("vendor/", document.baseURI).href;
  const res = await fetch(
    "https://huggingface.co/geobase/building-footprint-segmentation/resolve/a291ab4910577f7bd7917fb2b133f9df125e80b0/onnx/model_quantized.onnx",
    {
      signal: AbortSignal.timeout(60000),
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }
  );
  if (!res.ok) throw Error("download");
  const bytes = await res.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0")
  ).join("");
  if (
    digest !==
    "a8ace5e1b1d53724dcd005200e6b6ca1cfadcf9a2648b609439d1babc72626e5"
  ) {
    throw Error("model");
  }
  return ort.InferenceSession.create(new Uint8Array(bytes), {
    executionProviders: ["wasm"],
  });
}

// Preserve irregular L/U/H concavities; fit clean rotated rectangle ONLY for genuinely solid rectangular roofs (>0.89 fill)
function refine(path, area) {
  let best = null;
  for (let deg = 0; deg < 90; deg++) {
    const c = Math.cos((deg * Math.PI) / 180),
      s = Math.sin((deg * Math.PI) / 180);
    const xs = path.map((p) => p.x * c + p.y * s).sort((a, b) => a - b);
    const ys = path.map((p) => p.y * c - p.x * s).sort((a, b) => a - b);
    const k = Math.floor(path.length * 0.035);
    const l = xs[k],
      r = xs.at(-1 - k),
      t = ys[k],
      b = ys.at(-1 - k),
      size = (r - l) * (b - t);
    if (size > 0 && (!best || size < best.size)) {
      best = {
        size,
        points: [
          [l, t],
          [r, t],
          [r, b],
          [l, b],
        ].map(([x, y]) => L.point(x * c - y * s, x * s + y * c)),
      };
    }
  }
  if (best && area / best.size > 0.89 && area / best.size < 1.06) {
    return best.points;
  }
  // Preserve genuine concavities on L-shaped and multi-wing buildings
  const simplified = L.LineUtil.simplify(path, 3.6).slice(0, -1);
  return simplified.length >= 3 ? simplified : L.LineUtil.simplify(path, 5).slice(0, -1);
}

function pointInPixelPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    if ((yi > pt.y) !== (yj > pt.y) && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function roofRings(mask, threshold = 0.42, clipMargin = 1) {
  const edges = new Map(),
    add = (a, b) => edges.set(a, b);
  for (let i = 0; i < 65536; i++) {
    if (!(mask[i] >= threshold)) continue;
    const x = i % 256,
      y = i >> 8,
      a = x + y * 257;
    if (!y || mask[i - 256] < threshold) add(a, a + 1);
    if (x === 255 || mask[i + 1] < threshold) add(a + 1, a + 258);
    if (y === 255 || mask[i + 256] < threshold) add(a + 258, a + 257);
    if (!x || mask[i - 1] < threshold) add(a + 257, a);
  }
  const rings = [];
  while (edges.size) {
    const a = edges.keys().next().value;
    let b = a,
      path = [],
      area = 0,
      clipTouches = 0;
    do {
      const x = b % 257,
        y = Math.floor(b / 257),
        next = edges.get(b);
      if (next === undefined) break;
      edges.delete(b);
      if (Math.min(x, y, 256 - x, 256 - y) <= clipMargin) clipTouches++;
      area += x * (Math.floor(next / 257) - y);
      path.push(L.point(x, y));
      b = next;
    } while (a !== b);
    // Reject open rings, tiny noise, or rings heavily clipped along the crop frame
    if (b !== a || area < 95 || clipTouches > Math.max(8, path.length * 0.14)) continue;
    path.push(path[0]);
    const points = refine(path, area);
    if (points.length >= 3 && points.length <= 60) {
      rings.push({ points, pxArea: area, clipped: clipTouches > 0 });
    }
  }
  return rings.sort(
    (u, v) =>
      L.bounds(u.points).getCenter().distanceTo([128, 128]) -
      L.bounds(v.points).getCenter().distanceTo([128, 128])
  );
}

// Compute Sobel gradient magnitude on 256x256 RGB tensor to score boundary sharpness & stop pavement bleed
function computeGradientMap(rgb) {
  const lum = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) {
    lum[i] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
  }
  const grad = new Float32Array(65536);
  for (let y = 1; y < 255; y++) {
    for (let x = 1; x < 255; x++) {
      const i = y * 256 + x;
      const gx =
        -lum[i - 257] + lum[i - 255] -
        2 * lum[i - 1] + 2 * lum[i + 1] -
        lum[i + 255] + lum[i + 257];
      const gy =
        -lum[i - 257] - 2 * lum[i - 256] - lum[i - 255] +
        lum[i + 255] + 2 * lum[i + 256] + lum[i + 257];
      grad[i] = Math.hypot(gx, gy);
    }
  }
  return { lum, grad };
}

// Connected, vegetation- & shadow-filtered flood-fill surface segmentation from center + surrounding roof deck seeds
function surfaceConnected(rgb, gradInfo) {
  // Check if the crosshair itself sits on a green-painted urethane roof (common on Korean flat concrete roofs!)
  const cIdx = 128 * 256 + 128;
  const cExG = 2 * rgb[cIdx * 3 + 1] - rgb[cIdx * 3] - rgb[cIdx * 3 + 2];
  const seedIsGreenRoof = cExG > 0.055;

  const isVegOrDeepShadow = new Uint8Array(65536);
  for (let i = 0; i < 65536; i++) {
    const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
    const exG = 2 * g - r - b;
    const lum = gradInfo.lum[i];
    // Reject deep shadow trenches always; reject excess-green tree canopy ONLY when target roof is not green urethane
    if (lum < 0.065 || (!seedIsGreenRoof && exG > 0.095 && g > r * 1.09 && g > b * 1.12)) {
      isVegOrDeepShadow[i] = 1;
    }
  }

  // Build up to 2 seed color prototypes: (1) immediate 5x5 center, (2) dominant roof-deck color in 11px ring (avoids tiny central dome/skylight trap!)
  const samplePatch = (cx, cy, rad) => {
    const rs = [], gs = [], bs = [];
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const x = Math.min(255, Math.max(0, cx + dx));
        const y = Math.min(255, Math.max(0, cy + dy));
        const idx = y * 256 + x;
        if (isVegOrDeepShadow[idx]) continue;
        rs.push(rgb[idx * 3]);
        gs.push(rgb[idx * 3 + 1]);
        bs.push(rgb[idx * 3 + 2]);
      }
    }
    if (rs.length < 5) {
      const idx = cy * 256 + cx;
      return [rgb[idx * 3], rgb[idx * 3 + 1], rgb[idx * 3 + 2]];
    }
    rs.sort((a, b) => a - b);
    gs.sort((a, b) => a - b);
    bs.sort((a, b) => a - b);
    const m = rs.length >> 1;
    return [rs[m], gs[m], bs[m]];
  };

  const centerColor = samplePatch(128, 128, 2);
  // Sample 8 ring points at radius 11 px (~6-11 m) to detect main roof deck if exact center is a small ridge/dome
  const ringSamples = [];
  for (const [ox, oy] of [[-11, 0], [11, 0], [0, -11], [0, 11], [-8, -8], [8, -8], [-8, 8], [8, 8]]) {
    const idx = (128 + oy) * 256 + (128 + ox);
    if (!isVegOrDeepShadow[idx]) {
      ringSamples.push([rgb[idx * 3], rgb[idx * 3 + 1], rgb[idx * 3 + 2], 128 + ox, 128 + oy]);
    }
  }
  const seeds = [{ color: centerColor, sx: 128, sy: 128 }];
  if (ringSamples.length >= 4) {
    const medR = ringSamples.map((s) => s[0]).sort((a, b) => a - b)[ringSamples.length >> 1];
    const medG = ringSamples.map((s) => s[1]).sort((a, b) => a - b)[ringSamples.length >> 1];
    const medB = ringSamples.map((s) => s[2]).sort((a, b) => a - b)[ringSamples.length >> 1];
    const deckColor = [medR, medG, medB];
    if (Math.hypot(deckColor[0] - centerColor[0], deckColor[1] - centerColor[1], deckColor[2] - centerColor[2]) > 0.14) {
      // Find ring point closest to median deck color
      ringSamples.sort(
        (a, b) =>
          Math.hypot(a[0] - medR, a[1] - medG, a[2] - medB) -
          Math.hypot(b[0] - medR, b[1] - medG, b[2] - medB)
      );
      seeds.push({ color: deckColor, sx: ringSamples[0][3], sy: ringSamples[0][4], includeCenter: true });
    }
  }

  const out = [];
  const queue = new Int32Array(65536);

  for (const seed of seeds) {
    const [cr, cg, cb] = seed.color;
    const dist = Float32Array.from({ length: 65536 }, (_, i) =>
      Math.hypot(rgb[i * 3] - cr, rgb[i * 3 + 1] - cg, rgb[i * 3 + 2] - cb)
    );

    for (const limit of [0.21, 0.27, 0.34]) {
      const raw = new Uint8Array(65536);
      for (let i = 0; i < 65536; i++) {
        if (!isVegOrDeepShadow[i] && dist[i] < limit) raw[i] = 1;
      }
      // If using deck seed around a central dome/skylight, bridge the central 7x7 skylight into the mask
      if (seed.includeCenter) {
        for (let dy = -6; dy <= 6; dy++) {
          for (let dx = -6; dx <= 6; dx++) {
            raw[(128 + dy) * 256 + (128 + dx)] = 1;
          }
        }
      }

      // Connected flood-fill from seed (prevents merging disconnected neighboring buildings!)
      const mask = new Uint8Array(65536);
      let head = 0, tail = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const idx = (seed.sy + dy) * 256 + (seed.sx + dx);
          if (raw[idx] && !mask[idx]) {
            mask[idx] = 1;
            queue[tail++] = idx;
          }
        }
      }
      while (head < tail) {
        const cur = queue[head++];
        const cx = cur & 255, cy = cur >> 8;
        if (cx > 0 && raw[cur - 1] && !mask[cur - 1]) { mask[cur - 1] = 1; queue[tail++] = cur - 1; }
        if (cx < 255 && raw[cur + 1] && !mask[cur + 1]) { mask[cur + 1] = 1; queue[tail++] = cur + 1; }
        if (cy > 0 && raw[cur - 256] && !mask[cur - 256]) { mask[cur - 256] = 1; queue[tail++] = cur - 256; }
        if (cy < 255 && raw[cur + 256] && !mask[cur + 256]) { mask[cur + 256] = 1; queue[tail++] = cur + 256; }
      }

      // Majority smooth + morphological close (bridges roof ridge lines)
      let m = mask;
      for (let n = 0; n < 2; n++) {
        const prev = m;
        m = prev.map((v, i) => {
          const x = i & 255, y = i >> 8;
          if (x === 0 || x === 255 || y === 0 || y === 255) return 0;
          return +(
            prev[i - 257] + prev[i - 256] + prev[i - 255] +
            prev[i - 1] + v + prev[i + 1] +
            prev[i + 255] + prev[i + 256] + prev[i + 257] >= 5
          );
        });
      }
      for (const grow of [true, false]) {
        for (let n = 0; n < 2; n++) {
          const prev = m;
          m = prev.map((v, i) => {
            const x = i & 255, y = i >> 8;
            if (x === 0 || x === 255 || y === 0 || y === 255) return 0;
            return grow
              ? +(v || prev[i - 1] || prev[i + 1] || prev[i - 256] || prev[i + 256])
              : +(v && prev[i - 1] && prev[i + 1] && prev[i - 256] && prev[i + 256]);
          });
        }
      }

      const rings = roofRings(m, 0.5, 4).filter((r) =>
        L.bounds(r.points).pad(0.08).contains(L.point(128, 128))
      );
      if (rings.length) out.push(rings[0]);
    }
  }
  return out;
}

// Purely image-intrinsic quality score (contour gradient contrast + neural building probability + realistic building scale)
// ZERO access to OSM or reference geometry!
function scoreIntrinsicCandidate(cand, gradInfo, neuralProb) {
  const pts = cand.pxPoints;
  const center = L.point(128, 128);
  const centerDist = L.bounds(pts).getCenter().distanceTo(center);

  // Sample edge gradient contrast along polygon perimeter
  let gradSum = 0, samples = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.min(24, Math.ceil(segLen / 3)));
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const x = Math.round(a.x + t * (b.x - a.x));
      const y = Math.round(a.y + t * (b.y - a.y));
      if (x >= 1 && x <= 254 && y >= 1 && y <= 254) {
        gradSum += gradInfo.grad[y * 256 + x];
        samples++;
      }
    }
  }
  const meanEdgeGrad = samples ? gradSum / samples : 0;

  // Sample interior ONNX building probability if available
  let meanNeural = 0.5;
  if (neuralProb) {
    const b = L.bounds(pts);
    let pSum = 0, pCount = 0;
    const stepX = Math.max(2, Math.floor((b.max.x - b.min.x) / 10));
    const stepY = Math.max(2, Math.floor((b.max.y - b.min.y) / 10));
    for (let y = Math.max(1, Math.floor(b.min.y)); y <= Math.min(254, Math.ceil(b.max.y)); y += stepY) {
      for (let x = Math.max(1, Math.floor(b.min.x)); x <= Math.min(254, Math.ceil(b.max.x)); x += stepX) {
        if (pointInPixelPoly(L.point(x, y), pts)) {
          pSum += neuralProb[y * 256 + x];
          pCount++;
        }
      }
    }
    if (pCount > 0) meanNeural = pSum / pCount;
  }

  const areaM2 = cand.areaM2;
  // Penalize tiny rooftop equipment/mechanical penthouses (<220 m²) and runaway ground/plaza leaks (>7,500 m²)
  let scalePrior = 1.0;
  if (areaM2 < 85) scalePrior = 0.18;
  else if (areaM2 < 220) scalePrior = 0.52;
  else if (areaM2 > 7500) scalePrior = 0.35;
  else if (areaM2 > 5200) scalePrior = 0.72;

  const methodBonus = cand.method === "ONNX" ? 1.18 : 1.0;
  const centerBonus = Math.max(0.55, 1.0 - centerDist / 150);
  const neuralFactor = neuralProb ? (0.45 + 0.9 * meanNeural) : 1.0;
  const edgeFactor = 0.55 + Math.min(1.1, meanEdgeGrad * 1.4);

  return scalePrior * methodBonus * centerBonus * neuralFactor * edgeFactor;
}

function captureScaleCrop(map, host, cropPx) {
  const box = host.getBoundingClientRect();
  const maxFit = Math.min(host.clientWidth - 8, host.clientHeight - 8);
  const size = Math.min(cropPx, maxFit);
  if (size < 160) return null;
  const left = (host.clientWidth - size) / 2,
    top = (host.clientHeight - size) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    scale = 256 / size;

  // Draw ONLY loaded satellite tile <img> elements — never overlays, SVG vectors or UI markers!
  for (const tile of host.querySelectorAll(".leaflet-tile-loaded")) {
    if (tile.tagName !== "IMG" || !tile.complete || !tile.naturalWidth) continue;
    const t = tile.getBoundingClientRect();
    ctx.drawImage(
      tile,
      (t.left - box.left - host.clientLeft - left) * scale,
      (t.top - box.top - host.clientTop - top) * scale,
      t.width * scale,
      t.height * scale
    );
  }
  const pixels = ctx.getImageData(0, 0, 256, 256).data;
  const rgb = new Float32Array(256 * 256 * 3);
  for (let i = 0, j = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) return null; // Uncovered tile edge at this crop size
    for (let k = 0; k < 3; k++) rgb[j++] = pixels[i + k] / 255;
  }
  return { size, left, top, scale, rgb };
}

async function scanRoof() {
  const map = mapInstance,
    btn = $("#detect"),
    info = $("#scaninfo"),
    choices = $("#choices");
  if (!map || !btn || !info) return;
  if (map.getZoom() < 17) {
    map.setZoom(17);
    info.textContent = "Zoomed to level 17. Wait for imagery tiles, then click Detect roof again.";
    return;
  }

  const myToken = ++roofScanToken;
  const myCampus = active;
  const myWay = selectedWayByCampus[active] || null;
  const startingTrace = JSON.stringify(draft);
  const host = map.getContainer();
  if (choices) choices.replaceChildren();
  btn.disabled = true;
  host.classList.add("scanning");

  let moved = false;
  const onMove = () => {
    moved = true;
  };
  map.on("movestart", onMove);

  let failure = "Wait for satellite imagery to finish loading and retry, or trace corners manually.";
  try {
    // Multi-scale crops: standard 320px detail window + 512px wide-building window (eliminates clipping on 75-120m buildings!)
    const baseCrop = captureScaleCrop(map, host, host.clientWidth < 380 ? 224 : 320);
    if (!baseCrop) throw Error("tile");
    const wideCrop = captureScaleCrop(map, host, 512);
    const crops = wideCrop && wideCrop.size >= baseCrop.size + 48 ? [baseCrop, wideCrop] : [baseCrop];

    info.textContent = "Detecting the roof around the center cross…";
    failure = "Vision model unavailable. Falling back to local color segmentation or manual tracing.";

    let session = null;
    let offline = false;
    try {
      session = await (segmenter ??= loadSegmenter().catch((e) => {
        segmenter = null;
        throw e;
      }));
    } catch {
      offline = true;
    }

    // Abort cleanly if user moved map, switched campus, selected another building, or navigated away
    if (moved || myToken !== roofScanToken || mapInstance !== map || active !== myCampus) {
      if (info.isConnected) info.textContent = "Selection or map changed during scan. Click Detect roof to rescan.";
      return;
    }

    const rawCandidates = [];
    for (const crop of crops) {
      const gradInfo = computeGradientMap(crop.rgb);
      let neuralProb = null;
      if (session) {
        try {
          const out = await session.run({
            input_1: new ort.Tensor("float32", crop.rgb, [1, 256, 256, 3]),
          });
          neuralProb = out.conv2d_12.data;
          for (const thr of [0.42, 0.31]) {
            for (const ring of roofRings(neuralProb, thr, 1)) {
              rawCandidates.push({
                method: "ONNX",
                label: "Building model (ONNX)",
                crop,
                pxPoints: ring.points,
                clipped: ring.clipped,
                gradInfo,
                neuralProb,
              });
            }
          }
        } catch {
          offline = true;
        }
      }

      if (moved || myToken !== roofScanToken || mapInstance !== map || active !== myCampus) return;

      for (const ring of surfaceConnected(crop.rgb, gradInfo)) {
        rawCandidates.push({
          method: "Color",
          label: "Color & edge segmentation",
          crop,
          pxPoints: ring.points,
          clipped: ring.clipped,
          gradInfo,
          neuralProb,
        });
      }
    }

    const center = L.point(128, 128);
    const candidates = rawCandidates
      .filter(({ pxPoints, clipped }) => !clipped && pointInPixelPoly(center, pxPoints))
      .map((c) => {
        const points = c.pxPoints.map((pt) => {
          const ll = map.containerPointToLatLng([
            c.crop.left + pt.x / c.crop.scale,
            c.crop.top + pt.y / c.crop.scale,
          ]);
          return [ll.lat, ll.lng];
        });
        const areaM2 = footprint(points);
        return { ...c, points, areaM2 };
      })
      .filter((c) => c.areaM2 > 22 && c.areaM2 < 120000)
      .map((c) => ({
        ...c,
        score: scoreIntrinsicCandidate(c, c.gradInfo, c.neuralProb),
      }))
      .sort((a, b) => b.score - a.score);

    // Deduplicate near-identical area & method candidates across multi-scale crops
    const unique = [];
    for (const c of candidates) {
      const dup = unique.some(
        (u) =>
          Math.abs(u.areaM2 - c.areaM2) / Math.max(u.areaM2, c.areaM2) < 0.06 &&
          u.method === c.method
      );
      if (!dup) unique.push(c);
      if (unique.length >= 10) break;
    }

    if (!unique.length) {
      rawPrediction = null;
      const rec = getLabRecord(myCampus);
      rec.rawPoints = [];
      rec.rawMethod = "none";
      rec.rawTimestamp = new Date().toISOString();
      outline();
      info.textContent =
        "No complete roof found at the center cross. Reposition the cross on the roof, adjust zoom (17–19), or trace the roof manually.";
      return;
    }

    const areas = unique.map((c) => c.areaM2);
    const spread =
      unique.length > 1
        ? ` · ${unique.length} candidates (${fmt(Math.min(...areas), 0)}–${fmt(Math.max(...areas), 0)} m²).`
        : " · Single candidate.";

    let index = 0;
    function choose(i, applyToDraft = false) {
      if (moved || myToken !== roofScanToken || mapInstance !== map || active !== myCampus) return;
      index = i % unique.length;
      const picked = unique[index];
      rawPrediction = {
        method: picked.method,
        label: picked.label,
        points: picked.points.map((p) => p.slice()),
        campus: myCampus,
        wayId: myWay,
      };
      const rec = getLabRecord(myCampus);
      rec.wayId = myWay;
      rec.rawPoints = picked.points.map((p) => p.slice());
      rec.rawMethod = picked.method;
      rec.rawTimestamp = new Date().toISOString();
      if (applyToDraft) {
        rec.editedPoints = picked.points.map((p) => p.slice());
        draftProvenance = `CV · ${picked.method}`;
        rec.draftProvenance = draftProvenance;
        draft = picked.points.map((p) => p.slice());
      }
      outline();
      info.textContent = `${offline ? "ONNX offline (fallback) · " : ""}${picked.label} · Candidate ${index + 1}/${unique.length} (${fmt(picked.areaM2, 0)} m²)${spread} Screening estimate. Review against imagery and edit or trace manually.`;
      if (!applyToDraft && draft.length) info.textContent += " Existing draft kept. Use candidate to replace it.";
    }

    if (unique.length > 1 && choices) {
      const next = document.createElement("button");
      next.type = "button";
      next.textContent = "Next candidate";
      next.onclick = () => choose(index + 1);
      choices.append(next);
    }
    if (choices) {
      const use = document.createElement("button");
      use.type = "button";
      use.textContent = "Use candidate";
      use.onclick = () => choose(index, true);
      choices.append(use);
    }
    choose(0, !draft.length && JSON.stringify(draft) === startingTrace);
  } catch {
    if (info.isConnected) info.textContent = failure;
  } finally {
    map.off("movestart", onMove);
    host.classList.remove("scanning");
    if (btn.isConnected) btn.disabled = false;
  }
}
