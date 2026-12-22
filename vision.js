// Building footprints are suggestions. Never apply a segmentation without review.
let segmenter;
function visionBar() {
  return `<div class="scanrow"><button class="solid" id="detect" onclick="scanRoof()">Detect roofs</button><span id="choices"></span><small id="scaninfo" role="status">Center a single roof in the square. First scan downloads ~28 MB including a model from Hugging Face. Images stay on device.</small></div>`;
}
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
    },
  );
  if (!res.ok) throw Error("download");
  const bytes = await res.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
  if (
    digest !==
    "a8ace5e1b1d53724dcd005200e6b6ca1cfadcf9a2648b609439d1babc72626e5"
  )
    throw Error("model");
  return ort.InferenceSession.create(new Uint8Array(bytes), {
    executionProviders: ["wasm"],
  });
}
// Walk directed pixel boundaries. Discard holes, clipped and very small components.
// Fit dominant straight edges only for nearly rectangular, solid roofs.
// Trim shadows and small protrusions. Keep irregular outlines for L-shaped roofs.
function refine(path, area) {
  let best;
  for (let deg = 0; deg < 90; deg++) {
    const c = Math.cos((deg * Math.PI) / 180),
      s = Math.sin((deg * Math.PI) / 180);
    const xs = path.map((p) => p.x * c + p.y * s).sort((a, b) => a - b);
    const ys = path.map((p) => p.y * c - p.x * s).sort((a, b) => a - b);
    const k = Math.floor(path.length * 0.045);
    const l = xs[k],
      r = xs.at(-1 - k),
      t = ys[k],
      b = ys.at(-1 - k),
      size = (r - l) * (b - t);
    if (!best || size < best.size)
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
  if (area / best.size > 0.82 && area / best.size < 1.08) return best.points;
  return L.LineUtil.simplify(path, 5).slice(0, -1);
}
function roofRings(mask) {
  const edges = new Map(),
    add = (a, b) => edges.set(a, b);
  for (let i = 0; i < 65536; i++) {
    if (!(mask[i] >= 0.42)) continue;
    const x = i % 256,
      y = i >> 8,
      a = x + y * 257;
    if (!y || mask[i - 256] < 0.42) add(a, a + 1);
    if (x === 255 || mask[i + 1] < 0.42) add(a + 1, a + 258);
    if (y === 255 || mask[i + 256] < 0.42) add(a + 258, a + 257);
    if (!x || mask[i - 1] < 0.42) add(a + 257, a);
  }
  let rings = [];
  while (edges.size) {
    let a = edges.keys().next().value,
      b = a,
      path = [],
      area = 0,
      clip = false;
    do {
      let x = b % 257,
        y = Math.floor(b / 257),
        next = edges.get(b);
      if (next === undefined) break;
      edges.delete(b);
      if (Math.min(x, y, 256 - x, 256 - y) < 2) clip = true;
      area += x * (Math.floor(next / 257) - y);
      path.push(L.point(x, y));
      b = next;
    } while (a !== b);
    if (clip || b !== a || area < 110) continue;
    path.push(path[0]);
    const points = refine(path, area);
    if (points.length >= 3 && points.length <= 60) rings.push(points);
  }
  return rings.sort(
    (a, b) =>
      L.bounds(a).getCenter().distanceTo([128, 128]) -
      L.bounds(b).getCenter().distanceTo([128, 128]),
  );
}
// Segment a similarly colored surface around the crosshair at several tolerances.
function surface(rgb) {
  const p = 128 * 257 * 3,
    color = [0, 1, 2].map((c) => {
      const sample = [];
      for (let y = -2; y <= 2; y++)
        for (let x = -2; x <= 2; x++)
          sample.push(rgb[p + c + 3 * (x + 256 * y)]);
      return sample.sort((a, b) => a - b)[12];
    });
  const distance = Float32Array.from({ length: 65536 }, (_, i) =>
    Math.hypot(
      rgb[i * 3] - color[0],
      rgb[i * 3 + 1] - color[1],
      rgb[i * 3 + 2] - color[2],
    ),
  );
  return [0.19, 0.25, 0.3, 0.43].flatMap((limit) => {
    let mask = distance.map((x) => +(x < limit));
    for (let n = 0; n < 3; n++) {
      const prev = mask;
      mask = prev.map(
        (v, i) =>
          +(
            prev[i - 257] +
              prev[i - 256] +
              prev[i - 255] +
              prev[i - 1] +
              v +
              prev[i + 1] +
              prev[i + 255] +
              prev[i + 256] +
              prev[i + 257] >=
            5
          ),
      );
    }
    // Close narrow gaps caused by roof ridges and shadows.
    for (const grow of [true, false]) {
      for (let n = 0; n < 2; n++) {
        const prev = mask;
        mask = prev.map((v, i) =>
          grow
            ? +(
                v ||
                prev[i - 1] ||
                prev[i + 1] ||
                prev[i - 256] ||
                prev[i + 256]
              )
            : +(
                v &&
                prev[i - 1] &&
                prev[i + 1] &&
                prev[i - 256] &&
                prev[i + 256]
              ),
        );
      }
    }
    return roofRings(mask)
      .filter((path) => L.bounds(path).contains(L.point(128, 128)))
      .slice(0, 1);
  });
}
async function scanRoof() {
  const map = mapInstance,
    btn = $("#detect"),
    info = $("#scaninfo"),
    choices = $("#choices");
  if (!map) return;
  if (map.getZoom() < 17) {
    map.setZoom(17);
    info.textContent = "Wait for imagery, then scan again.";
    return;
  }
  const host = map.getContainer(),
    box = host.getBoundingClientRect(),
    size = Math.min(320, host.clientWidth - 12, host.clientHeight - 12),
    left = (host.clientWidth - size) / 2,
    top = (host.clientHeight - size) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    scale = 256 / size;
  choices.replaceChildren();
  host.style.setProperty("--scan", size + "px");
  btn.disabled = true;
  let moved = false;
  const stop = () => {
    moved = true;
  };
  map.on("movestart", stop);
  let failure =
    "Wait for imagery to finish loading and retry, or trace manually.";
  try {
    for (const tile of host.querySelectorAll(".leaflet-tile-loaded")) {
      const t = tile.getBoundingClientRect();
      ctx.drawImage(
        tile,
        (t.left - box.left - host.clientLeft - left) * scale,
        (t.top - box.top - host.clientTop - top) * scale,
        t.width * scale,
        t.height * scale,
      );
    }
    const pixels = ctx.getImageData(0, 0, 256, 256).data,
      rgb = new Float32Array(256 * 256 * 3);
    for (let i = 0, j = 0; i < pixels.length; i += 4) {
      if (!pixels[i + 3]) throw Error("tile");
      for (let k = 0; k < 3; k++) rgb[j++] = pixels[i + k] / 255;
    }
    info.textContent = "Loading local vision model…";
    failure =
      "Vision model unavailable. Check the connection or trace manually.";
    let neural = [],
      offline = false;
    try {
      const session = await (segmenter ??= loadSegmenter().catch((e) => {
        segmenter = null;
        throw e;
      }));
      if (mapInstance !== map) return;
      info.textContent = "Finding building outlines…";
      const result = await session.run({
        input_1: new ort.Tensor("float32", rgb, [1, 256, 256, 3]),
      });
      if (mapInstance !== map) return;
      neural = roofRings(result.conv2d_12.data);
    } catch {
      offline = true;
    }
    if (moved) {
      info.textContent = "Map moved. Scan again.";
      return;
    }
    const candidates = neural
      .concat(surface(rgb))
      .map((path, i) => ({
        path,
        label: i < neural.length ? "Building model" : "Color edges",
      }))
      .filter(({ path }) =>
        L.bounds(path).pad(0.12).contains(L.point(128, 128)),
      )
      .map(({ path, label }) => ({
        label,
        points: path.map((pt) => {
          const ll = map.containerPointToLatLng([
            left + pt.x / scale,
            top + pt.y / scale,
          ]);
          return [ll.lat, ll.lng];
        }),
      }))
      .filter((p) => footprint(p.points) > 18)
      .filter(
        (p, i, all) =>
          !i || footprint(p.points) >= footprint(all[0].points) * 0.25,
      )
      .slice(0, 12);
    if (!candidates.length) {
      info.textContent =
        "No complete roof found. Center the entire building, adjust zoom or trace manually.";
      return;
    }
    const areas = candidates.map((c) => footprint(c.points));
    const spread =
      candidates.length > 1
        ? " · Estimates span " +
          fmt(Math.min(...areas), 0) +
          "–" +
          fmt(Math.max(...areas), 0) +
          " m². Compare before applying."
        : " · Single estimate. Verify edges.";
    let index = 0;
    function choose(i) {
      index = i % candidates.length;
      draft = candidates[index].points.slice();
      outline();
      info.textContent = `${offline ? "Model offline · " : ""}${candidates[index].label} · Candidate ${index + 1} of ${candidates.length}${spread} Drag corners to correct.`;
    }
    if (candidates.length > 1) {
      const next = document.createElement("button");
      next.textContent = "Next outline";
      next.onclick = () => choose(index + 1);
      choices.append(next);
    }
    choose(0);
  } catch {
    info.textContent = failure;
  } finally {
    map.off("movestart", stop);
    btn.disabled = false;
  }
}
