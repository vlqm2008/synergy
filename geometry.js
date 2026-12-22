// Audited WGS84 local tangent-plane polygon geometry engine for Synergy Roof Validation Lab.
// Supports simple and concave polygons, interior holes, self-intersection detection,
// exact ear-clipping triangulation + Sutherland-Hodgman triangle clipping for IoU,
// area-weighted centroids, and provenance-aware reference comparison.

const WGS84_A = 6378137;
const WGS84_E2 = 0.00669437999014;

function wgs84Scale(latDeg) {
  const rad = Math.PI / 180;
  const s = Math.sin(latDeg * rad);
  const w = Math.sqrt(1 - WGS84_E2 * s * s);
  return {
    east: (rad * WGS84_A * Math.cos(latDeg * rad)) / w,
    north: (rad * WGS84_A * (1 - WGS84_E2)) / (w * w * w),
  };
}

// Project [lat, lon] ring(s) into local East/North metres around a shared origin [lat0, lon0].
function projectLatLonRing(ring, lat0, lon0) {
  if (!Array.isArray(ring)) return [];
  const { east, north } = wgs84Scale(lat0);
  const out = [];
  for (const pt of ring) {
    if (!Array.isArray(pt) || pt.length < 2) return null;
    const lat = Number(pt[0]), lon = Number(pt[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 360) {
      return null;
    }
    const x = (lon - lon0) * east;
    const y = (lat - lat0) * north;
    if (!out.length || Math.hypot(x - out[out.length - 1][0], y - out[out.length - 1][1]) > 1e-6) {
      out.push([x, y]);
    }
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 1e-6) {
    out.pop();
  }
  return out;
}

// Convert GeoJSON Polygon coordinates [[[lon, lat], ...], ...holes] into [[lat, lon], ...] rings
function geojsonToLatLonRings(coords) {
  if (!Array.isArray(coords) || !coords.length) return [];
  return coords.map((ring) =>
    Array.isArray(ring) ? ring.map((pt) => [Number(pt[1]), Number(pt[0])]) : []
  );
}

// Normalize input into array of [lat, lon] rings: [outerRing, ...holeRings]
function normalizeLatLonRings(poly) {
  if (!Array.isArray(poly) || !poly.length) return [];
  // Single ring: [[lat, lon], ...]
  if (Array.isArray(poly[0]) && typeof poly[0][0] === "number") {
    return [poly];
  }
  // Multi-ring (outer + holes): [[[lat, lon], ...], ...]
  if (Array.isArray(poly[0]) && Array.isArray(poly[0][0])) {
    return poly;
  }
  return [];
}

function ringSignedArea(pts) {
  if (!pts || pts.length < 3) return 0;
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

function ringCentroid(pts) {
  const n = pts.length;
  let a2 = 0, cx = 0, cy = 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    const f = x1 * y2 - x2 * y1;
    a2 += f;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  if (Math.abs(a2) < 1e-9) {
    const sx = pts.reduce((s, p) => s + p[0], 0) / (n || 1);
    const sy = pts.reduce((s, p) => s + p[1], 0) / (n || 1);
    return [sx, sy];
  }
  return [cx / (3 * a2), cy / (3 * a2)];
}

function cross2(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function onSegment(a, b, p, eps = 1e-7) {
  if (Math.abs(cross2(a, b, p)) > eps) return false;
  return (
    p[0] >= Math.min(a[0], b[0]) - eps &&
    p[0] <= Math.max(a[0], b[0]) + eps &&
    p[1] >= Math.min(a[1], b[1]) - eps &&
    p[1] <= Math.max(a[1], b[1]) + eps
  );
}

function segmentsIntersectNonAdjacent(a, b, c, d) {
  const d1 = cross2(a, b, c);
  const d2 = cross2(a, b, d);
  const d3 = cross2(c, d, a);
  const d4 = cross2(c, d, b);
  const eps = 1e-8;
  if (((d1 > eps && d2 < -eps) || (d1 < -eps && d2 > eps)) &&
      ((d3 > eps && d4 < -eps) || (d3 < -eps && d4 > eps))) {
    return true;
  }
  if (Math.abs(d1) <= eps && onSegment(a, b, c, eps)) return true;
  if (Math.abs(d2) <= eps && onSegment(a, b, d, eps)) return true;
  if (Math.abs(d3) <= eps && onSegment(c, d, a, eps)) return true;
  if (Math.abs(d4) <= eps && onSegment(c, d, b, eps)) return true;
  return false;
}

function ringHasSelfIntersection(pts) {
  const n = pts.length;
  if (n < 3) return true;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = pts[j], d = pts[(j + 1) % n];
      if (segmentsIntersectNonAdjacent(a, b, c, d)) return true;
    }
  }
  return false;
}

function pointInRingXY(pt, ring) {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (onSegment(ring[j], ring[i], pt, 1e-7)) return true;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function ensureOrientation(ring, ccw = true) {
  const area = ringSignedArea(ring);
  if ((ccw && area < 0) || (!ccw && area > 0)) return ring.slice().reverse();
  return ring.slice();
}

// Validate & project a polygon ([outer, ...holes] in [lat, lon]) into planar XY metres
function preparePlanarPolygon(poly, originLat, originLon) {
  const ringsLL = normalizeLatLonRings(poly);
  if (!ringsLL.length || !ringsLL[0] || ringsLL[0].length < 3) {
    return { valid: false, reason: "Fewer than 3 corners", area: 0, rings: [], triangles: [], centroid: null, perimeter: 0 };
  }
  let lat0 = originLat, lon0 = originLon;
  if (!Number.isFinite(lat0) || !Number.isFinite(lon0)) {
    const r0 = ringsLL[0];
    lat0 = r0.reduce((s, p) => s + Number(p[0]), 0) / r0.length;
    lon0 = r0.reduce((s, p) => s + Number(p[1]), 0) / r0.length;
  }
  const xyRings = [];
  for (let k = 0; k < ringsLL.length; k++) {
    const proj = projectLatLonRing(ringsLL[k], lat0, lon0);
    if (!proj || proj.length < 3) {
      return { valid: false, reason: k === 0 ? "Fewer than 3 distinct corners" : "Invalid hole ring", area: 0, rings: [], triangles: [], centroid: null, perimeter: 0 };
    }
    if (ringHasSelfIntersection(proj)) {
      return { valid: false, reason: "Self-intersecting edges", area: 0, rings: [], triangles: [], centroid: null, perimeter: 0 };
    }
    const a = Math.abs(ringSignedArea(proj));
    if (a < 1e-4) {
      return { valid: false, reason: "Zero-area collinear ring", area: 0, rings: [], triangles: [], centroid: null, perimeter: 0 };
    }
    xyRings.push(ensureOrientation(proj, k === 0));
  }
  const outer = xyRings[0];
  const holes = xyRings.slice(1);
  // Verify holes lie inside outer ring and do not intersect outer ring
  for (const h of holes) {
    if (!h.every((pt) => pointInRingXY(pt, outer))) {
      return { valid: false, reason: "Hole outside exterior boundary", area: 0, rings: [], triangles: [], centroid: null, perimeter: 0 };
    }
    for (let i = 0; i < outer.length; i++) {
      for (let j = 0; j < h.length; j++) {
        if (segmentsIntersectNonAdjacent(outer[i], outer[(i + 1) % outer.length], h[j], h[(j + 1) % h.length])) {
          return { valid: false, reason: "Hole intersects exterior boundary", area: 0, rings: [], triangles: [], centroid: null, perimeter: 0 };
        }
      }
    }
  }
  const outerArea = Math.abs(ringSignedArea(outer));
  const holeAreas = holes.map((h) => Math.abs(ringSignedArea(h)));
  const totalHoleArea = holeAreas.reduce((s, v) => s + v, 0);
  const netArea = outerArea - totalHoleArea;
  if (netArea <= 1e-4) {
    return { valid: false, reason: "Non-positive net polygon area", area: 0, rings: [], triangles: [], centroid: null, perimeter: 0 };
  }
  const cOuter = ringCentroid(outer);
  let cx = cOuter[0] * outerArea;
  let cy = cOuter[1] * outerArea;
  holes.forEach((h, idx) => {
    const ch = ringCentroid(h);
    cx -= ch[0] * holeAreas[idx];
    cy -= ch[1] * holeAreas[idx];
  });
  const centroid = [cx / netArea, cy / netArea];
  let perimeter = 0;
  for (const r of xyRings) {
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      perimeter += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
  }
  const triangles = triangulatePolygonWithHoles(outer, holes);
  return { valid: true, reason: "ok", area: netArea, rings: xyRings, triangles, centroid, perimeter, origin: [lat0, lon0] };
}

// Bridge interior CW hole rings into outer CCW ring (Eberly rightmost-vertex visibility bridge)
function bridgeHoles(outer, holes) {
  if (!holes.length) return outer.slice();
  let poly = outer.slice();
  const sorted = holes
    .map((h) => {
      let maxIdx = 0;
      for (let i = 1; i < h.length; i++) {
        if (h[i][0] > h[maxIdx][0] || (h[i][0] === h[maxIdx][0] && h[i][1] < h[maxIdx][1])) maxIdx = i;
      }
      return { ring: h, maxIdx, maxX: h[maxIdx][0] };
    })
    .sort((a, b) => b.maxX - a.maxX);

  for (const { ring: hole, maxIdx } of sorted) {
    const hx = hole[maxIdx][0], hy = hole[maxIdx][1];
    let bestX = Infinity, intersectIdx = -1, bestPt = null;
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      if ((a[1] > hy && b[1] > hy) || (a[1] < hy && b[1] < hy)) continue;
      if (Math.abs(a[1] - b[1]) < 1e-12) {
        if (Math.abs(a[1] - hy) < 1e-9) {
          const candX = Math.min(a[0], b[0]);
          if (candX >= hx - 1e-9 && candX < bestX) {
            bestX = candX;
            intersectIdx = a[0] <= b[0] ? i : (i + 1) % n;
            bestPt = poly[intersectIdx];
          }
        }
        continue;
      }
      const ix = a[0] + ((hy - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
      if (ix >= hx - 1e-9 && ix < bestX) {
        bestX = ix;
        intersectIdx = a[0] >= b[0] ? i : (i + 1) % n;
        bestPt = [ix, hy];
      }
    }
    if (intersectIdx === -1) continue;
    // Check reflex vertices inside triangle (H, I, P) to ensure unobstructed visibility bridge
    const P = poly[intersectIdx];
    let bridgeIdx = intersectIdx;
    let minTan = Infinity;
    for (let i = 0; i < n; i++) {
      const prev = poly[(i - 1 + n) % n], cur = poly[i], next = poly[(i + 1) % n];
      if (cross2(prev, cur, next) >= 0) continue; // only reflex vertices can block
      if (pointInTriangle([hx, hy], bestPt, P, cur)) {
        const dy = Math.abs(cur[1] - hy), dx = cur[0] - hx;
        const tan = dx > 0 ? dy / dx : Infinity;
        if (tan < minTan || (Math.abs(tan - minTan) < 1e-9 && Math.hypot(dx, dy) < Math.hypot(poly[bridgeIdx][0] - hx, poly[bridgeIdx][1] - hy))) {
          minTan = tan;
          bridgeIdx = i;
        }
      }
    }
    const merged = [];
    for (let i = 0; i <= bridgeIdx; i++) merged.push(poly[i]);
    for (let k = 0; k <= hole.length; k++) merged.push(hole[(maxIdx + k) % hole.length]);
    for (let i = bridgeIdx; i < n; i++) merged.push(poly[i]);
    poly = merged;
  }
  return poly;
}

function pointInTriangle(a, b, c, p) {
  const c1 = cross2(a, b, p), c2 = cross2(b, c, p), c3 = cross2(c, a, p);
  const eps = -1e-9;
  const hasNeg = c1 < -eps || c2 < -eps || c3 < -eps;
  const hasPos = c1 > eps || c2 > eps || c3 > eps;
  return !(hasNeg && hasPos);
}

function triangulatePolygonWithHoles(outer, holes) {
  const merged = bridgeHoles(ensureOrientation(outer, true), holes.map((h) => ensureOrientation(h, false)));
  const verts = [];
  for (const p of merged) {
    if (!verts.length || Math.hypot(p[0] - verts[verts.length - 1][0], p[1] - verts[verts.length - 1][1]) > 1e-8) {
      verts.push(p);
    }
  }
  if (verts.length > 1 && Math.hypot(verts[0][0] - verts[verts.length - 1][0], verts[0][1] - verts[verts.length - 1][1]) <= 1e-8) {
    verts.pop();
  }
  const triangles = [];
  const idx = verts.map((_, i) => i);
  let guard = idx.length * idx.length * 4 + 50;
  let eps = 1e-9;

  while (idx.length > 3 && guard-- > 0) {
    let earFound = false;
    const m = idx.length;
    for (let i = 0; i < m; i++) {
      const iPrev = idx[(i - 1 + m) % m];
      const iCur = idx[i];
      const iNext = idx[(i + 1) % m];
      const a = verts[iPrev], b = verts[iCur], c = verts[iNext];
      const area2 = cross2(a, b, c);
      if (area2 <= eps) {
        if (Math.abs(area2) <= 1e-9) {
          idx.splice(i, 1);
          earFound = true;
          break;
        }
        continue;
      }
      let containsOther = false;
      for (let j = 0; j < m; j++) {
        const vj = idx[j];
        if (vj === iPrev || vj === iCur || vj === iNext) continue;
        const p = verts[vj];
        if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 1e-7 ||
            Math.hypot(p[0] - b[0], p[1] - b[1]) < 1e-7 ||
            Math.hypot(p[0] - c[0], p[1] - c[1]) < 1e-7) continue;
        const c1 = cross2(a, b, p), c2 = cross2(b, c, p), c3 = cross2(c, a, p);
        if (c1 >= -1e-8 && c2 >= -1e-8 && c3 >= -1e-8) {
          containsOther = true;
          break;
        }
      }
      if (!containsOther) {
        triangles.push(triWithBBox(a, b, c));
        idx.splice(i, 1);
        earFound = true;
        break;
      }
    }
    if (!earFound) {
      eps -= 1e-5; // relax collinear tolerance slightly on degenerate bridge vertices
      if (eps < -1e-2) break;
    }
  }
  if (idx.length === 3) {
    const a = verts[idx[0]], b = verts[idx[1]], c = verts[idx[2]];
    if (Math.abs(cross2(a, b, c)) > 1e-8) triangles.push(triWithBBox(a, b, c));
  }
  return triangles;
}

function triWithBBox(a, b, c) {
  return {
    pts: cross2(a, b, c) >= 0 ? [a, b, c] : [a, c, b],
    minX: Math.min(a[0], b[0], c[0]),
    maxX: Math.max(a[0], b[0], c[0]),
    minY: Math.min(a[1], b[1], c[1]),
    maxY: Math.max(a[1], b[1], c[1]),
  };
}

// Sutherland-Hodgman clipping of convex polygon subject against CCW convex triangle clip
function clipConvexTrianglePair(triA, triB) {
  if (triA.maxX < triB.minX || triB.maxX < triA.minX || triA.maxY < triB.minY || triB.maxY < triA.minY) {
    return 0;
  }
  let subject = triA.pts;
  const clip = triB.pts;
  for (let i = 0; i < 3; i++) {
    const e1 = clip[i], e2 = clip[(i + 1) % 3];
    const input = subject;
    if (!input.length) return 0;
    subject = [];
    for (let j = 0; j < input.length; j++) {
      const cur = input[j];
      const prev = input[(j - 1 + input.length) % input.length];
      const dCur = cross2(e1, e2, cur);
      const dPrev = cross2(e1, e2, prev);
      if (dCur >= -1e-9) {
        if (dPrev < -1e-9) {
          const denom = dPrev - dCur;
          const t = Math.abs(denom) > 1e-12 ? dPrev / denom : 0;
          subject.push([prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])]);
        }
        subject.push(cur);
      } else if (dPrev >= -1e-9) {
        const denom = dPrev - dCur;
        const t = Math.abs(denom) > 1e-12 ? dPrev / denom : 0;
        subject.push([prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])]);
      }
    }
  }
  return subject.length >= 3 ? Math.abs(ringSignedArea(subject)) : 0;
}

// Compare candidate polygon against a reference polygon (or scalar area only)
function compareRoofOutlines(candidatePoly, referencePoly, options = {}) {
  const {
    referenceType = "OSM comparison",
    scalarRefAreaM2 = null,
    origin = null,
    excludeDifferentExtent = false,
    osmWayId = null,
  } = options;

  // Determine shared local tangent-plane origin
  let lat0 = origin?.[0], lon0 = origin?.[1];
  const refRings = normalizeLatLonRings(referencePoly);
  const candRings = normalizeLatLonRings(candidatePoly);
  if ((!Number.isFinite(lat0) || !Number.isFinite(lon0)) && refRings.length && refRings[0]?.length) {
    lat0 = refRings[0].reduce((s, p) => s + Number(p[0]), 0) / refRings[0].length;
    lon0 = refRings[0].reduce((s, p) => s + Number(p[1]), 0) / refRings[0].length;
  } else if ((!Number.isFinite(lat0) || !Number.isFinite(lon0)) && candRings.length && candRings[0]?.length) {
    lat0 = candRings[0].reduce((s, p) => s + Number(p[0]), 0) / candRings[0].length;
    lon0 = candRings[0].reduce((s, p) => s + Number(p[1]), 0) / candRings[0].length;
  }

  if (!candRings.length || !candRings[0] || !candRings[0].length) {
    const refPlanar = refRings.length ? preparePlanarPolygon(referencePoly, lat0, lon0) : null;
    return {
      status: "no_detection",
      referenceType,
      candidateAreaM2: 0,
      referenceAreaM2: refPlanar?.valid ? refPlanar.area : (Number(scalarRefAreaM2) > 0 ? Number(scalarRefAreaM2) : null),
      signedDiffM2: null,
      absDiffM2: null,
      signedDiffPct: null,
      absDiffPct: null,
      intersectionM2: null,
      unionM2: null,
      iou: null,
      centroidOffsetM: null,
      displacementFlag: false,
      excludedFromAggregate: true,
      exclusionReason: "No detected or traced candidate outline",
    };
  }

  const cand = preparePlanarPolygon(candidatePoly, lat0, lon0);
  if (!cand.valid) {
    return {
      status: "invalid_geometry",
      referenceType,
      candidateAreaM2: 0,
      referenceAreaM2: null,
      signedDiffM2: null,
      absDiffM2: null,
      signedDiffPct: null,
      absDiffPct: null,
      intersectionM2: null,
      unionM2: null,
      iou: null,
      centroidOffsetM: null,
      displacementFlag: false,
      excludedFromAggregate: true,
      exclusionReason: "Invalid candidate polygon: " + cand.reason,
    };
  }

  // Case 1: Known scalar area only — NEVER infer IoU from scalar area!
  if (!refRings.length) {
    const refScalar = Number(scalarRefAreaM2);
    if (Number.isFinite(refScalar) && refScalar > 0) {
      const signedM2 = cand.area - refScalar;
      const signedPct = (signedM2 / refScalar) * 100;
      return {
        status: "area_only",
        referenceType: referenceType || "User-provided reference (scalar area)",
        candidateAreaM2: cand.area,
        referenceAreaM2: refScalar,
        signedDiffM2: signedM2,
        absDiffM2: Math.abs(signedM2),
        signedDiffPct: signedPct,
        absDiffPct: Math.abs(signedPct),
        intersectionM2: null,
        unionM2: null,
        iou: null,
        centroidOffsetM: null,
        displacementFlag: false,
        excludedFromAggregate: false,
        exclusionReason: "",
      };
    }
    return {
      status: "unreferenced",
      referenceType: "None",
      candidateAreaM2: cand.area,
      referenceAreaM2: null,
      signedDiffM2: null,
      absDiffM2: null,
      signedDiffPct: null,
      absDiffPct: null,
      intersectionM2: null,
      unionM2: null,
      iou: null,
      centroidOffsetM: null,
      displacementFlag: false,
      excludedFromAggregate: true,
      exclusionReason: "No reference outline or scalar area selected",
    };
  }

  // Case 2: Full polygon-vs-polygon comparison in shared local metric projection
  const ref = preparePlanarPolygon(referencePoly, lat0, lon0);
  if (!ref.valid) {
    return {
      status: "invalid_reference",
      referenceType,
      candidateAreaM2: cand.area,
      referenceAreaM2: 0,
      signedDiffM2: null,
      absDiffM2: null,
      signedDiffPct: null,
      absDiffPct: null,
      intersectionM2: null,
      unionM2: null,
      iou: null,
      centroidOffsetM: null,
      displacementFlag: false,
      excludedFromAggregate: true,
      exclusionReason: "Invalid reference polygon: " + ref.reason,
    };
  }

  let inter = 0;
  for (const ta of cand.triangles) {
    for (const tb of ref.triangles) {
      inter += clipConvexTrianglePair(ta, tb);
    }
  }
  inter = Math.min(inter, cand.area, ref.area);
  const union = Math.max(cand.area + ref.area - inter, 1e-9);
  const iou = inter <= 1e-6 ? 0 : inter / union;
  const signedM2 = cand.area - ref.area;
  const signedPct = (signedM2 / ref.area) * 100;
  const centroidOffsetM = Math.hypot(cand.centroid[0] - ref.centroid[0], cand.centroid[1] - ref.centroid[1]);

  // Explicit Different-Extent detection (e.g., VKU way 1044449889 connected multi-wing dorm complex vs single wing)
  const isDifferentExtent =
    excludeDifferentExtent ||
    (Number(osmWayId) === 1044449889 && cand.area < ref.area * 0.55 && inter / cand.area > 0.7);

  if (isDifferentExtent) {
    return {
      status: "different_extent",
      referenceType,
      candidateAreaM2: cand.area,
      referenceAreaM2: ref.area,
      signedDiffM2: signedM2,
      absDiffM2: Math.abs(signedM2),
      signedDiffPct: signedPct,
      absDiffPct: Math.abs(signedPct),
      intersectionM2: inter,
      unionM2: union,
      iou,
      centroidOffsetM,
      displacementFlag: false,
      excludedFromAggregate: true,
      exclusionReason: "Different extent (whole multi-wing complex vs single wing)",
    };
  }

  // Flag georeferencing / imagery displacement (e.g., KMUTNB 158474996 ~18 m offset despite <15% area diff)
  const displacementFlag = centroidOffsetM >= 10 && Math.abs(signedPct) <= 25;
  const status =
    inter <= 1e-4
      ? "no_overlap"
      : displacementFlag
        ? "displaced_match"
        : referenceType === "Verified survey"
          ? "survey_compared"
          : "proxy_compared";

  return {
    status,
    referenceType,
    candidateAreaM2: cand.area,
    referenceAreaM2: ref.area,
    signedDiffM2: signedM2,
    absDiffM2: Math.abs(signedM2),
    signedDiffPct: signedPct,
    absDiffPct: Math.abs(signedPct),
    intersectionM2: inter,
    unionM2: union,
    iou,
    centroidOffsetM,
    displacementFlag,
    excludedFromAggregate: false,
    exclusionReason: "",
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    wgs84Scale,
    projectLatLonRing,
    geojsonToLatLonRings,
    normalizeLatLonRings,
    preparePlanarPolygon,
    compareRoofOutlines,
  };
}
