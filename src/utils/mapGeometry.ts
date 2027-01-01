import polygonClipping from 'polygon-clipping';
import type {
  DistrictDefinition,
  KingdomDefinition,
  Point,
  ProvinceDefinition,
} from '../types/game';

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 680;

type RingCoord = [number, number];

function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function clipPolygonByBisector(poly: Point[], a: Point, b: Point): Point[] {
  if (poly.length === 0) return [];
  const mx = (a.x + b.x) * 0.5;
  const my = (a.y + b.y) * 0.5;
  const nx = b.x - a.x;
  const ny = b.y - a.y;

  const dist = (p: Point) => (p.x - mx) * nx + (p.y - my) * ny;
  const out: Point[] = [];

  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const dc = dist(curr);
    const dp = dist(prev);
    const currIn = dc <= 0.0001;
    const prevIn = dp <= 0.0001;

    if (currIn !== prevIn) {
      const denom = dp - dc;
      if (Math.abs(denom) > 1e-9) {
        const t = dp / denom;
        out.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t,
        });
      }
    }
    if (currIn) out.push(curr);
  }
  return out;
}

function computeVoronoiCell(seed: Point, allSeeds: Point[]): Point[] {
  let poly: Point[] = [
    { x: -20, y: -20 },
    { x: MAP_WIDTH + 20, y: -20 },
    { x: MAP_WIDTH + 20, y: MAP_HEIGHT + 20 },
    { x: -20, y: MAP_HEIGHT + 20 },
  ];
  for (const other of allSeeds) {
    if (other === seed) continue;
    poly = clipPolygonByBisector(poly, seed, other);
    if (poly.length === 0) break;
  }
  return poly;
}

function quant(v: number): string {
  return (Math.round(v * 10) / 10).toFixed(1);
}

function jitterEdge(p1: Point, p2: Point, amplitude: number, segments = 4): Point[] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 14) return [p1];

  const k1 = `${quant(p1.x)},${quant(p1.y)}`;
  const k2 = `${quant(p2.x)},${quant(p2.y)}`;
  const reversed = k1 > k2;
  const a = reversed ? p2 : p1;
  const b = reversed ? p1 : p2;
  const edgeKey = reversed ? `${k2}|${k1}` : `${k1}|${k2}`;

  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const nx = -aby / len;
  const ny = abx / len;
  const steps = Math.max(2, Math.min(segments, Math.round(len / 28)));
  const maxAmp = Math.min(amplitude, len * 0.14);

  const pts: Point[] = [a];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const env = Math.sin(Math.PI * t);
    const n = (hashString(`${edgeKey}:${i}`) - 0.5) * 2;
    const offset = n * maxAmp * env;
    pts.push({
      x: a.x + abx * t + nx * offset,
      y: a.y + aby * t + ny * offset,
    });
  }
  pts.push(b);

  const ordered = reversed ? pts.reverse() : pts;
  return ordered.slice(0, -1);
}

export function jitterPolygonPoints(pts: Point[], amplitude: number, segments = 3): Point[] {
  if (pts.length < 3) return [];
  const expanded: Point[] = [];
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    expanded.push(...jitterEdge(curr, next, amplitude, segments));
  }
  return expanded;
}

export function polygonToPath(pts: Point[]): string {
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
  }
  return `${d} Z`;
}

export function polygonsToPath(polys: Point[][]): string {
  return polys.map(polygonToPath).filter(Boolean).join(' ');
}

export function jitterPolygonPath(pts: Point[], amplitude: number, segments = 3): string {
  return polygonToPath(jitterPolygonPoints(pts, amplitude, segments));
}

function toClosedRing(pts: Point[]): RingCoord[] {
  if (pts.length === 0) return [];
  const ring: RingCoord[] = pts.map((p) => [p.x, p.y]);
  ring.push([pts[0].x, pts[0].y]);
  return ring;
}

function fromClosedRing(ring: RingCoord[]): Point[] {
  if (ring.length <= 1) return ring.map(([x, y]) => ({ x, y }));
  const last = ring[ring.length - 1];
  const first = ring[0];
  const hasDup = Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6;
  const slice = hasDup ? ring.slice(0, -1) : ring;
  return slice.map(([x, y]) => ({ x, y }));
}

function polygonArea(pts: Point[]): number {
  let area = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    area += pts[j].x * pts[i].y - pts[i].x * pts[j].y;
  }
  return Math.abs(area) * 0.5;
}

export function pointInPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToPolygonBoundary(p: Point, poly: Point[]): number {
  let minDistSq = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j];
    const b = poly[i];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    let t = 0;
    if (lenSq > 1e-9) {
      t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
    }
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const dSq = (p.x - px) * (p.x - px) + (p.y - py) * (p.y - py);
    if (dSq < minDistSq) minDistSq = dSq;
  }
  return Math.sqrt(minDistSq);
}

export function isInsideKingdomLand(p: Point, kingdom: KingdomDefinition): boolean {
  if (kingdom.centerIsland && pointInPolygon(p, kingdom.centerIsland.polygon)) return true;
  if (!pointInPolygon(p, kingdom.coastline)) return false;
  if (kingdom.innerHole && pointInPolygon(p, kingdom.innerHole)) return false;
  return true;
}

export interface ProvinceGeometry {
  id: string;
  path: string;
  clippedPolygons: Point[][];
  primaryPolygon: Point[];
  seed: Point;
  labelPoint: Point;
  isStandaloneIsland: boolean;
}

export interface KingdomMapGeometry {
  coastPath: string;
  clipPath: string;
  holePath?: string;
  centerIslandPath?: string;
  isletPaths: string[];
  provinces: Record<string, ProvinceGeometry>;
}

const geometryCache = new Map<string, KingdomMapGeometry>();

export function buildKingdomGeometry(
  kingdom: KingdomDefinition,
  provinces: ProvinceDefinition[]
): KingdomMapGeometry {
  const cached = geometryCache.get(kingdom.id);
  if (cached) return cached;

  const coastPoints = jitterPolygonPoints(kingdom.coastline, 5.5, 3);
  const holePoints = kingdom.innerHole ? jitterPolygonPoints(kingdom.innerHole, 4.5, 3) : undefined;
  const coastRing = toClosedRing(coastPoints);
  const holeRing = holePoints ? toClosedRing(holePoints) : undefined;
  const landGeom: polygonClipping.MultiPolygon = holeRing
    ? [[coastRing, holeRing]]
    : [[coastRing]];

  const centerId = kingdom.centerIsland?.provinceId;
  const mainlandProvinces = provinces.filter((p) => p.id !== centerId);
  const allSeeds = mainlandProvinces.map((p) => p.seed);
  const provinceGeoms: Record<string, ProvinceGeometry> = {};

  for (const prov of mainlandProvinces) {
    const rawCell = computeVoronoiCell(prov.seed, allSeeds);
    const cellPoints = jitterPolygonPoints(rawCell, 9.5, 4);
    const path = polygonToPath(cellPoints);

    const clipped = polygonClipping.intersection([[toClosedRing(cellPoints)]], landGeom);
    const clippedPolygons: Point[][] = clipped
      .map((poly) => fromClosedRing(poly[0]))
      .filter((pts) => pts.length >= 3 && polygonArea(pts) > 1);

    // Primary polygon is the one with the largest area (or fallback to cellPoints)
    let primaryPolygon = clippedPolygons[0] ?? cellPoints;
    let bestArea = polygonArea(primaryPolygon);
    for (let i = 1; i < clippedPolygons.length; i++) {
      const a = polygonArea(clippedPolygons[i]);
      if (a > bestArea) {
        bestArea = a;
        primaryPolygon = clippedPolygons[i];
      }
    }

    const labelPoint = prov.labelOffset
      ? { x: prov.seed.x + prov.labelOffset.x, y: prov.seed.y + prov.labelOffset.y }
      : { x: prov.seed.x, y: prov.seed.y };
    provinceGeoms[prov.id] = {
      id: prov.id,
      path,
      clippedPolygons: clippedPolygons.length > 0 ? clippedPolygons : [cellPoints],
      primaryPolygon,
      seed: prov.seed,
      labelPoint,
      isStandaloneIsland: false,
    };
  }

  let centerIslandPath: string | undefined;
  if (kingdom.centerIsland) {
    const islandPoints = jitterPolygonPoints(kingdom.centerIsland.polygon, 4.5, 3);
    centerIslandPath = polygonToPath(islandPoints);
    const centerProv = provinces.find((p) => p.id === centerId);
    if (centerProv) {
      provinceGeoms[centerProv.id] = {
        id: centerProv.id,
        path: centerIslandPath,
        clippedPolygons: [islandPoints],
        primaryPolygon: islandPoints,
        seed: centerProv.seed,
        labelPoint: centerProv.labelOffset
          ? { x: centerProv.seed.x + centerProv.labelOffset.x, y: centerProv.seed.y + centerProv.labelOffset.y }
          : { x: centerProv.seed.x, y: centerProv.seed.y },
        isStandaloneIsland: true,
      };
    }
  }

  const coastPath = polygonToPath(coastPoints);
  const holePath = holePoints ? polygonToPath(holePoints) : undefined;
  const clipPath = holePath ? `${coastPath} ${holePath}` : coastPath;
  const isletPaths = (kingdom.islets ?? []).map((isl) => jitterPolygonPath(isl, 2.5, 2));

  const result: KingdomMapGeometry = {
    coastPath,
    clipPath,
    holePath,
    centerIslandPath,
    isletPaths,
    provinces: provinceGeoms,
  };
  geometryCache.set(kingdom.id, result);
  return result;
}

export interface ProvinceDistrictGeometry {
  id: string;
  path: string;
  center: Point;
}

export interface ProvinceMapGeometry {
  borderPath: string;
  clipPath: string;
  riverPath: string;
  districts: Record<string, ProvinceDistrictGeometry>;
  roads: { from: Point; to: Point }[];
}

const provinceGeometryCache = new Map<string, ProvinceMapGeometry>();

function buildMstRoads(centers: Point[]): { from: Point; to: Point }[] {
  const n = centers.length;
  if (n <= 1) return [];
  const inTree = new Array<boolean>(n).fill(false);
  inTree[0] = true;
  const roads: { from: Point; to: Point }[] = [];
  const edgeKeys = new Set<string>();

  for (let step = 1; step < n; step++) {
    let bestU = -1;
    let bestV = -1;
    let bestDist = Infinity;
    for (let u = 0; u < n; u++) {
      if (!inTree[u]) continue;
      for (let v = 0; v < n; v++) {
        if (inTree[v]) continue;
        const d = Math.hypot(centers[u].x - centers[v].x, centers[u].y - centers[v].y);
        if (d < bestDist) {
          bestDist = d;
          bestU = u;
          bestV = v;
        }
      }
    }
    if (bestU !== -1 && bestV !== -1) {
      inTree[bestV] = true;
      roads.push({ from: centers[bestU], to: centers[bestV] });
      const a = Math.min(bestU, bestV);
      const b = Math.max(bestU, bestV);
      edgeKeys.add(`${a}-${b}`);
    }
  }

  // Add 1 strategic cross-link road for natural regional connectivity
  let extraU = -1;
  let extraV = -1;
  let extraDist = Infinity;
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      if (edgeKeys.has(`${u}-${v}`)) continue;
      const d = Math.hypot(centers[u].x - centers[v].x, centers[u].y - centers[v].y);
      if (d < extraDist) {
        extraDist = d;
        extraU = u;
        extraV = v;
      }
    }
  }
  if (extraU !== -1 && extraV !== -1 && extraDist < 220) {
    roads.push({ from: centers[extraU], to: centers[extraV] });
  }

  return roads;
}

interface InteriorSample {
  x: number;
  y: number;
  edgeDist: number;
}

function sampleInteriorPoints(poly: Point[]): InteriorSample[] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const cols = 38;
  const rows = 30;
  const stepX = (maxX - minX) / cols;
  const stepY = (maxY - minY) / rows;
  const samples: InteriorSample[] = [];

  for (let r = 0; r <= rows; r++) {
    const y = minY + (r + 0.5) * stepY;
    if (y > maxY) continue;
    for (let c = 0; c <= cols; c++) {
      const x = minX + (c + 0.5) * stepX;
      if (x > maxX) continue;
      const pt = { x, y };
      if (pointInPolygon(pt, poly)) {
        samples.push({ x, y, edgeDist: distToPolygonBoundary(pt, poly) });
      }
    }
  }
  return samples;
}

function findNearestSample(pt: Point, samples: InteriorSample[]): Point {
  let best = samples[0];
  let bestDist = Infinity;
  for (const s of samples) {
    const d = (s.x - pt.x) * (s.x - pt.x) + (s.y - pt.y) * (s.y - pt.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return { x: best.x, y: best.y };
}

function placeDistrictCentersInsidePolygon(
  provinceId: string,
  count: number,
  poly: Point[]
): Point[] {
  const samples = sampleInteriorPoints(poly);
  if (samples.length === 0 || count === 0) return [];

  // Prefer interior samples with safe clearance from borders for labels & markers
  const maxEdgeDist = samples.reduce((m, s) => (s.edgeDist > m ? s.edgeDist : m), 0);
  const preferredClearance = Math.min(28, maxEdgeDist * 0.42);
  const deepSamples = samples.filter((s) => s.edgeDist >= preferredClearance);
  const candidatePool = deepSamples.length >= count * 2 ? deepSamples : samples;

  // Deterministic farthest-point seeding across the exact polygon shape
  const centers: Point[] = [];
  const firstIdx = Math.floor(hashString(`${provinceId}:seed0`) * candidatePool.length);
  centers.push({ x: candidatePool[firstIdx].x, y: candidatePool[firstIdx].y });

  while (centers.length < count) {
    let bestScore = -1;
    let bestSample = candidatePool[0];
    for (let i = 0; i < candidatePool.length; i++) {
      const s = candidatePool[i];
      let minDist = Infinity;
      for (const c of centers) {
        const dx = s.x - c.x;
        const dy = (s.y - c.y) * 1.15;
        const d = Math.hypot(dx, dy);
        if (d < minDist) minDist = d;
      }
      // Subtle preference for deeper interior points + deterministic tie-break
      const edgeBonus = Math.min(s.edgeDist, 40) * 0.35;
      const jitter = hashString(`${provinceId}:fps:${centers.length}:${i}`) * 0.5;
      const score = minDist + edgeBonus + jitter;
      if (score > bestScore) {
        bestScore = score;
        bestSample = s;
      }
    }
    centers.push({ x: bestSample.x, y: bestSample.y });
  }

  // Lloyd centroidal Voronoi relaxation constrained strictly inside the polygon
  const safeThreshold = Math.min(18, maxEdgeDist * 0.25);
  const safePool = samples.filter((s) => s.edgeDist >= safeThreshold);
  const clampPool = safePool.length >= count ? safePool : samples;

  for (let iter = 0; iter < 16; iter++) {
    const sumX = new Array<number>(count).fill(0);
    const sumY = new Array<number>(count).fill(0);
    const weights = new Array<number>(count).fill(0);

    for (const s of samples) {
      let nearest = 0;
      let nearestDist = Infinity;
      for (let k = 0; k < count; k++) {
        const dx = s.x - centers[k].x;
        const dy = (s.y - centers[k].y) * 1.12;
        const d = dx * dx + dy * dy;
        if (d < nearestDist) {
          nearestDist = d;
          nearest = k;
        }
      }
      // Weight slightly toward deep interior so cells don't crowd coastline vertices
      const w = 1 + Math.min(s.edgeDist, 32) * 0.025;
      sumX[nearest] += s.x * w;
      sumY[nearest] += s.y * w;
      weights[nearest] += w;
    }

    for (let k = 0; k < count; k++) {
      if (weights[k] <= 0) continue;
      const nx = sumX[k] / weights[k];
      const ny = sumY[k] / weights[k];
      const candidate = {
        x: centers[k].x + (nx - centers[k].x) * 0.75,
        y: centers[k].y + (ny - centers[k].y) * 0.75,
      };
      if (
        pointInPolygon(candidate, poly) &&
        distToPolygonBoundary(candidate, poly) >= safeThreshold * 0.7
      ) {
        centers[k] = candidate;
      } else {
        centers[k] = findNearestSample(candidate, clampPool);
      }
    }
  }

  // Sort centers deterministically top-to-bottom, left-to-right for natural district numbering flow
  centers.sort((a, b) => {
    const rowBandA = Math.round(a.y / 65);
    const rowBandB = Math.round(b.y / 65);
    if (rowBandA !== rowBandB) return rowBandA - rowBandB;
    return a.x - b.x;
  });

  return centers;
}

export function buildProvinceGeometry(
  province: ProvinceDefinition,
  districts: DistrictDefinition[],
  kingdomGeometry: KingdomMapGeometry
): ProvinceMapGeometry {
  const cacheKey = `${province.kingdomId}:${province.id}:${districts.length}`;
  const cached = provinceGeometryCache.get(cacheKey);
  if (cached) return cached;

  const kProv = kingdomGeometry.provinces[province.id];
  const rawPolygons =
    kProv && kProv.clippedPolygons.length > 0
      ? kProv.clippedPolygons
      : [
          [
            { x: 120, y: 120 },
            { x: 880, y: 120 },
            { x: 880, y: 560 },
            { x: 120, y: 560 },
          ],
        ];
  const rawPrimary = kProv?.primaryPolygon ?? rawPolygons[0];

  // Compute exact bounding box of the province polygon on the kingdom map
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const poly of rawPolygons) {
    for (const p of poly) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }

  const srcW = Math.max(1, maxX - minX);
  const srcH = Math.max(1, maxY - minY);
  const srcCx = (minX + maxX) * 0.5;
  const srcCy = (minY + maxY) * 0.5;

  // Uniformly scale & center into the SVG viewport, leaving room for top nav & bottom legend
  const padLeft = 72;
  const padRight = 72;
  const padTop = 84;
  const padBottom = 64;
  const availW = MAP_WIDTH - padLeft - padRight;
  const availH = MAP_HEIGHT - padTop - padBottom;
  const scale = Math.min(availW / srcW, availH / srcH);
  const targetCx = padLeft + availW * 0.5;
  const targetCy = padTop + availH * 0.5;

  const transformPoint = (p: Point): Point => ({
    x: targetCx + (p.x - srcCx) * scale,
    y: targetCy + (p.y - srcCy) * scale,
  });

  const scaledPolygons = rawPolygons.map((poly) => poly.map(transformPoint));
  const scaledPrimary = rawPrimary.map(transformPoint);

  // Use the exact scaled kingdom-map boundary (no re-jittering so shape matches 1:1)
  const borderPath = polygonsToPath(scaledPolygons);
  const clipPath = borderPath;

  const centers = placeDistrictCentersInsidePolygon(province.id, districts.length, scaledPrimary);

  // Assign stronghold district to the center closest to the kingdom-map province seed
  const scaledSeed = kProv ? transformPoint(kProv.seed) : { x: targetCx, y: targetCy };
  const orderedCenters = [...centers];
  const strongholdIdx = districts.findIndex((d) => d.isStronghold);
  if (strongholdIdx !== -1 && orderedCenters.length > strongholdIdx) {
    let bestCIdx = strongholdIdx;
    let bestDist = Infinity;
    for (let i = 0; i < orderedCenters.length; i++) {
      const d = Math.hypot(orderedCenters[i].x - scaledSeed.x, orderedCenters[i].y - scaledSeed.y);
      if (d < bestDist) {
        bestDist = d;
        bestCIdx = i;
      }
    }
    if (bestCIdx !== strongholdIdx) {
      const tmp = orderedCenters[strongholdIdx];
      orderedCenters[strongholdIdx] = orderedCenters[bestCIdx];
      orderedCenters[bestCIdx] = tmp;
    }
  }

  const districtGeoms: Record<string, ProvinceDistrictGeometry> = {};
  for (let i = 0; i < districts.length; i++) {
    const d = districts[i];
    const center = orderedCenters[i] ?? { x: targetCx, y: targetCy };
    const cell = computeVoronoiCell(center, orderedCenters);
    const path = jitterPolygonPath(cell, 5.5, 3);
    districtGeoms[d.id] = { id: d.id, path, center };
  }

  const roads = buildMstRoads(orderedCenters);

  // Subtle decorative cartographic river flowing across the scaled province bounds
  const h1 = hashString(`${province.id}:r1`);
  const h2 = hashString(`${province.id}:r2`);
  const h3 = hashString(`${province.id}:r3`);
  const sMinX = targetCx - (srcW * scale) * 0.52;
  const sMaxX = targetCx + (srcW * scale) * 0.52;
  const sMinY = targetCy - (srcH * scale) * 0.45;
  const sMaxY = targetCy + (srcH * scale) * 0.45;
  const rxStart = h3 > 0.5 ? sMinX : sMaxX;
  const rxEnd = h3 > 0.5 ? sMaxX : sMinX;
  const ryStart = sMinY + (sMaxY - sMinY) * (0.18 + h1 * 0.35);
  const ryMid = sMinY + (sMaxY - sMinY) * (0.3 + h2 * 0.4);
  const ryEnd = sMinY + (sMaxY - sMinY) * (0.45 + h1 * 0.38);
  const riverPath = `M ${rxStart.toFixed(1)} ${ryStart.toFixed(1)} Q ${targetCx.toFixed(1)} ${ryMid.toFixed(1)} ${rxEnd.toFixed(1)} ${ryEnd.toFixed(1)}`;

  const result: ProvinceMapGeometry = {
    borderPath,
    clipPath,
    riverPath,
    districts: districtGeoms,
    roads,
  };
  provinceGeometryCache.set(cacheKey, result);
  return result;
}
