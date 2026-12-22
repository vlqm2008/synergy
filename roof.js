let mapInstance,
  disposeScene,
  roofMode = "map",
  draft = [],
  shapeLayer;
const libs = {};
function library(src) {
  return (libs[src] ??= new Promise((ok, bad) => {
    let a = document.createElement("script");
    a.src = "vendor/" + src;
    a.onload = ok;
    a.onerror = () => {
      delete libs[src];
      bad(Error("Library unavailable"));
    };
    document.head.append(a);
  }));
}
function leavePlanner() {
  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
  }
  if (disposeScene) {
    disposeScene();
    disposeScene = null;
  }
  if ($("#page")) $("#page").classList.remove("v2");
}
function flat(poly) {
  const [lat, lon] = poly[0];
  // Local tangent plane on WGS84, using meridional and prime vertical radii.
  const rad = Math.PI / 180,
    e2 = 0.00669437999014,
    w = Math.sqrt(1 - e2 * Math.sin(lat * rad) ** 2);
  const east = (rad * 6378137 * Math.cos(lat * rad)) / w,
    north = (rad * 6378137 * (1 - e2)) / w ** 3;
  return poly.map(([y, x]) => [(x - lon) * east, (y - lat) * north]);
}
function footprint(poly) {
  if (poly.length < 3) return 0;
  let p = flat(poly),
    area = 0;
  const cross = (a, b, c) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < p.length; i++) {
    let a = p[i],
      b = p[(i + 1) % p.length];
    area += a[0] * b[1] - b[0] * a[1];
    for (let j = i + 2; j < p.length; j++) {
      let c = p[j],
        d = p[(j + 1) % p.length];
      if (
        cross(a, b, c) * cross(a, b, d) < 0 &&
        cross(c, d, a) * cross(c, d, b) < 0
      )
        return 0;
    }
  }
  return Math.abs(area / 2);
}
function targetRoof(map) {
  // Example targets picked on the imagery, not verified campus asset boundaries.
  const offset = { vku: [-201, 76], jnu: [-32, 12], kmutnb: [68, 34] }[active];
  const ll = map.unproject(
    map.project(campusData().center, 17).add(offset),
    17,
  );
  map.setView(ll, 18, { animate: false });
}
function netArea(m) {
  return Math.floor(
    (Math.max(0, m - Number($("#blocked").value)) *
      (100 - Number($("#reserve").value))) /
      100,
  );
}
function outline() {
  shapeLayer.clearLayers();
  if (draft.length > 1)
    L.polygon(draft, {
      color: "#53ffda",
      fillOpacity: 0.34,
      weight: 3,
      interactive: false,
    }).addTo(shapeLayer);
  draft.forEach((pt, i) =>
    L.marker(pt, {
      draggable: true,
      icon: L.divIcon({ className: "dragpoint", iconSize: [13, 13] }),
      title: "Move corner",
    })
      .on("dragend", (e) => {
        const ll = e.target.getLatLng();
        draft[i] = [ll.lat, ll.lng];
        outline();
      })
      .addTo(shapeLayer),
  );
  let m = footprint(draft);
  const pts = flatSafe(),
    lengths = pts.map(([x, y], i) => {
      let [u, v] = pts[(i + 1) % pts.length];
      return Math.hypot(x - u, y - v);
    });
  function flatSafe() {
    return draft.length ? flat(draft) : [];
  }
  const perimeter = sum(lengths);
  if (m && draft.length <= 12)
    draft.forEach((p, i) => {
      let q = draft[(i + 1) % draft.length];
      if (
        mapInstance
          .latLngToLayerPoint(p)
          .distanceTo(mapInstance.latLngToLayerPoint(q)) > 58
      )
        L.marker([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "edgeLength",
            html: fmt(lengths[i], 1) + " m",
            iconSize: [64, 20],
          }),
        }).addTo(shapeLayer);
    });
  const ref = Number($("#reference").value);
  $("#quality").textContent = m
    ? fmt(perimeter, 1) +
      " m perimeter · A 1 m boundary shift could change gross area by roughly " +
      fmt(perimeter, 0) +
      " m² (first-order sensitivity)." +
      (ref > 0
        ? " Difference from reference: " +
          fmt(m - ref, 1) +
          " m² (" +
          fmt(((m - ref) / ref) * 100, 1) +
          "%)."
        : "")
    : "";
  const invalid =
    ["#reserve", "#blocked", "#reference"].some((k) => !$(k).validity.valid) ||
    netArea(m) < 1;

  $("#trace").textContent =
    draft.length +
    " points · " +
    (m
      ? fmt(m, 0) +
        " m² gross · " +
        (invalid ? "Invalid allowances" : fmt(netArea(m), 0)) +
        " m² usable"
      : draft.length < 3
        ? "Select at least 3 corners"
        : "Check for crossed edges");
  $("#applyRoof").disabled = invalid || m < 3 || m > 142857;
  if (m > 142857)
    $("#trace").textContent = "Select a single roof under 142,857 m².";
}
function applyRoof() {
  const m = footprint(draft);
  if (m < 3 || m > 142857) return;
  Object.assign(state(), {
    poly: draft.slice(),
    roof: netArea(m),
    reserve: +$("#reserve").value,
    blocked: +$("#blocked").value,
  });
  persist();
  roofMode = "3d";
  render();
}
async function mountMap() {
  let host = $("#world"),
    d = campusData();
  await library("leaflet.js");
  if (!host.isConnected) return;
  draft = state().poly.slice();
  let map = (mapInstance = L.map(host, {
    scrollWheelZoom: false,
    maxZoom: 21,
    preferCanvas: true,
  }).setView(d.center, 17));
  map.attributionControl.setPrefix(
    '<a href="https://leafletjs.com">Leaflet</a>',
  );
  let layer = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      crossOrigin: "anonymous",
      maxNativeZoom: 19,
      maxZoom: 21,
      attribution: "Esri, Maxar, Earthstar Geographics & GIS User Community",
    },
  ).addTo(map);
  layer.on("tileerror", () => {
    if (host.isConnected)
      $("#mapwarn").textContent =
        "Some imagery is unavailable. Pan, zoom out or enter the usable area manually.";
  });
  shapeLayer = L.layerGroup().addTo(map);
  if (draft.length) map.fitBounds(draft, { padding: [30, 30] });
  else targetRoof(map);
  L.control.scale({ imperial: false }).addTo(map);
  map.doubleClickZoom.disable();
  function sizeFrame() {
    host.style.setProperty(
      "--scan",
      Math.min(320, host.clientWidth - 12, host.clientHeight - 12) + "px",
    );
  }
  sizeFrame();
  map.on("resize", sizeFrame);
  map.on("zoomend", outline);
  map.on("click", (e) => {
    if (draft.length >= 60) return;
    draft.push([e.latlng.lat, e.latlng.lng]);
    outline();
  });
  outline();
}
async function mountScene() {
  let host = $("#world"),
    s = state();
  await library("three.min.js");
  if (!host.isConnected) return;
  let T = THREE,
    renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    host.innerHTML =
      campus() + "<p>WebGL unavailable. Showing a campus illustration.</p>";
    return;
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(),
    root = new T.Group();
  scene.add(root);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.append(renderer.domElement);
  const w = Math.sqrt((Math.max(s.roof, 10) * 1.8) / 0.7),
    h = w / 1.8;
  const pts = s.poly.length
    ? flat(s.poly)
    : [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ];
  const polygon = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  const geom = new T.ExtrudeGeometry(polygon, {
    depth: s.height,
    bevelEnabled: false,
  });
  geom.computeBoundingBox();
  let bounds = geom.boundingBox,
    center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3());
  let mesh = new T.Mesh(geom, [
    new T.MeshStandardMaterial({ color: 0xe0ebf1 }),
    new T.MeshStandardMaterial({ color: 0x7caabb }),
  ]);
  root.add(mesh);
  const line = new T.LineSegments(
    new T.EdgesGeometry(geom),
    new T.LineBasicMaterial({ color: 0x476775 }),
  );
  root.add(line);
  function inside(x, y) {
    let ok = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      let [a, b] = pts[i],
        [c, d] = pts[j];
      if (b > y != d > y && x < ((c - a) * (y - b)) / (d - b) + a) ok = !ok;
    }
    return ok;
  }
  let capacity = Math.floor(s.roof / 2),
    step = Math.max(1, Math.ceil(Math.sqrt((size.x * size.y) / 3500))),
    locations = [];
  for (let y = bounds.min.y + step; y < bounds.max.y; y += step * 2)
    for (let x = bounds.min.x + step / 2; x < bounds.max.x; x += step) {
      if (
        [-0.45, 0.45].every((i) =>
          [-0.94, 0.94].every((j) => inside(x + i * step, y + j * step)),
        )
      )
        locations.push([x, y]);
    }
  locations.sort(
    (a, b) =>
      Math.max(
        Math.abs(a[0] - center.x) / size.x,
        Math.abs(a[1] - center.y) / size.y,
      ) -
      Math.max(
        Math.abs(b[0] - center.x) / size.x,
        Math.abs(b[1] - center.y) / size.y,
      ),
  );
  const cells = locations.slice(0, Math.ceil(capacity / step ** 2));
  if (cells.length) {
    const array = new T.InstancedMesh(
      new T.BoxGeometry(0.9 * step, 1.86 * step, 0.13),
      new T.MeshStandardMaterial({ color: 0x195492, roughness: 0.5 }),
      cells.length,
    );
    cells.forEach(([x, y], i) =>
      array.setMatrixAt(
        i,
        new T.Matrix4().makeTranslation(x, y, s.height + 0.12),
      ),
    );
    root.add(array);
  }
  let sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(30, -20, 60);
  scene.add(sun, new T.AmbientLight(0xffffff, 1.8));
  root.position.copy(center).negate();
  camera.up.set(0, 0, 1);
  let angle = -0.98,
    elev = 0.72,
    drag = null;
  function draw() {
    let W = host.clientWidth,
      H = host.clientHeight;
    if (!W || !H) return;
    let span = size.length() * 0.57 * Math.max(1, H / W);
    renderer.setSize(W, H);
    Object.assign(camera, {
      left: (-span * W) / H,
      right: (span * W) / H,
      top: span,
      bottom: -span,
      near: 0.1,
      far: size.length() * 6,
    });
    camera.position
      .set(
        Math.cos(angle) * Math.cos(elev),
        Math.sin(angle) * Math.cos(elev),
        Math.sin(elev),
      )
      .multiplyScalar(size.length() * 2);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  host.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY];
    host.setPointerCapture(e.pointerId);
  };
  host.onpointermove = (e) => {
    if (!drag) return;
    angle -= (e.clientX - drag[0]) * 0.012;
    elev = Math.min(1.54, Math.max(0.08, elev + (e.clientY - drag[1]) * 0.01));
    drag = [e.clientX, e.clientY];
    draw();
  };
  host.onpointerup = host.onpointercancel = () => (drag = null);
  host.onkeydown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      angle += e.key === "ArrowLeft" ? -0.3 : 0.3;
      draw();
    }
  };
  let ro = new ResizeObserver(draw);
  ro.observe(host);
  draw();
  disposeScene = () => {
    ro.disconnect();
    root.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) [].concat(o.material).forEach((m) => m.dispose());
    });
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
