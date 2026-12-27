// Geospatial Rooftop Explorer & Roof Validation Lab (114 OSM Reference Outlines + WGS84 Metric Comparison)
let mapInstance = null,
  disposeScene = null,
  roofMode = "map",
  draft = [],
  draftProvenance = "Manual trace",
  shapeLayer = null,
  osmLayer = null,
  roofLabOpen = false,
  showEdgeLabels = false,
  roofScanToken = 0;

const layerVis = {
  osm: true,
  raw: true,
  edited: true,
  alt: false,
};

// Keyed by `${campusKey}:${wayId || 'custom'}` so campus/building switches never leak stale outlines
const roofLabStore = {};
let roofRefPack = null;
let roofRefPromise = null;
let selectedWayByCampus = {
  vku: 1044449889,
  jnu: 286085051,
  kmutnb: 158474996,
};
// Reference mode per campus: "osm" | "north_wing" | "scalar" | "survey_json"
let refModeByCampus = {
  vku: "osm",
  jnu: "osm",
  kmutnb: "osm",
};
let surveyPolyByKey = {};

const libs = {};
function library(src) {
  return (libs[src] ??= new Promise((ok, bad) => {
    const a = document.createElement("script");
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
  roofScanToken++; // Invalidate any in-flight CV scan
  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
  }
  shapeLayer = null;
  osmLayer = null;
  if (disposeScene) {
    disposeScene();
    disposeScene = null;
  }
  if ($("#page")) $("#page").classList.remove("v2");
}

function flat(poly) {
  if (!poly || !poly.length) return [];
  const [lat, lon] = poly[0];
  const { east, north } = wgs84Scale(lat);
  return poly.map(([y, x]) => [(x - lon) * east, (y - lat) * north]);
}

function footprint(poly) {
  if (!Array.isArray(poly) || poly.length < 3) return 0;
  const p = preparePlanarPolygon(poly);
  return p.valid ? p.area : 0;
}

async function loadRoofReferences() {
  if (roofRefPack) return roofRefPack;
  if (roofRefPromise) return roofRefPromise;
  roofRefPromise = (async () => {
    const [geoRes, wingRes, namesRes] = await Promise.all([
      fetch("data/buildings.geojson"),
      fetch("data/VKU-north-wing.geojson").catch(() => null),
      fetch("data/building-names.json").catch(() => null),
    ]);
    if (!geoRes.ok) throw Error("Reference outlines unavailable");
    const geo = await geoRes.json();
    const wing = wingRes && wingRes.ok ? await wingRes.json() : null;
    const names = namesRes && namesRes.ok ? await namesRes.json() : {};
    const features = Array.isArray(geo.features) ? geo.features : [];
    const byWay = new Map();
    const counts = { VKU: 0, JNU: 0, KMUTNB: 0 };
    for (const f of features) {
      const p = f.properties || {};
      byWay.set(Number(p.osm_way), f);
      if (Object.hasOwn(counts, p.site)) counts[p.site]++;
      const extra = names[String(p.osm_way)] || {};
      p._names = extra;
      p._displayName =
        p.label ||
        extra["name:en"] ||
        extra["name:vi"] ||
        extra.name ||
        extra.official_name ||
        extra.short_name ||
        extra.ref ||
        "";
    }
    // Give unnamed buildings clean, readable sequential labels per campus (largest first)
    for (const site of Object.keys(counts)) {
      const unnamed = features
        .filter((f) => f.properties?.site === site && !(f.properties._displayName || "").trim())
        .sort((a, b) => (b.properties.area_m2 || 0) - (a.properties.area_m2 || 0));
      unnamed.forEach((f, idx) => {
        f.properties._seqLabel = `Building ${String(idx + 1).padStart(2, "0")}`;
      });
    }
    roofRefPack = {
      attribution: geo.attribution || "© OpenStreetMap contributors, ODbL 1.0",
      features,
      byWay,
      counts,
      totalUnique: byWay.size,
      valid114:
        features.length === 107 &&
        byWay.size === 107 &&
        counts.VKU === 12 &&
        counts.JNU === 56 &&
        counts.KMUTNB === 39,
      northWing: wing,
    };
    return roofRefPack;
  })().catch((err) => {
    roofRefPromise = null;
    throw err;
  });
  return roofRefPromise;
}

function buildingDisplayName(prop) {
  if (!prop) return "Unselected roof";
  const name = (prop._displayName || prop.label || "").trim();
  return name ? name : prop._seqLabel || "Campus building";
}

function validateBuildingForCampus(feature, campusKey = active) {
  if (!feature || !feature.properties) return false;
  return feature.properties.site.toLowerCase() === String(campusKey).toLowerCase();
}

function currentLabKey(k = active) {
  const way = selectedWayByCampus[k] || "custom";
  return `${k}:${way}`;
}

function getLabRecord(k = active) {
  const key = currentLabKey(k);
  return (roofLabStore[key] ??= {
    campus: k,
    wayId: selectedWayByCampus[k] || null,
    rawPoints: [],
    rawMethod: "",
    rawTimestamp: "",
    editedPoints: [],
    draftProvenance: "None",
  });
}

function getSelectedFeature(k = active) {
  if (!roofRefPack) return null;
  const way = Number(selectedWayByCampus[k]);
  const f = roofRefPack.byWay.get(way);
  return f && validateBuildingForCampus(f, k) ? f : null;
}

function searchCampusBuildings(query = "", scopeCampus = active) {
  if (!roofRefPack) return [];
  const q = String(query || "").trim().toLowerCase();
  const siteCode = scopeCampus.toUpperCase();
  const pool = roofRefPack.features.filter((f) =>
    q ? true : f.properties.site === siteCode
  );
  const matches = pool.filter((f) => {
    const p = f.properties;
    if (!q) return p.site === siteCode;
    const extra = Object.values(p._names || {}).join(" ");
    const hay = `${p.site} ${p.osm_way} ${p.label || ""} ${extra} ${p.building || ""} ${!p.label ? "unnamed building" : ""}`.toLowerCase();
    return hay.includes(q);
  });
  // Sort active campus matches first, then target_inside, then area/offset
  matches.sort((a, b) => {
    const aSame = a.properties.site === siteCode ? 0 : 1;
    const bSame = b.properties.site === siteCode ? 0 : 1;
    if (aSame !== bSame) return aSame - bSame;
    if (a.properties.target_inside !== b.properties.target_inside) {
      return a.properties.target_inside ? -1 : 1;
    }
    return a.properties.center_offset_m - b.properties.center_offset_m;
  });
  return matches.slice(0, 30);
}

function targetRoof(map) {
  const offset = { vku: [-201, 76], jnu: [-32, 12], kmutnb: [68, 34] }[active];
  const ll = map.unproject(map.project(campusData().center, 17).add(offset), 17);
  map.setView(ll, 18, { animate: false });
}

function selectReferenceBuilding(wayId, fitBounds = true) {
  if (!roofRefPack) return;
  const f = roofRefPack.byWay.get(Number(wayId));
  if (!f) return;
  const targetCampus = f.properties.site.toLowerCase();
  roofScanToken++; // Cancel any stale async CV result
  if (targetCampus !== active) {
    selectedWayByCampus[targetCampus] = Number(wayId);
    switchCampus(targetCampus);
    return;
  }
  selectedWayByCampus[active] = Number(wayId);
  if (Number(wayId) !== 1044449889 && refModeByCampus[active] === "north_wing") {
    refModeByCampus[active] = "osm";
  }
  const rec = getLabRecord(active);
  draft = rec.editedPoints.length ? rec.editedPoints.map((p) => p.slice()) : [];
  draftProvenance = rec.draftProvenance || "None";

  const resultsBox = $("#bldgResults");
  if (resultsBox) resultsBox.hidden = true;
  const searchInput = $("#bldgSearch");
  if (searchInput) searchInput.value = `${f.properties.site} · ${buildingDisplayName(f.properties)}`;

  if (mapInstance && fitBounds) {
    if (f.properties.target_inside) {
      targetRoof(mapInstance);
    } else {
      const ring = geojsonToLatLonRings(f.geometry.coordinates)[0];
      mapInstance.fitBounds(ring, { padding: [42, 42], maxZoom: 19, animate: false });
    }
  }
  renderOsmLayer();
  outline();
  renderInspectorMeta();
}

function adoptOsmFootprintAsDraft() {
  const f = getSelectedFeature();
  if (!f) return toast("Select an OSM building first");
  const useNorthWing =
    f.properties.osm_way === 1044449889 &&
    refModeByCampus[active] === "north_wing" &&
    roofRefPack?.northWing;
  const coords = useNorthWing
    ? roofRefPack.northWing.geometry.coordinates
    : f.geometry.coordinates;
  const ring = geojsonToLatLonRings(coords)[0].slice(0, -1);
  draft = ring.map((p) => p.slice());
  draftProvenance = useNorthWing
    ? "Analyst-defined split (VKU North Wing · not CV)"
    : `OSM reference footprint (#${f.properties.osm_way} · not CV)`;
  const rec = getLabRecord();
  rec.editedPoints = draft.map((p) => p.slice());
  rec.draftProvenance = draftProvenance;
  layerVis.edited = true;
  outline();
  toast("Copied reference outline as editable draft (excluded from CV detection scores)");
}

function resetDraftToRawCv() {
  const rec = getLabRecord();
  if (!rec.rawPoints.length) {
    draft = [];
    draftProvenance = "Cleared";
    rec.editedPoints = [];
    outline();
    return;
  }
  draft = rec.rawPoints.map((p) => p.slice());
  draftProvenance = `Raw CV (${rec.rawMethod})`;
  rec.editedPoints = draft.map((p) => p.slice());
  rec.draftProvenance = draftProvenance;
  outline();
}

function fitSelectedBuilding() {
  if (!mapInstance) return;
  const f = getSelectedFeature();
  if (draft.length >= 3) {
    mapInstance.fitBounds(draft, { padding: [36, 36], maxZoom: 19, animate: false });
  } else if (f) {
    const ring = geojsonToLatLonRings(f.geometry.coordinates)[0];
    mapInstance.fitBounds(ring, { padding: [40, 40], maxZoom: 19, animate: false });
  } else {
    targetRoof(mapInstance);
  }
}

function netArea(m) {
  const blocked = Number($("#blocked")?.value || 0);
  const reserve = Number($("#reserve")?.value ?? 30);
  return Math.floor((Math.max(0, m - blocked) * (100 - reserve)) / 100);
}

function renderOsmLayer() {
  if (!osmLayer || !mapInstance || !roofRefPack) return;
  osmLayer.clearLayers();
  if (!layerVis.osm && !layerVis.alt) return;
  const siteCode = active.toUpperCase();
  const selWay = Number(selectedWayByCampus[active]);

  if (layerVis.osm) {
    for (const f of roofRefPack.features) {
      if (f.properties.site !== siteCode) continue;
      const isSel = f.properties.osm_way === selWay;
      const rings = geojsonToLatLonRings(f.geometry.coordinates);
      const poly = L.polygon(rings, {
        color: isSel ? "#2563eb" : "#64748b",
        weight: isSel ? 2.6 : 1.2,
        opacity: isSel ? 0.95 : 0.55,
        fillColor: isSel ? "#3b82f6" : "#94a3b8",
        fillOpacity: isSel ? 0.12 : 0.04,
      });
      poly.on("click", (ev) => {
        // If user is not actively mid-trace, clicking another building selects it cleanly when holding Alt or via Roof Lab;
        // keep direct map clicks for vertex tracing unless user clicks unselected building badge or Roof Lab mode!
        if (roofLabOpen && !draft.length) {
          L.DomEvent.stopPropagation(ev);
          selectReferenceBuilding(f.properties.osm_way, false);
        }
      });
      poly.bindTooltip(
        `${buildingDisplayName(f.properties)} (${fmt(f.properties.area_m2, 1)} m²)`,
        { sticky: true, direction: "top" }
      );
      poly.addTo(osmLayer);
    }
  }

  // Optional Analyst Split (VKU North Wing) or Verified Survey overlay
  if (layerVis.alt || refModeByCampus[active] === "north_wing") {
    if (active === "vku" && selWay === 1044449889 && roofRefPack.northWing) {
      const nwRings = geojsonToLatLonRings(roofRefPack.northWing.geometry.coordinates);
      L.polygon(nwRings, {
        color: "#0891b2",
        weight: 2.5,
        dashArray: "3 6",
        fillColor: "#06b6d4",
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(osmLayer);
    }
    const surv = surveyPolyByKey[currentLabKey()];
    if (surv && surv.length >= 3) {
      L.polygon(surv, {
        color: "#0891b2",
        weight: 2.6,
        dashArray: "4 4",
        fillOpacity: 0.1,
        interactive: false,
      }).addTo(osmLayer);
    }
  }
}

function activeReferenceSpec() {
  const f = getSelectedFeature();
  const mode = refModeByCampus[active] || "osm";
  const scalarVal = Number($("#reference")?.value || 0);
  if (mode === "scalar" || (!f && scalarVal > 0)) {
    return {
      referencePoly: null,
      referenceType: "User-provided reference (scalar m²)",
      scalarRefAreaM2: scalarVal > 0 ? scalarVal : null,
      origin: null,
      osmWayId: f?.properties?.osm_way || null,
    };
  }
  if (mode === "north_wing" && active === "vku" && roofRefPack?.northWing) {
    return {
      referencePoly: geojsonToLatLonRings(roofRefPack.northWing.geometry.coordinates),
      referenceType: "Analyst-defined split (VKU North Wing · OSM ODbL)",
      scalarRefAreaM2: null,
      origin: [15.97361, 108.25191],
      osmWayId: null, // Single-wing reference matches single-wing extent!
    };
  }
  if (mode === "survey" && surveyPolyByKey[currentLabKey()]?.length >= 3) {
    return {
      referencePoly: surveyPolyByKey[currentLabKey()],
      referenceType: "Verified survey",
      scalarRefAreaM2: null,
      origin: f ? [f.properties.lat, f.properties.lon] : null,
      osmWayId: f?.properties?.osm_way || null,
    };
  }
  if (f) {
    return {
      referencePoly: geojsonToLatLonRings(f.geometry.coordinates),
      referenceType: "OSM comparison (proxy only)",
      scalarRefAreaM2: null,
      origin: [f.properties.lat, f.properties.lon],
      osmWayId: f.properties.osm_way,
    };
  }
  return {
    referencePoly: null,
    referenceType: "None",
    scalarRefAreaM2: scalarVal > 0 ? scalarVal : null,
    origin: null,
    osmWayId: null,
  };
}

function changeRoofCorner(latlng, index = null) {
  const point = [latlng.lat, latlng.lng];
  if (index === null) {
    if (draft.length >= 60) return;
    draft.push(point);
  } else if (Number.isInteger(index) && index >= 0 && index < draft.length) {
    draft[index] = point;
  } else {
    return;
  }
  const record = getLabRecord();
  draftProvenance = record.rawPoints.length ? "Manual edit after CV" : "Manual trace";
  record.editedPoints = draft.map((corner) => corner.slice());
  record.draftProvenance = draftProvenance;
  outline();
}

function editRoofAtCenter(move = false) {
  if (!mapInstance) return;
  const index = move ? $("#roofCornerIndex")?.selectedIndex : null;
  if (move && !Number.isInteger(index)) return;
  changeRoofCorner(mapInstance.getCenter(), index);
}

function updateRoofCornerControls() {
  const add = $("#appendRoofCorner"), pick = $("#roofCornerIndex"), replace = $("#replaceRoofCorner");
  if (!add || !pick || !replace) return;
  const previous = pick.selectedIndex;
  if (pick.options.length !== draft.length) {
    pick.replaceChildren(...draft.map((_, i) => new Option("Corner " + (i + 1), i)));
    if (draft.length) pick.selectedIndex = Math.max(0, Math.min(previous, draft.length - 1));
  }
  add.disabled = draft.length >= 60;
  pick.disabled = replace.disabled = draft.length === 0;
}

function updateRoofStateBar() {
  const bar = $("#roofStateBar");
  if (!bar) return;
  const host = $("#world");
  const rec = getLabRecord();
  const s = state();
  const isScanning = Boolean(host?.classList.contains("scanning"));
  const hasRaw = rec.rawPoints && rec.rawPoints.length >= 3;
  const isApplied = s.poly && s.poly.length >= 3 && JSON.stringify(s.poly) === JSON.stringify(draft);
  const isRawMatch = hasRaw && JSON.stringify(rec.rawPoints) === JSON.stringify(draft);
  const isManual = draft.length > 0 && !isRawMatch;

  let current = "ref";
  if (isScanning) current = "scan";
  else if (isApplied) current = "applied";
  else if (isManual) current = "edit";
  else if (hasRaw) current = "raw";

  bar.querySelectorAll("[data-rstate]").forEach((el) => {
    el.classList.toggle("is-on", el.dataset.rstate === current);
  });
}

function outline() {
  updateRoofCornerControls();
  updateRoofStateBar();
  if (!shapeLayer || !mapInstance) return;
  shapeLayer.clearLayers();
  const rec = getLabRecord();

  // Layer 2: Raw CV Prediction (immutable dashed amber outline)
  if (layerVis.raw && rec.rawPoints && rec.rawPoints.length >= 3) {
    L.polygon(rec.rawPoints, {
      color: "#d97706",
      weight: 2.5,
      dashArray: "7 5",
      fillColor: "#f59e0b",
      fillOpacity: 0.1,
      interactive: false,
    }).addTo(shapeLayer);
  }

  // Layer 3: Edited / Active Draft Outline (solid emerald + draggable corners)
  if (layerVis.edited && draft.length > 1) {
    L.polygon(draft, {
      color: "#059669",
      fillColor: "#10b981",
      fillOpacity: 0.24,
      weight: 2.8,
      interactive: false,
    }).addTo(shapeLayer);

    draft.forEach((pt, i) =>
      L.marker(pt, {
        draggable: true,
        icon: L.divIcon({ className: "dragpoint", iconSize: [13, 13] }),
        title: `Move corner ${i + 1}`,
      })
        .on("dragend", (e) => {
          const ll = e.target.getLatLng();
          draft[i] = [ll.lat, ll.lng];
          draftProvenance = rec.rawPoints.length
            ? `Edited from CV (${rec.rawMethod})`
            : "Manual corner edit";
          rec.editedPoints = draft.map((p) => p.slice());
          rec.draftProvenance = draftProvenance;
          outline();
        })
        .addTo(shapeLayer)
    );
  }

  const planar = draft.length >= 3 ? preparePlanarPolygon(draft) : null;
  const m = planar?.valid ? planar.area : 0;
  const pts = draft.length ? flat(draft) : [];
  const lengths = pts.map(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    return Math.hypot(x - u, y - v);
  });
  const perimeter = lengths.reduce((a, b) => a + b, 0);

  if (showEdgeLabels && m && draft.length <= 16) {
    draft.forEach((p, i) => {
      const q = draft[(i + 1) % draft.length];
      if (
        mapInstance
          .latLngToLayerPoint(p)
          .distanceTo(mapInstance.latLngToLayerPoint(q)) > 48
      ) {
        L.marker([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "edgeLength",
            html: fmt(lengths[i], 1) + " m",
            iconSize: [62, 20],
          }),
        }).addTo(shapeLayer);
      }
    });
  }

  const refScalar = Number($("#reference")?.value || 0);
  if ($("#quality")) {
    $("#quality").textContent = m
      ? `${fmt(perimeter, 1)} m perimeter · ±1 m boundary shift ≈ ±${fmt(perimeter, 0)} m² gross sensitivity.` +
        (refScalar > 0
          ? ` Scalar plan diff: ${m - refScalar >= 0 ? "+" : ""}${fmt(m - refScalar, 1)} m² (${fmt(((m - refScalar) / refScalar) * 100, 1)}%).`
          : "")
      : "";
  }

  const invalidAllowances =
    ["#reserve", "#blocked", "#reference"].some((k) => $(k) && !$(k).validity.valid) ||
    (m > 0 && netArea(m) < 1);

  if ($("#trace")) {
    $("#trace").textContent =
      `${draft.length} corners · ` +
      (m
        ? `${fmt(m, 1)} m² gross → ${invalidAllowances ? "Check allowances" : fmt(netArea(m), 0) + " m² usable PV"} (${draftProvenance})`
        : draft.length < 3
          ? "Click ≥3 roof corners or Edit OSM outline"
          : `Invalid polygon: ${planar?.reason || "Self-intersecting edges"}`);
    if (m > 142857) {
      $("#trace").textContent = "Select a single building roof under 142,857 m².";
    }
  }

  if ($("#applyRoof")) {
    $("#applyRoof").disabled = invalidAllowances || m < 3 || m > 142857;
  }

  renderValidationLabMetrics();
}

function renderInspectorMeta() {
  const box = $("#bldgMetaBox");
  if (!box) return;
  if (!roofRefPack) {
    box.innerHTML = `<p>Reference pack not loaded (offline or manual mode). Enter usable area directly or trace roof corners.</p>`;
    return;
  }
  const f = getSelectedFeature();
  if (!f) {
    box.innerHTML = `<p>Select one of the ${roofRefPack.counts[active.toUpperCase()]} ${active.toUpperCase()} OSM buildings above to inspect reference geometry.</p>`;
    return;
  }
  const p = f.properties;
  const editDate = p.edited ? p.edited.slice(0, 10) : "Unrecorded";
  const isVkuDorm = p.osm_way === 1044449889;
  const isJnuL = p.osm_way === 286085051;
  const isKmutnb40 = p.osm_way === 158474996;

  box.innerHTML = `
    <div class="line">
      <strong>${escapeHtml(buildingDisplayName(p))}</strong>
      <span class="tag tag-map">OSM proxy only</span>
    </div>
    <dl class="meta-list" style="margin-top:8px">
      <div><dt>OSM way ID</dt><dd><a href="${escapeHtml(p.source)}" target="_blank" rel="noreferrer">#${p.osm_way} ↗</a> (${escapeHtml(p.building)})</dd></div>
      <div><dt>Gross footprint</dt><dd><b>${fmt(p.area_m2, 1)} m²</b> (horizontal projection)</dd></div>
      <div><dt>Enclosing box</dt><dd>${fmt(p.box_long_m, 1)} × ${fmt(p.box_short_m, 1)} m · fill ${fmt(p.fill_ratio * 100, 0)}% <small>(not surveyed wall lengths)</small></dd></div>
      <div><dt>OSM edit date</dt><dd>${editDate} <small>(edit timestamp, not a field survey date)</small></dd></div>
    </dl>
    ${
      isVkuDorm
        ? `<div class="callout warn-box" style="margin-top:8px">
            <strong>Development case · Multi-wing dormitory (#1044449889):</strong> OSM polygon covers all 3 connected wings (5,958.8 m²), whereas default CV scan frames the north wing (~1,948 m²). Whole-complex vs 1-wing is flagged <b>Different extent</b> and excluded from aggregate IoU.
            <div class="controls" style="margin-top:6px">
              <button type="button" onclick="setRefMode('${refModeByCampus[active] === "north_wing" ? "osm" : "north_wing"}')">
                ${refModeByCampus[active] === "north_wing" ? "Switch back to full OSM way (5,958.8 m²)" : "Use North Wing analyst split (1,971.3 m²)"}
              </button>
            </div>
          </div>`
        : ""
    }
    ${
      isJnuL
        ? `<div class="callout" style="margin-top:8px">
            <strong>Development case · Irregular L-shaped roof (#286085051):</strong> Genuine concavities are preserved without forcing a bounding rectangle (historical raw IoU ≈ 0.71).
          </div>`
        : ""
    }
    ${
      isKmutnb40
        ? `<div class="callout warn-box" style="margin-top:8px">
            <strong>Development case · Georeferencing offset (#158474996):</strong> Satellite tiles show ~18 m centroid displacement relative to OSM despite close gross area (~2,805 vs 2,946 m²). Check tile epoch, oblique angle and nearby roads; raw outline is never shifted artificially.
          </div>`
        : ""
    }
  `;
}

function setRefMode(mode) {
  refModeByCampus[active] = mode;
  if (mode === "north_wing") layerVis.alt = true;
  renderOsmLayer();
  renderInspectorMeta();
  outline();
  new MutationObserver(() => updateRoofStateBar()).observe(host, { attributes: true, attributeFilter: ["class"] });
}

function toggleRoofLayer(k, checked) {
  layerVis[k] = Boolean(checked);
  renderOsmLayer();
  outline();
}

function renderValidationLabMetrics() {
  const host = $("#roofLabBody");
  if (!host) return;
  const rec = getLabRecord();
  const spec = activeReferenceSpec();
  const rawCmp = compareRoofOutlines(rec.rawPoints, spec.referencePoly, spec);
  const editCmp = compareRoofOutlines(draft, spec.referencePoly, spec);

  const fmtDiff = (c) =>
    c.signedDiffPct == null
      ? "—"
      : `${c.signedDiffM2 >= 0 ? "+" : ""}${fmt(c.signedDiffM2, 1)} m² (${c.signedDiffPct >= 0 ? "+" : ""}${fmt(c.signedDiffPct, 1)}% · |Δ| ${fmt(c.absDiffPct, 1)}%)`;
  const fmtIou = (c) =>
    c.status === "different_extent"
      ? "Excluded (extent)"
      : c.status === "area_only"
        ? "— (Scalar area only)"
        : c.iou == null
          ? "—"
          : c.iou.toFixed(4);
  const fmtOff = (c) =>
    c.status === "different_extent"
      ? "Excluded"
      : c.centroidOffsetM == null
        ? "—"
        : `${fmt(c.centroidOffsetM, 2)} m`;
  const statusBadge = (c) => {
    const map = {
      no_detection: ["No outline", "tag-assumption"],
      invalid_geometry: ["Invalid ring", "tag-warn"],
      different_extent: ["Different extent (excluded)", "tag-warn"],
      displaced_match: ["Displaced (>10 m offset)", "tag-simulated"],
      no_overlap: ["Disjoint (0 IoU)", "tag-warn"],
      area_only: ["Area comparison only", "tag-partial"],
      survey_compared: ["Verified survey compare", "tag-reported"],
      proxy_compared: ["OSM proxy compare", "tag-map"],
      unreferenced: ["No reference", "tag-assumption"],
    };
    const [txt, cls] = map[c.status] || [c.status, "tag-assumption"];
    return `<span class="tag ${cls}">${txt}</span>`;
  };

  const activeCmp = draft.length >= 3 ? editCmp : rawCmp;
  let diagHtml = "";
  if (activeCmp.status === "different_extent") {
    diagHtml = `<div class="callout warn-box"><strong>Different extent excluded:</strong> Candidate covers one wing (${fmt(activeCmp.candidateAreaM2, 1)} m²) while OSM way covers the connected complex (${fmt(activeCmp.referenceAreaM2, 1)} m²). Switch to the <b>North Wing analyst split</b> above for wing-level geometry check.</div>`;
  } else if (activeCmp.displacementFlag) {
    diagHtml = `<div class="callout warn-box"><strong>Unresolved spatial displacement (${fmt(activeCmp.centroidOffsetM, 1)} m):</strong> Area agrees within ${fmt(activeCmp.absDiffPct, 1)}%, but polygon centroids differ by ${fmt(activeCmp.centroidOffsetM, 1)} m. Verify imagery registration, roof parallax and OSM edit epoch. Raw prediction is kept unshifted.</div>`;
  } else if (activeCmp.status === "invalid_geometry") {
    diagHtml = `<div class="callout err-box"><strong>Geometry error:</strong> ${escapeHtml(activeCmp.exclusionReason)}. Drag corners to uncross edges.</div>`;
  }

  host.innerHTML = `
    <div class="line">
      <small>Reference basis: <b>${escapeHtml(spec.referenceType)}</b> ${spec.referenceAreaM2 || rawCmp.referenceAreaM2 ? `(${fmt(rawCmp.referenceAreaM2 || editCmp.referenceAreaM2 || 0, 1)} m²)` : ""}</small>
      ${rec.rawMethod ? `<span class="tag tag-forecast">CV: ${escapeHtml(rec.rawMethod)}</span>` : ""}
    </div>
    <div class="scroll" style="margin-top:8px">
      <table>
        <thead>
          <tr>
            <th>Layer</th>
            <th class="num">Gross m²</th>
            <th class="num">Signed / |Δ|</th>
            <th class="num">IoU</th>
            <th class="num">Centroid Δ</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>Raw CV</b></td>
            <td class="num">${rec.rawPoints.length >= 3 ? fmt(rawCmp.candidateAreaM2, 1) : "—"}</td>
            <td class="num">${fmtDiff(rawCmp)}</td>
            <td class="num">${fmtIou(rawCmp)}</td>
            <td class="num">${fmtOff(rawCmp)}</td>
            <td>${statusBadge(rawCmp)}</td>
          </tr>
          <tr>
            <td><b>Edited / Draft</b></td>
            <td class="num">${draft.length >= 3 ? fmt(editCmp.candidateAreaM2, 1) : "—"}</td>
            <td class="num">${fmtDiff(editCmp)}</td>
            <td class="num">${fmtIou(editCmp)}</td>
            <td class="num">${fmtOff(editCmp)}</td>
            <td>${statusBadge(editCmp)}</td>
          </tr>
        </tbody>
      </table>
    </div>
    ${diagHtml}
    <div class="controls" style="margin-top:10px">
      <button type="button" onclick="resetDraftToRawCv()" ${!rec.rawPoints.length ? "disabled" : ""}>Reset to raw CV</button>
      <button type="button" onclick="adoptOsmFootprintAsDraft()" ${!getSelectedFeature() ? "disabled" : ""}>Use reference footprint</button>
      <button type="button" onclick="exportRoofComparisonCsv()">${I("download")} Comparison CSV</button>
    </div>
  `;
}

function exportRoofComparisonCsv() {
  const rows = [
    [
      "campus",
      "osm_way",
      "building_label",
      "timestamp_utc",
      "detector_method",
      "reference_type",
      "reference_area_m2",
      "raw_cv_area_m2",
      "raw_signed_diff_pct",
      "raw_abs_diff_pct",
      "raw_iou",
      "raw_centroid_offset_m",
      "raw_status",
      "edited_area_m2",
      "edited_signed_diff_pct",
      "edited_abs_diff_pct",
      "edited_iou",
      "edited_centroid_offset_m",
      "draft_provenance",
      "excluded_from_aggregate",
      "exclusion_reason",
    ],
  ];
  const now = new Date().toISOString();
  const keys = Object.keys(roofLabStore);
  const exportKeys = keys.length ? keys : [currentLabKey()];

  for (const key of exportKeys) {
    const rec = roofLabStore[key] || getLabRecord();
    const f = roofRefPack?.byWay?.get(Number(rec.wayId));
    const useWing =
      rec.campus === "vku" &&
      Number(rec.wayId) === 1044449889 &&
      refModeByCampus.vku === "north_wing" &&
      roofRefPack?.northWing;
    const spec = useWing
      ? {
          referencePoly: geojsonToLatLonRings(roofRefPack.northWing.geometry.coordinates),
          referenceType: "Analyst-defined split (VKU North Wing)",
          origin: [15.97361, 108.25191],
          osmWayId: null,
        }
      : f
        ? {
            referencePoly: geojsonToLatLonRings(f.geometry.coordinates),
            referenceType: "OSM comparison (proxy only)",
            origin: [f.properties.lat, f.properties.lon],
            osmWayId: f.properties.osm_way,
          }
        : activeReferenceSpec();
    const rawC = compareRoofOutlines(rec.rawPoints, spec.referencePoly, spec);
    const editPts = key === currentLabKey() ? draft : rec.editedPoints;
    const editC = compareRoofOutlines(editPts, spec.referencePoly, spec);
    const activeC = editPts.length >= 3 ? editC : rawC;
    rows.push([
      (rec.campus || active).toUpperCase(),
      rec.wayId || "",
      f ? buildingDisplayName(f.properties) : "Custom roof",
      rec.rawTimestamp || now,
      rec.rawMethod || "none",
      spec.referenceType,
      rawC.referenceAreaM2 != null ? rawC.referenceAreaM2.toFixed(1) : "",
      rec.rawPoints.length >= 3 ? rawC.candidateAreaM2.toFixed(1) : "",
      rawC.signedDiffPct != null ? rawC.signedDiffPct.toFixed(2) : "",
      rawC.absDiffPct != null ? rawC.absDiffPct.toFixed(2) : "",
      rawC.iou != null && rawC.status !== "different_extent" ? rawC.iou.toFixed(4) : "",
      rawC.centroidOffsetM != null && rawC.status !== "different_extent" ? rawC.centroidOffsetM.toFixed(2) : "",
      rawC.status,
      editPts.length >= 3 ? editC.candidateAreaM2.toFixed(1) : "",
      editC.signedDiffPct != null ? editC.signedDiffPct.toFixed(2) : "",
      editC.absDiffPct != null ? editC.absDiffPct.toFixed(2) : "",
      editC.iou != null && editC.status !== "different_extent" ? editC.iou.toFixed(4) : "",
      editC.centroidOffsetM != null && editC.status !== "different_extent" ? editC.centroidOffsetM.toFixed(2) : "",
      key === currentLabKey() ? draftProvenance : rec.draftProvenance,
      activeC.excludedFromAggregate ? "true" : "false",
      activeC.exclusionReason || "",
    ]);
  }
  downloadRows(`Synergy-roof-validation-${active}`, rows);
}

function applyRoof() {
  const m = footprint(draft);
  if (m < 3 || m > 142857) return;
  const usable = netArea(m);
  const f = getSelectedFeature();
  const rec = getLabRecord();
  rec.editedPoints = draft.map((p) => p.slice());
  rec.draftProvenance = draftProvenance;
  Object.assign(state(), {
    poly: draft.map((p) => p.slice()),
    rawPoly: rec.rawPoints.map((p) => p.slice()),
    roof: usable,
    roofGrossM2: Number(m.toFixed(1)),
    roofWay: f ? f.properties.osm_way : null,
    roofSource: draftProvenance || "Map estimate",
    reserve: +$("#reserve").value,
    blocked: +$("#blocked").value,
  });
  persist();
  toast(`Applied ${fmt(usable, 0)} m² usable PV area (${fmt(m, 0)} m² gross) to ${campusData().title} scenario`);
  roofMode = "3d";
  render();
}

async function mountMap() {
  const host = $("#world"),
    d = campusData();
  await library("leaflet.js");
  if (!host || !host.isConnected) return;

  // Load 114 OSM reference outlines asynchronously without blocking offline use
  await loadRoofReferences().catch(() => {
    if ($("#mapwarn")) {
      $("#mapwarn").textContent =
        "107-building OSM reference pack unavailable offline. Manual corner tracing and area input remain active.";
    }
  });
  if (!host.isConnected) return;

  const s = state();
  if (s.roofWay && roofRefPack?.byWay?.has(Number(s.roofWay))) {
    selectedWayByCampus[active] = Number(s.roofWay);
  }
  const rec = getLabRecord();
  draft = rec.editedPoints.length
    ? rec.editedPoints.map((p) => p.slice())
    : s.poly.length
      ? s.poly.map((p) => p.slice())
      : [];
  if (draft.length && rec.draftProvenance === "None") {
    draftProvenance = s.roofSource || "Saved map outline";
  }

  host.querySelector(".world-loading")?.remove();
  const map = (mapInstance = L.map(host, {
    scrollWheelZoom: false,
    maxZoom: 21,
    preferCanvas: true,
  }).setView(d.center, 17));

  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  const tileLayer = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      crossOrigin: "anonymous",
      maxNativeZoom: 19,
      maxZoom: 21,
      attribution:
        'Esri, Maxar, Earthstar Geographics · Outlines <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors (ODbL)</a>',
    }
  ).addTo(map);

  tileLayer.on("tileerror", () => {
    if (host.isConnected && $("#mapwarn")) {
      $("#mapwarn").textContent =
        "Satellite imagery host unreachable or blocked. You can still inspect the 107 OSM outlines, trace corners, or enter usable roof area manually.";
    }
  });

  osmLayer = L.layerGroup().addTo(map);
  shapeLayer = L.layerGroup().addTo(map);

  const selF = getSelectedFeature();
  if (draft.length >= 3) {
    map.fitBounds(draft, { padding: [32, 32], maxZoom: 19, animate: false });
  } else if (selF && !selF.properties.target_inside) {
    map.fitBounds(geojsonToLatLonRings(selF.geometry.coordinates)[0], {
      padding: [40, 40],
      maxZoom: 19,
      animate: false,
    });
  } else {
    targetRoof(map);
  }

  L.control.scale({ imperial: false }).addTo(map);
  map.doubleClickZoom.disable();

  map.on("zoomend", outline);
  map.on("movestart", () => {
    roofScanToken++; // Ignore any late in-flight scan after map movement
  });
  map.on("click", (event) => changeRoofCorner(event.latlng));

  renderOsmLayer();
  renderInspectorMeta();
  outline();
  new MutationObserver(() => updateRoofStateBar()).observe(host, { attributes: true, attributeFilter: ["class"] });
}

async function mountScene() {
  const host = $("#world"),
    s = state();
  await library("three.min.js");
  if (!host || !host.isConnected) return;
  host.querySelector(".world-loading")?.remove();
  const T = THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    host.innerHTML =
      campus() + "<p style='padding:12px'>WebGL unavailable. Showing illustrative campus block.</p>";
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
  const pts =
    s.poly.length >= 3 && footprint(s.poly) > 0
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
  const bounds = geom.boundingBox,
    center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3());
  const mesh = new T.Mesh(geom, [
    new T.MeshStandardMaterial({ color: 0xe2e8f0 }),
    new T.MeshStandardMaterial({ color: 0x94a3b8 }),
  ]);
  root.add(mesh);
  const line = new T.LineSegments(
    new T.EdgesGeometry(geom),
    new T.LineBasicMaterial({ color: 0x475569 })
  );
  root.add(line);
  function inside(x, y) {
    let ok = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [a, b] = pts[i],
        [c, d] = pts[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) ok = !ok;
    }
    return ok;
  }
  const capacity = Math.floor(s.roof / 2),
    step = Math.max(1, Math.ceil(Math.sqrt((size.x * size.y) / 3500))),
    locations = [];
  for (let y = bounds.min.y + step; y < bounds.max.y; y += step * 2) {
    for (let x = bounds.min.x + step / 2; x < bounds.max.x; x += step) {
      if (
        [-0.45, 0.45].every((i) =>
          [-0.94, 0.94].every((j) => inside(x + i * step, y + j * step))
        )
      ) {
        locations.push([x, y]);
      }
    }
  }
  locations.sort(
    (a, b) =>
      Math.max(
        Math.abs(a[0] - center.x) / (size.x || 1),
        Math.abs(a[1] - center.y) / (size.y || 1)
      ) -
      Math.max(
        Math.abs(b[0] - center.x) / (size.x || 1),
        Math.abs(b[1] - center.y) / (size.y || 1)
      )
  );
  const cells = locations.slice(0, Math.ceil(capacity / step ** 2));
  if (cells.length) {
    const array = new T.InstancedMesh(
      new T.BoxGeometry(0.9 * step, 1.86 * step, 0.13),
      new T.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }),
      cells.length
    );
    cells.forEach(([x, y], i) =>
      array.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, s.height + 0.12))
    );
    root.add(array);
  }
  const sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(30, -20, 60);
  scene.add(sun, new T.AmbientLight(0xffffff, 1.8));
  root.position.copy(center).negate();
  camera.up.set(0, 0, 1);
  let angle = -0.98,
    elev = 0.72,
    drag = null;
  function draw() {
    const W = host.clientWidth,
      H = host.clientHeight;
    if (!W || !H) return;
    const span = size.length() * 0.57 * Math.max(1, H / W);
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
        Math.sin(elev)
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
  const ro = new ResizeObserver(draw);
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
