import {
  ARCHMAGE_SPELL_KINDS,
  BOARD_COLS,
  BOARD_ROWS,
  createArchmageSpells,
  createPackSpells,
  DIGGER_GOLD_REWARD,
  formatCoord,
  getAdventurerLevelStats,
  isFrontline,
  MERCHANT_GOLD_REWARD,
  NEW_PACK_SPELL_KINDS,
  PIECE_DEFS,
  RANGED_HIT_DC,
  SHIELD_DEFENSE_DC,
  THIEF_GOLD_REWARD,
} from '../data/pieces';
import type {
  BattleBanishedPiece,
  BattleBanner,
  BattleBarricade,
  BattleDarknessZone,
  BattleFallenSoul,
  BattleFireZone,
  BattleFortification,
  BattleIceZone,
  BattleLogEntry,
  BattleMine,
  BattleOutcome,
  BattlePiece,
  BattleSilenceZone,
  BattleSlowZone,
  BattleState,
  BattleTrap,
  BattleWebZone,
  ChessMove,
  Coord,
  DistrictDefinition,
  FallenHero,
  PieceType,
  ProvinceDefinition,
  Side,
  SpecialAbilityKind,
  Squad,
} from '../types/game';

export type BoardGrid = (BattlePiece | null)[][];

const CENTER_COLS = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9];
const ORTHO_DIRS: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAG_DIRS: readonly [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ALL_DIRS: readonly [number, number][] = [...ORTHO_DIRS, ...DIAG_DIRS];
const KNIGHT_DIRS: readonly [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];
const CAMEL_DIRS: readonly [number, number][] = [
  [-3, -1], [-3, 1], [-1, -3], [-1, 3], [1, -3], [1, 3], [3, -1], [3, 1],
];
const ZEBRA_DIRS: readonly [number, number][] = [
  [-3, -2], [-3, 2], [-2, -3], [-2, 3], [2, -3], [2, 3], [3, -2], [3, 2],
];
const ALFIL_DIRS: readonly [number, number][] = [[-2, -2], [-2, 2], [2, -2], [2, 2]];

const DIAGONAL_CAPTURING_FRONTLINE = new Set<PieceType>([
  'recruit',
  'militia',
  'pawn',
  'soldier',
  'light_infantry',
  'shieldbearer',
  'legionary',
  'doppelsoeldner',
  'berserker',
  'stormtrooper',
  'medic',
  'slinger',
  'archer',
  'crossbowman',
  'heavy_crossbowman',
  'arquebusier',
  'cossack_plastun',
  'fire_thrower',
  'ranger',
  'arcane_archer',
  'trapper',
  'caravaneer',
  'thief',
  'elemental_pawn',
  'stone_pawn',
  'iron_pawn',
]);

const EN_PASSANT_CAPABLE = new Set<PieceType>([
  'recruit',
  'pawn',
  'soldier',
  'light_infantry',
  'shieldbearer',
  'legionary',
  'doppelsoeldner',
  'berserker',
  'stormtrooper',
  'medic',
  'slinger',
  'archer',
  'crossbowman',
  'heavy_crossbowman',
  'arquebusier',
  'cossack_plastun',
  'fire_thrower',
  'ranger',
  'arcane_archer',
  'trapper',
  'caravaneer',
  'thief',
  'elemental_pawn',
  'stone_pawn',
  'iron_pawn',
]);

function canCastSpellKind(
  p: BattlePiece,
  nativeType: PieceType,
  kind: SpecialAbilityKind
): boolean {
  if ((p.stunnedTurns ?? 0) > 0 || (p.panicTurns ?? 0) > 0) return false;
  if (p.type === nativeType && p.specialChargesLeft > 0) return true;
  if (p.type === 'archmage' && (p.archmageSpellsLeft?.[kind] ?? 0) > 0) return true;
  if (p.bonusSpell === kind && (p.bonusSpellChargesLeft ?? 0) > 0) return true;
  return false;
}

function consumeSpellCharge(
  p: BattlePiece,
  nativeType: PieceType,
  kind: SpecialAbilityKind
): BattlePiece {
  if (p.type === nativeType) {
    return { ...p, specialChargesLeft: Math.max(0, p.specialChargesLeft - 1) };
  }
  if (p.type === 'archmage') {
    const cur = p.archmageSpellsLeft?.[kind] ?? 0;
    return {
      ...p,
      archmageSpellsLeft: {
        ...p.archmageSpellsLeft,
        [kind]: Math.max(0, cur - 1),
      },
    };
  }
  if (p.bonusSpell === kind) {
    return { ...p, bonusSpellChargesLeft: Math.max(0, (p.bonusSpellChargesLeft ?? 0) - 1) };
  }
  return p;
}

function countAlchemistTurnGold(pieces: BattlePiece[], endingSide: Side): number {
  if (endingSide !== 'player') return 0;
  let gold = 0;
  for (const p of pieces) {
    if (p.side === 'player' && p.type === 'alchemist') gold += 1;
  }
  return gold;
}

function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20);
}

function buildBarricadeMap(barricades?: BattleBarricade[]): Map<string, BattleBarricade> {
  const map = new Map<string, BattleBarricade>();
  if (!barricades) return map;
  for (const b of barricades) {
    map.set(`${b.r},${b.c}`, b);
  }
  return map;
}

function buildFortMap(fortifications?: BattleFortification[]): Map<string, BattleFortification> {
  const map = new Map<string, BattleFortification>();
  if (!fortifications) return map;
  for (const f of fortifications) {
    map.set(`${f.r},${f.c}`, f);
  }
  return map;
}

function buildRiverSet(rivers?: Coord[]): Set<string> {
  return new Set((rivers ?? []).map((sq) => `${sq.r},${sq.c}`));
}

function buildBridgeSet(bridges?: Coord[]): Set<string> {
  return new Set((bridges ?? []).map((sq) => `${sq.r},${sq.c}`));
}

function buildHillSet(hills?: Coord[]): Set<string> {
  return new Set((hills ?? []).map((sq) => `${sq.r},${sq.c}`));
}

function buildUnbridgedRiverSet(rivers?: Coord[], bridges?: Coord[]): Set<string> {
  const set = new Set<string>();
  if (!rivers || rivers.length === 0) return set;
  const bridgeKeys = buildBridgeSet(bridges);
  for (const sq of rivers) {
    const k = `${sq.r},${sq.c}`;
    if (!bridgeKeys.has(k)) set.add(k);
  }
  return set;
}

function isPieceOnHill(piece: { r: number; c: number }, hills?: Coord[]): boolean {
  if (!hills || hills.length === 0) return false;
  return hills.some((h) => h.r === piece.r && h.c === piece.c);
}

function getHillRangeBonus(piece: { r: number; c: number }, hills?: Coord[]): number {
  return isPieceOnHill(piece, hills) ? 1 : 0;
}

export const SHIELD_WALL_TYPES = new Set<PieceType>([
  'shieldbearer',
  'legionary',
  'pikeman',
  'soldier',
  'halberdier',
  'foot_guard',
]);

export const PIKE_WALL_CAVALRY_TYPES = new Set<PieceType>([
  'knight',
  'xiangqi_horse',
  'camel_rider',
  'jaeger_rider',
  'dragoon',
  'chariot',
  'dragon_horse',
  'nightrider',
  'mameluke',
  'battering_ram',
]);

export function getPikemanDefenseDC(pieces: BattlePiece[], pikeman: BattlePiece): number {
  const isBraced = pieces.some(
    (ally) =>
      ally.side === pikeman.side &&
      ally.uid !== pikeman.uid &&
      (ally.stunnedTurns ?? 0) === 0 &&
      (ally.type === 'pikeman' || ally.type === 'shieldbearer') &&
      Math.abs(ally.r - pikeman.r) + Math.abs(ally.c - pikeman.c) === 1
  );
  return isBraced ? 14 : 12;
}

export function isLegionaryTestudoProtected(pieces: BattlePiece[], unit: BattlePiece): boolean {
  if (unit.type !== 'legionary' || unit.shieldBroken || (unit.stunnedTurns ?? 0) > 0) return false;
  return pieces.some(
    (ally) =>
      ally.side === unit.side &&
      ally.uid !== unit.uid &&
      ally.type === 'legionary' &&
      !ally.shieldBroken &&
      (ally.stunnedTurns ?? 0) === 0 &&
      Math.abs(ally.r - unit.r) + Math.abs(ally.c - unit.c) === 1
  );
}

export function getAuraRadius(
  piece: BattlePiece,
  hills?: Coord[],
  fortifications?: BattleFortification[]
): number {
  if (isPieceOnHill(piece, hills)) return 4;
  if ((fortifications ?? []).some((f) => f.r === piece.r && f.c === piece.c && f.side === piece.side)) {
    return 4;
  }
  return 2;
}

function getShieldWallSideKeys(pieces: BattlePiece[]): Set<string> {
  const keys = new Set<string>();
  for (const side of ['player', 'enemy'] as const) {
    const byRow = new Map<number, number[]>();
    for (const p of pieces) {
      if (p.side !== side || (p.stunnedTurns ?? 0) > 0 || !SHIELD_WALL_TYPES.has(p.type)) continue;
      const list = byRow.get(p.r) ?? [];
      list.push(p.c);
      byRow.set(p.r, list);
    }
    for (const [r, cols] of byRow.entries()) {
      if (cols.length < 3) continue;
      cols.sort((a, b) => a - b);
      let runStart = 0;
      for (let i = 1; i <= cols.length; i++) {
        if (i < cols.length && cols[i] === cols[i - 1] + 1) continue;
        if (i - runStart >= 3) {
          for (let j = runStart; j < i; j++) {
            keys.add(`${side}:${r},${cols[j]}`);
          }
        }
        runStart = i;
      }
    }
  }
  return keys;
}

export function getShieldWallKeys(pieces: BattlePiece[]): Set<string> {
  const sideKeys = getShieldWallSideKeys(pieces);
  const out = new Set<string>();
  for (const k of sideKeys) {
    const colon = k.indexOf(':');
    out.add(colon >= 0 ? k.slice(colon + 1) : k);
  }
  return out;
}

export function isSquareShieldWallProtected(
  pieces: BattlePiece[],
  side: Side,
  r: number,
  c: number
): boolean {
  const sideKeys = getShieldWallSideKeys(pieces);
  if (sideKeys.has(`${side}:${r},${c}`)) return true;
  const frontR = r + forwardDir(side);
  return sideKeys.has(`${side}:${frontR},${c}`);
}

export function isInInquisitorAura(
  pieces: BattlePiece[],
  r: number,
  c: number,
  hills?: Coord[],
  fortifications?: BattleFortification[]
): boolean {
  for (const p of pieces) {
    if (p.type !== 'inquisitor' || (p.stunnedTurns ?? 0) > 0) continue;
    const rad = getAuraRadius(p, hills, fortifications);
    if (Math.max(Math.abs(p.r - r), Math.abs(p.c - c)) <= rad) return true;
  }
  return false;
}

export function hasHornAuraMode(
  pieces: BattlePiece[],
  piece: BattlePiece,
  mode: 'attack' | 'defense',
  hills?: Coord[],
  fortifications?: BattleFortification[]
): boolean {
  for (const h of pieces) {
    if (h.side !== piece.side || h.type !== 'hornblower' || (h.stunnedTurns ?? 0) > 0) continue;
    const activeMode = h.hornMode ?? 'defense';
    if (activeMode !== mode) continue;
    const rad = getAuraRadius(h, hills, fortifications);
    if (Math.max(Math.abs(h.r - piece.r), Math.abs(h.c - piece.c)) <= rad) return true;
  }
  return false;
}

export function getActiveHornModeForPiece(
  pieces: BattlePiece[],
  piece: BattlePiece,
  hills?: Coord[],
  fortifications?: BattleFortification[]
): 'attack' | 'defense' | null {
  if (hasHornAuraMode(pieces, piece, 'defense', hills, fortifications)) return 'defense';
  if (hasHornAuraMode(pieces, piece, 'attack', hills, fortifications)) return 'attack';
  return null;
}

export function getBannerD20Modifier(
  state: Pick<BattleState, 'pieces' | 'hills' | 'fortifications' | 'droppedBanners'>,
  piece: BattlePiece
): number {
  for (const b of state.pieces) {
    if (b.side !== piece.side || (b.stunnedTurns ?? 0) > 0) continue;
    if (b.type !== 'banner_bearer' && !b.hasBanner) continue;
    const rad = getAuraRadius(b, state.hills, state.fortifications);
    if (Math.max(Math.abs(b.r - piece.r), Math.abs(b.c - piece.c)) <= rad) return 2;
  }
  for (const db of state.droppedBanners ?? []) {
    if (db.side !== piece.side) continue;
    if (Math.max(Math.abs(db.r - piece.r), Math.abs(db.c - piece.c)) <= 2) return -2;
  }
  return 0;
}

export function hasActiveBannerKnockbackImmunity(
  state: Pick<BattleState, 'pieces' | 'hills' | 'fortifications'>,
  piece: BattlePiece
): boolean {
  for (const b of state.pieces) {
    if (b.side !== piece.side || (b.stunnedTurns ?? 0) > 0) continue;
    if (b.type !== 'banner_bearer' && !b.hasBanner) continue;
    const rad = getAuraRadius(b, state.hills, state.fortifications);
    if (Math.max(Math.abs(b.r - piece.r), Math.abs(b.c - piece.c)) <= rad) return true;
  }
  return false;
}

export function isMortarBraced(
  state: Pick<BattleState, 'hills' | 'fortifications'>,
  mortar: BattlePiece
): boolean {
  if (!mortar.mortarMovedLastTurn) return true;
  if (isPieceOnHill(mortar, state.hills)) return true;
  return (state.fortifications ?? []).some(
    (f) => f.r === mortar.r && f.c === mortar.c && f.side === mortar.side
  );
}

function clearUnmovedMortarBrace(
  pieces: BattlePiece[],
  actingSide: Side,
  movedMortarUid?: string
): BattlePiece[] {
  let changed = false;
  const next = pieces.map((p) => {
    if (p.side === actingSide && p.type === 'mortar' && p.uid !== movedMortarUid && p.mortarMovedLastTurn) {
      changed = true;
      return { ...p, mortarMovedLastTurn: false };
    }
    return p;
  });
  return changed ? next : pieces;
}

function handleCaptureBannerDrop(
  capturedPiece: BattlePiece,
  pos: Coord,
  banners: BattleBanner[] | undefined,
  nextSeq: number
): { banners: BattleBanner[]; dropped: boolean; nextSeq: number } {
  const list = banners ?? [];
  if ((capturedPiece.type === 'banner_bearer' || capturedPiece.hasBanner) && !capturedPiece.isSummon) {
    return {
      banners: [
        ...list,
        {
          id: `banner-${capturedPiece.side}-${nextSeq}`,
          r: pos.r,
          c: pos.c,
          side: capturedPiece.side,
        },
      ],
      dropped: true,
      nextSeq: nextSeq + 1,
    };
  }
  return { banners: list, dropped: false, nextSeq };
}

function applyInquisitorAuraSuppress(
  pieces: BattlePiece[],
  hills?: Coord[],
  fortifications?: BattleFortification[]
): { pieces: BattlePiece[]; suppressedLabels: string[] } {
  const suppressedLabels: string[] = [];
  let changed = false;
  const next = pieces.map((p) => {
    const hasInvis = (p.invisibleTurns ?? 0) > 0;
    const hasMirrors = (p.mirrorImages ?? 0) > 0 || (p.mirrorTurns ?? 0) > 0;
    if (!hasInvis && !hasMirrors) return p;
    if (!isInInquisitorAura(pieces, p.r, p.c, hills, fortifications)) return p;
    changed = true;
    const pName = p.side === 'player' ? `${PIECE_DEFS[p.type].name} ${p.name}` : PIECE_DEFS[p.type].name;
    suppressedLabels.push(pName);
    return {
      ...p,
      invisibleTurns: undefined,
      mirrorImages: undefined,
      mirrorTurns: undefined,
    };
  });
  return { pieces: changed ? next : pieces, suppressedLabels };
}

function hashTerrainSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateBattleTerrain(
  district: DistrictDefinition,
  province: ProvinceDefinition
): { rivers: Coord[]; bridges: Coord[]; hills: Coord[] } {
  const seed = hashTerrainSeed(`${province.id}:${district.id}:${district.name}`);
  const combinedLabel = `${district.name} ${province.name} ${district.id}`;
  const riverKeyword = /річ|брід|заплав|канал|озер|переправ|порт|мост|береж|гаван|залив|лиман|потік/i.test(
    combinedLabel
  );
  const hillKeyword = /гір|пагорб|скел|висот|хреб|вал|укріп|перевал|твердин|цитадел|башт|верх/i.test(
    combinedLabel
  );

  const hasRiver = riverKeyword || seed % 10 < 3;
  const hasHills = hillKeyword || ((seed >>> 4) % 10) < 4;

  const rivers: Coord[] = [];
  const bridges: Coord[] = [];
  const occupiedTerrain = new Set<string>();

  if (hasRiver) {
    const mid1 = Math.floor(BOARD_ROWS / 2) - 1; // 7
    const mid2 = Math.floor(BOARD_ROWS / 2); // 8
    const variant = (seed >>> 2) % 3;
    for (let c = 0; c < BOARD_COLS; c++) {
      let r = mid1;
      if (variant === 0) {
        r = c >= 3 && c <= 6 ? mid2 : mid1;
      } else if (variant === 1) {
        r = c < 5 ? mid1 : mid2;
      } else {
        r = c % 4 === 1 || c % 4 === 2 ? mid2 : mid1;
      }
      rivers.push({ r, c });
      occupiedTerrain.add(`${r},${c}`);
    }
    const bridgeCols = (seed >>> 6) % 2 === 0 ? [2, 7] : [3, 6];
    for (const bc of bridgeCols) {
      const riverSq = rivers.find((sq) => sq.c === bc);
      if (riverSq) bridges.push({ r: riverSq.r, c: riverSq.c });
    }
  }

  const hills: Coord[] = [];
  if (hasHills) {
    const hillCandidates: Coord[] =
      (seed >>> 8) % 2 === 0
        ? [
            { r: 5, c: 1 },
            { r: 5, c: 8 },
            { r: 6, c: 2 },
            { r: 6, c: 7 },
            { r: 9, c: 2 },
            { r: 9, c: 7 },
            { r: 10, c: 1 },
            { r: 10, c: 8 },
          ]
        : [
            { r: 6, c: 1 },
            { r: 6, c: 8 },
            { r: 7, c: 0 },
            { r: 7, c: 9 },
            { r: 8, c: 0 },
            { r: 8, c: 9 },
            { r: 9, c: 1 },
            { r: 9, c: 8 },
          ];
    const targetCount = hillKeyword ? 6 : 4;
    for (const sq of hillCandidates) {
      if (hills.length >= targetCount) break;
      const k = `${sq.r},${sq.c}`;
      if (occupiedTerrain.has(k)) continue;
      hills.push(sq);
      occupiedTerrain.add(k);
    }
  }

  return { rivers, bridges, hills };
}

function buildWebMap(webZones?: BattleWebZone[]): Map<string, BattleWebZone> {
  const map = new Map<string, BattleWebZone>();
  if (!webZones) return map;
  for (const w of webZones) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = w.r + dr;
        const nc = w.c + dc;
        if (inBounds(nr, nc)) map.set(`${nr},${nc}`, w);
      }
    }
  }
  return map;
}

function tickWebZonesOnTurnEnd(webZones?: BattleWebZone[]): BattleWebZone[] {
  if (!webZones || webZones.length === 0) return [];
  return webZones
    .map((w) => ({ ...w, turnsLeft: w.turnsLeft - 1 }))
    .filter((w) => w.turnsLeft > 0);
}

function buildSlowMap(slowZones?: BattleSlowZone[]): Map<string, BattleSlowZone> {
  const map = new Map<string, BattleSlowZone>();
  if (!slowZones) return map;
  for (const s of slowZones) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = s.r + dr;
        const nc = s.c + dc;
        if (inBounds(nr, nc)) map.set(`${nr},${nc}`, s);
      }
    }
  }
  return map;
}

function isSlowedByZone(p: BattlePiece, slowZones?: BattleSlowZone[]): boolean {
  if (!slowZones || slowZones.length === 0) return false;
  return slowZones.some(
    (s) => s.side !== p.side && Math.abs(s.r - p.r) <= 1 && Math.abs(s.c - p.c) <= 1
  );
}

function tickSlowZonesOnTurnEnd(slowZones?: BattleSlowZone[]): BattleSlowZone[] {
  if (!slowZones || slowZones.length === 0) return [];
  return slowZones
    .map((s) => ({ ...s, turnsLeft: s.turnsLeft - 1 }))
    .filter((s) => s.turnsLeft > 0);
}

export const FIRE_DC = 12;
export const FEAR_DC = 12;
export const SOUL_LINK_DC = 11;
export const EARTHQUAKE_DC = 12;
export const HOLY_PURGE_DC = 14;

function tickFireZonesOnTurnEnd(fireZones?: BattleFireZone[]): BattleFireZone[] {
  if (!fireZones || fireZones.length === 0) return [];
  return fireZones
    .map((f) => ({ ...f, turnsLeft: f.turnsLeft - 1 }))
    .filter((f) => f.turnsLeft > 0);
}

function tickCellZones<T extends { turnsLeft: number }>(zones?: T[]): T[] {
  if (!zones || zones.length === 0) return [];
  return zones
    .map((z) => ({ ...z, turnsLeft: z.turnsLeft - 1 }))
    .filter((z) => z.turnsLeft > 0);
}

export function isSilencedByZone(
  p: { r: number; c: number },
  silenceZones?: BattleSilenceZone[]
): boolean {
  if (!silenceZones || silenceZones.length === 0) return false;
  return silenceZones.some((z) => Math.abs(z.r - p.r) <= 1 && Math.abs(z.c - p.c) <= 1);
}

export function isInDarknessZone(
  sq: Coord,
  darknessZones?: BattleDarknessZone[]
): boolean {
  if (!darknessZones || darknessZones.length === 0) return false;
  return darknessZones.some((z) => Math.abs(z.r - sq.r) <= 1 && Math.abs(z.c - sq.c) <= 1);
}

export function isLineBlockedByDarkness(
  from: Coord,
  to: Coord,
  darknessZones?: BattleDarknessZone[]
): boolean {
  if (!darknessZones || darknessZones.length === 0) return false;
  const steps = Math.max(Math.abs(to.r - from.r), Math.abs(to.c - from.c));
  if (steps === 0) return isInDarknessZone(from, darknessZones);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = Math.round(from.r + (to.r - from.r) * t);
    const c = Math.round(from.c + (to.c - from.c) * t);
    if (isInDarknessZone({ r, c }, darknessZones)) return true;
  }
  return false;
}

function frailtyMod(p: BattlePiece): number {
  return (p.frailtyTurns ?? 0) > 0 ? -3 : 0;
}

export function canCastNewPackSpell(
  state: BattleState,
  p: BattlePiece,
  kind: SpecialAbilityKind
): boolean {
  if ((p.stunnedTurns ?? 0) > 0 || (p.panicTurns ?? 0) > 0) return false;
  if (isSilencedByZone(p, state.silenceZones)) return false;
  if ((p.packSpellsLeft?.[kind] ?? 0) > 0) return true;
  if (p.type === 'archmage' && (p.archmageSpellsLeft?.[kind] ?? 0) > 0) return true;
  if (p.bonusSpell === kind && (p.bonusSpellChargesLeft ?? 0) > 0) return true;
  return false;
}

function consumeNewPackSpell(p: BattlePiece, kind: SpecialAbilityKind): BattlePiece {
  const nativeLeft = p.packSpellsLeft?.[kind] ?? 0;
  if (nativeLeft > 0) {
    return {
      ...p,
      packSpellsLeft: {
        ...p.packSpellsLeft,
        [kind]: Math.max(0, nativeLeft - 1),
      },
    };
  }
  if (p.type === 'archmage') {
    const cur = p.archmageSpellsLeft?.[kind] ?? 0;
    return {
      ...p,
      archmageSpellsLeft: {
        ...p.archmageSpellsLeft,
        [kind]: Math.max(0, cur - 1),
      },
    };
  }
  if (p.bonusSpell === kind) {
    return { ...p, bonusSpellChargesLeft: Math.max(0, (p.bonusSpellChargesLeft ?? 0) - 1) };
  }
  return p;
}

export const MIRROR_IMAGE_MAX_ROLL = 12;

function tryMirrorImageBlock(
  target: BattlePiece,
  recordLog: boolean
): { blocked: boolean; roll: number | null } {
  if (!recordLog || (target.mirrorImages ?? 0) <= 0) {
    return { blocked: false, roll: null };
  }
  const roll = rollD20();
  return { blocked: roll <= MIRROR_IMAGE_MAX_ROLL, roll };
}

function consumeMirrorImage(p: BattlePiece): BattlePiece {
  const left = Math.max(0, (p.mirrorImages ?? 0) - 1);
  return {
    ...p,
    mirrorImages: left > 0 ? left : undefined,
    mirrorTurns: left > 0 ? p.mirrorTurns : undefined,
  };
}

function findWardRetreatSquare(
  grid: BoardGrid,
  barricadeMap: Map<string, BattleBarricade>,
  target: BattlePiece,
  avoidFrom?: Coord,
  avoidTo?: Coord
): Coord | null {
  const backR = target.r - forwardDir(target.side);
  const candidates: Coord[] = [
    { r: backR, c: target.c },
    { r: backR, c: target.c - 1 },
    { r: backR, c: target.c + 1 },
    { r: target.r, c: target.c - 1 },
    { r: target.r, c: target.c + 1 },
  ];
  for (const sq of candidates) {
    if (!inBounds(sq.r, sq.c)) continue;
    if (grid[sq.r][sq.c] !== null) continue;
    if (barricadeMap.has(`${sq.r},${sq.c}`)) continue;
    if (avoidFrom && avoidFrom.r === sq.r && avoidFrom.c === sq.c) continue;
    if (avoidTo && avoidTo.r === sq.r && avoidTo.c === sq.c) continue;
    return sq;
  }
  return null;
}

function findShieldRetreatSquare(
  grid: BoardGrid,
  barricadeMap: Map<string, BattleBarricade>,
  target: BattlePiece,
  avoidFrom?: Coord,
  avoidTo?: Coord
): Coord | null {
  const backR = target.r - forwardDir(target.side);
  const backC = target.c;
  if (!inBounds(backR, backC)) return null;
  if (grid[backR][backC] !== null) return null;
  if (barricadeMap.has(`${backR},${backC}`)) return null;
  if (avoidFrom && avoidFrom.r === backR && avoidFrom.c === backC) return null;
  if (avoidTo && avoidTo.r === backR && avoidTo.c === backC) return null;
  return { r: backR, c: backC };
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS;
}

export function oppositeSide(side: Side): Side {
  return side === 'player' ? 'enemy' : 'player';
}

export function forwardDir(side: Side): number {
  return side === 'player' ? -1 : 1;
}

export function promotionRow(side: Side): number {
  return side === 'player' ? 0 : BOARD_ROWS - 1;
}

export function homeRow(side: Side): number {
  return side === 'player' ? BOARD_ROWS - 1 : 0;
}

export function isOwnHalf(r: number, side: Side): boolean {
  return side === 'player' ? r >= BOARD_ROWS / 2 : r < BOARD_ROWS / 2;
}

export function needsPromotion(piece: BattlePiece, toRow: number): boolean {
  const opts = PIECE_DEFS[piece.type].promotionOptions;
  if (!isFrontline(piece.type) || !opts || opts.length === 0) return false;
  if (piece.type === 'shogi_knight') {
    return piece.side === 'player' ? toRow <= 1 : toRow >= BOARD_ROWS - 2;
  }
  return toRow === promotionRow(piece.side);
}

export function getPromotionChoices(type: PieceType): PieceType[] {
  return PIECE_DEFS[type].promotionOptions ?? ['queen', 'rook', 'bishop', 'knight', 'alfil'];
}

export function buildBoardGrid(pieces: BattlePiece[]): BoardGrid {
  const grid: BoardGrid = Array.from({ length: BOARD_ROWS }, () =>
    Array<BattlePiece | null>(BOARD_COLS).fill(null)
  );
  for (const p of pieces) {
    if (inBounds(p.r, p.c)) grid[p.r][p.c] = p;
  }
  return grid;
}

export function findLeader(pieces: BattlePiece[], side: Side): BattlePiece | undefined {
  return pieces.find((p) => p.side === side && p.isLeader);
}

interface RawDeployUnit {
  uid: string;
  rosterId?: string;
  name: string;
  type: PieceType;
  isLeader: boolean;
  level: number;
  wounds: number;
  adventurerBonusSpell?: SpecialAbilityKind;
}

function deployArmy(rawUnits: RawDeployUnit[], side: Side): BattlePiece[] {
  const backRow = side === 'player' ? BOARD_ROWS - 1 : 0;
  const step = side === 'player' ? -1 : 1;

  const leader = rawUnits.find((u) => u.isLeader) ?? rawUnits.find((u) => u.type === 'king');
  const officers = rawUnits
    .filter((u) => u !== leader && !isFrontline(u.type))
    .sort((a, b) => PIECE_DEFS[b.type].value - PIECE_DEFS[a.type].value);
  const frontline = rawUnits
    .filter((u) => u !== leader && isFrontline(u.type))
    .sort((a, b) => PIECE_DEFS[b.type].value - PIECE_DEFS[a.type].value);

  const placed: BattlePiece[] = [];
  const used = new Set<string>();
  const key = (r: number, c: number) => `${r},${c}`;

  const place = (u: RawDeployUnit, r: number, c: number) => {
    const def = PIECE_DEFS[u.type];
    const advStats =
      u.type === 'adventurer'
        ? getAdventurerLevelStats(u.level, u.adventurerBonusSpell)
        : null;
    placed.push({
      uid: u.uid,
      rosterId: u.rosterId,
      name: u.name,
      side,
      type: u.type,
      originalType: u.type,
      isLeader: u === leader,
      isSummon: def.isSummon,
      level: u.level,
      wounds: u.wounds,
      r,
      c,
      initialRow: r,
      hasMoved: false,
      revivesLeft: advStats ? advStats.revives : def.maxRevives,
      retreatsLeft: def.maxRetreats,
      rangedAttacksLeft: advStats ? advStats.arrows : (def.maxRangedAttacks ?? 0),
      specialChargesLeft: advStats ? advStats.magicArrows : (def.maxSpecialCharges ?? 0),
      hitsLeft: advStats ? advStats.hits : def.maxHits,
      wardsLeft: 0,
      invisibleTurns: u.type === 'shadow_assassin' ? 2 : undefined,
      stoneSummonsLeft: u.type === 'sculptor' || u.type === 'archmage' ? 3 : undefined,
      ironSummonsLeft: u.type === 'sculptor' || u.type === 'archmage' ? 3 : undefined,
      mindControlChargesLeft: u.type === 'telepath' ? 1 : u.type === 'archmage' ? 3 : undefined,
      stunChargesLeft: u.type === 'telepath' ? 5 : u.type === 'archmage' ? 3 : undefined,
      invisChargesLeft: u.type === 'telepath' ? 2 : u.type === 'archmage' ? 3 : undefined,
      mistyStepChargesLeft: u.type === 'rift_mage' ? 3 : undefined,
      transpositionChargesLeft: u.type === 'rift_mage' ? 2 : undefined,
      hasteChargesLeft: u.type === 'chronomancer' ? 2 : undefined,
      slowChargesLeft: u.type === 'chronomancer' ? 2 : u.type === 'telepath' ? 1 : undefined,
      chainLightningChargesLeft: u.type === 'storm_mage' ? 1 : undefined,
      wallChargesLeft: u.type === 'sculptor' ? 1 : undefined,
      vampiricChargesLeft: u.type === 'necromancer' ? 1 : undefined,
      mirrorImageChargesLeft: u.type === 'illusionist' ? 2 : undefined,
      banishmentChargesLeft: u.type === 'rift_mage' ? 1 : undefined,
      archmageSpellsLeft: u.type === 'archmage' ? createArchmageSpells() : undefined,
      packSpellsLeft: createPackSpells(u.type),
      bonusSpell:
        u.type === 'adventurer' && u.level >= 8 ? u.adventurerBonusSpell : undefined,
      bonusSpellChargesLeft: advStats ? advStats.bonusSpellCharges : undefined,
      hornMode: u.type === 'hornblower' ? 'defense' : undefined,
      mortarMovedLastTurn: u.type === 'mortar' ? false : undefined,
      entrenched: u.type === 'heavy_crossbowman' ? false : undefined,
    });
    used.add(key(r, c));
  };

  if (leader) place(leader, backRow, 4);

  const remainingOfficers: RawDeployUnit[] = [];
  let rooksCornered = 0;
  for (const off of officers) {
    if (off.type === 'rook' && rooksCornered < 2) {
      const col = rooksCornered === 0 ? BOARD_COLS - 1 : 0;
      if (!used.has(key(backRow, col))) {
        place(off, backRow, col);
        rooksCornered++;
        continue;
      }
    }
    remainingOfficers.push(off);
  }

  let maxOfficerRowOff = 0;
  const officerSlots: Coord[] = [];
  for (const c of CENTER_COLS) officerSlots.push({ r: backRow, c });
  for (const c of CENTER_COLS) officerSlots.push({ r: backRow + step, c });
  for (const c of CENTER_COLS) officerSlots.push({ r: backRow + step * 2, c });

  let slotIdx = 0;
  for (const off of remainingOfficers) {
    while (slotIdx < officerSlots.length && used.has(key(officerSlots[slotIdx].r, officerSlots[slotIdx].c))) {
      slotIdx++;
    }
    if (slotIdx >= officerSlots.length) break;
    const slot = officerSlots[slotIdx++];
    const rowOff = Math.abs(slot.r - backRow);
    if (rowOff > maxOfficerRowOff) maxOfficerRowOff = rowOff;
    place(off, slot.r, slot.c);
  }

  const frontStartOffset = maxOfficerRowOff > 0 ? Math.min(2, maxOfficerRowOff + 1) : 1;
  const frontSlots: Coord[] = [];
  for (let rowOff = frontStartOffset; rowOff <= Math.floor(BOARD_ROWS / 2) - 1; rowOff++) {
    const rr = backRow + step * rowOff;
    if (!inBounds(rr, 0)) continue;
    for (const c of CENTER_COLS) frontSlots.push({ r: rr, c });
  }
  for (let rowOff = 0; rowOff < frontStartOffset; rowOff++) {
    const rr = backRow + step * rowOff;
    if (!inBounds(rr, 0)) continue;
    for (const c of CENTER_COLS) frontSlots.push({ r: rr, c });
  }

  let fIdx = 0;
  for (const unit of frontline) {
    while (fIdx < frontSlots.length && used.has(key(frontSlots[fIdx].r, frontSlots[fIdx].c))) {
      fIdx++;
    }
    if (fIdx >= frontSlots.length) break;
    const slot = frontSlots[fIdx++];
    place(unit, slot.r, slot.c);
  }

  return placed;
}

export function createBattleState(
  district: DistrictDefinition,
  province: ProvinceDefinition,
  squad: Squad,
  isRaid: boolean,
  fallenHeroes: FallenHero[] = []
): BattleState {
  const playerRaw: RawDeployUnit[] = squad.units.map((u) => ({
    uid: `p-${u.id}`,
    rosterId: u.id,
    name: u.name,
    type: u.type,
    isLeader: u.id === squad.leaderId,
    level: u.level,
    wounds: u.wounds,
    adventurerBonusSpell: u.adventurerBonusSpell,
  }));

  const enemyRaw: RawDeployUnit[] = [];
  let eSeq = 1;
  let kingPlaced = false;
  for (const entry of district.garrison) {
    for (let i = 0; i < entry.count; i++) {
      const isKingLeader = entry.type === 'king' && !kingPlaced;
      if (isKingLeader) kingPlaced = true;
      const def = PIECE_DEFS[entry.type];
      enemyRaw.push({
        uid: `e-${eSeq++}`,
        name: isKingLeader ? `Командир (${district.name})` : def.name,
        type: entry.type,
        isLeader: isKingLeader,
        level: Math.min(12, Math.max(1, district.difficulty * 2 - 1)),
        wounds: 0,
      });
    }
  }
  if (!kingPlaced) {
    enemyRaw.unshift({
      uid: `e-${eSeq++}`,
      name: `Командир (${district.name})`,
      type: 'king',
      isLeader: true,
      level: district.difficulty * 2,
      wounds: 0,
    });
  }

  const pieces = [...deployArmy(playerRaw, 'player'), ...deployArmy(enemyRaw, 'enemy')];

  const { rivers, bridges, hills } = generateBattleTerrain(district, province);
  const unbridgedRiverSet = buildUnbridgedRiverSet(rivers, bridges);
  const hillSet = buildHillSet(hills);

  const diggerCount = pieces.filter((p) => p.type === 'digger').length;
  const mines: BattleMine[] = [];
  if (diggerCount > 0) {
    const occupiedKeys = new Set(pieces.map((p) => `${p.r},${p.c}`));
    const mid1 = Math.floor(BOARD_ROWS / 2) - 1;
    const mid2 = Math.floor(BOARD_ROWS / 2);
    const rowTiers: number[][] = [
      [mid1, mid2],
      [mid1 - 1, mid2 + 1],
      [mid1 - 2, mid2 + 2],
      [mid1 - 3, mid2 + 3],
    ];
    const candidates: Coord[] = [];
    for (const tier of rowTiers) {
      const tierCoords: Coord[] = [];
      for (const rr of tier) {
        if (!inBounds(rr, 0)) continue;
        for (let cc = 0; cc < BOARD_COLS; cc++) {
          const k = `${rr},${cc}`;
          if (!occupiedKeys.has(k) && !unbridgedRiverSet.has(k) && !hillSet.has(k)) {
            tierCoords.push({ r: rr, c: cc });
          }
        }
      }
      for (let i = tierCoords.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tierCoords[i], tierCoords[j]] = [tierCoords[j], tierCoords[i]];
      }
      candidates.push(...tierCoords);
      if (candidates.length >= diggerCount) break;
    }

    for (let i = 0; i < Math.min(diggerCount, candidates.length); i++) {
      const sq = candidates[i];
      mines.push({ id: `mine-${i + 1}`, r: sq.r, c: sq.c });
    }
  }

  const initialLog: BattleLogEntry[] = [
    {
      id: 1,
      turn: 1,
      side: 'system',
      text: `${isRaid ? 'Рейд' : 'Штурм'} району «${district.name}» (${province.name}). Загін «${squad.name}» готовий до бою.`,
      tone: 'neutral',
    },
  ];
  let nextLogId = 2;
  if (rivers.length > 0 || hills.length > 0) {
    const terrainNotes: string[] = [];
    if (rivers.length > 0) {
      terrainNotes.push(`річка з ${bridges.length} мостами (зупиняє ковзання без мосту)`);
    }
    if (hills.length > 0) {
      terrainNotes.push(`${hills.length} пагорбів (+1 дальн. і укриття +2 від стріл)`);
    }
    initialLog.unshift({
      id: nextLogId++,
      turn: 1,
      side: 'system',
      text: `Рельєф поля бою: ${terrainNotes.join(', ')}.`,
      tone: 'special',
    });
  }
  if (mines.length > 0) {
    initialLog.unshift({
      id: nextLogId++,
      turn: 1,
      side: 'system',
      text: `На полі бою виявлено шахту з рудою (${mines.map((m) => formatCoord(m.r, m.c)).join(', ')}). Копачі можуть видобути золото!`,
      tone: 'special',
    });
  }

  const fallenSouls: BattleFallenSoul[] = fallenHeroes.map((f) => ({
    id: f.id,
    name: f.name,
    type: f.type,
    level: f.level,
  }));

  return {
    boardRows: BOARD_ROWS,
    districtId: district.id,
    provinceId: province.id,
    kingdomId: district.kingdomId,
    squadId: squad.id,
    isRaid,
    difficulty: district.difficulty,
    turn: 'player',
    turnNumber: 1,
    pieces,
    captured: [],
    fallenSouls,
    usedFallenSoulIds: [],
    nextSummonSeq: 1,
    enPassant: null,
    lastMove: null,
    traps: [],
    barricades: [],
    fortifications: [],
    droppedBanners: [],
    rivers,
    bridges,
    hills,
    webZones: [],
    slowZones: [],
    banishedPieces: [],
    mines,
    inCheck: null,
    log: initialLog,
    nextLogId,
    revivesUsed: 0,
    retreatsTriggered: 0,
    enemyCapturedCount: 0,
    battleGoldEarned: 0,
    departedUnits: [],
    outcome: null,
    halfMoveClock: 0,
  };
}

function getFrontlineMaxFirstStep(type: PieceType): number {
  switch (type) {
    case 'militia':
    case 'skeleton':
      return 1;
    case 'light_infantry':
      return 3;
    case 'stormtrooper':
      return 4;
    default:
      return 2;
  }
}

function canGeneralStepTo(piece: BattlePiece, nr: number): boolean {
  if (isOwnHalf(piece.r, piece.side)) return isOwnHalf(nr, piece.side);
  const dirHome = piece.side === 'player' ? 1 : -1;
  return nr === piece.r + dirHome;
}

function canElephantStepTo(piece: BattlePiece, nr: number): boolean {
  if (isOwnHalf(piece.r, piece.side)) return isOwnHalf(nr, piece.side);
  return Math.sign(nr - piece.r) === -forwardDir(piece.side);
}

function canGuardStepTo(piece: BattlePiece, nr: number, nc: number, leader: BattlePiece | undefined): boolean {
  if (!leader) return true;
  const newDist = Math.max(Math.abs(nr - leader.r), Math.abs(nc - leader.c));
  if (newDist <= 4) return true;
  const curDist = Math.max(Math.abs(piece.r - leader.r), Math.abs(piece.c - leader.c));
  return newDist < curDist;
}

export function isSquareAttacked(
  grid: BoardGrid,
  pieces: BattlePiece[],
  tr: number,
  tc: number,
  bySide: Side,
  barricades: BattleBarricade[] = [],
  webZones: BattleWebZone[] = [],
  slowZones: BattleSlowZone[] = [],
  rivers: Coord[] = [],
  bridges: Coord[] = [],
  fortifications: BattleFortification[] = []
): boolean {
  const byLeader = findLeader(pieces, bySide);
  const dir = forwardDir(bySide);
  const barricadeMap = buildBarricadeMap(barricades);
  const webMap = buildWebMap(webZones);
  const unbridgedRivers = buildUnbridgedRiverSet(rivers, bridges);
  const fortMap = buildFortMap(fortifications);

  for (const p of pieces) {
    if (p.side !== bySide || (p.stunnedTurns ?? 0) > 0) continue;
    const isSlowed = isSlowedByZone(p, slowZones);
    const dr = tr - p.r;
    const dc = tc - p.c;
    const adr = Math.abs(dr);
    const adc = Math.abs(dc);

    switch (p.type) {
      case 'recruit':
      case 'militia':
      case 'pawn':
      case 'light_infantry':
      case 'shieldbearer':
      case 'legionary':
      case 'stormtrooper':
      case 'medic':
      case 'slinger':
      case 'archer':
      case 'crossbowman':
      case 'arquebusier':
      case 'cossack_plastun':
      case 'fire_thrower':
      case 'ranger':
      case 'arcane_archer':
      case 'trapper':
      case 'caravaneer':
      case 'elemental_pawn':
      case 'stone_pawn':
      case 'iron_pawn':
        if (dr === dir && adc === 1) return true;
        break;
      case 'heavy_crossbowman':
        if (!p.entrenched && dr === dir && adc === 1) return true;
        break;
      case 'pikeman':
        if (dr === dir && dc === 0) return true;
        if (
          dr === dir * 2 &&
          dc === 0 &&
          grid[p.r + dir]?.[p.c] === null &&
          !barricadeMap.has(`${p.r + dir},${p.c}`)
        ) {
          return true;
        }
        break;
      case 'builder':
        // Cannot capture and cannot give check
        break;
      case 'thief': {
        const thiefDir = p.reversed ? -dir : dir;
        if (dr === thiefDir && adc === 1) return true;
        break;
      }
      case 'swordsman':
      case 'skeleton':
        if (dr === dir && dc === 0) return true;
        break;
      case 'soldier':
      case 'doppelsoeldner':
      case 'berserker':
        if (dr === dir && adc <= 1) return true;
        break;
      case 'spearman':
        if (
          dr === dir * 2 &&
          dc === 0 &&
          grid[p.r + dir]?.[p.c] === null &&
          !barricadeMap.has(`${p.r + dir},${p.c}`)
        ) {
          return true;
        }
        break;
      case 'halberdier':
        if (
          dr === dir * 2 &&
          adc <= 1 &&
          grid[p.r + dir]?.[p.c + dc] === null &&
          !barricadeMap.has(`${p.r + dir},${p.c + dc}`)
        ) {
          return true;
        }
        break;
      case 'lance': {
        if (dc === 0 && dr !== 0 && Math.sign(dr) === dir) {
          if (isSlowed && adr > 2) break;
          let cr = p.r + dir;
          let blocked = false;
          while (cr !== tr) {
            if (
              grid[cr][p.c] !== null ||
              barricadeMap.has(`${cr},${p.c}`) ||
              webMap.has(`${cr},${p.c}`) ||
              unbridgedRivers.has(`${cr},${p.c}`)
            ) {
              blocked = true;
              break;
            }
            cr += dir;
          }
          if (!blocked) return true;
        }
        break;
      }
      case 'shogi_knight':
        if (dr === dir * 2 && adc === 1) return true;
        break;
      case 'xiangqi_soldier':
        if (dr === dir && dc === 0) return true;
        if (!isOwnHalf(p.r, bySide) && dr === 0 && adc === 1) return true;
        break;
      case 'alfil':
        if (adr === 2 && adc === 2) return true;
        break;
      case 'xiangqi_elephant':
        if (adr === 2 && adc === 2 && canElephantStepTo(p, tr)) {
          const mr = p.r + Math.sign(dr);
          const mc = p.c + Math.sign(dc);
          if (grid[mr][mc] === null && !barricadeMap.has(`${mr},${mc}`)) return true;
        }
        break;
      case 'skirmisher':
        if (dr === dir && dc === 0) return true;
        break;
      case 'grenadier':
        if (adr === 1 && adc === 1) return true;
        break;
      case 'knight':
        if ((adr === 2 && adc === 1) || (adr === 1 && adc === 2)) return true;
        break;
      case 'dragoon':
        if ((adr === 2 && adc === 1) || (adr === 1 && adc === 2) || (adr === 1 && adc === 1)) return true;
        break;
      case 'camel_rider':
        if ((adr === 3 && adc === 1) || (adr === 1 && adc === 3)) return true;
        break;
      case 'jaeger_rider':
        if ((adr === 3 && adc === 2) || (adr === 2 && adc === 3)) return true;
        break;
      case 'nightrider': {
        for (const [kr, kc] of KNIGHT_DIRS) {
          let k = 1;
          while (!isSlowed || k <= 2) {
            const nr = p.r + kr * k;
            const nc = p.c + kc * k;
            if (!inBounds(nr, nc)) break;
            if (nr === tr && nc === tc) return true;
            if (
              grid[nr][nc] !== null ||
              barricadeMap.has(`${nr},${nc}`) ||
              webMap.has(`${nr},${nc}`) ||
              unbridgedRivers.has(`${nr},${nc}`)
            ) break;
            k++;
          }
        }
        break;
      }
      case 'mameluke': {
        if ((adr === 2 && adc === 1) || (adr === 1 && adc === 2)) return true;
        if (!isSlowed) {
          for (const [kr, kc] of KNIGHT_DIRS) {
            const mr = p.r + kr;
            const mc = p.c + kc;
            if (!inBounds(mr, mc)) continue;
            if (
              grid[mr][mc] !== null ||
              barricadeMap.has(`${mr},${mc}`) ||
              webMap.has(`${mr},${mc}`) ||
              unbridgedRivers.has(`${mr},${mc}`)
            ) continue;
            const rdr = Math.abs(tr - mr);
            const rdc = Math.abs(tc - mc);
            if ((rdr === 2 && rdc === 1) || (rdr === 1 && rdc === 2)) return true;
          }
        }
        break;
      }
      case 'xiangqi_horse':
        if ((adr === 2 && adc === 1) || (adr === 1 && adc === 2)) {
          const lr = adr === 2 ? Math.sign(dr) : 0;
          const lc = adc === 2 ? Math.sign(dc) : 0;
          if (grid[p.r + lr][p.c + lc] === null && !barricadeMap.has(`${p.r + lr},${p.c + lc}`)) {
            return true;
          }
        }
        break;
      case 'advisor':
        if (adr === 1 && adc === 1) return true;
        break;
      case 'jester':
        if (adr + adc === 1) return true;
        if (!p.hasMoved && p.r === p.initialRow && tr === p.r + dir * 2 && tc === p.c) return true;
        break;
      case 'vizier':
        if (adr + adc === 1) return true;
        break;
      case 'silver_general':
        if (Math.max(adr, adc) === 1 && ((adr === 1 && adc === 1) || (dr === dir && dc === 0))) {
          return true;
        }
        break;
      case 'gold_general':
        if (Math.max(adr, adc) === 1 && (adr + adc === 1 || (dr === dir && adc === 1))) {
          return true;
        }
        break;
      case 'general':
        if (adr + adc === 1 && canGeneralStepTo(p, tr)) return true;
        break;
      case 'guard':
        if (Math.max(adr, adc) === 1 && canGuardStepTo(p, tr, tc, byLeader)) return true;
        break;
      case 'philosopher': {
        if (Math.max(adr, adc) === 1) return true;
        const backDir = -dir;
        if (
          dr === backDir * 2 &&
          dc === 0 &&
          grid[p.r + backDir]?.[p.c] === null &&
          !barricadeMap.has(`${p.r + backDir},${p.c}`)
        ) {
          return true;
        }
        break;
      }
      case 'adventurer':
      case 'cleric':
      case 'mann':
      case 'prince':
      case 'archmage':
      case 'alchemist':
      case 'king':
      case 'necromancer':
      case 'elementalist':
      case 'illusionist':
      case 'mage':
      case 'warlock':
      case 'ward_mage':
      case 'sculptor':
      case 'telepath':
      case 'pyromancer':
      case 'storm_mage':
      case 'druid':
      case 'spellbreaker':
      case 'rift_mage':
      case 'chronomancer':
      case 'geomancer':
      case 'blood_mage':
      case 'inquisitor':
      case 'marshal':
      case 'merchant':
      case 'digger':
      case 'engineer':
      case 'banner_bearer':
      case 'hornblower':
        if (Math.max(adr, adc) === 1) return true;
        break;
      case 'mortar':
        // Cannot capture directly in melee
        break;
      case 'shadow_assassin':
        if ((adr === 2 && adc === 1) || (adr === 1 && adc === 2) || (adr === 1 && adc === 1)) {
          return true;
        }
        break;
      case 'executioner':
        if ((dr === 0 || dc === 0 || adr === adc) && Math.max(adr, adc) >= 1 && Math.max(adr, adc) <= (isSlowed ? 2 : 2)) {
          const sr = Math.sign(dr);
          const sc = Math.sign(dc);
          let blocked = false;
          let cr = p.r + sr;
          let cc = p.c + sc;
          while (cr !== tr || cc !== tc) {
            if (
              grid[cr][cc] !== null ||
              barricadeMap.has(`${cr},${cc}`) ||
              webMap.has(`${cr},${cc}`) ||
              unbridgedRivers.has(`${cr},${cc}`)
            ) {
              blocked = true;
              break;
            }
            cr += sr;
            cc += sc;
          }
          if (!blocked) return true;
        }
        break;
      case 'chariot':
      case 'siege_golem':
      case 'battering_ram': {
        if (p.type !== 'battering_ram' && adr === 1 && adc === 1) return true;
        const maxOrtho = p.type === 'chariot' ? (isSlowed ? 2 : 4) : p.type === 'battering_ram' ? (isSlowed ? 2 : 3) : 2;
        if ((dr === 0 || dc === 0) && Math.max(adr, adc) >= 1 && Math.max(adr, adc) <= maxOrtho) {
          const sr = Math.sign(dr);
          const sc = Math.sign(dc);
          let cr = p.r + sr;
          let cc = p.c + sc;
          let blocked = false;
          while (cr !== tr || cc !== tc) {
            if (
              grid[cr][cc] !== null ||
              barricadeMap.has(`${cr},${cc}`) ||
              webMap.has(`${cr},${cc}`) ||
              unbridgedRivers.has(`${cr},${cc}`)
            ) {
              blocked = true;
              break;
            }
            cr += sr;
            cc += sc;
          }
          if (!blocked) return true;
        }
        break;
      }
      case 'griffon': {
        if (adr === 1 && adc === 1) return true;
        const maxOut = isSlowed ? 2 : 5;
        for (const [kdr, kdc] of DIAG_DIRS) {
          const mr = p.r + kdr;
          const mc = p.c + kdc;
          if (!inBounds(mr, mc)) continue;
          if (grid[mr][mc] !== null || barricadeMap.has(`${mr},${mc}`) || webMap.has(`${mr},${mc}`)) {
            continue;
          }
          for (const [or, oc] of [
            [kdr, 0],
            [0, kdc],
          ] as const) {
            for (let step = 1; step <= maxOut; step++) {
              const nr = mr + or * step;
              const nc = mc + oc * step;
              if (!inBounds(nr, nc)) break;
              if (nr === tr && nc === tc) return true;
              if (grid[nr][nc] !== null || barricadeMap.has(`${nr},${nc}`) || webMap.has(`${nr},${nc}`)) {
                break;
              }
            }
          }
        }
        break;
      }
      case 'illusory_queen':
        // Cannot capture and cannot give check
        break;
      case 'cannon': {
        if ((dr === 0 || dc === 0) && adr + adc >= 2) {
          if (isSlowed && Math.max(adr, adc) > 2) break;
          const sr = Math.sign(dr);
          const sc = Math.sign(dc);
          let cr = p.r + sr;
          let cc = p.c + sc;
          let screenCount = 0;
          let blocked = false;
          while (cr !== tr || cc !== tc) {
            if (
              barricadeMap.has(`${cr},${cc}`) ||
              webMap.has(`${cr},${cc}`) ||
              unbridgedRivers.has(`${cr},${cc}`)
            ) {
              blocked = true;
              break;
            }
            if (grid[cr][cc] !== null) {
              if (fortMap.has(`${cr},${cc}`)) {
                blocked = true;
                break;
              }
              screenCount++;
              if (screenCount > 1) {
                blocked = true;
                break;
              }
            }
            cr += sr;
            cc += sc;
          }
          if (!blocked && screenCount === 1) return true;
        }
        break;
      }
      case 'dragon_horse':
      case 'dragon_king':
      case 'archbishop':
      case 'chancellor':
      case 'amazon':
      case 'foot_guard':
      case 'bishop':
      case 'rook':
      case 'queen':
      case 'paladin': {
        if (p.type === 'dragon_horse' && adr + adc === 1) return true;
        if (p.type === 'dragon_king' && adr === 1 && adc === 1) return true;
        if (
          (p.type === 'archbishop' || p.type === 'chancellor' || p.type === 'amazon') &&
          ((adr === 2 && adc === 1) || (adr === 1 && adc === 2))
        ) {
          return true;
        }
        const isOrtho = dr === 0 || dc === 0;
        const isDiag = adr === adc;
        if ((p.type === 'bishop' || p.type === 'dragon_horse' || p.type === 'archbishop') && !isDiag) break;
        if ((p.type === 'rook' || p.type === 'dragon_king' || p.type === 'chancellor') && !isOrtho) break;
        if (!isOrtho && !isDiag) break;
        const dist = Math.max(adr, adc);
        if (dist === 0) break;
        if (p.type === 'foot_guard' && dist > 2) break;
        if (p.type === 'paladin' && dist > 4) break;
        if (isSlowed && dist > 2) break;
        const sr = Math.sign(dr);
        const sc = Math.sign(dc);
        let cr = p.r + sr;
        let cc = p.c + sc;
        let blocked = false;
        while (cr !== tr || cc !== tc) {
          if (
            grid[cr][cc] !== null ||
            barricadeMap.has(`${cr},${cc}`) ||
            webMap.has(`${cr},${cc}`) ||
            unbridgedRivers.has(`${cr},${cc}`)
          ) {
            blocked = true;
            break;
          }
          cr += sr;
          cc += sc;
        }
        if (!blocked) return true;
        break;
      }
    }
  }
  return false;
}

function isKingInCheck(
  grid: BoardGrid,
  pieces: BattlePiece[],
  side: Side,
  barricades: BattleBarricade[] = [],
  webZones: BattleWebZone[] = [],
  slowZones: BattleSlowZone[] = [],
  rivers: Coord[] = [],
  bridges: Coord[] = [],
  fortifications: BattleFortification[] = []
): boolean {
  const leader = findLeader(pieces, side);
  if (!leader || (leader.invisibleTurns ?? 0) > 0) return false;
  return isSquareAttacked(
    grid,
    pieces,
    leader.r,
    leader.c,
    oppositeSide(side),
    barricades,
    webZones,
    slowZones,
    rivers,
    bridges,
    fortifications
  );
}

function pushSlideMoves(
  moves: ChessMove[],
  grid: BoardGrid,
  barricadeMap: Map<string, BattleBarricade>,
  p: BattlePiece,
  dirs: readonly [number, number][],
  maxDist: number,
  allowCapture = true,
  webMap?: Map<string, BattleWebZone>,
  unbridgedRivers?: Set<string>
): void {
  for (const [dr, dc] of dirs) {
    for (let step = 1; step <= maxDist; step++) {
      const nr = p.r + dr * step;
      const nc = p.c + dc * step;
      if (!inBounds(nr, nc)) break;
      const key = `${nr},${nc}`;
      const occ = grid[nr][nc];
      const bar = barricadeMap.get(key);
      if (occ) {
        if (allowCapture && occ.side !== p.side && (occ.invisibleTurns ?? 0) === 0) {
          moves.push({
            from: { r: p.r, c: p.c },
            to: { r: nr, c: nc },
            pieceUid: p.uid,
            capturedUid: occ.uid,
          });
        }
        break;
      }
      if (bar) {
        if (allowCapture && bar.side !== p.side) {
          moves.push({
            from: { r: p.r, c: p.c },
            to: { r: nr, c: nc },
            pieceUid: p.uid,
            destroyBarricadeId: bar.id,
          });
        }
        break;
      }
      moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid });
      if ((webMap && webMap.has(key)) || (unbridgedRivers && unbridgedRivers.has(key))) break;
    }
  }
}

export function generatePseudoLegalMovesForPiece(
  state: BattleState,
  grid: BoardGrid,
  p: BattlePiece
): ChessMove[] {
  if ((p.stunnedTurns ?? 0) > 0) return [];
  if (p.type === 'heavy_crossbowman' && p.entrenched) return [];
  const moves: ChessMove[] = [];
  const enemy = oppositeSide(p.side);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const webMap = buildWebMap(state.webZones);
  const unbridgedRivers = buildUnbridgedRiverSet(state.rivers, state.bridges);
  const fortMap = buildFortMap(state.fortifications);
  const isSlowed = isSlowedByZone(p, state.slowZones);
  const slideCap = isSlowed ? 2 : Math.max(BOARD_ROWS, BOARD_COLS);
  const canCap = PIECE_DEFS[p.type].canCapture !== false;

  if (p.type === 'skeleton') {
    const dir = forwardDir(p.side);
    const fwdR = p.r + dir;
    if (inBounds(fwdR, p.c)) {
      const occ = grid[fwdR][p.c];
      const bar = barricadeMap.get(`${fwdR},${p.c}`);
      if (!occ && !bar) {
        moves.push({ from: { r: p.r, c: p.c }, to: { r: fwdR, c: p.c }, pieceUid: p.uid });
      } else if (occ && occ.side === enemy) {
        moves.push({
          from: { r: p.r, c: p.c },
          to: { r: fwdR, c: p.c },
          pieceUid: p.uid,
          capturedUid: occ.uid,
        });
      } else if (bar && bar.side === enemy) {
        moves.push({
          from: { r: p.r, c: p.c },
          to: { r: fwdR, c: p.c },
          pieceUid: p.uid,
          destroyBarricadeId: bar.id,
        });
      }
    }
    const backR = p.r - dir;
    if (inBounds(backR, p.c) && grid[backR][p.c] === null && !barricadeMap.has(`${backR},${p.c}`)) {
      moves.push({ from: { r: p.r, c: p.c }, to: { r: backR, c: p.c }, pieceUid: p.uid });
    }
  } else if (
    isFrontline(p.type) &&
    p.type !== 'merchant' &&
    p.type !== 'digger' &&
    p.type !== 'lance' &&
    p.type !== 'shogi_knight' &&
    p.type !== 'xiangqi_soldier' &&
    p.type !== 'skirmisher' &&
    p.type !== 'grenadier'
  ) {
    const isReversedThief = p.type === 'thief' && Boolean(p.reversed);
    const dir = isReversedThief ? -forwardDir(p.side) : forwardDir(p.side);
    const maxStep =
      !isReversedThief && !p.hasMoved && p.r === p.initialRow
        ? getFrontlineMaxFirstStep(p.type)
        : 1;

    for (let s = 1; s <= maxStep; s++) {
      const nr = p.r + dir * s;
      if (!inBounds(nr, p.c) || grid[nr][p.c] !== null || barricadeMap.has(`${nr},${p.c}`)) break;
      moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid });
      if (unbridgedRivers.has(`${nr},${p.c}`) && p.type !== 'cossack_plastun') break;
    }

    if (canCap && DIAGONAL_CAPTURING_FRONTLINE.has(p.type)) {
      for (const dc of [-1, 1]) {
        const nr = p.r + dir;
        const nc = p.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (occ && occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
        } else if (!occ && bar && bar.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
        } else if (
          !bar &&
          EN_PASSANT_CAPABLE.has(p.type) &&
          state.enPassant &&
          state.enPassant.vulnerableSide === enemy &&
          state.enPassant.target.r === nr &&
          state.enPassant.target.c === nc
        ) {
          moves.push({
            from: { r: p.r, c: p.c },
            to: { r: nr, c: nc },
            pieceUid: p.uid,
            capturedUid: state.enPassant.victimUid,
            isEnPassant: true,
          });
        }
      }
    }

    if (
      p.type === 'swordsman' ||
      p.type === 'soldier' ||
      p.type === 'doppelsoeldner' ||
      p.type === 'berserker'
    ) {
      const nr = p.r + dir;
      if (inBounds(nr, p.c)) {
        const occ = grid[nr][p.c];
        const bar = barricadeMap.get(`${nr},${p.c}`);
        if (occ && occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid, capturedUid: occ.uid });
        } else if (!occ && bar && bar.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid, destroyBarricadeId: bar.id });
        }
      }
    }

    if (p.type === 'spearman' || p.type === 'pikeman') {
      if (p.type === 'pikeman') {
        const adjR = p.r + dir;
        if (inBounds(adjR, p.c)) {
          const occ1 = grid[adjR][p.c];
          const bar1 = barricadeMap.get(`${adjR},${p.c}`);
          if (occ1 && occ1.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: adjR, c: p.c }, pieceUid: p.uid, capturedUid: occ1.uid });
          } else if (!occ1 && bar1 && bar1.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: adjR, c: p.c }, pieceUid: p.uid, destroyBarricadeId: bar1.id });
          }
        }
      }
      const midR = p.r + dir;
      const nr = p.r + dir * 2;
      if (inBounds(nr, p.c) && grid[midR][p.c] === null && !barricadeMap.has(`${midR},${p.c}`)) {
        const occ = grid[nr][p.c];
        const bar = barricadeMap.get(`${nr},${p.c}`);
        if (occ && occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid, capturedUid: occ.uid });
        } else if (!occ && bar && bar.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid, destroyBarricadeId: bar.id });
        }
      }
    }

    if (p.type === 'halberdier') {
      const midR = p.r + dir;
      const nr = p.r + dir * 2;
      if (inBounds(nr, 0)) {
        for (const dc of [-1, 0, 1]) {
          const nc = p.c + dc;
          if (!inBounds(nr, nc) || grid[midR][nc] !== null || barricadeMap.has(`${midR},${nc}`)) continue;
          const occ = grid[nr][nc];
          const bar = barricadeMap.get(`${nr},${nc}`);
          if (occ && occ.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
          } else if (!occ && bar && bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
        }
      }
    }
  } else {
    switch (p.type) {
    case 'lance':
      pushSlideMoves(moves, grid, barricadeMap, p, [[forwardDir(p.side), 0]], slideCap, true, webMap, unbridgedRivers);
      break;
    case 'shogi_knight': {
      const dir = forwardDir(p.side);
      for (const dc of [-1, 1]) {
        const nr = p.r + dir * 2;
        const nc = p.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      break;
    }
    case 'xiangqi_soldier': {
      const dir = forwardDir(p.side);
      const dirs: [number, number][] = isOwnHalf(p.r, p.side)
        ? [[dir, 0]]
        : [[dir, 0], [0, -1], [0, 1]];
      pushSlideMoves(moves, grid, barricadeMap, p, dirs, 1);
      break;
    }
    case 'alfil':
      for (const [dr, dc] of ALFIL_DIRS) {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      break;
    case 'xiangqi_elephant':
      for (const [dr, dc] of ALFIL_DIRS) {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc) || !canElephantStepTo(p, nr)) continue;
        const mr = p.r + Math.sign(dr);
        const mc = p.c + Math.sign(dc);
        if (grid[mr][mc] !== null || barricadeMap.has(`${mr},${mc}`)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      break;
    case 'skirmisher': {
      const dir = forwardDir(p.side);
      const maxDiagStep = !p.hasMoved && p.r === p.initialRow ? (isSlowed ? 1 : 2) : 1;
      for (const dc of [-1, 1]) {
        for (let step = 1; step <= maxDiagStep; step++) {
          const nr = p.r + dir * step;
          const nc = p.c + dc * step;
          if (!inBounds(nr, nc) || grid[nr][nc] !== null || barricadeMap.has(`${nr},${nc}`)) break;
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid });
          if (webMap.has(`${nr},${nc}`) || unbridgedRivers.has(`${nr},${nc}`)) break;
        }
      }
      if (canCap) {
        const nr = p.r + dir;
        if (inBounds(nr, p.c)) {
          const occ = grid[nr][p.c];
          const bar = barricadeMap.get(`${nr},${p.c}`);
          if (occ && occ.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid, capturedUid: occ.uid });
          } else if (!occ && bar && bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
        }
      }
      break;
    }
    case 'grenadier':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, 1, false);
      if (canCap) {
        for (const [dr, dc] of DIAG_DIRS) {
          const nr = p.r + dr;
          const nc = p.c + dc;
          if (!inBounds(nr, nc)) continue;
          const occ = grid[nr][nc];
          const bar = barricadeMap.get(`${nr},${nc}`);
          if (occ && occ.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
          } else if (!occ && bar && bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
        }
      }
      break;
    case 'knight':
    case 'dragoon':
    case 'camel_rider':
    case 'jaeger_rider': {
      const leapDirs =
        p.type === 'camel_rider'
          ? CAMEL_DIRS
          : p.type === 'jaeger_rider'
            ? ZEBRA_DIRS
            : KNIGHT_DIRS;
      for (const [dr, dc] of leapDirs) {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      if (p.type === 'dragoon') {
        pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, 1, false);
        if (canCap) {
          for (const [dr, dc] of DIAG_DIRS) {
            const nr = p.r + dr;
            const nc = p.c + dc;
            if (!inBounds(nr, nc)) continue;
            const occ = grid[nr][nc];
            const bar = barricadeMap.get(`${nr},${nc}`);
            if (occ && occ.side === enemy) {
              moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
            } else if (!occ && bar && bar.side === enemy) {
              moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
            }
          }
        }
      }
      break;
    }
    case 'nightrider': {
      const maxSteps = isSlowed ? 2 : 16;
      for (const [kr, kc] of KNIGHT_DIRS) {
        for (let step = 1; step <= maxSteps; step++) {
          const nr = p.r + kr * step;
          const nc = p.c + kc * step;
          if (!inBounds(nr, nc)) break;
          const key = `${nr},${nc}`;
          const occ = grid[nr][nc];
          const bar = barricadeMap.get(key);
          if (bar) {
            if (bar.side === enemy) {
              moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
            }
            break;
          }
          if (occ) {
            if (occ.side === enemy) {
              moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
            }
            break;
          }
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid });
          if (webMap.has(key) || unbridgedRivers.has(key)) break;
        }
      }
      break;
    }
    case 'mameluke': {
      const seen = new Set<string>();
      const tryAdd = (nr: number, nc: number) => {
        if (!inBounds(nr, nc) || (nr === p.r && nc === p.c)) return;
        const k = `${nr},${nc}`;
        if (seen.has(k)) return;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(k);
        if (bar) {
          if (bar.side === enemy) {
            seen.add(k);
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          return;
        }
        if (!occ || occ.side === enemy) {
          seen.add(k);
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      };
      for (const [kr, kc] of KNIGHT_DIRS) {
        const mr = p.r + kr;
        const mc = p.c + kc;
        if (!inBounds(mr, mc)) continue;
        tryAdd(mr, mc);
        const mk = `${mr},${mc}`;
        if (!isSlowed && grid[mr][mc] === null && !barricadeMap.has(mk) && !webMap.has(mk) && !unbridgedRivers.has(mk)) {
          for (const [kr2, kc2] of KNIGHT_DIRS) {
            tryAdd(mr + kr2, mc + kc2);
          }
        }
      }
      break;
    }
    case 'xiangqi_horse':
      for (const [dr, dc] of KNIGHT_DIRS) {
        const lr = Math.abs(dr) === 2 ? Math.sign(dr) : 0;
        const lc = Math.abs(dc) === 2 ? Math.sign(dc) : 0;
        const legR = p.r + lr;
        const legC = p.c + lc;
        if (!inBounds(legR, legC) || grid[legR][legC] !== null || barricadeMap.has(`${legR},${legC}`)) continue;
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      break;
    case 'advisor': {
      pushSlideMoves(moves, grid, barricadeMap, p, DIAG_DIRS, 1);
      if (!p.hasMoved && p.r === p.initialRow) {
        const nr = p.r + forwardDir(p.side) * 2;
        if (inBounds(nr, p.c) && grid[nr][p.c] === null && !barricadeMap.has(`${nr},${p.c}`)) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: p.c }, pieceUid: p.uid });
        }
      }
      break;
    }
    case 'jester': {
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, 1);
      if (!p.hasMoved && p.r === p.initialRow) {
        const nr = p.r + forwardDir(p.side) * 2;
        if (inBounds(nr, p.c)) {
          const occ = grid[nr][p.c];
          const bar = barricadeMap.get(`${nr},${p.c}`);
          if (bar) {
            if (bar.side === enemy) {
              moves.push({
                from: { r: p.r, c: p.c },
                to: { r: nr, c: p.c },
                pieceUid: p.uid,
                destroyBarricadeId: bar.id,
              });
            }
          } else if (!occ || (occ.side === enemy && (occ.invisibleTurns ?? 0) === 0)) {
            moves.push({
              from: { r: p.r, c: p.c },
              to: { r: nr, c: p.c },
              pieceUid: p.uid,
              capturedUid: occ?.uid,
            });
          }
        }
      }
      break;
    }
    case 'vizier':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, 1);
      break;
    case 'silver_general': {
      const dir = forwardDir(p.side);
      pushSlideMoves(moves, grid, barricadeMap, p, [[dir, 0], ...DIAG_DIRS], 1);
      break;
    }
    case 'gold_general': {
      const dir = forwardDir(p.side);
      pushSlideMoves(moves, grid, barricadeMap, p, [...ORTHO_DIRS, [dir, -1], [dir, 1]], 1);
      break;
    }
    case 'general':
      for (const [dr, dc] of ORTHO_DIRS) {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc) || !canGeneralStepTo(p, nr)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      break;
    case 'guard': {
      const leader = findLeader(state.pieces, p.side);
      for (const [dr, dc] of ALL_DIRS) {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc) || !canGuardStepTo(p, nr, nc, leader)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      break;
    }
    case 'philosopher': {
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, 1);
      const backDir = -forwardDir(p.side);
      const midR = p.r + backDir;
      const back2R = p.r + backDir * 2;
      if (
        inBounds(midR, p.c) &&
        inBounds(back2R, p.c) &&
        grid[midR][p.c] === null &&
        !barricadeMap.has(`${midR},${p.c}`)
      ) {
        const occ = grid[back2R][p.c];
        const bar = barricadeMap.get(`${back2R},${p.c}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({
              from: { r: p.r, c: p.c },
              to: { r: back2R, c: p.c },
              pieceUid: p.uid,
              destroyBarricadeId: bar.id,
            });
          }
        } else if (!occ || (occ.side === enemy && (occ.invisibleTurns ?? 0) === 0)) {
          moves.push({
            from: { r: p.r, c: p.c },
            to: { r: back2R, c: p.c },
            pieceUid: p.uid,
            capturedUid: occ?.uid,
          });
        }
      }
      break;
    }
    case 'adventurer':
    case 'cleric':
    case 'mann':
    case 'prince':
    case 'archmage':
    case 'alchemist':
    case 'necromancer':
    case 'elementalist':
    case 'illusionist':
    case 'mage':
    case 'warlock':
    case 'ward_mage':
    case 'sculptor':
    case 'telepath':
    case 'pyromancer':
    case 'storm_mage':
    case 'druid':
    case 'spellbreaker':
    case 'rift_mage':
    case 'chronomancer':
    case 'geomancer':
    case 'blood_mage':
    case 'inquisitor':
    case 'merchant':
    case 'digger':
    case 'engineer':
    case 'banner_bearer':
    case 'hornblower':
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, 1);
      break;
    case 'mortar':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, 1, false);
      break;
    case 'battering_ram':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, Math.min(3, slideCap), true, webMap, unbridgedRivers);
      break;
    case 'chariot':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, Math.min(4, slideCap), true, webMap, unbridgedRivers);
      pushSlideMoves(moves, grid, barricadeMap, p, DIAG_DIRS, 1);
      break;
    case 'griffon': {
      const maxOut = isSlowed ? 2 : 5;
      for (const [dr, dc] of DIAG_DIRS) {
        const mr = p.r + dr;
        const mc = p.c + dc;
        if (!inBounds(mr, mc)) continue;
        const mKey = `${mr},${mc}`;
        const mOcc = grid[mr][mc];
        const mBar = barricadeMap.get(mKey);
        if (mBar) {
          if (mBar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: mr, c: mc }, pieceUid: p.uid, destroyBarricadeId: mBar.id });
          }
          continue;
        }
        if (mOcc) {
          if (mOcc.side === enemy && (mOcc.invisibleTurns ?? 0) === 0) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: mr, c: mc }, pieceUid: p.uid, capturedUid: mOcc.uid });
          }
          continue;
        }
        moves.push({ from: { r: p.r, c: p.c }, to: { r: mr, c: mc }, pieceUid: p.uid });
        if (webMap.has(mKey)) continue;
        for (const [or, oc] of [
          [dr, 0],
          [0, dc],
        ] as const) {
          for (let step = 1; step <= maxOut; step++) {
            const nr = mr + or * step;
            const nc = mc + oc * step;
            if (!inBounds(nr, nc)) break;
            const nKey = `${nr},${nc}`;
            const occ = grid[nr][nc];
            const bar = barricadeMap.get(nKey);
            if (bar) {
              if (bar.side === enemy) {
                moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
              }
              break;
            }
            if (occ) {
              if (occ.side === enemy && (occ.invisibleTurns ?? 0) === 0) {
                moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
              }
              break;
            }
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid });
            if (webMap.has(nKey)) break;
          }
        }
      }
      break;
    }
    case 'siege_golem':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, Math.min(2, slideCap), true, webMap, unbridgedRivers);
      pushSlideMoves(moves, grid, barricadeMap, p, DIAG_DIRS, 1);
      break;
    case 'executioner':
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, Math.min(2, slideCap), true, webMap, unbridgedRivers);
      break;
    case 'shadow_assassin':
      for (const [dr, dc] of KNIGHT_DIRS) {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      pushSlideMoves(moves, grid, barricadeMap, p, DIAG_DIRS, 1);
      break;
    case 'king': {
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, 1);
      const backRow = p.side === 'player' ? BOARD_ROWS - 1 : 0;
      if (p.isLeader && !p.hasMoved && p.r === backRow && p.c === 4) {
        if (!isSquareAttacked(grid, state.pieces, backRow, 4, enemy, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
          const kRook = grid[backRow][BOARD_COLS - 1];
          if (
            kRook && kRook.side === p.side && kRook.type === 'rook' && !kRook.hasMoved &&
            grid[backRow][5] === null && !barricadeMap.has(`${backRow},5`) &&
            grid[backRow][6] === null && !barricadeMap.has(`${backRow},6`) &&
            grid[backRow][7] === null && !barricadeMap.has(`${backRow},7`) &&
            grid[backRow][8] === null && !barricadeMap.has(`${backRow},8`) &&
            !isSquareAttacked(grid, state.pieces, backRow, 5, enemy, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications) &&
            !isSquareAttacked(grid, state.pieces, backRow, 6, enemy, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications) &&
            !isSquareAttacked(grid, state.pieces, backRow, 7, enemy, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)
          ) {
            moves.push({ from: { r: backRow, c: 4 }, to: { r: backRow, c: 7 }, pieceUid: p.uid, castleSide: 'kingside' });
          }
          const qRook = grid[backRow][0];
          if (
            qRook && qRook.side === p.side && qRook.type === 'rook' && !qRook.hasMoved &&
            grid[backRow][1] === null && !barricadeMap.has(`${backRow},1`) &&
            grid[backRow][2] === null && !barricadeMap.has(`${backRow},2`) &&
            grid[backRow][3] === null && !barricadeMap.has(`${backRow},3`) &&
            !isSquareAttacked(grid, state.pieces, backRow, 3, enemy, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications) &&
            !isSquareAttacked(grid, state.pieces, backRow, 2, enemy, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)
          ) {
            moves.push({ from: { r: backRow, c: 4 }, to: { r: backRow, c: 2 }, pieceUid: p.uid, castleSide: 'queenside' });
          }
        }
      }
      break;
    }
    case 'cannon': {
      const maxSpan = slideCap;
      for (const [dr, dc] of ORTHO_DIRS) {
        let screenSeen = false;
        for (let step = 1; step <= maxSpan; step++) {
          const nr = p.r + dr * step;
          const nc = p.c + dc * step;
          if (!inBounds(nr, nc)) break;
          const key = `${nr},${nc}`;
          const occ = grid[nr][nc];
          const bar = barricadeMap.get(key);
          if (bar) {
            if (!screenSeen && bar.side === enemy) {
              moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
            }
            break;
          }
          if (!screenSeen) {
            if (occ) {
              if (fortMap.has(key)) break;
              screenSeen = true;
            } else {
              moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid });
              if (unbridgedRivers.has(key)) break;
            }
          } else if (occ) {
            if (occ.side === enemy && (occ.invisibleTurns ?? 0) === 0) {
              moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
            }
            break;
          } else if (unbridgedRivers.has(key)) {
            break;
          }
          if (webMap.has(key)) break;
        }
      }
      break;
    }
    case 'dragon_horse':
      pushSlideMoves(moves, grid, barricadeMap, p, DIAG_DIRS, slideCap, true, webMap, unbridgedRivers);
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, 1);
      break;
    case 'dragon_king':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, slideCap, true, webMap, unbridgedRivers);
      pushSlideMoves(moves, grid, barricadeMap, p, DIAG_DIRS, 1);
      break;
    case 'archbishop':
    case 'chancellor':
    case 'amazon': {
      const slideDirs =
        p.type === 'archbishop' ? DIAG_DIRS : p.type === 'chancellor' ? ORTHO_DIRS : ALL_DIRS;
      pushSlideMoves(moves, grid, barricadeMap, p, slideDirs, slideCap, true, webMap, unbridgedRivers);
      for (const [dr, dc] of KNIGHT_DIRS) {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = grid[nr][nc];
        const bar = barricadeMap.get(`${nr},${nc}`);
        if (bar) {
          if (bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
          continue;
        }
        if (!occ || occ.side === enemy) {
          moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ?.uid });
        }
      }
      break;
    }
    case 'foot_guard':
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, Math.min(2, slideCap), true, webMap, unbridgedRivers);
      break;
    case 'marshal':
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, slideCap, false, webMap, unbridgedRivers);
      if (canCap) {
        for (const [dr, dc] of ALL_DIRS) {
          const nr = p.r + dr;
          const nc = p.c + dc;
          if (!inBounds(nr, nc)) continue;
          const occ = grid[nr][nc];
          const bar = barricadeMap.get(`${nr},${nc}`);
          if (occ && occ.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, capturedUid: occ.uid });
          } else if (!occ && bar && bar.side === enemy) {
            moves.push({ from: { r: p.r, c: p.c }, to: { r: nr, c: nc }, pieceUid: p.uid, destroyBarricadeId: bar.id });
          }
        }
      }
      break;
    case 'bishop':
      pushSlideMoves(moves, grid, barricadeMap, p, DIAG_DIRS, slideCap, true, webMap, unbridgedRivers);
      break;
    case 'rook':
      pushSlideMoves(moves, grid, barricadeMap, p, ORTHO_DIRS, slideCap, true, webMap, unbridgedRivers);
      break;
    case 'paladin':
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, Math.min(4, slideCap), true, webMap, unbridgedRivers);
      break;
    case 'queen':
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, slideCap, true, webMap, unbridgedRivers);
      break;
    case 'illusory_queen':
      pushSlideMoves(moves, grid, barricadeMap, p, ALL_DIRS, slideCap, false, webMap, unbridgedRivers);
      break;
    }
  }

  if ((p.fatiguedTurns ?? 0) > 0 && !p.isLeader) {
    return moves.filter(
      (m) => Math.max(Math.abs(m.to.r - p.r), Math.abs(m.to.c - p.c)) <= 1
    );
  }

  const hornDashEligible =
    !p.isLeader &&
    p.type !== 'builder' &&
    p.type !== 'mortar' &&
    p.type !== 'illusory_queen' &&
    (isFrontline(p.type) ||
      p.type === 'knight' ||
      p.type === 'xiangqi_horse' ||
      p.type === 'camel_rider' ||
      p.type === 'jaeger_rider' ||
      p.type === 'dragoon' ||
      p.type === 'chariot' ||
      p.type === 'battering_ram' ||
      p.type === 'nightrider' ||
      p.type === 'mameluke' ||
      p.type === 'guard' ||
      p.type === 'foot_guard' ||
      p.type === 'general' ||
      p.type === 'silver_general' ||
      p.type === 'gold_general');

  if (
    hornDashEligible &&
    hasHornAuraMode(state.pieces, p, 'attack', state.hills, state.fortifications)
  ) {
    const fwd = forwardDir(p.side);
    let furthestR = p.r;
    for (const m of moves) {
      if (
        m.to.c === p.c &&
        !m.capturedUid &&
        !m.destroyBarricadeId &&
        Math.sign(m.to.r - p.r) === fwd &&
        Math.abs(m.to.r - p.r) > Math.abs(furthestR - p.r)
      ) {
        furthestR = m.to.r;
      }
    }
    const bonusR = furthestR + fwd;
    const prevBlockedByTerrain =
      furthestR !== p.r &&
      (unbridgedRivers.has(`${furthestR},${p.c}`) || webMap.has(`${furthestR},${p.c}`));
    if (
      !prevBlockedByTerrain &&
      inBounds(bonusR, p.c) &&
      grid[bonusR][p.c] === null &&
      !barricadeMap.has(`${bonusR},${p.c}`) &&
      !moves.some((m) => m.to.r === bonusR && m.to.c === p.c)
    ) {
      moves.push({
        from: { r: p.r, c: p.c },
        to: { r: bonusR, c: p.c },
        pieceUid: p.uid,
        isHornDash: true,
      });
    }
  }

  return moves;
}

function leavesOwnKingInCheck(state: BattleState, move: ChessMove): boolean {
  const mover = state.pieces.find((p) => p.uid === move.pieceUid);
  if (!mover) return true;
  const target = move.capturedUid
    ? state.pieces.find((p) => p.uid === move.capturedUid)
    : undefined;

  const grid = buildBoardGrid(state.pieces);
  const nextBarricades = move.destroyBarricadeId
    ? (state.barricades ?? []).filter((b) => b.id !== move.destroyBarricadeId)
    : state.barricades ?? [];
  const barricadeMap = buildBarricadeMap(state.barricades);
  const fortAtDest = (state.fortifications ?? []).find(
    (f) => f.r === move.to.r && f.c === move.to.c && f.side !== mover.side
  );
  const nextFortifications = fortAtDest
    ? (state.fortifications ?? []).filter((f) => f.id !== fortAtDest.id)
    : state.fortifications ?? [];

  let targetRetreatsTo: Coord | null = null;
  let targetStaysInPlace = false;
  if (target) {
    const isRamCharge =
      mover.type === 'battering_ram' &&
      Math.abs(move.to.r - move.from.r) + Math.abs(move.to.c - move.from.c) >= 2;
    const fortBlocked =
      Boolean(fortAtDest) && mover.type !== 'siege_golem' && mover.type !== 'battering_ram';
    if (fortBlocked) {
      targetStaysInPlace = true;
    } else {
      if (mover.type !== 'executioner' && !isRamCharge) {
        const targetWardSuppressed = isInInquisitorAura(
          state.pieces,
          target.r,
          target.c,
          state.hills,
          state.fortifications
        );
        if ((target.wardsLeft ?? 0) > 0 && !targetWardSuppressed) {
          targetRetreatsTo = findWardRetreatSquare(grid, barricadeMap, target, move.from, move.to);
        } else if (target.retreatsLeft > 0) {
          targetRetreatsTo = findShieldRetreatSquare(grid, barricadeMap, target, move.from, move.to);
        }
      }
      const hitDmg = isRamCharge ? 2 : 1;
      if (!targetRetreatsTo && (target.hitsLeft ?? 1) > hitDmg) {
        targetStaysInPlace = true;
      }
    }
  }

  const moverLeavesBoard =
    !targetStaysInPlace &&
    (((mover.type === 'caravaneer' || mover.type === 'merchant') && move.to.r === promotionRow(mover.side)) ||
      ((mover.type === 'thief' || mover.type === 'digger') && Boolean(mover.reversed) && move.to.r === homeRow(mover.side)));

  const nextPieces: BattlePiece[] = [];
  for (const p of state.pieces) {
    if (p.uid === mover.uid) {
      if (targetStaysInPlace) {
        nextPieces.push(p);
      } else if (!moverLeavesBoard) {
        nextPieces.push({ ...p, r: move.to.r, c: move.to.c, type: move.promotion ?? p.type });
      }
    } else if (target && p.uid === target.uid) {
      if (targetRetreatsTo) {
        nextPieces.push({ ...p, r: targetRetreatsTo.r, c: targetRetreatsTo.c });
      } else if (targetStaysInPlace) {
        nextPieces.push(p);
      }
    } else if (move.castleSide && p.side === mover.side && p.type === 'rook' && p.r === mover.r) {
      if (move.castleSide === 'kingside' && p.c === BOARD_COLS - 1) nextPieces.push({ ...p, c: 6 });
      else if (move.castleSide === 'queenside' && p.c === 0) nextPieces.push({ ...p, c: 3 });
      else nextPieces.push(p);
    } else {
      nextPieces.push(p);
    }
  }

  const nextGrid = buildBoardGrid(nextPieces);
  return isKingInCheck(
    nextGrid,
    nextPieces,
    mover.side,
    nextBarricades,
    state.webZones,
    state.slowZones,
    state.rivers,
    state.bridges,
    nextFortifications
  );
}

export function generateLegalMovesForPiece(
  state: BattleState,
  pieceUid: string,
  expandPromotions = false
): ChessMove[] {
  if (state.activeHastedUid && state.activeHastedUid !== pieceUid) return [];
  const piece = state.pieces.find((p) => p.uid === pieceUid);
  if (!piece) return [];
  const grid = buildBoardGrid(state.pieces);
  const pseudo = generatePseudoLegalMovesForPiece(state, grid, piece);
  const legal: ChessMove[] = [];
  for (const m of pseudo) {
    if (m.capturedUid) {
      if ((piece.panicTurns ?? 0) > 0) continue;
      const cap = state.pieces.find((p) => p.uid === m.capturedUid);
      if (cap && (cap.isLeader || (cap.invisibleTurns ?? 0) > 0)) continue;
    }
    if (leavesOwnKingInCheck(state, m)) continue;
    if (expandPromotions && needsPromotion(piece, m.to.r)) {
      for (const promo of getPromotionChoices(piece.type)) {
        legal.push({ ...m, promotion: promo });
      }
    } else {
      legal.push(m);
    }
  }
  return legal;
}

export function generateAllLegalMoves(
  state: BattleState,
  side: Side,
  expandPromotions = false
): ChessMove[] {
  const grid = buildBoardGrid(state.pieces);
  const all: ChessMove[] = [];
  for (const p of state.pieces) {
    if (p.side !== side) continue;
    if (state.activeHastedUid && state.activeHastedUid !== p.uid) continue;
    const pseudo = generatePseudoLegalMovesForPiece(state, grid, p);
    for (const m of pseudo) {
      if (m.capturedUid) {
        const cap = state.pieces.find((x) => x.uid === m.capturedUid);
        if (cap && (cap.isLeader || (cap.invisibleTurns ?? 0) > 0)) continue;
      }
      if (leavesOwnKingInCheck(state, m)) continue;
      if (expandPromotions && needsPromotion(p, m.to.r)) {
        for (const promo of getPromotionChoices(p.type)) {
          all.push({ ...m, promotion: promo });
        }
      } else {
        all.push(m);
      }
    }
  }
  return all;
}

// ---------- HEALER REVIVES (Medic, Cleric, Paladin) ----------

export function getRevivableCaptured(state: BattleState, side: Side): BattlePiece[] {
  return state.captured
    .filter((p) => p.side === side && !p.isLeader && !p.isSummon)
    .sort((a, b) => PIECE_DEFS[b.type].value - PIECE_DEFS[a.type].value);
}

function getSafeDropSquaresAround(
  state: BattleState,
  origin: Coord,
  side: Side,
  spawnTemplate: BattlePiece
): Coord[] {
  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const trapKeys = new Set((state.traps ?? []).map((t) => `${t.r},${t.c}`));
  const isFree = (r: number, c: number) =>
    grid[r][c] === null && !barricadeMap.has(`${r},${c}`) && !trapKeys.has(`${r},${c}`);

  const isSafeDrop = (r: number, c: number): boolean => {
    const testPiece: BattlePiece = { ...spawnTemplate, r, c, hasMoved: true };
    const nextPieces = [...state.pieces, testPiece];
    const nextGrid = buildBoardGrid(nextPieces);
    return !isKingInCheck(nextGrid, nextPieces, side, state.barricades, state.webZones, state.slowZones);
  };

  const adjEmpty: Coord[] = [];
  for (const [dr, dc] of ALL_DIRS) {
    const nr = origin.r + dr;
    const nc = origin.c + dc;
    if (inBounds(nr, nc) && isFree(nr, nc)) adjEmpty.push({ r: nr, c: nc });
  }

  const adjLegal = adjEmpty.filter((sq) => isSafeDrop(sq.r, sq.c));
  if (adjLegal.length > 0) return adjLegal;

  if (adjEmpty.length === 0 || isKingInCheck(grid, state.pieces, side, state.barricades, state.webZones, state.slowZones)) {
    const rowOrder = Array.from({ length: BOARD_ROWS }, (_, i) =>
      side === 'player' ? BOARD_ROWS - 1 - i : i
    );
    const rearPrimary: Coord[] = [];
    for (const r of rowOrder.slice(0, 2)) {
      for (const c of CENTER_COLS) {
        if (isFree(r, c) && isSafeDrop(r, c)) rearPrimary.push({ r, c });
      }
    }
    if (rearPrimary.length > 0) return rearPrimary;

    const rearFallback: Coord[] = [];
    for (const r of rowOrder.slice(2)) {
      for (const c of CENTER_COLS) {
        if (isFree(r, c) && isSafeDrop(r, c)) rearFallback.push({ r, c });
      }
      if (rearFallback.length >= 6) break;
    }
    return rearFallback;
  }

  return [];
}

export function getReviveSquares(
  state: BattleState,
  healerUid: string,
  capturedUid: string
): Coord[] {
  const healer = state.pieces.find((p) => p.uid === healerUid);
  if (!healer || healer.revivesLeft <= 0 || (healer.stunnedTurns ?? 0) > 0) return [];
  const fallen = state.captured.find((p) => p.uid === capturedUid && p.side === healer.side && !p.isSummon);
  if (!fallen) return [];
  return getSafeDropSquaresAround(state, { r: healer.r, c: healer.c }, healer.side, fallen);
}

export function hasAnyLegalRevive(state: BattleState, side: Side): boolean {
  const fallen = getRevivableCaptured(state, side);
  if (fallen.length === 0) return false;
  for (const p of state.pieces) {
    if (p.side === side && p.revivesLeft > 0 && (p.stunnedTurns ?? 0) === 0) {
      if (getReviveSquares(state, p.uid, fallen[0].uid).length > 0) return true;
    }
  }
  return false;
}

// ---------- RANGED ATTACKS (Archer, Crossbowman, Ranger, Arcane Archer) ----------

export function getRangedTargets(state: BattleState, shooterUid: string): Coord[] {
  const shooter = state.pieces.find((p) => p.uid === shooterUid);
  if (!shooter || shooter.rangedAttacksLeft <= 0 || (shooter.stunnedTurns ?? 0) > 0 || (shooter.panicTurns ?? 0) > 0) return [];
  if (shooter.type === 'heavy_crossbowman' && !shooter.entrenched) return [];
  if (shooter.type === 'arquebusier' && (shooter.reloadingTurns ?? 0) > 0) return [];
  if (shooter.type === 'arquebusier' && isSilencedByZone(shooter, state.silenceZones)) return [];
  if (shooter.type === 'cossack_plastun' && isSilencedByZone(shooter, state.silenceZones)) return [];
  if (shooter.type === 'fire_thrower') return [];
  if (isSlowedByZone(shooter, state.slowZones)) return [];
  const baseRange = PIECE_DEFS[shooter.type].rangedRange ?? 0;
  if (baseRange <= 0) return [];
  const range = baseRange + getHillRangeBonus(shooter, state.hills);

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const inCheckNow = isKingInCheck(
    grid,
    state.pieces,
    shooter.side,
    state.barricades,
    state.webZones,
    state.slowZones,
    state.rivers,
    state.bridges,
    state.fortifications
  );
  const enemy = oppositeSide(shooter.side);
  const canPierceEntrench =
    shooter.type === 'arquebusier' || shooter.type === 'slinger' || shooter.type === 'legionary';
  const targets: Coord[] = [];

  for (const target of state.pieces) {
    if (target.side !== enemy || target.isLeader || (target.invisibleTurns ?? 0) > 0) continue;
    if (target.type === 'heavy_crossbowman' && target.entrenched && !canPierceEntrench) continue;
    const dist = Math.max(Math.abs(target.r - shooter.r), Math.abs(target.c - shooter.c));
    if (dist === 0 || dist > range) continue;
    if (isLineBlockedByDarkness({ r: shooter.r, c: shooter.c }, { r: target.r, c: target.c }, state.darknessZones)) continue;

    if (!inCheckNow) {
      targets.push({ r: target.r, c: target.c });
      continue;
    }

    let retreatCoord: Coord | null = null;
    if ((target.wardsLeft ?? 0) > 0) {
      retreatCoord = findWardRetreatSquare(grid, barricadeMap, target);
    } else if (target.retreatsLeft > 0) {
      retreatCoord = findShieldRetreatSquare(grid, barricadeMap, target);
    }

    const nextPieces: BattlePiece[] = [];
    for (const p of state.pieces) {
      if (p.uid === target.uid) {
        if (retreatCoord) nextPieces.push({ ...p, r: retreatCoord.r, c: retreatCoord.c });
      } else {
        nextPieces.push(p);
      }
    }
    const nextGrid = buildBoardGrid(nextPieces);
    if (
      !isKingInCheck(
        nextGrid,
        nextPieces,
        shooter.side,
        state.barricades,
        state.webZones,
        state.slowZones,
        state.rivers,
        state.bridges,
        state.fortifications
      )
    ) {
      targets.push({ r: target.r, c: target.c });
    }
  }

  return targets;
}

function resolveProjectileStrike(
  state: BattleState,
  shooterUid: string,
  target: BattlePiece,
  mode: 'ranged' | 'magic_arrow',
  recordLog: boolean
): MoveResult {
  const shooter = state.pieces.find((p) => p.uid === shooterUid);
  if (!shooter || target.isLeader) {
    return {
      state,
      didCapture: false,
      didRetreat: false,
      didPromote: false,
      didCastle: false,
      didDepart: false,
      didReverse: false,
      gaveCheck: false,
    };
  }

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const targetOnHill = isPieceOnHill(target, state.hills);
  const targetFrailty = (target.frailtyTurns ?? 0) > 0;
  const targetShieldWall =
    !targetFrailty && isSquareShieldWallProtected(state.pieces, target.side, target.r, target.c);
  const targetTestudo = !targetFrailty && isLegionaryTestudoProtected(state.pieces, target);
  const ignoresShields = mode === 'ranged' && shooter.type === 'arquebusier';
  const isSlingerShot = mode === 'ranged' && shooter.type === 'slinger';
  const isCossackShot = mode === 'ranged' && shooter.type === 'cossack_plastun';
  const isPilumShot = mode === 'ranged' && shooter.type === 'legionary';
  const effectiveRangedDC =
    RANGED_HIT_DC +
    (targetOnHill ? 2 : 0) +
    ((targetShieldWall || targetTestudo) && !ignoresShields ? 3 : 0);
  const shooterAtkBonus =
    getBannerD20Modifier(state, shooter) +
    frailtyMod(shooter) +
    (hasHornAuraMode(state.pieces, shooter, 'attack', state.hills, state.fortifications) ? 2 : 0);
  const targetDefBonus =
    getBannerD20Modifier(state, target) +
    frailtyMod(target) +
    (hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ? 2 : 0);
  const hitRoll = mode === 'ranged' ? rollD20() + shooterAtkBonus : 20;
  const didHit = mode === 'magic_arrow' || hitRoll >= effectiveRangedDC;
  const isEntrenchedCrossbow =
    target.type === 'heavy_crossbowman' && Boolean(target.entrenched) && !target.shieldBroken;
  const paviseAutoBlocked =
    didHit &&
    !ignoresShields &&
    !isSlingerShot &&
    !isPilumShot &&
    isEntrenchedCrossbow &&
    mode === 'ranged';
  const paviseRoll =
    didHit && !ignoresShields && !isPilumShot && !paviseAutoBlocked && isEntrenchedCrossbow
      ? rollD20() + targetDefBonus
      : null;
  const paviseBlocked =
    paviseAutoBlocked || (paviseRoll !== null && paviseRoll >= SHIELD_DEFENSE_DC);
  const shieldRoll =
    didHit &&
    !ignoresShields &&
    !isSlingerShot &&
    !isPilumShot &&
    !paviseBlocked &&
    target.type === 'shieldbearer' &&
    !target.shieldBroken
      ? rollD20() + targetDefBonus
      : null;
  const shieldBlocked = shieldRoll !== null && shieldRoll >= SHIELD_DEFENSE_DC;
  const sanctuaryRoll =
    didHit && !paviseBlocked && !shieldBlocked && (target.sanctuaryTurns ?? 0) > 0 ? rollD20() : null;
  const sanctuaryBlocked = sanctuaryRoll !== null && sanctuaryRoll < SANCTUARY_DC;
  const mirrorRes =
    didHit && !paviseBlocked && !shieldBlocked && !sanctuaryBlocked
      ? tryMirrorImageBlock(target, recordLog)
      : { blocked: false, roll: null };
  const mirrorBlocked = mirrorRes.blocked;
  const mirrorRoll = mirrorRes.roll;

  const targetFort =
    didHit && !paviseBlocked && !shieldBlocked && !sanctuaryBlocked && !mirrorBlocked
      ? (state.fortifications ?? []).find(
          (f) => f.r === target.r && f.c === target.c && f.side === target.side
        )
      : undefined;
  const didFortBlock = Boolean(targetFort);
  const nextFortifications = targetFort
    ? (state.fortifications ?? []).filter((f) => f.id !== targetFort.id)
    : state.fortifications ?? [];

  let didRetreat = false;
  let usedWardRetreat = false;
  let retreatCoord: Coord | null = null;
  let didDamageArmor = false;
  let didCapture = false;
  let didBreakShield = false;
  let slingDisrupt: 'none' | 'entrench' | 'mortar' | 'stun' = 'none';
  const shotDamage = (ignoresShields ? 2 : 1) + (targetFrailty ? 1 : 0);

  const targetWardSuppressed = isInInquisitorAura(
    state.pieces,
    target.r,
    target.c,
    state.hills,
    state.fortifications
  );

  if (didHit && !paviseBlocked && !shieldBlocked && !sanctuaryBlocked && !mirrorBlocked && !didFortBlock) {
    if (isPilumShot && ((target.type === 'shieldbearer' && !target.shieldBroken) || isEntrenchedCrossbow)) {
      didBreakShield = true;
    } else if (isSlingerShot && isEntrenchedCrossbow) {
      slingDisrupt = 'entrench';
    } else if (isSlingerShot && target.type === 'mortar') {
      slingDisrupt = 'mortar';
    } else if (
      isSlingerShot &&
      target.type !== 'berserker' &&
      ((target.hitsLeft ?? 1) > 1 || target.type === 'shieldbearer')
    ) {
      slingDisrupt = 'stun';
    } else {
      if ((target.wardsLeft ?? 0) > 0 && !targetWardSuppressed) {
        retreatCoord = findWardRetreatSquare(grid, barricadeMap, target);
        if (retreatCoord) {
          didRetreat = true;
          usedWardRetreat = true;
        }
      } else if (!ignoresShields && !targetFrailty && target.retreatsLeft > 0) {
        retreatCoord = findShieldRetreatSquare(grid, barricadeMap, target);
        if (retreatCoord) didRetreat = true;
      }

      if (!didRetreat) {
        if ((target.hitsLeft ?? 1) > shotDamage) {
          didDamageArmor = true;
        } else {
          didCapture = true;
        }
      }
    }
  }

  let cossackRetreatCoord: Coord | null = null;
  if (isCossackShot) {
    const br = shooter.r - forwardDir(shooter.side);
    const bc = shooter.c;
    if (inBounds(br, bc) && grid[br][bc] === null && !barricadeMap.has(`${br},${bc}`)) {
      const simPieces = state.pieces
        .filter((p) => !(didCapture && p.uid === target.uid))
        .map((p) => {
          if (p.uid === shooter.uid) return { ...p, r: br, c: bc };
          if (p.uid === target.uid && didRetreat && retreatCoord) {
            return { ...p, r: retreatCoord.r, c: retreatCoord.c };
          }
          return p;
        });
      const simGrid = buildBoardGrid(simPieces);
      if (
        !isKingInCheck(
          simGrid,
          simPieces,
          shooter.side,
          state.barricades,
          state.webZones,
          state.slowZones,
          state.rivers,
          state.bridges,
          nextFortifications
        )
      ) {
        cossackRetreatCoord = { r: br, c: bc };
      }
    }
  }

  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];

  for (const p of state.pieces) {
    if (p.uid === shooter.uid) {
      if (mode === 'ranged') {
        nextPieces.push({
          ...p,
          r: cossackRetreatCoord ? cossackRetreatCoord.r : p.r,
          c: cossackRetreatCoord ? cossackRetreatCoord.c : p.c,
          hasMoved: cossackRetreatCoord ? true : p.hasMoved,
          rangedAttacksLeft: p.rangedAttacksLeft - 1,
          reloadingTurns: ignoresShields ? 2 : p.reloadingTurns,
        });
      } else if (p.type === 'archmage') {
        nextPieces.push(consumeSpellCharge(p, 'arcane_archer', 'magic_arrow'));
      } else {
        nextPieces.push({ ...p, specialChargesLeft: p.specialChargesLeft - 1 });
      }
    } else if (p.uid === target.uid) {
      if (didFortBlock) {
        nextPieces.push(p);
      } else if (mirrorBlocked) {
        nextPieces.push(consumeMirrorImage(p));
      } else if (didBreakShield) {
        nextPieces.push({
          ...p,
          shieldBroken: true,
          retreatsLeft: 0,
          entrenched: p.type === 'heavy_crossbowman' ? false : p.entrenched,
        });
      } else if (slingDisrupt === 'entrench') {
        nextPieces.push({
          ...p,
          entrenched: false,
          stunnedTurns: Math.max(p.stunnedTurns ?? 0, 2),
        });
      } else if (slingDisrupt === 'mortar') {
        nextPieces.push({
          ...p,
          mortarMovedLastTurn: true,
          stunnedTurns: Math.max(p.stunnedTurns ?? 0, 2),
        });
      } else if (slingDisrupt === 'stun') {
        nextPieces.push({
          ...p,
          stunnedTurns: Math.max(p.stunnedTurns ?? 0, 2),
        });
      } else if (didRetreat && retreatCoord) {
        nextPieces.push({
          ...p,
          r: retreatCoord.r,
          c: retreatCoord.c,
          hasMoved: true,
          wardsLeft: usedWardRetreat ? Math.max(0, (p.wardsLeft ?? 0) - 1) : p.wardsLeft,
          retreatsLeft: !usedWardRetreat ? Math.max(0, p.retreatsLeft - 1) : p.retreatsLeft,
        });
      } else if (didDamageArmor) {
        nextPieces.push({ ...p, hitsLeft: Math.max(1, (p.hitsLeft ?? 1) - shotDamage) });
      } else if (didCapture) {
        if (!p.isSummon) nextCaptured.push({ ...p });
      } else {
        nextPieces.push(p);
      }
    } else {
      nextPieces.push(p);
    }
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const sDef = PIECE_DEFS[shooter.type];
    const tDef = PIECE_DEFS[target.type];
    const actor = shooter.side === 'player' ? `${sDef.name} ${shooter.name}` : sDef.name;
    const fromStr = formatCoord(shooter.r, shooter.c);
    const toStr = formatCoord(target.r, target.c);
    const shotName = mode === 'magic_arrow' ? 'випускає Магічну стрілу' : 'стріляє';
    const rollNote = mode === 'ranged' ? ` (d20:${hitRoll})` : '';
    const hillNote =
      targetOnHill && (targetShieldWall || targetTestudo)
        ? ' (пагорб + стрій)'
        : targetOnHill
          ? ' (укриття пагорба)'
          : targetTestudo
            ? ' (черепаха +3)'
            : targetShieldWall
              ? ' (стіна щитів +3)'
              : '';

    const cossackNote = cossackRetreatCoord
      ? ` і відходить на ${formatCoord(cossackRetreatCoord.r, cossackRetreatCoord.c)}`
      : '';
    const pierceTag = ignoresShields ? ' (бронебійний)' : isPilumShot ? ' (пілум)' : '';
    if (!didHit) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: shooter.side,
        text: `${actor} стріляє у ${tDef.name} (${fromStr} → ${toStr}): d20 [${hitRoll}] < ${effectiveRangedDC}${hillNote} — промах${cossackNote}!`,
        tone: 'neutral',
      });
    } else if (paviseBlocked) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: paviseAutoBlocked
          ? `${actor} ${shotName}${rollNote} (${fromStr} → ${toStr}), але окопаний ${tDef.name} прикривається павезою й відбиває постріл${cossackNote}!`
          : `${actor} ${shotName}${rollNote} (${fromStr} → ${toStr}), але окопаний ${tDef.name} кидає d20 [${paviseRoll}] ≥ ${SHIELD_DEFENSE_DC} і відбиває стрілу павезою${cossackNote}!`,
        tone: 'special',
      });
    } else if (shieldBlocked && shieldRoll !== null) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} ${shotName}${rollNote} (${fromStr} → ${toStr}), але ${tDef.name} кидає d20 [${shieldRoll}] ≥ ${SHIELD_DEFENSE_DC} і відбиває стрілу щитом${cossackNote}!`,
        tone: 'special',
      });
    } else if (sanctuaryBlocked && sanctuaryRoll !== null) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} ${shotName}${rollNote} (${fromStr} → ${toStr}), але Святилище (d20 [${sanctuaryRoll}] < ${SANCTUARY_DC}) захищає ${tDef.name}${cossackNote}!`,
        tone: 'special',
      });
    } else if (mirrorBlocked && mirrorRoll !== null) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} ${shotName}${rollNote} (${fromStr} → ${toStr}), але влучає у дзеркального двійника ${tDef.name} (d20 [${mirrorRoll}] ≤ ${MIRROR_IMAGE_MAX_ROLL})${cossackNote}!`,
        tone: 'special',
      });
    } else if (didFortBlock) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} ${shotName}${rollNote} (${fromStr} → ${toStr}), але редут поглинає постріл і руйнується, рятуючи ${tDef.name}${cossackNote}!`,
        tone: 'special',
      });
    } else if (didBreakShield) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: shooter.side,
        text: `${actor} метає пілум${rollNote} (${fromStr} → ${toStr}) у ${tDef.name} і НАЗАВЖДИ ламає ${target.type === 'heavy_crossbowman' ? 'павезу й окоп' : 'щит'}!`,
        tone: 'special',
      });
    } else if (slingDisrupt !== 'none') {
      const disruptText =
        slingDisrupt === 'entrench'
          ? 'збиває окоп і приголомшує на 1 хід'
          : slingDisrupt === 'mortar'
            ? 'розхитує лафет і приголомшує на 1 хід'
            : 'приголомшує на 1 хід';
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: shooter.side,
        text: `${actor} влучає каменем із пращі${rollNote} (${fromStr} → ${toStr}) у ${tDef.name}: ${disruptText}!`,
        tone: 'special',
      });
    } else if (didRetreat && retreatCoord) {
      const reason = usedWardRetreat ? 'під магічним захистом відступає' : 'прикривається щитом і відступає';
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} ${shotName}${rollNote} (${fromStr} → ${toStr}), але ${tDef.name} ${reason} на ${formatCoord(retreatCoord.r, retreatCoord.c)}${cossackNote}!`,
        tone: 'special',
      });
    } else if (didDamageArmor) {
      const leftHits = Math.max(1, (target.hitsLeft ?? 1) - shotDamage);
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: shooter.side,
        text: `${actor} влучає${rollNote}${pierceTag} у ${tDef.name} (${fromStr} ⌖ ${toStr}) — броня тримається (лишилось ударів: ${leftHits})${cossackNote}.`,
        tone: 'special',
      });
    } else {
      const vanishSuffix = target.isSummon ? ' (зникає з поля)' : '';
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: shooter.side,
        text: `${actor} ${mode === 'magic_arrow' ? 'вражає Магічною стрілою' : 'влучає пострілом'}${pierceTag} ${tDef.name}${rollNote} (${fromStr} ⌖ ${toStr})${vanishSuffix}${cossackNote}.`,
        tone: 'capture',
      });
    }
    if (nextLog.length > 80) nextLog.length = 80;
  }

  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;
  if (didCapture) {
    const dropRes = handleCaptureBannerDrop(target, { r: target.r, c: target.c }, nextDroppedBanners, nextSeq);
    nextDroppedBanners = dropRes.banners;
    nextSeq = dropRes.nextSeq;
    if (dropRes.dropped && recordLog) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `Штандарт (${formatCoord(target.r, target.c)}) падає на поле бою — союзники поруч втрачають бойовий дух (-2 d20)!`,
        tone: 'special',
      });
      if (nextLog.length > 80) nextLog.length = 80;
    }
  }

  let finalPieces = nextPieces;
  let finalCaptured = nextCaptured;
  let finalLog = nextLog;
  let finalLogId = nextLogId;
  let soulLinkEnemyKills = 0;
  if ((didCapture || didDamageArmor || usedWardRetreat) && target.soulLinkUid && (target.soulLinkTurns ?? 0) > 0) {
    const sl = triggerSoulLink(target, finalPieces, finalCaptured, finalLog, finalLogId, state.turnNumber, recordLog);
    finalPieces = sl.pieces;
    finalCaptured = sl.captured;
    finalLog = sl.log;
    finalLogId = sl.nextLogId;
    soulLinkEnemyKills = sl.extraEnemyKills;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const draftState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(finalPieces, state.turn), state.turn, nextSide),
    captured: finalCaptured,
    fortifications: nextFortifications,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: {
      from: { r: shooter.r, c: shooter.c },
      to: target.r !== undefined ? { r: target.r, c: target.c } : { r: shooter.r, c: shooter.c },
      kind: didRetreat ? 'retreat' : mode === 'magic_arrow' || mirrorBlocked || didFortBlock ? 'spell' : 'ranged',
    },
    inCheck: null,
    log: finalLog,
    nextLogId: finalLogId,
    retreatsTriggered: state.retreatsTriggered + (didRetreat && target.side === 'player' ? 1 : 0),
    enemyCapturedCount:
      state.enemyCapturedCount + (didCapture && target.side === 'enemy' ? 1 : 0) + soulLinkEnemyKills,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(finalPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  const nextState = completeTurnState(draftState, state.turn, recordLog);

  return {
    state: nextState,
    didCapture,
    didRetreat,
    didPromote: false,
    didCastle: false,
    didDepart: false,
    didReverse: false,
    gaveCheck: nextState.inCheck !== null,
  };
}

export function applyRangedAttack(
  state: BattleState,
  shooterUid: string,
  targetCoord: Coord,
  recordLog = true
): MoveResult {
  const shooter = state.pieces.find((p) => p.uid === shooterUid);
  const target = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side !== shooter?.side
  );
  if (!shooter || !target || shooter.rangedAttacksLeft <= 0 || target.isLeader) {
    return {
      state,
      didCapture: false,
      didRetreat: false,
      didPromote: false,
      didCastle: false,
      didDepart: false,
      didReverse: false,
      gaveCheck: false,
    };
  }
  return resolveProjectileStrike(state, shooterUid, target, 'ranged', recordLog);
}

// ---------- ARCANE ARCHER: MAGIC ARROW (guaranteed hit spell up to range 4, Shieldbearer rolls d20) ----------

export function getMagicArrowTargets(state: BattleState, archerUid: string): Coord[] {
  const archer = state.pieces.find((p) => p.uid === archerUid);
  const canMagicArrow =
    archer &&
    (archer.stunnedTurns ?? 0) === 0 &&
    (canCastSpellKind(archer, 'arcane_archer', 'magic_arrow') ||
      (archer.type === 'adventurer' && archer.specialChargesLeft > 0));
  if (!archer || !canMagicArrow || isSilencedByZone(archer, state.silenceZones)) {
    return [];
  }
  const range = (PIECE_DEFS[archer.type].rangedRange ?? 4) + getHillRangeBonus(archer, state.hills);

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const inCheckNow = isKingInCheck(grid, state.pieces, archer.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications);
  const enemy = oppositeSide(archer.side);
  const targets: Coord[] = [];

  for (const target of state.pieces) {
    if (target.side !== enemy || target.isLeader || (target.invisibleTurns ?? 0) > 0) continue;
    const dist = Math.max(Math.abs(target.r - archer.r), Math.abs(target.c - archer.c));
    if (dist === 0 || dist > range) continue;
    if (isLineBlockedByDarkness({ r: archer.r, c: archer.c }, { r: target.r, c: target.c }, state.darknessZones)) continue;

    if (!inCheckNow) {
      targets.push({ r: target.r, c: target.c });
      continue;
    }

    let retreatCoord: Coord | null = null;
    if ((target.wardsLeft ?? 0) > 0) {
      retreatCoord = findWardRetreatSquare(grid, barricadeMap, target);
    } else if (target.retreatsLeft > 0) {
      retreatCoord = findShieldRetreatSquare(grid, barricadeMap, target);
    }
    const nextPieces: BattlePiece[] = [];
    for (const p of state.pieces) {
      if (p.uid === target.uid) {
        if (retreatCoord) nextPieces.push({ ...p, r: retreatCoord.r, c: retreatCoord.c });
      } else {
        nextPieces.push(p);
      }
    }
    const nextGrid = buildBoardGrid(nextPieces);
    if (!isKingInCheck(nextGrid, nextPieces, archer.side, state.barricades, state.webZones, state.slowZones)) {
      targets.push({ r: target.r, c: target.c });
    }
  }

  return targets;
}

export function applyMagicArrow(
  state: BattleState,
  archerUid: string,
  targetCoord: Coord,
  recordLog = true
): MoveResult {
  const archer = state.pieces.find((p) => p.uid === archerUid);
  const target = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side !== archer?.side
  );
  const canMagicArrow =
    archer &&
    (archer.stunnedTurns ?? 0) === 0 &&
    (canCastSpellKind(archer, 'arcane_archer', 'magic_arrow') ||
      (archer.type === 'adventurer' && archer.specialChargesLeft > 0));
  if (!archer || !target || !canMagicArrow || target.isLeader) {
    return {
      state,
      didCapture: false,
      didRetreat: false,
      didPromote: false,
      didCastle: false,
      didDepart: false,
      didReverse: false,
      gaveCheck: false,
    };
  }
  return resolveProjectileStrike(state, archerUid, target, 'magic_arrow', recordLog);
}

// ---------- SUMMONS (Necromancer, Elementalist, Illusionist) ----------

export interface SkeletonSourceOption {
  kind: 'soul' | 'corpse';
  id: string;
  label: string;
  subLabel: string;
}

export function getNecromancerSkeletonSources(state: BattleState, side: Side): SkeletonSourceOption[] {
  const options: SkeletonSourceOption[] = [];
  if (side === 'player') {
    const used = new Set(state.usedFallenSoulIds);
    for (const soul of state.fallenSouls) {
      if (!used.has(soul.id)) {
        options.push({
          kind: 'soul',
          id: soul.id,
          label: soul.name,
          subLabel: `${PIECE_DEFS[soul.type].shortName} · 3 рани (Меморіал)`,
        });
      }
    }
  }
  for (const cap of state.captured) {
    if (!cap.isSummon) {
      options.push({
        kind: 'corpse',
        id: cap.uid,
        label: cap.side === 'player' ? cap.name : PIECE_DEFS[cap.type].name,
        subLabel: 'Полеглий у цьому бою',
      });
    }
  }
  return options;
}

export function getSummonSquares(
  state: BattleState,
  casterUid: string,
  spawnType: PieceType
): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || (caster.stunnedTurns ?? 0) > 0) return [];

  if (spawnType === 'stone_pawn' || spawnType === 'iron_pawn') {
    if (caster.type !== 'sculptor' && caster.type !== 'archmage') return [];
    if (spawnType === 'stone_pawn' && (caster.stoneSummonsLeft ?? 0) <= 0) return [];
    if (spawnType === 'iron_pawn' && (caster.ironSummonsLeft ?? 0) <= 0) return [];
  } else if (spawnType === 'skeleton') {
    if (!canCastSpellKind(caster, 'necromancer', 'raise_skeleton')) return [];
  } else if (spawnType === 'elemental_pawn') {
    if (!canCastSpellKind(caster, 'elementalist', 'summon_elemental')) return [];
  } else if (spawnType === 'illusory_queen') {
    if (!canCastSpellKind(caster, 'illusionist', 'summon_illusion')) return [];
  } else {
    return [];
  }

  if (spawnType === 'skeleton' && getNecromancerSkeletonSources(state, caster.side).length === 0) {
    return [];
  }

  const def = PIECE_DEFS[spawnType];
  const template: BattlePiece = {
    uid: 'tmp-summon',
    name: def.name,
    side: caster.side,
    type: spawnType,
    originalType: spawnType,
    isLeader: false,
    isSummon: true,
    level: 1,
    wounds: 0,
    r: caster.r,
    c: caster.c,
    initialRow: caster.r,
    hasMoved: false,
    revivesLeft: 0,
    retreatsLeft: 0,
    rangedAttacksLeft: 0,
    specialChargesLeft: 0,
    hitsLeft: def.maxHits,
  };

  return getSafeDropSquaresAround(state, { r: caster.r, c: caster.c }, caster.side, template);
}

export function applySummon(
  state: BattleState,
  casterUid: string,
  spawnType: PieceType,
  target: Coord,
  source?: { kind: 'soul' | 'corpse'; id: string; label?: string },
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster) return state;

  if (spawnType === 'stone_pawn' || spawnType === 'iron_pawn') {
    if (caster.type !== 'sculptor' && caster.type !== 'archmage') return state;
    if (spawnType === 'stone_pawn' && (caster.stoneSummonsLeft ?? 0) <= 0) return state;
    if (spawnType === 'iron_pawn' && (caster.ironSummonsLeft ?? 0) <= 0) return state;
  } else if (spawnType === 'skeleton') {
    if (!canCastSpellKind(caster, 'necromancer', 'raise_skeleton')) return state;
  } else if (spawnType === 'elemental_pawn') {
    if (!canCastSpellKind(caster, 'elementalist', 'summon_elemental')) return state;
  } else if (spawnType === 'illusory_queen') {
    if (!canCastSpellKind(caster, 'illusionist', 'summon_illusion')) return state;
  } else {
    return state;
  }

  const def = PIECE_DEFS[spawnType];
  const summonSeq = state.nextSummonSeq;
  const summonName =
    spawnType === 'skeleton' && source?.label
      ? `Скелет (${source.label})`
      : def.name;

  const summoned: BattlePiece = {
    uid: `sum-${caster.side}-${summonSeq}`,
    name: summonName,
    side: caster.side,
    type: spawnType,
    originalType: spawnType,
    isLeader: false,
    isSummon: true,
    level: 1,
    wounds: 0,
    r: target.r,
    c: target.c,
    initialRow: target.r,
    hasMoved: false,
    revivesLeft: 0,
    retreatsLeft: 0,
    rangedAttacksLeft: 0,
    specialChargesLeft: 0,
    hitsLeft: def.maxHits,
  };

  const nextPieces = state.pieces.map((p) => {
    if (p.uid !== casterUid) return p;
    if (spawnType === 'stone_pawn' || spawnType === 'iron_pawn') {
      return {
        ...p,
        stoneSummonsLeft:
          spawnType === 'stone_pawn' ? Math.max(0, (p.stoneSummonsLeft ?? 0) - 1) : p.stoneSummonsLeft,
        ironSummonsLeft:
          spawnType === 'iron_pawn' ? Math.max(0, (p.ironSummonsLeft ?? 0) - 1) : p.ironSummonsLeft,
      };
    }
    if (spawnType === 'skeleton') return consumeSpellCharge(p, 'necromancer', 'raise_skeleton');
    if (spawnType === 'elemental_pawn') return consumeSpellCharge(p, 'elementalist', 'summon_elemental');
    if (spawnType === 'illusory_queen') return consumeSpellCharge(p, 'illusionist', 'summon_illusion');
    return { ...p, specialChargesLeft: Math.max(0, p.specialChargesLeft - 1) };
  });
  nextPieces.push(summoned);

  let nextCaptured = state.captured;
  let nextUsedSouls = state.usedFallenSoulIds;
  if (spawnType === 'skeleton' && source) {
    if (source.kind === 'soul') {
      nextUsedSouls = [...state.usedFallenSoulIds, source.id];
    } else if (source.kind === 'corpse') {
      nextCaptured = state.captured.filter((c) => c.uid !== source.id);
    }
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cDef = PIECE_DEFS[caster.type];
    const actor = caster.side === 'player' ? `${cDef.name} ${caster.name}` : cDef.name;
    const coordStr = formatCoord(target.r, target.c);
    const desc =
      spawnType === 'skeleton'
        ? `підіймає ${summonName} на ${coordStr}`
        : `викликає «${def.name}» на ${coordStr}`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} ${desc}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    captured: nextCaptured,
    usedFallenSoulIds: nextUsedSouls,
    nextSummonSeq: summonSeq + 1,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: target, kind: 'summon' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- MAGE: MAGIC STORM (3-cell row at distance 2, d20 DC 10) ----------

export const MAGIC_STORM_DC = 10;

export interface MagicStormOption {
  center: Coord;
  affectedSquares: Coord[];
  enemyCount: number;
}

export function getMagicStormOptions(state: BattleState, mageUid: string): MagicStormOption[] {
  const mage = state.pieces.find((p) => p.uid === mageUid);
  if (!mage || !canCastSpellKind(mage, 'mage', 'magic_storm')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, mage.side, state.barricades, state.webZones)) return [];

  const enemy = oppositeSide(mage.side);
  const options: MagicStormOption[] = [];

  for (const [dr, dc] of ORTHO_DIRS) {
    const cr = mage.r + dr * 2;
    const cc = mage.c + dc * 2;
    if (!inBounds(cr, cc)) continue;

    // Transverse 3 squares perpendicular to cast direction
    const pr = dc !== 0 ? 1 : 0;
    const pc = dr !== 0 ? 1 : 0;
    const affectedSquares: Coord[] = [];
    let enemyCount = 0;

    for (const k of [-1, 0, 1]) {
      const sr = cr + pr * k;
      const sc = cc + pc * k;
      if (!inBounds(sr, sc)) continue;
      affectedSquares.push({ r: sr, c: sc });
      const occ = grid[sr][sc];
      if (occ && occ.side === enemy && !occ.isLeader && (occ.invisibleTurns ?? 0) === 0) enemyCount++;
    }

    if (enemyCount > 0) {
      options.push({ center: { r: cr, c: cc }, affectedSquares, enemyCount });
    }
  }

  return options;
}

export function applyMagicStorm(
  state: BattleState,
  mageUid: string,
  center: Coord,
  recordLog = true
): BattleState {
  const mage = state.pieces.find((p) => p.uid === mageUid);
  if (!mage || !canCastSpellKind(mage, 'mage', 'magic_storm')) return state;

  const opts = getMagicStormOptions(state, mageUid);
  const chosen = opts.find((o) => o.center.r === center.r && o.center.c === center.c);
  if (!chosen) return state;

  const enemy = oppositeSide(mage.side);
  const affectedKeys = new Set(chosen.affectedSquares.map((sq) => `${sq.r},${sq.c}`));
  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);

  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];
  const outcomesText: string[] = [];
  let enemyKills = 0;

  // Track occupied squares during knockback so two retreating pieces don't overlap
  const occupiedKeys = new Set(state.pieces.map((p) => `${p.r},${p.c}`));

  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;

  for (const p of state.pieces) {
    if (p.uid === mage.uid) {
      nextPieces.push(consumeSpellCharge(p, 'mage', 'magic_storm'));
      continue;
    }

    if (p.side === enemy && affectedKeys.has(`${p.r},${p.c}`)) {
      const pName = PIECE_DEFS[p.type].shortName;
      if (p.isLeader || (p.invisibleTurns ?? 0) > 0) {
        outcomesText.push(`${pName} (${p.isLeader ? 'лідер встояв' : 'невидимий'})`);
        nextPieces.push(p);
        continue;
      }

      const bonus =
        getBannerD20Modifier(state, p) +
        (hasHornAuraMode(state.pieces, p, 'defense', state.hills, state.fortifications) ? 2 : 0) +
        (isSquareShieldWallProtected(state.pieces, p.side, p.r, p.c) ? 2 : 0);
      const roll = rollD20() + bonus;
      const wardSuppressed = isInInquisitorAura(state.pieces, p.r, p.c, state.hills, state.fortifications);
      if (roll >= MAGIC_STORM_DC) {
        const backR = p.r - forwardDir(p.side);
        const backC = p.c;
        const backKey = `${backR},${backC}`;
        if (
          !hasActiveBannerKnockbackImmunity(state, p) &&
          !hasHornAuraMode(state.pieces, p, 'defense', state.hills, state.fortifications) &&
          !isSquareShieldWallProtected(state.pieces, p.side, p.r, p.c) &&
          inBounds(backR, backC) &&
          grid[backR][backC] === null &&
          !barricadeMap.has(backKey) &&
          !occupiedKeys.has(backKey)
        ) {
          occupiedKeys.delete(`${p.r},${p.c}`);
          occupiedKeys.add(backKey);
          nextPieces.push({ ...p, r: backR, c: backC, hasMoved: true });
          outcomesText.push(`${pName} (d20:${roll} ≥ ${MAGIC_STORM_DC} → відступ на ${formatCoord(backR, backC)})`);
        } else {
          nextPieces.push(p);
          outcomesText.push(`${pName} (d20:${roll} ≥ ${MAGIC_STORM_DC} → втримався)`);
        }
      } else if ((p.wardsLeft ?? 0) > 0 && !wardSuppressed) {
        const wSq = findWardRetreatSquare(grid, barricadeMap, p);
        if (wSq && !occupiedKeys.has(`${wSq.r},${wSq.c}`)) {
          occupiedKeys.delete(`${p.r},${p.c}`);
          occupiedKeys.add(`${wSq.r},${wSq.c}`);
          nextPieces.push({ ...p, r: wSq.r, c: wSq.c, hasMoved: true, wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1) });
          outcomesText.push(`${pName} (d20:${roll} < ${MAGIC_STORM_DC}, захист відвів на ${formatCoord(wSq.r, wSq.c)})`);
        } else {
          occupiedKeys.delete(`${p.r},${p.c}`);
          if (!p.isSummon) nextCaptured.push({ ...p });
          const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
          nextDroppedBanners = dropRes.banners;
          nextSeq = dropRes.nextSeq;
          if (p.side === 'enemy') enemyKills++;
          outcomesText.push(`${pName} (d20:${roll} < ${MAGIC_STORM_DC} → зникає!)`);
        }
      } else if ((p.hitsLeft ?? 1) > 1) {
        const left = (p.hitsLeft ?? 1) - 1;
        nextPieces.push({ ...p, hitsLeft: left });
        outcomesText.push(`${pName} (d20:${roll} < ${MAGIC_STORM_DC} → тріщина, лишилось ${left} уд.)`);
      } else {
        occupiedKeys.delete(`${p.r},${p.c}`);
        if (!p.isSummon) nextCaptured.push({ ...p });
        const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
        nextDroppedBanners = dropRes.banners;
        nextSeq = dropRes.nextSeq;
        if (p.side === 'enemy') enemyKills++;
        outcomesText.push(`${pName} (d20:${roll} < ${MAGIC_STORM_DC} → зникає!)`);
      }
      continue;
    }

    nextPieces.push(p);
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const mName = PIECE_DEFS[mage.type].name;
    const actor = mage.side === 'player' ? `${mName} ${mage.name}` : mName;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: mage.side,
      text: `${actor} випускає Магічний шторм по ${formatCoord(center.r, center.c)}: ${outcomesText.join('; ')}.`,
      tone: enemyKills > 0 ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    captured: nextCaptured,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: mage.r, c: mage.c }, to: center, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + enemyKills,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- WARLOCK: 3 MAGIC BOLTS (1 target within distance 2, 3×d20 DC 7) ----------

export const WARLOCK_BOLTS_DC = 7;

export function getMagicBoltTargets(state: BattleState, warlockUid: string): Coord[] {
  const warlock = state.pieces.find((p) => p.uid === warlockUid);
  if (!warlock || !canCastSpellKind(warlock, 'warlock', 'magic_bolts')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, warlock.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) return [];

  const maxRange = 2 + getHillRangeBonus(warlock, state.hills);
  const enemy = oppositeSide(warlock.side);
  const targets: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== enemy || p.isLeader || (p.invisibleTurns ?? 0) > 0) continue;
    const dist = Math.max(Math.abs(p.r - warlock.r), Math.abs(p.c - warlock.c));
    if (dist >= 1 && dist <= maxRange) {
      targets.push({ r: p.r, c: p.c });
    }
  }
  return targets;
}

export function applyMagicBolts(
  state: BattleState,
  warlockUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const warlock = state.pieces.find((p) => p.uid === warlockUid);
  const target = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side !== warlock?.side
  );
  if (!warlock || !target || !canCastSpellKind(warlock, 'warlock', 'magic_bolts') || target.isLeader) {
    return state;
  }

  const targetDefBonus =
    getBannerD20Modifier(state, target) +
    (hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ? 2 : 0);
  const shieldRoll =
    target.type === 'shieldbearer' && !target.shieldBroken
      ? rollD20() + targetDefBonus
      : null;
  const shieldBlocked = shieldRoll !== null && shieldRoll >= SHIELD_DEFENSE_DC;
  const sanctuaryRoll = !shieldBlocked && (target.sanctuaryTurns ?? 0) > 0 ? rollD20() : null;
  const sanctuaryBlocked = sanctuaryRoll !== null && sanctuaryRoll < SANCTUARY_DC;
  const mirrorRes =
    !shieldBlocked && !sanctuaryBlocked
      ? tryMirrorImageBlock(target, recordLog)
      : { blocked: false, roll: null };
  const mirrorBlocked = mirrorRes.blocked;
  const mirrorRoll = mirrorRes.roll;
  const rolls =
    shieldBlocked || sanctuaryBlocked || mirrorBlocked
      ? []
      : [rollD20() + targetDefBonus, rollD20() + targetDefBonus, rollD20() + targetDefBonus];
  const failed = !shieldBlocked && !sanctuaryBlocked && !mirrorBlocked && rolls.some((r) => r < WARLOCK_BOLTS_DC);

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  let didWardRetreat = false;
  let wardCoord: Coord | null = null;
  let didArmorHit = false;
  let didKill = false;
  const wardSuppressed = isInInquisitorAura(
    state.pieces,
    target.r,
    target.c,
    state.hills,
    state.fortifications
  );

  if (failed) {
    if ((target.wardsLeft ?? 0) > 0 && !wardSuppressed) {
      wardCoord = findWardRetreatSquare(grid, barricadeMap, target);
      if (wardCoord) didWardRetreat = true;
    }
    if (!didWardRetreat) {
      if ((target.hitsLeft ?? 1) > 1) didArmorHit = true;
      else didKill = true;
    }
  }

  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;
  if (didKill) {
    const dropRes = handleCaptureBannerDrop(target, targetCoord, nextDroppedBanners, nextSeq);
    nextDroppedBanners = dropRes.banners;
    nextSeq = dropRes.nextSeq;
  }

  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];
  for (const p of state.pieces) {
    if (p.uid === warlock.uid) {
      nextPieces.push(consumeSpellCharge(p, 'warlock', 'magic_bolts'));
    } else if (p.uid === target.uid) {
      if (mirrorBlocked) {
        nextPieces.push(consumeMirrorImage(p));
      } else if (didWardRetreat && wardCoord) {
        nextPieces.push({
          ...p,
          r: wardCoord.r,
          c: wardCoord.c,
          hasMoved: true,
          wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1),
        });
      } else if (didArmorHit) {
        nextPieces.push({ ...p, hitsLeft: (p.hitsLeft ?? 1) - 1 });
      } else if (didKill) {
        if (!p.isSummon) nextCaptured.push({ ...p });
      } else {
        nextPieces.push(p);
      }
    } else {
      nextPieces.push(p);
    }
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const wName = PIECE_DEFS[warlock.type].name;
    const actor = warlock.side === 'player' ? `${wName} ${warlock.name}` : wName;
    const tName = PIECE_DEFS[target.type].name;
    const rollStr = rolls.join(', ');
    let msg: string;
    if (shieldBlocked && shieldRoll !== null) {
      msg = `${actor} випускає магічні стріли в ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}), але Щитник кидає d20 [${shieldRoll}] ≥ ${SHIELD_DEFENSE_DC} і відбиває залп щитом!`;
    } else if (sanctuaryBlocked && sanctuaryRoll !== null) {
      msg = `${actor} б’є магічними стрілами в ${tName}, але Святилище (d20 [${sanctuaryRoll}] < ${SANCTUARY_DC}) зриває залп!`;
    } else if (mirrorBlocked && mirrorRoll !== null) {
      msg = `${actor} б’є магічними стрілами в ${tName}, але влучає у дзеркального двійника (d20 [${mirrorRoll}] ≤ ${MIRROR_IMAGE_MAX_ROLL})!`;
    } else if (didWardRetreat && wardCoord) {
      msg = `${actor} б’є 3 магічними стрілами в ${tName}: d20 [${rollStr}] — магічний захист рятує ціль і відводить на ${formatCoord(wardCoord.r, wardCoord.c)}!`;
    } else if (didArmorHit) {
      msg = `${actor} б’є 3 магічними стрілами в ${tName}: d20 [${rollStr}] — статуя витримує удар (лишилось ${(target.hitsLeft ?? 1) - 1})!`;
    } else if (didKill) {
      msg = `${actor} б’є 3 магічними стрілами в ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}): d20 [${rollStr}] проти Скл. ${WARLOCK_BOLTS_DC} — провал, ціль знищена!`;
    } else {
      msg = `${actor} б’є 3 магічними стрілами в ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}): d20 [${rollStr}] ≥ ${WARLOCK_BOLTS_DC} — ціль вистояла!`;
    }
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: warlock.side,
      text: msg,
      tone: didKill ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    captured: nextCaptured,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: {
      from: { r: warlock.r, c: warlock.c },
      to: targetCoord,
      kind: didWardRetreat ? 'retreat' : 'spell',
    },
    inCheck: null,
    log: nextLog,
    nextLogId,
    retreatsTriggered: state.retreatsTriggered + (didWardRetreat && target.side === 'player' ? 1 : 0),
    enemyCapturedCount: state.enemyCapturedCount + (didKill && target.side === 'enemy' ? 1 : 0),
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- TRAPPER: PLACE TRAP ----------

export function getTrapSquares(state: BattleState, trapperUid: string): Coord[] {
  const trapper = state.pieces.find((p) => p.uid === trapperUid);
  if (!trapper || !canCastSpellKind(trapper, 'trapper', 'place_trap')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, trapper.side, state.barricades, state.webZones)) return [];

  const barricadeMap = buildBarricadeMap(state.barricades);
  const trapKeys = new Set((state.traps ?? []).map((t) => `${t.r},${t.c}`));
  const mineKeys = new Set((state.mines ?? []).map((m) => `${m.r},${m.c}`));
  const squares: Coord[] = [];

  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = trapper.r + dr;
      const nc = trapper.c + dc;
      if (!inBounds(nr, nc)) continue;
      const key = `${nr},${nc}`;
      if (grid[nr][nc] !== null || barricadeMap.has(key) || trapKeys.has(key) || mineKeys.has(key)) continue;
      squares.push({ r: nr, c: nc });
    }
  }
  return squares;
}

export function applyPlaceTrap(
  state: BattleState,
  trapperUid: string,
  target: Coord,
  recordLog = true
): BattleState {
  const trapper = state.pieces.find((p) => p.uid === trapperUid);
  if (!trapper || !canCastSpellKind(trapper, 'trapper', 'place_trap')) return state;

  const valid = getTrapSquares(state, trapperUid).some((sq) => sq.r === target.r && sq.c === target.c);
  if (!valid) return state;

  const nextSeq = state.nextSummonSeq;
  const newTrap: BattleTrap = {
    id: `trap-${trapper.side}-${nextSeq}`,
    r: target.r,
    c: target.c,
    side: trapper.side,
  };

  const nextPieces = state.pieces.map((p) =>
    p.uid === trapperUid ? consumeSpellCharge(p, 'trapper', 'place_trap') : p
  );
  const nextTraps = [...(state.traps ?? []), newTrap];

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const tName = PIECE_DEFS[trapper.type].name;
    const actor = trapper.side === 'player' ? `${tName} ${trapper.name}` : `${tName} ворога`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: trapper.side,
      text:
        trapper.side === 'player'
          ? `${actor} встановлює приховану пастку на ${formatCoord(target.r, target.c)}.`
          : `${actor} встановлює приховану пастку десь на полі бою!`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    traps: nextTraps,
    nextSummonSeq: nextSeq + 1,
    enPassant: null,
    lastMove:
      trapper.side === 'player'
        ? { from: { r: trapper.r, c: trapper.c }, to: target, kind: 'trap' }
        : { from: { r: trapper.r, c: trapper.c }, to: { r: trapper.r, c: trapper.c }, kind: 'trap' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- BUILDER: BUILD BARRICADE ----------

export function getBarricadeSquares(state: BattleState, builderUid: string): Coord[] {
  const builder = state.pieces.find((p) => p.uid === builderUid);
  if (!builder || !canCastSpellKind(builder, 'builder', 'build_barricade')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, builder.side, state.barricades, state.webZones)) return [];

  const barricadeMap = buildBarricadeMap(state.barricades);
  const trapKeys = new Set((state.traps ?? []).map((t) => `${t.r},${t.c}`));
  const mineKeys = new Set((state.mines ?? []).map((m) => `${m.r},${m.c}`));
  const squares: Coord[] = [];

  for (const [dr, dc] of ALL_DIRS) {
    const nr = builder.r + dr;
    const nc = builder.c + dc;
    if (!inBounds(nr, nc)) continue;
    const key = `${nr},${nc}`;
    if (grid[nr][nc] !== null || barricadeMap.has(key) || trapKeys.has(key) || mineKeys.has(key)) continue;
    squares.push({ r: nr, c: nc });
  }
  return squares;
}

export function applyBuildBarricade(
  state: BattleState,
  builderUid: string,
  target: Coord,
  recordLog = true
): BattleState {
  const builder = state.pieces.find((p) => p.uid === builderUid);
  if (!builder || !canCastSpellKind(builder, 'builder', 'build_barricade')) return state;

  const valid = getBarricadeSquares(state, builderUid).some((sq) => sq.r === target.r && sq.c === target.c);
  if (!valid) return state;

  const nextSeq = state.nextSummonSeq;
  const newBar: BattleBarricade = {
    id: `bar-${builder.side}-${nextSeq}`,
    r: target.r,
    c: target.c,
    side: builder.side,
  };

  const nextPieces = state.pieces.map((p) =>
    p.uid === builderUid ? consumeSpellCharge(p, 'builder', 'build_barricade') : p
  );
  const nextBarricades = [...(state.barricades ?? []), newBar];

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const bName = PIECE_DEFS[builder.type].name;
    const actor = builder.side === 'player' ? `${bName} ${builder.name}` : `${bName} ворога`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: builder.side,
      text: `${actor} зводить загородження на ${formatCoord(target.r, target.c)}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    barricades: nextBarricades,
    nextSummonSeq: nextSeq + 1,
    enPassant: null,
    lastMove: { from: { r: builder.r, c: builder.c }, to: target, kind: 'barricade' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- ENGINEER: FORTIFICATION, PONTOON BRIDGE & DEMOLISH ----------

export function getEngineerBuildFortCoord(state: BattleState, engineerUid: string): Coord | null {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  if (!eng || !canCastSpellKind(eng, 'engineer', 'engineer_ops')) return null;
  const grid = buildBoardGrid(state.pieces);
  if (
    isKingInCheck(
      grid,
      state.pieces,
      eng.side,
      state.barricades,
      state.webZones,
      state.slowZones,
      state.rivers,
      state.bridges,
      state.fortifications
    )
  ) {
    return null;
  }
  const key = `${eng.r},${eng.c}`;
  const riverSet = buildRiverSet(state.rivers);
  const fortMap = buildFortMap(state.fortifications);
  if (riverSet.has(key) || fortMap.has(key)) return null;
  return { r: eng.r, c: eng.c };
}

export function getEngineerBridgeSquares(state: BattleState, engineerUid: string): Coord[] {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  if (!eng || !canCastSpellKind(eng, 'engineer', 'engineer_ops')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (
    isKingInCheck(
      grid,
      state.pieces,
      eng.side,
      state.barricades,
      state.webZones,
      state.slowZones,
      state.rivers,
      state.bridges,
      state.fortifications
    )
  ) {
    return [];
  }
  const unbridgedRivers = buildUnbridgedRiverSet(state.rivers, state.bridges);
  if (unbridgedRivers.size === 0) return [];
  const barricadeMap = buildBarricadeMap(state.barricades);
  const squares: Coord[] = [];
  for (const [dr, dc] of ALL_DIRS) {
    const nr = eng.r + dr;
    const nc = eng.c + dc;
    if (!inBounds(nr, nc)) continue;
    const key = `${nr},${nc}`;
    if (!unbridgedRivers.has(key) || barricadeMap.has(key)) continue;
    const occ = grid[nr][nc];
    if (occ && occ.side !== eng.side) continue;
    squares.push({ r: nr, c: nc });
  }
  return squares;
}

export function getEngineerDemolishTargets(state: BattleState, engineerUid: string): Coord[] {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  if (!eng || !canCastSpellKind(eng, 'engineer', 'engineer_ops')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (
    isKingInCheck(
      grid,
      state.pieces,
      eng.side,
      state.barricades,
      state.webZones,
      state.slowZones,
      state.rivers,
      state.bridges,
      state.fortifications
    )
  ) {
    return [];
  }
  const barricadeMap = buildBarricadeMap(state.barricades);
  const fortMap = buildFortMap(state.fortifications);
  const trapKeys = new Set(
    (state.traps ?? []).filter((t) => t.side !== eng.side).map((t) => `${t.r},${t.c}`)
  );
  const targets: Coord[] = [];
  for (const [dr, dc] of ALL_DIRS) {
    const nr = eng.r + dr;
    const nc = eng.c + dc;
    if (!inBounds(nr, nc)) continue;
    const key = `${nr},${nc}`;
    const bar = barricadeMap.get(key);
    const fort = fortMap.get(key);
    const hasEnemyTrap = trapKeys.has(key);
    const hasEnemyBar = Boolean(bar && bar.side !== eng.side);
    const hasEnemyFort = Boolean(fort && fort.side !== eng.side);
    if (!hasEnemyTrap && !hasEnemyBar && !hasEnemyFort) continue;
    if (hasEnemyBar || hasEnemyFort) {
      const remBars = (state.barricades ?? []).filter((b) => !(b.r === nr && b.c === nc));
      const remForts = (state.fortifications ?? []).filter((f) => !(f.r === nr && f.c === nc));
      if (
        isKingInCheck(
          grid,
          state.pieces,
          eng.side,
          remBars,
          state.webZones,
          state.slowZones,
          state.rivers,
          state.bridges,
          remForts
        )
      ) {
        continue;
      }
    }
    targets.push({ r: nr, c: nc });
  }
  return targets;
}

export function applyEngineerBuildFort(
  state: BattleState,
  engineerUid: string,
  recordLog = true
): BattleState {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  if (!eng || !getEngineerBuildFortCoord(state, engineerUid)) return state;

  const nextSeq = state.nextSummonSeq;
  const newFort: BattleFortification = {
    id: `fort-${eng.side}-${nextSeq}`,
    r: eng.r,
    c: eng.c,
    side: eng.side,
  };
  const nextPieces = state.pieces.map((p) =>
    p.uid === engineerUid ? consumeSpellCharge(p, 'engineer', 'engineer_ops') : p
  );
  const nextFortifications = [...(state.fortifications ?? []), newFort];

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const eName = PIECE_DEFS[eng.type].name;
    const actor = eng.side === 'player' ? `${eName} ${eng.name}` : `${eName} ворога`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: eng.side,
      text: `${actor} споруджує кам’яний редут на ${formatCoord(eng.r, eng.c)} (поглинає 1 удар).`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    fortifications: nextFortifications,
    nextSummonSeq: nextSeq + 1,
    enPassant: null,
    lastMove: { from: { r: eng.r, c: eng.c }, to: { r: eng.r, c: eng.c }, kind: 'fort' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

export function applyEngineerBuildBridge(
  state: BattleState,
  engineerUid: string,
  target: Coord,
  recordLog = true
): BattleState {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  if (!eng) return state;
  const valid = getEngineerBridgeSquares(state, engineerUid).some(
    (sq) => sq.r === target.r && sq.c === target.c
  );
  if (!valid) return state;

  const nextPieces = state.pieces.map((p) =>
    p.uid === engineerUid ? consumeSpellCharge(p, 'engineer', 'engineer_ops') : p
  );
  const nextBridges = [...(state.bridges ?? []), { r: target.r, c: target.c }];

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const eName = PIECE_DEFS[eng.type].name;
    const actor = eng.side === 'player' ? `${eName} ${eng.name}` : `${eName} ворога`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: eng.side,
      text: `${actor} наводить понтонний міст через річку на ${formatCoord(target.r, target.c)}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    bridges: nextBridges,
    enPassant: null,
    lastMove: { from: { r: eng.r, c: eng.c }, to: target, kind: 'bridge' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

export function applyEngineerDemolish(
  state: BattleState,
  engineerUid: string,
  target: Coord,
  recordLog = true
): BattleState {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  if (!eng) return state;
  const valid = getEngineerDemolishTargets(state, engineerUid).some(
    (sq) => sq.r === target.r && sq.c === target.c
  );
  if (!valid) return state;

  const nextPieces = state.pieces.map((p) =>
    p.uid === engineerUid ? consumeSpellCharge(p, 'engineer', 'engineer_ops') : p
  );
  const nextTraps = (state.traps ?? []).filter(
    (t) => !(t.r === target.r && t.c === target.c && t.side !== eng.side)
  );
  const nextBarricades = (state.barricades ?? []).filter(
    (b) => !(b.r === target.r && b.c === target.c && b.side !== eng.side)
  );
  const nextFortifications = (state.fortifications ?? []).filter(
    (f) => !(f.r === target.r && f.c === target.c && f.side !== eng.side)
  );

  const removedLabels: string[] = [];
  if (nextFortifications.length < (state.fortifications ?? []).length) removedLabels.push('ворожий редут');
  if (nextBarricades.length < (state.barricades ?? []).length) removedLabels.push('барикаду');
  if (nextTraps.length < (state.traps ?? []).length) removedLabels.push('пастку');

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const eName = PIECE_DEFS[eng.type].name;
    const actor = eng.side === 'player' ? `${eName} ${eng.name}` : `${eName} ворога`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: eng.side,
      text: `${actor} розміновує/руйнує ${removedLabels.join(' і ') || 'укріплення'} на ${formatCoord(target.r, target.c)}.`,
      tone: 'capture',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    traps: nextTraps,
    barricades: nextBarricades,
    fortifications: nextFortifications,
    enPassant: null,
    lastMove: { from: { r: eng.r, c: eng.c }, to: target, kind: 'capture' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- ENGINEER: RELOAD BATTERY / RANGED SUPPLY ----------

export function getEngineerReloadTargets(state: BattleState, engineerUid: string): Coord[] {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  if (!eng || !canCastSpellKind(eng, 'engineer', 'engineer_ops')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (
    isKingInCheck(
      grid,
      state.pieces,
      eng.side,
      state.barricades,
      state.webZones,
      state.slowZones,
      state.rivers,
      state.bridges,
      state.fortifications
    )
  ) {
    return [];
  }

  const targets: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== eng.side || p.uid === eng.uid) continue;
    if (Math.max(Math.abs(p.r - eng.r), Math.abs(p.c - eng.c)) !== 1) continue;
    if (p.type === 'mortar') {
      const maxShells = PIECE_DEFS.mortar.maxSpecialCharges ?? 4;
      if (p.mortarMovedLastTurn || p.specialChargesLeft < maxShells) {
        targets.push({ r: p.r, c: p.c });
      }
      continue;
    }
    const maxArrows = PIECE_DEFS[p.type].maxRangedAttacks ?? 0;
    if (maxArrows > 0 && (p.rangedAttacksLeft < maxArrows || (p.reloadingTurns ?? 0) > 0)) {
      targets.push({ r: p.r, c: p.c });
    }
  }
  return targets;
}

export function applyEngineerReload(
  state: BattleState,
  engineerUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const eng = state.pieces.find((p) => p.uid === engineerUid);
  const ally = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side === eng?.side
  );
  if (!eng || !ally) return state;
  const valid = getEngineerReloadTargets(state, engineerUid).some(
    (sq) => sq.r === targetCoord.r && sq.c === targetCoord.c
  );
  if (!valid) return state;

  let reloadDesc = '';
  const nextPieces = state.pieces.map((p) => {
    if (p.uid === eng.uid) return consumeSpellCharge(p, 'engineer', 'engineer_ops');
    if (p.uid === ally.uid) {
      if (p.type === 'mortar') {
        const maxShells = PIECE_DEFS.mortar.maxSpecialCharges ?? 4;
        const nextShells = Math.min(maxShells, p.specialChargesLeft + 1);
        reloadDesc = `закріплює лафет і подає снаряд Мортирі (${nextShells}/${maxShells})`;
        return { ...p, mortarMovedLastTurn: false, specialChargesLeft: nextShells };
      }
      const maxArrows = PIECE_DEFS[p.type].maxRangedAttacks ?? 0;
      const nextArrows = Math.min(maxArrows, p.rangedAttacksLeft + 1);
      const clearedReload = (p.reloadingTurns ?? 0) > 0 ? ' і завершує перезарядку' : '';
      reloadDesc = `поповнює боєкомплект ${PIECE_DEFS[p.type].name} (${nextArrows}/${maxArrows})${clearedReload}`;
      return { ...p, rangedAttacksLeft: nextArrows, reloadingTurns: undefined };
    }
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const eName = PIECE_DEFS[eng.type].name;
    const actor = eng.side === 'player' ? `${eName} ${eng.name}` : `${eName} ворога`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: eng.side,
      text: `${actor} ${reloadDesc} на ${formatCoord(targetCoord.r, targetCoord.c)}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: eng.r, c: eng.c }, to: targetCoord, kind: 'siege' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- MORTAR: HIGH-ARC SHELLING (3..6 / +1 on hill) ----------

export const MORTAR_DC = 8;

export function getMortarShellTargets(state: BattleState, mortarUid: string): Coord[] {
  const mortar = state.pieces.find((p) => p.uid === mortarUid);
  if (
    !mortar ||
    mortar.type !== 'mortar' ||
    (mortar.stunnedTurns ?? 0) > 0 ||
    (mortar.panicTurns ?? 0) > 0 ||
    mortar.specialChargesLeft <= 0 ||
    isSilencedByZone(mortar, state.silenceZones) ||
    !isMortarBraced(state, mortar)
  ) {
    return [];
  }
  const grid = buildBoardGrid(state.pieces);
  if (
    isKingInCheck(
      grid,
      state.pieces,
      mortar.side,
      state.barricades,
      state.webZones,
      state.slowZones,
      state.rivers,
      state.bridges,
      state.fortifications
    )
  ) {
    return [];
  }

  const enemy = oppositeSide(mortar.side);
  const maxRange = 6 + getHillRangeBonus(mortar, state.hills);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const fortMap = buildFortMap(state.fortifications);
  const trapKeys = new Set((state.traps ?? []).filter((t) => t.side === enemy).map((t) => `${t.r},${t.c}`));
  const webMap = buildWebMap(state.webZones);
  const targets: Coord[] = [];

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const dist = Math.max(Math.abs(r - mortar.r), Math.abs(c - mortar.c));
      if (dist < 3 || dist > maxRange) continue;
      const key = `${r},${c}`;
      const occ = grid[r][c];
      const hasDirectEnemy = Boolean(occ && occ.side === enemy && !occ.isLeader && (occ.invisibleTurns ?? 0) === 0);
      const bar = barricadeMap.get(key);
      const fort = fortMap.get(key);
      const web = webMap.get(key);
      const hasEnemyObstacle =
        (bar && bar.side === enemy) ||
        (fort && fort.side === enemy) ||
        trapKeys.has(key) ||
        (web && web.side === enemy);
      const hasOrthoSplashEnemy = ORTHO_DIRS.some(([dr, dc]) => {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) return false;
        const nOcc = grid[nr][nc];
        return Boolean(nOcc && nOcc.side === enemy && !nOcc.isLeader && (nOcc.invisibleTurns ?? 0) === 0);
      });
      if (hasDirectEnemy || hasEnemyObstacle || hasOrthoSplashEnemy) {
        targets.push({ r, c });
      }
    }
  }
  return targets;
}

export function applyMortarShell(
  state: BattleState,
  mortarUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const mortar = state.pieces.find((p) => p.uid === mortarUid);
  if (
    !mortar ||
    mortar.type !== 'mortar' ||
    (mortar.stunnedTurns ?? 0) > 0 ||
    mortar.specialChargesLeft <= 0 ||
    !isMortarBraced(state, mortar)
  ) {
    return state;
  }
  const valid = getMortarShellTargets(state, mortarUid).some(
    (sq) => sq.r === targetCoord.r && sq.c === targetCoord.c
  );
  if (!valid) return state;

  const enemy = oppositeSide(mortar.side);
  const tKey = `${targetCoord.r},${targetCoord.c}`;
  const prevBars = (state.barricades ?? []).length;
  const prevForts = (state.fortifications ?? []).length;
  const prevTraps = (state.traps ?? []).length;
  const prevWebs = (state.webZones ?? []).length;

  const nextBarricades = (state.barricades ?? []).filter((b) => `${b.r},${b.c}` !== tKey);
  const nextFortifications = (state.fortifications ?? []).filter((f) => `${f.r},${f.c}` !== tKey);
  const nextTraps = (state.traps ?? []).filter((t) => `${t.r},${t.c}` !== tKey);
  const nextWebZones = (state.webZones ?? []).filter(
    (w) => !(Math.abs(w.r - targetCoord.r) <= 1 && Math.abs(w.c - targetCoord.c) <= 1 && w.side === enemy)
  );
  const destroyedObstacles =
    (prevBars - nextBarricades.length) +
    (prevForts - nextFortifications.length) +
    (prevTraps - nextTraps.length) +
    (prevWebs - nextWebZones.length);

  const grid = buildBoardGrid(state.pieces);
  const nextBarMap = buildBarricadeMap(nextBarricades);
  const occupiedKeys = new Set(state.pieces.map((p) => `${p.r},${p.c}`));
  const nextCaptured = [...state.captured];
  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;
  const nextPieces: BattlePiece[] = [];
  const outcomesText: string[] = [];
  let enemyKills = 0;

  const mortarBonus =
    getBannerD20Modifier(state, mortar) +
    (hasHornAuraMode(state.pieces, mortar, 'attack', state.hills, state.fortifications) ? 2 : 0);

  const orthoNeighborKeys = new Set(
    ORTHO_DIRS.map(([dr, dc]) => `${targetCoord.r + dr},${targetCoord.c + dc}`)
  );

  for (const p of state.pieces) {
    if (p.uid === mortar.uid) {
      nextPieces.push({ ...p, specialChargesLeft: Math.max(0, p.specialChargesLeft - 1) });
      continue;
    }

    const pKey = `${p.r},${p.c}`;
    const isDirect = pKey === tKey && p.side === enemy && !p.isLeader && (p.invisibleTurns ?? 0) === 0;
    const isSplash =
      !isDirect &&
      orthoNeighborKeys.has(pKey) &&
      p.side === enemy &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0;

    if (!isDirect && !isSplash) {
      nextPieces.push(p);
      continue;
    }

    const pName = PIECE_DEFS[p.type].shortName;
    if (isSplash && isSquareShieldWallProtected(state.pieces, p.side, p.r, p.c)) {
      outcomesText.push(`${pName} (Стіна щитів прикрила від осколків)`);
      nextPieces.push(p);
      continue;
    }

    const roll = rollD20() + (isDirect ? mortarBonus : 0);
    const dc = isDirect ? MORTAR_DC : 14;
    if (roll < dc) {
      outcomesText.push(`${pName} (${isDirect ? 'промах' : 'ухил від осколків'} d20:${roll})`);
      nextPieces.push(p);
      continue;
    }

    const sanctuaryRoll = (p.sanctuaryTurns ?? 0) > 0 ? rollD20() : null;
    if (sanctuaryRoll !== null && sanctuaryRoll < SANCTUARY_DC) {
      outcomesText.push(`${pName} (Святилище d20:${sanctuaryRoll})`);
      nextPieces.push(p);
      continue;
    }

    const mirrorRes = tryMirrorImageBlock(p, recordLog);
    if (mirrorRes.blocked) {
      nextPieces.push(consumeMirrorImage(p));
      outcomesText.push(`${pName} (Дзеркало d20:${mirrorRes.roll})`);
      continue;
    }

    const wardSuppressed = isInInquisitorAura(
      state.pieces,
      p.r,
      p.c,
      state.hills,
      state.fortifications
    );
    if ((p.wardsLeft ?? 0) > 0 && !wardSuppressed) {
      const wSq = findWardRetreatSquare(grid, nextBarMap, p);
      if (wSq && !occupiedKeys.has(`${wSq.r},${wSq.c}`)) {
        occupiedKeys.delete(pKey);
        occupiedKeys.add(`${wSq.r},${wSq.c}`);
        nextPieces.push({
          ...p,
          r: wSq.r,
          c: wSq.c,
          hasMoved: true,
          wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1),
        });
        outcomesText.push(`${pName} (захист відвів на ${formatCoord(wSq.r, wSq.c)})`);
        continue;
      }
    }

    if ((p.hitsLeft ?? 1) > 1) {
      const left = (p.hitsLeft ?? 1) - 1;
      nextPieces.push({ ...p, hitsLeft: left });
      outcomesText.push(`${pName} (броня -1, лишилось ${left})`);
    } else {
      occupiedKeys.delete(pKey);
      if (!p.isSummon) nextCaptured.push({ ...p });
      const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
      nextDroppedBanners = dropRes.banners;
      nextSeq = dropRes.nextSeq;
      enemyKills++;
      outcomesText.push(`${pName} (${isDirect ? 'пряме влучання' : 'осколки'} d20:${roll} → знищено!)`);
    }
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const mName = PIECE_DEFS[mortar.type].name;
    const actor = mortar.side === 'player' ? `${mName} ${mortar.name}` : mName;
    if (destroyedObstacles > 0) outcomesText.push(`знесено укріплень: ${destroyedObstacles}`);
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: mortar.side,
      text: `${actor} б’є навісним залпом по ${formatCoord(targetCoord.r, targetCoord.c)}: ${outcomesText.join('; ') || 'вибух укріплень'}.`,
      tone: enemyKills > 0 ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    captured: nextCaptured,
    barricades: nextBarricades,
    fortifications: nextFortifications,
    traps: nextTraps,
    webZones: tickWebZonesOnTurnEnd(nextWebZones),
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: mortar.r, c: mortar.c }, to: targetCoord, kind: 'siege' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + enemyKills,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    halfMoveClock: enemyKills > 0 || destroyedObstacles > 0 ? 0 : state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- HORNBLOWER: TOGGLE RHYTHM (ATTACK / DEFENSE) ----------

export function canToggleHornRhythm(state: BattleState, hornUid: string): boolean {
  const horn = state.pieces.find((p) => p.uid === hornUid);
  if (!horn || horn.type !== 'hornblower' || (horn.stunnedTurns ?? 0) > 0 || horn.specialChargesLeft <= 0) {
    return false;
  }
  const grid = buildBoardGrid(state.pieces);
  return !isKingInCheck(
    grid,
    state.pieces,
    horn.side,
    state.barricades,
    state.webZones,
    state.slowZones,
    state.rivers,
    state.bridges,
    state.fortifications
  );
}

export function applyToggleHornRhythm(
  state: BattleState,
  hornUid: string,
  recordLog = true
): BattleState {
  const horn = state.pieces.find((p) => p.uid === hornUid);
  if (!horn || !canToggleHornRhythm(state, hornUid)) return state;
  const nextMode: 'attack' | 'defense' = (horn.hornMode ?? 'defense') === 'defense' ? 'attack' : 'defense';

  const nextPieces = state.pieces.map((p) =>
    p.uid === horn.uid
      ? { ...p, hornMode: nextMode, specialChargesLeft: Math.max(0, p.specialChargesLeft - 1) }
      : p
  );

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const hName = PIECE_DEFS[horn.type].name;
    const actor = horn.side === 'player' ? `${hName} ${horn.name}` : `${hName} ворога`;
    const modeLabel =
      nextMode === 'attack'
        ? '«Сурму Наступу» (+2 d20 атаки, +1 крок вперед)'
        : '«Дзвін Стояння» (+2 d20 оборони, імунітет до відкидання)';
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: horn.side,
      text: `${actor} сурмить ${modeLabel} на ${formatCoord(horn.r, horn.c)}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: horn.r, c: horn.c }, to: { r: horn.r, c: horn.c }, kind: 'horn' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- HEAVY CROSSBOWMAN: TOGGLE ENTRENCH (PAVISE DEFENSE + RANGED MODE) ----------

export function canToggleEntrench(state: BattleState, unitUid: string): boolean {
  const unit = state.pieces.find((p) => p.uid === unitUid);
  if (
    !unit ||
    unit.type !== 'heavy_crossbowman' ||
    unit.shieldBroken ||
    (unit.stunnedTurns ?? 0) > 0
  ) {
    return false;
  }
  const grid = buildBoardGrid(state.pieces);
  return !isKingInCheck(
    grid,
    state.pieces,
    unit.side,
    state.barricades,
    state.webZones,
    state.slowZones,
    state.rivers,
    state.bridges,
    state.fortifications
  );
}

export function applyToggleEntrench(
  state: BattleState,
  unitUid: string,
  recordLog = true
): BattleState {
  const unit = state.pieces.find((p) => p.uid === unitUid);
  if (!unit || !canToggleEntrench(state, unitUid)) return state;
  const nextEntrenched = !unit.entrenched;

  const nextPieces = state.pieces.map((p) =>
    p.uid === unit.uid ? { ...p, entrenched: nextEntrenched } : p
  );

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const uName = PIECE_DEFS[unit.type].name;
    const actor = unit.side === 'player' ? `${uName} ${unit.name}` : `${uName} ворога`;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: unit.side,
      text: nextEntrenched
        ? `${actor} окопується з павезою на ${formatCoord(unit.r, unit.c)} (захист від стріл, стрільба на 6 кл., нерухомий).`
        : `${actor} згортає окоп на ${formatCoord(unit.r, unit.c)} і знову може рухатись.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: unit.r, c: unit.c }, to: { r: unit.r, c: unit.c }, kind: 'entrench' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- FIRE THROWER: BURNING PITCH POT ----------

export function getFireThrowTargets(state: BattleState, unitUid: string): Coord[] {
  const unit = state.pieces.find((p) => p.uid === unitUid);
  if (
    !unit ||
    unit.type !== 'fire_thrower' ||
    unit.rangedAttacksLeft <= 0 ||
    (unit.stunnedTurns ?? 0) > 0 ||
    (unit.panicTurns ?? 0) > 0
  ) {
    return [];
  }
  if (isSlowedByZone(unit, state.slowZones)) return [];
  const grid = buildBoardGrid(state.pieces);
  if (
    isKingInCheck(
      grid,
      state.pieces,
      unit.side,
      state.barricades,
      state.webZones,
      state.slowZones,
      state.rivers,
      state.bridges,
      state.fortifications
    )
  ) {
    return [];
  }

  const range = (PIECE_DEFS.fire_thrower.rangedRange ?? 2) + getHillRangeBonus(unit, state.hills);
  const targets: Coord[] = [];
  for (let dr = -range; dr <= range; dr++) {
    for (let dc = -range; dc <= range; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = unit.r + dr;
      const nc = unit.c + dc;
      if (!inBounds(nr, nc)) continue;
      const occ = grid[nr][nc];
      if (occ && (occ.side === unit.side || occ.isLeader)) continue;
      if (isLineBlockedByDarkness({ r: unit.r, c: unit.c }, { r: nr, c: nc }, state.darknessZones)) continue;
      targets.push({ r: nr, c: nc });
    }
  }
  return targets;
}

export function applyFireThrow(
  state: BattleState,
  unitUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const unit = state.pieces.find((p) => p.uid === unitUid);
  if (!unit || unit.type !== 'fire_thrower' || unit.rangedAttacksLeft <= 0 || (unit.stunnedTurns ?? 0) > 0) {
    return state;
  }
  const valid = getFireThrowTargets(state, unitUid).some(
    (sq) => sq.r === targetCoord.r && sq.c === targetCoord.c
  );
  if (!valid) return state;

  const enemy = oppositeSide(unit.side);
  const tKey = `${targetCoord.r},${targetCoord.c}`;
  const prevBars = (state.barricades ?? []).length;
  const prevForts = (state.fortifications ?? []).length;
  const nextBarricades = (state.barricades ?? []).filter(
    (b) => !(`${b.r},${b.c}` === tKey && b.side === enemy)
  );
  const nextFortifications = (state.fortifications ?? []).filter(
    (f) => !(`${f.r},${f.c}` === tKey && f.side === enemy)
  );
  const burnedBar = prevBars > nextBarricades.length;
  const burnedFort = prevForts > nextFortifications.length;

  let nextSeq = state.nextSummonSeq;
  const existingFire = (state.fireZones ?? []).filter(
    (fz) => !(fz.r === targetCoord.r && fz.c === targetCoord.c && fz.side === unit.side)
  );
  const nextFireZones: BattleFireZone[] = [
    ...existingFire,
    {
      id: `fire-${nextSeq++}`,
      r: targetCoord.r,
      c: targetCoord.c,
      side: unit.side,
      turnsLeft: 5,
    },
  ];

  const nextCaptured = [...state.captured];
  let nextDroppedBanners = state.droppedBanners ?? [];
  const nextPieces: BattlePiece[] = [];
  let enemyKills = 0;
  let burnNote = '';

  for (const p of state.pieces) {
    if (p.uid === unit.uid) {
      nextPieces.push({ ...p, rangedAttacksLeft: p.rangedAttacksLeft - 1 });
      continue;
    }
    if (p.r === targetCoord.r && p.c === targetCoord.c && p.side === enemy && !p.isLeader) {
      const pName = p.side === 'player' ? `${PIECE_DEFS[p.type].name} ${p.name}` : PIECE_DEFS[p.type].name;
      const disruptedEntrench = p.type === 'heavy_crossbowman' && Boolean(p.entrenched);
      const disruptedMortar = p.type === 'mortar';
      const baseP: BattlePiece = {
        ...p,
        entrenched: disruptedEntrench ? false : p.entrenched,
        mortarMovedLastTurn: disruptedMortar ? true : p.mortarMovedLastTurn,
      };
      const roll = rollD20();
      if (roll < FIRE_DC) {
        if ((baseP.wardsLeft ?? 0) > 0) {
          const remWards = (baseP.wardsLeft ?? 0) - 1;
          nextPieces.push({ ...baseP, wardsLeft: remWards > 0 ? remWards : undefined });
          burnNote = ` · ${pName}: d20 [${roll}] < ${FIRE_DC} — знято 1 магічний захист`;
        } else if ((baseP.hitsLeft ?? 1) > 1) {
          const remHits = (baseP.hitsLeft ?? 1) - 1;
          nextPieces.push({ ...baseP, hitsLeft: remHits });
          burnNote = ` · ${pName}: d20 [${roll}] < ${FIRE_DC} — 1 опік (лишилось ударів: ${remHits})`;
        } else {
          if (!baseP.isSummon) nextCaptured.push({ ...baseP });
          if (baseP.side === 'enemy') enemyKills++;
          const dropRes = handleCaptureBannerDrop(baseP, targetCoord, nextDroppedBanners, nextSeq);
          nextDroppedBanners = dropRes.banners;
          nextSeq = dropRes.nextSeq;
          burnNote = ` · ${pName}: d20 [${roll}] < ${FIRE_DC} — згоряє у смолі!`;
        }
      } else {
        nextPieces.push(baseP);
        burnNote = ` · ${pName}: d20 [${roll}] ≥ ${FIRE_DC} — уникнув опіку`;
      }
      if (disruptedEntrench) burnNote += ' (окоп збито)';
      if (disruptedMortar) burnNote += ' (лафет розхитано)';
      continue;
    }
    nextPieces.push(p);
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const uName = PIECE_DEFS[unit.type].name;
    const actor = unit.side === 'player' ? `${uName} ${unit.name}` : uName;
    const obstNote = burnedFort
      ? ' (редут спалено)'
      : burnedBar
        ? ' (загородження спалено)'
        : '';
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: unit.side,
      text: `${actor} жбурляє горщик зі смолою на ${formatCoord(targetCoord.r, targetCoord.c)}${obstNote}${burnNote}.`,
      tone: enemyKills > 0 ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    captured: nextCaptured,
    barricades: nextBarricades,
    fortifications: nextFortifications,
    fireZones: nextFireZones,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: unit.r, c: unit.c }, to: targetCoord, kind: 'fire' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + enemyKills,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: enemyKills > 0 ? 0 : state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- WARD MAGE: CAST WARD (+2 wards to allied piece) ----------

export function getWardTargets(state: BattleState, mageUid: string): Coord[] {
  const mage = state.pieces.find((p) => p.uid === mageUid);
  if (!mage || !canCastSpellKind(mage, 'ward_mage', 'cast_ward')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, mage.side, state.barricades, state.webZones)) return [];

  return state.pieces
    .filter((p) => p.side === mage.side && !p.isLeader)
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyCastWard(
  state: BattleState,
  mageUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const mage = state.pieces.find((p) => p.uid === mageUid);
  const ally = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side === mage?.side && !p.isLeader
  );
  if (!mage || !ally || !canCastSpellKind(mage, 'ward_mage', 'cast_ward')) return state;

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === mage.uid && p.uid === ally.uid) {
      const updatedCaster = consumeSpellCharge(p, 'ward_mage', 'cast_ward');
      return { ...updatedCaster, wardsLeft: (updatedCaster.wardsLeft ?? 0) + 2 };
    }
    if (p.uid === mage.uid) {
      return consumeSpellCharge(p, 'ward_mage', 'cast_ward');
    }
    if (p.uid === ally.uid) {
      return { ...p, wardsLeft: (p.wardsLeft ?? 0) + 2 };
    }
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const mName = PIECE_DEFS[mage.type].name;
    const actor = mage.side === 'player' ? `${mName} ${mage.name}` : mName;
    const allyName = ally.side === 'player' ? `${PIECE_DEFS[ally.type].name} ${ally.name}` : PIECE_DEFS[ally.type].name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: mage.side,
      text: `${actor} накладає 2 магічні захисти на ${allyName} (${formatCoord(targetCoord.r, targetCoord.c)}).`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: mage.r, c: mage.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- TELEPATH: MIND CONTROL (1x), STUN 4 TURNS (5x), INVISIBILITY 4 TURNS (2x) ----------

function tickStatusesOnTurnEnd(
  pieces: BattlePiece[],
  endingSide: Side,
  nextSide: Side,
  tickAcidNonLog = false
): BattlePiece[] {
  return pieces.map((p) => {
    let nextStun = p.stunnedTurns;
    let nextInvis = p.invisibleTurns;
    let nextSanctuary = p.sanctuaryTurns;
    let nextMirrorTurns = p.mirrorTurns;
    let nextMirrorImages = p.mirrorImages;
    let nextAcid = p.acidTurns;
    let nextFatigued = p.fatiguedTurns;
    let nextReloading = p.reloadingTurns;
    let nextPanic = p.panicTurns;
    let nextFrailty = p.frailtyTurns;
    let nextSoulLinkTurns = p.soulLinkTurns;
    let nextSoulLinkUid = p.soulLinkUid;

    if (p.side === endingSide && nextStun && nextStun > 0) {
      nextStun = nextStun > 1 ? nextStun - 1 : undefined;
    }
    if (p.side === endingSide && nextFatigued && nextFatigued > 0) {
      nextFatigued = nextFatigued > 1 ? nextFatigued - 1 : undefined;
    }
    if (p.side === endingSide && nextReloading && nextReloading > 0) {
      nextReloading = nextReloading > 1 ? nextReloading - 1 : undefined;
    }
    if (p.side === endingSide && nextPanic && nextPanic > 0) {
      nextPanic = nextPanic > 1 ? nextPanic - 1 : undefined;
    }
    if (p.side === endingSide && nextFrailty && nextFrailty > 0) {
      nextFrailty = nextFrailty > 1 ? nextFrailty - 1 : undefined;
    }
    if (p.side === endingSide && nextSoulLinkTurns && nextSoulLinkTurns > 0) {
      nextSoulLinkTurns = nextSoulLinkTurns > 1 ? nextSoulLinkTurns - 1 : undefined;
      if (!nextSoulLinkTurns) nextSoulLinkUid = undefined;
    }
    if (p.side === nextSide && nextInvis && nextInvis > 0) {
      nextInvis = nextInvis > 1 ? nextInvis - 1 : undefined;
    }
    if (p.side === nextSide && nextSanctuary && nextSanctuary > 0) {
      nextSanctuary = nextSanctuary > 1 ? nextSanctuary - 1 : undefined;
    }
    if (p.side === nextSide && nextMirrorTurns && nextMirrorTurns > 0) {
      nextMirrorTurns = nextMirrorTurns > 1 ? nextMirrorTurns - 1 : undefined;
      if (!nextMirrorTurns) nextMirrorImages = undefined;
    }
    if (tickAcidNonLog && p.side === endingSide && nextAcid && nextAcid > 0) {
      nextAcid = nextAcid > 1 ? nextAcid - 1 : undefined;
    }
    if (
      nextStun === p.stunnedTurns &&
      nextInvis === p.invisibleTurns &&
      nextSanctuary === p.sanctuaryTurns &&
      nextMirrorTurns === p.mirrorTurns &&
      nextMirrorImages === p.mirrorImages &&
      nextAcid === p.acidTurns &&
      nextFatigued === p.fatiguedTurns &&
      nextReloading === p.reloadingTurns &&
      nextPanic === p.panicTurns &&
      nextFrailty === p.frailtyTurns &&
      nextSoulLinkTurns === p.soulLinkTurns &&
      nextSoulLinkUid === p.soulLinkUid
    ) {
      return p;
    }
    return {
      ...p,
      stunnedTurns: nextStun,
      invisibleTurns: nextInvis,
      sanctuaryTurns: nextSanctuary,
      mirrorTurns: nextMirrorTurns,
      mirrorImages: nextMirrorImages,
      acidTurns: nextAcid,
      fatiguedTurns: nextFatigued,
      reloadingTurns: nextReloading,
      panicTurns: nextPanic,
      frailtyTurns: nextFrailty,
      soulLinkTurns: nextSoulLinkTurns,
      soulLinkUid: nextSoulLinkUid,
    };
  });
}

export function getTelepathMindControlTargets(state: BattleState, telepathUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === telepathUid);
  if (
    !caster ||
    (caster.type !== 'telepath' && caster.type !== 'archmage') ||
    (caster.stunnedTurns ?? 0) > 0 ||
    (caster.mindControlChargesLeft ?? 0) <= 0
  ) {
    return [];
  }

  const enemy = oppositeSide(caster.side);
  const targets: Coord[] = [];
  for (const target of state.pieces) {
    if (target.side !== enemy || target.isLeader || (target.invisibleTurns ?? 0) > 0) continue;
    if (hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications)) continue;
    const simulated = state.pieces.map((p) =>
      p.uid === target.uid
        ? { ...p, side: caster.side, stunnedTurns: undefined, invisibleTurns: undefined }
        : p
    );
    const simGrid = buildBoardGrid(simulated);
    if (!isKingInCheck(simGrid, simulated, caster.side, state.barricades, state.webZones)) {
      targets.push({ r: target.r, c: target.c });
    }
  }
  return targets;
}

export function applyTelepathMindControl(
  state: BattleState,
  telepathUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === telepathUid);
  const target = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side !== caster?.side &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0
  );
  if (
    !caster ||
    !target ||
    (caster.type !== 'telepath' && caster.type !== 'archmage') ||
    (caster.stunnedTurns ?? 0) > 0 ||
    (caster.mindControlChargesLeft ?? 0) <= 0
  ) {
    return state;
  }

  const valid = getTelepathMindControlTargets(state, telepathUid).some(
    (sq) => sq.r === targetCoord.r && sq.c === targetCoord.c
  );
  if (!valid) return state;

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) {
      return { ...p, mindControlChargesLeft: Math.max(0, (p.mindControlChargesLeft ?? 0) - 1) };
    }
    if (p.uid === target.uid) {
      return {
        ...p,
        side: caster.side,
        stunnedTurns: undefined,
        invisibleTurns: undefined,
      };
    }
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cDef = PIECE_DEFS[caster.type];
    const tDef = PIECE_DEFS[target.type];
    const actor = caster.side === 'player' ? `${cDef.name} ${caster.name}` : cDef.name;
    const victimName = target.side === 'player' ? `${tDef.name} ${target.name}` : tDef.name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} підкорює розум ${victimName} (${formatCoord(targetCoord.r, targetCoord.c)}) — фігура переходить на бік ${caster.side === 'player' ? 'гравця' : 'ворога'}!`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

export function getTelepathStunTargets(state: BattleState, telepathUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === telepathUid);
  if (
    !caster ||
    (caster.type !== 'telepath' && caster.type !== 'archmage') ||
    (caster.stunnedTurns ?? 0) > 0 ||
    (caster.stunChargesLeft ?? 0) <= 0
  ) {
    return [];
  }
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones)) return [];

  const enemy = oppositeSide(caster.side);
  return state.pieces
    .filter((p) => p.side === enemy && !p.isLeader && (p.invisibleTurns ?? 0) === 0)
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyTelepathStun(
  state: BattleState,
  telepathUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === telepathUid);
  const target = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side !== caster?.side &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0
  );
  if (
    !caster ||
    !target ||
    (caster.type !== 'telepath' && caster.type !== 'archmage') ||
    (caster.stunnedTurns ?? 0) > 0 ||
    (caster.stunChargesLeft ?? 0) <= 0
  ) {
    return state;
  }

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) {
      return { ...p, stunChargesLeft: Math.max(0, (p.stunChargesLeft ?? 0) - 1) };
    }
    if (p.uid === target.uid) {
      return { ...p, stunnedTurns: 4 };
    }
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cDef = PIECE_DEFS[caster.type];
    const tDef = PIECE_DEFS[target.type];
    const actor = caster.side === 'player' ? `${cDef.name} ${caster.name}` : cDef.name;
    const victimName = target.side === 'player' ? `${tDef.name} ${target.name}` : tDef.name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} сковує розум ${victimName} (${formatCoord(targetCoord.r, targetCoord.c)}) — фігура не рухається 4 ходи!`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

export function getTelepathInvisTargets(state: BattleState, telepathUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === telepathUid);
  if (
    !caster ||
    (caster.type !== 'telepath' && caster.type !== 'archmage') ||
    (caster.stunnedTurns ?? 0) > 0 ||
    (caster.invisChargesLeft ?? 0) <= 0
  ) {
    return [];
  }
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones)) return [];

  return state.pieces
    .filter((p) => p.side === caster.side && !p.isLeader)
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyTelepathInvis(
  state: BattleState,
  telepathUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === telepathUid);
  const ally = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side === caster?.side && !p.isLeader
  );
  if (
    !caster ||
    !ally ||
    (caster.type !== 'telepath' && caster.type !== 'archmage') ||
    (caster.stunnedTurns ?? 0) > 0 ||
    (caster.invisChargesLeft ?? 0) <= 0
  ) {
    return state;
  }

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid && p.uid === ally.uid) {
      return {
        ...p,
        invisChargesLeft: Math.max(0, (p.invisChargesLeft ?? 0) - 1),
        invisibleTurns: 4,
      };
    }
    if (p.uid === caster.uid) {
      return { ...p, invisChargesLeft: Math.max(0, (p.invisChargesLeft ?? 0) - 1) };
    }
    if (p.uid === ally.uid) {
      return { ...p, invisibleTurns: 4 };
    }
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cDef = PIECE_DEFS[caster.type];
    const aDef = PIECE_DEFS[ally.type];
    const actor = caster.side === 'player' ? `${cDef.name} ${caster.name}` : cDef.name;
    const allyName = ally.side === 'player' ? `${aDef.name} ${ally.name}` : aDef.name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} огортає ${allyName} (${formatCoord(targetCoord.r, targetCoord.c)}) невидимістю на 4 ходи — фігуру не можна побити!`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- D&D SPELL EXPANSION: SANCTUARY, COMMAND, FIREBALL, THUNDERWAVE, WEB, DISPEL, MISTY STEP, TRANSPOSITION ----------

export const SANCTUARY_DC = 11;
export const COMMAND_DC = 10;
export const FIREBALL_DC = 9;
export const THUNDERWAVE_DC = 11;
export const WEB_DC = 10;

function canCastRiftSpell(p: BattlePiece, kind: 'misty_step' | 'transposition'): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'rift_mage') {
    return kind === 'misty_step'
      ? (p.mistyStepChargesLeft ?? 0) > 0
      : (p.transpositionChargesLeft ?? 0) > 0;
  }
  return canCastSpellKind(p, 'rift_mage', kind);
}

function consumeRiftSpell(p: BattlePiece, kind: 'misty_step' | 'transposition'): BattlePiece {
  if (p.type === 'rift_mage') {
    return kind === 'misty_step'
      ? { ...p, mistyStepChargesLeft: Math.max(0, (p.mistyStepChargesLeft ?? 0) - 1) }
      : { ...p, transpositionChargesLeft: Math.max(0, (p.transpositionChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'rift_mage', kind);
}

// 1. SANCTUARY (Cleric 2x / Archmage 3x)
export function getSanctuaryTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'cleric', 'sanctuary')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones)) return [];
  return state.pieces
    .filter((p) => p.side === caster.side && !p.isLeader)
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applySanctuary(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const ally = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side === caster?.side && !p.isLeader
  );
  if (!caster || !ally || !canCastSpellKind(caster, 'cleric', 'sanctuary')) return state;

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid && p.uid === ally.uid) {
      return { ...consumeSpellCharge(p, 'cleric', 'sanctuary'), sanctuaryTurns: 3 };
    }
    if (p.uid === caster.uid) return consumeSpellCharge(p, 'cleric', 'sanctuary');
    if (p.uid === ally.uid) return { ...p, sanctuaryTurns: 3 };
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const aName = ally.side === 'player' ? `${PIECE_DEFS[ally.type].name} ${ally.name}` : PIECE_DEFS[ally.type].name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} накладає Святилище на ${aName} (${formatCoord(targetCoord.r, targetCoord.c)}) на 3 ходи (ворог кидає d20 ≥ ${SANCTUARY_DC}).`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 2. COMMAND: RETREAT (Paladin 2x / Archmage 3x)
export function getCommandRetreatTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'paladin', 'command_retreat')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones)) return [];

  const enemy = oppositeSide(caster.side);
  const targets: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== enemy || p.isLeader || p.type === 'berserker' || (p.invisibleTurns ?? 0) > 0) continue;
    const dist = Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c));
    if (dist >= 1 && dist <= 4) targets.push({ r: p.r, c: p.c });
  }
  return targets;
}

export function applyCommandRetreat(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const target = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side !== caster?.side &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0
  );
  if (!caster || !target || !canCastSpellKind(caster, 'paladin', 'command_retreat')) return state;
  const dist = Math.max(Math.abs(target.r - caster.r), Math.abs(target.c - caster.c));
  if (dist === 0 || dist > 4) return state;

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const immuneToPush =
    target.type === 'berserker' ||
    hasActiveBannerKnockbackImmunity(state, target) ||
    hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ||
    isSquareShieldWallProtected(state.pieces, target.side, target.r, target.c);
  const roll =
    rollD20() +
    getBannerD20Modifier(state, target) +
    (hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ? 2 : 0);
  let forcedCoord: Coord | null = null;
  let boxedIn = false;

  if (!immuneToPush && roll < COMMAND_DC) {
    const dr = Math.sign(target.r - caster.r);
    const dc = Math.sign(target.c - caster.c);
    const backStep = -forwardDir(target.side);
    const candidates: [number, number][] = [];
    if (dr !== 0 || dc !== 0) candidates.push([dr, dc]);
    if (dr !== 0) candidates.push([dr, 0]);
    if (dc !== 0) candidates.push([0, dc]);
    candidates.push([backStep, 0], [backStep, -1], [backStep, 1]);

    for (const [sr, sc] of candidates) {
      const nr = target.r + sr;
      const nc = target.c + sc;
      if (!inBounds(nr, nc)) continue;
      if (grid[nr][nc] !== null || barricadeMap.has(`${nr},${nc}`)) continue;
      forcedCoord = { r: nr, c: nc };
      break;
    }
    if (!forcedCoord) boxedIn = true;
  }

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) return consumeSpellCharge(p, 'paladin', 'command_retreat');
    if (p.uid === target.uid) {
      if (forcedCoord) return { ...p, r: forcedCoord.r, c: forcedCoord.c, hasMoved: true };
      if (boxedIn) return { ...p, stunnedTurns: Math.max(p.stunnedTurns ?? 0, 2) };
    }
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cDef = PIECE_DEFS[caster.type];
    const tDef = PIECE_DEFS[target.type];
    const actor = caster.side === 'player' ? `${cDef.name} ${caster.name}` : cDef.name;
    const tName = target.side === 'player' ? `${tDef.name} ${target.name}` : tDef.name;
    let outcomeText: string;
    if (immuneToPush) {
      outcomeText = `бойовий стрій / аура не дає відступити — ${tName} тримає позицію!`;
    } else if (roll >= COMMAND_DC) {
      outcomeText = `d20 [${roll}] ≥ ${COMMAND_DC} — ${tName} встояв!`;
    } else if (forcedCoord) {
      outcomeText = `d20 [${roll}] < ${COMMAND_DC} — ${tName} змушений відступити на ${formatCoord(forcedCoord.r, forcedCoord.c)}!`;
    } else {
      outcomeText = `d20 [${roll}] < ${COMMAND_DC} — нікуди відступати, ${tName} затиснутий і втрачає 2 ходи!`;
    }
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} віддає «Наказ: відступ!» по ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}): ${outcomeText}`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: forcedCoord ? 'retreat' : 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    retreatsTriggered: state.retreatsTriggered + (forcedCoord && target.side === 'player' ? 1 : 0),
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 3. FIREBALL (Pyromancer 2x / Archmage 3x) — 3x3 within radius 5, burns barricades/traps/webs & d20 DC 9
export interface FireballOption {
  center: Coord;
  affectedSquares: Coord[];
  enemyCount: number;
  obstacleCount: number;
}

export function getFireballOptions(state: BattleState, casterUid: string): FireballOption[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'pyromancer', 'fireball')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones)) return [];

  const enemy = oppositeSide(caster.side);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const trapKeys = new Set((state.traps ?? []).filter((t) => t.side === caster.side).map((t) => `${t.r},${t.c}`));
  const webMap = buildWebMap(state.webZones);
  const options: FireballOption[] = [];
  const fbRange = 5 + getHillRangeBonus(caster, state.hills);

  for (let cr = Math.max(0, caster.r - fbRange); cr <= Math.min(BOARD_ROWS - 1, caster.r + fbRange); cr++) {
    for (let cc = Math.max(0, caster.c - fbRange); cc <= Math.min(BOARD_COLS - 1, caster.c + fbRange); cc++) {
      if (cr === caster.r && cc === caster.c) continue;
      const affectedSquares: Coord[] = [];
      const keySet = new Set<string>();
      let enemyCount = 0;
      let obstacleCount = 0;

      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const sr = cr + dr;
          const sc = cc + dc;
          if (!inBounds(sr, sc)) continue;
          const key = `${sr},${sc}`;
          affectedSquares.push({ r: sr, c: sc });
          keySet.add(key);
          const occ = grid[sr][sc];
          if (occ && occ.side === enemy && !occ.isLeader && (occ.invisibleTurns ?? 0) === 0) enemyCount++;
          if (barricadeMap.has(key) || trapKeys.has(key) || webMap.has(key)) obstacleCount++;
        }
      }

      if (enemyCount === 0 && obstacleCount === 0) continue;

      if (obstacleCount > 0) {
        const remBars = (state.barricades ?? []).filter((b) => !keySet.has(`${b.r},${b.c}`));
        const remWebs = (state.webZones ?? []).filter((w) => !keySet.has(`${w.r},${w.c}`));
        if (isKingInCheck(grid, state.pieces, caster.side, remBars, remWebs, state.slowZones, state.rivers, state.bridges, state.fortifications)) continue;
      }

      options.push({ center: { r: cr, c: cc }, affectedSquares, enemyCount, obstacleCount });
    }
  }
  return options;
}

export function applyFireball(
  state: BattleState,
  casterUid: string,
  center: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'pyromancer', 'fireball')) return state;
  const dist = Math.max(Math.abs(center.r - caster.r), Math.abs(center.c - caster.c));
  const fbRange = 5 + getHillRangeBonus(caster, state.hills);
  if (dist === 0 || dist > fbRange || !inBounds(center.r, center.c)) return state;

  const affectedKeys = new Set<string>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const sr = center.r + dr;
      const sc = center.c + dc;
      if (inBounds(sr, sc)) affectedKeys.add(`${sr},${sc}`);
    }
  }

  const prevBarCount = (state.barricades ?? []).length;
  const prevTrapCount = (state.traps ?? []).length;
  const prevWebCount = (state.webZones ?? []).length;

  const nextBarricades = (state.barricades ?? []).filter((b) => !affectedKeys.has(`${b.r},${b.c}`));
  const nextTraps = (state.traps ?? []).filter((t) => !affectedKeys.has(`${t.r},${t.c}`));
  const nextWebZones = (state.webZones ?? []).filter((w) => !affectedKeys.has(`${w.r},${w.c}`));

  const burnedCount =
    (prevBarCount - nextBarricades.length) +
    (prevTrapCount - nextTraps.length) +
    (prevWebCount - nextWebZones.length);

  const grid = buildBoardGrid(state.pieces);
  const nextBarMap = buildBarricadeMap(nextBarricades);
  const enemy = oppositeSide(caster.side);
  const occupiedKeys = new Set(state.pieces.map((p) => `${p.r},${p.c}`));
  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];
  const outcomesText: string[] = [];
  let enemyKills = 0;

  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;

  for (const p of state.pieces) {
    if (p.uid === caster.uid) {
      nextPieces.push(consumeSpellCharge(p, 'pyromancer', 'fireball'));
      continue;
    }

    if (p.side === enemy && affectedKeys.has(`${p.r},${p.c}`)) {
      const pName = PIECE_DEFS[p.type].shortName;
      if (p.isLeader || (p.invisibleTurns ?? 0) > 0) {
        outcomesText.push(`${pName} (${p.isLeader ? 'лідер встояв' : 'невидимий'})`);
        nextPieces.push(p);
        continue;
      }

      const bonus =
        getBannerD20Modifier(state, p) +
        (hasHornAuraMode(state.pieces, p, 'defense', state.hills, state.fortifications) ? 2 : 0) +
        (isSquareShieldWallProtected(state.pieces, p.side, p.r, p.c) ? 2 : 0);
      const roll = rollD20() + bonus;
      const wardSuppressed = isInInquisitorAura(state.pieces, p.r, p.c, state.hills, state.fortifications);
      if (roll >= FIREBALL_DC) {
        nextPieces.push(p);
        outcomesText.push(`${pName} (d20:${roll} ≥ ${FIREBALL_DC} → ухилився)`);
      } else if ((p.wardsLeft ?? 0) > 0 && !wardSuppressed) {
        const wSq = findWardRetreatSquare(grid, nextBarMap, p);
        if (wSq && !occupiedKeys.has(`${wSq.r},${wSq.c}`)) {
          occupiedKeys.delete(`${p.r},${p.c}`);
          occupiedKeys.add(`${wSq.r},${wSq.c}`);
          nextPieces.push({ ...p, r: wSq.r, c: wSq.c, hasMoved: true, wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1) });
          outcomesText.push(`${pName} (d20:${roll} → захист відвів на ${formatCoord(wSq.r, wSq.c)})`);
        } else {
          occupiedKeys.delete(`${p.r},${p.c}`);
          if (!p.isSummon) nextCaptured.push({ ...p });
          const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
          nextDroppedBanners = dropRes.banners;
          nextSeq = dropRes.nextSeq;
          if (p.side === 'enemy') enemyKills++;
          outcomesText.push(`${pName} (d20:${roll} < ${FIREBALL_DC} → згорів!)`);
        }
      } else if ((p.hitsLeft ?? 1) > 1) {
        const left = (p.hitsLeft ?? 1) - 1;
        nextPieces.push({ ...p, hitsLeft: left });
        outcomesText.push(`${pName} (d20:${roll} < ${FIREBALL_DC} → броня -1, лишилось ${left})`);
      } else {
        occupiedKeys.delete(`${p.r},${p.c}`);
        if (!p.isSummon) nextCaptured.push({ ...p });
        const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
        nextDroppedBanners = dropRes.banners;
        nextSeq = dropRes.nextSeq;
        if (p.side === 'enemy') enemyKills++;
        outcomesText.push(`${pName} (d20:${roll} < ${FIREBALL_DC} → згорів!)`);
      }
      continue;
    }

    nextPieces.push(p);
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const details = [...outcomesText];
    if (burnedCount > 0) details.push(`випалено перешкод/чар: ${burnedCount}`);
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} жбурляє Вогняну кулю по ${formatCoord(center.r, center.c)}: ${details.join('; ') || 'полум’я розвіялося'}.`,
      tone: enemyKills > 0 ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    captured: nextCaptured,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    barricades: nextBarricades,
    traps: nextTraps,
    webZones: tickWebZonesOnTurnEnd(nextWebZones),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: center, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + enemyKills,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    halfMoveClock: enemyKills > 0 || burnedCount > 0 ? 0 : state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 4. THUNDERWAVE (Storm Mage 2x / Archmage 3x) — 3x3 around caster, d20 DC 11 or knockback 2 squares
export function getThunderwaveTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'storm_mage', 'thunderwave')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones)) return [];

  const enemy = oppositeSide(caster.side);
  const targets: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== enemy || p.isLeader || (p.invisibleTurns ?? 0) > 0) continue;
    const dist = Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c));
    if (dist === 1) targets.push({ r: p.r, c: p.c });
  }
  return targets;
}

export function applyThunderwave(
  state: BattleState,
  casterUid: string,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'storm_mage', 'thunderwave')) return state;
  const targets = getThunderwaveTargets(state, casterUid);
  if (targets.length === 0) return state;

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const enemy = oppositeSide(caster.side);
  const occupiedKeys = new Set(state.pieces.map((p) => `${p.r},${p.c}`));
  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];
  const outcomesText: string[] = [];
  let enemyKills = 0;

  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;

  for (const p of state.pieces) {
    if (p.uid === caster.uid) {
      nextPieces.push(consumeSpellCharge(p, 'storm_mage', 'thunderwave'));
      continue;
    }

    const dist = Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c));
    if (p.side === enemy && dist === 1) {
      const pName = PIECE_DEFS[p.type].shortName;
      if (p.isLeader || (p.invisibleTurns ?? 0) > 0) {
        nextPieces.push(p);
        continue;
      }

      if (
        p.type === 'berserker' ||
        hasActiveBannerKnockbackImmunity(state, p) ||
        hasHornAuraMode(state.pieces, p, 'defense', state.hills, state.fortifications) ||
        isSquareShieldWallProtected(state.pieces, p.side, p.r, p.c)
      ) {
        nextPieces.push(p);
        outcomesText.push(p.type === 'berserker' ? `${pName} (шал)` : `${pName} (непохитний стрій)`);
        continue;
      }

      const bonus =
        getBannerD20Modifier(state, p) +
        (hasHornAuraMode(state.pieces, p, 'defense', state.hills, state.fortifications) ? 2 : 0) +
        (isSquareShieldWallProtected(state.pieces, p.side, p.r, p.c) ? 2 : 0);
      const roll = rollD20() + bonus;
      if (roll >= THUNDERWAVE_DC) {
        nextPieces.push(p);
        outcomesText.push(`${pName} (d20:${roll} ≥ ${THUNDERWAVE_DC} → встояв)`);
        continue;
      }

      const dr = Math.sign(p.r - caster.r);
      const dc = Math.sign(p.c - caster.c);
      const r1 = p.r + dr;
      const c1 = p.c + dc;
      const key1 = `${r1},${c1}`;
      const blockedStep1 = !inBounds(r1, c1) || occupiedKeys.has(key1) || barricadeMap.has(key1);
      const wardSuppressed = isInInquisitorAura(state.pieces, p.r, p.c, state.hills, state.fortifications);

      if (blockedStep1) {
        if ((p.wardsLeft ?? 0) > 0 && !wardSuppressed) {
          const wSq = findWardRetreatSquare(grid, barricadeMap, p);
          if (wSq && !occupiedKeys.has(`${wSq.r},${wSq.c}`)) {
            occupiedKeys.delete(`${p.r},${p.c}`);
            occupiedKeys.add(`${wSq.r},${wSq.c}`);
            nextPieces.push({ ...p, r: wSq.r, c: wSq.c, hasMoved: true, wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1) });
            outcomesText.push(`${pName} (d20:${roll} → удар об перешкоду, захист відвів на ${formatCoord(wSq.r, wSq.c)})`);
          } else {
            occupiedKeys.delete(`${p.r},${p.c}`);
            if (!p.isSummon) nextCaptured.push({ ...p });
            const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
            nextDroppedBanners = dropRes.banners;
            nextSeq = dropRes.nextSeq;
            if (p.side === 'enemy') enemyKills++;
            outcomesText.push(`${pName} (d20:${roll} < ${THUNDERWAVE_DC} → розбився об перешкоду!)`);
          }
        } else if ((p.hitsLeft ?? 1) > 1) {
          const left = (p.hitsLeft ?? 1) - 1;
          nextPieces.push({ ...p, hitsLeft: left });
          outcomesText.push(`${pName} (d20:${roll} < ${THUNDERWAVE_DC} → врізався, лишилось ${left} уд.)`);
        } else {
          occupiedKeys.delete(`${p.r},${p.c}`);
          if (!p.isSummon) nextCaptured.push({ ...p });
          const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
          nextDroppedBanners = dropRes.banners;
          nextSeq = dropRes.nextSeq;
          if (p.side === 'enemy') enemyKills++;
          outcomesText.push(`${pName} (d20:${roll} < ${THUNDERWAVE_DC} → розбився об перешкоду!)`);
        }
        continue;
      }

      const r2 = p.r + dr * 2;
      const c2 = p.c + dc * 2;
      const key2 = `${r2},${c2}`;
      const canStep2 = inBounds(r2, c2) && !occupiedKeys.has(key2) && !barricadeMap.has(key2);
      const destR = canStep2 ? r2 : r1;
      const destC = canStep2 ? c2 : c1;

      occupiedKeys.delete(`${p.r},${p.c}`);
      occupiedKeys.add(`${destR},${destC}`);
      nextPieces.push({ ...p, r: destR, c: destC, hasMoved: true });
      outcomesText.push(`${pName} (d20:${roll} < ${THUNDERWAVE_DC} → відкинуло на ${formatCoord(destR, destC)})`);
      continue;
    }

    nextPieces.push(p);
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} б’є Хвилею грому навколо ${formatCoord(caster.r, caster.c)}: ${outcomesText.join('; ')}.`,
      tone: enemyKills > 0 ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    captured: nextCaptured,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targets[0], kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + enemyKills,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 5. WEB (Druid 2x / Archmage 3x) — 3x3 zone within radius 3, lasts 3 rounds, slows slides & snares on d20 < 10
export function getWebCastTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'druid', 'web_spell')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones)) return [];

  const existingCenters = new Set((state.webZones ?? []).map((w) => `${w.r},${w.c}`));
  const squares: Coord[] = [];
  const webRange = 3 + getHillRangeBonus(caster, state.hills);
  for (let cr = Math.max(0, caster.r - webRange); cr <= Math.min(BOARD_ROWS - 1, caster.r + webRange); cr++) {
    for (let cc = Math.max(0, caster.c - webRange); cc <= Math.min(BOARD_COLS - 1, caster.c + webRange); cc++) {
      if (existingCenters.has(`${cr},${cc}`)) continue;
      squares.push({ r: cr, c: cc });
    }
  }
  return squares;
}

export function applyWebSpell(
  state: BattleState,
  casterUid: string,
  center: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'druid', 'web_spell')) return state;
  const dist = Math.max(Math.abs(center.r - caster.r), Math.abs(center.c - caster.c));
  const webRange = 3 + getHillRangeBonus(caster, state.hills);
  if (dist > webRange || !inBounds(center.r, center.c)) return state;

  const nextSeq = state.nextSummonSeq;
  const newWeb: BattleWebZone = {
    id: `web-${caster.side}-${nextSeq}`,
    r: center.r,
    c: center.c,
    side: caster.side,
    turnsLeft: 7,
  };
  const nextWebZones = [...(state.webZones ?? []), newWeb];

  const enemy = oppositeSide(caster.side);
  const snaredNames: string[] = [];
  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) return consumeSpellCharge(p, 'druid', 'web_spell');
    if (
      p.side === enemy &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0 &&
      Math.abs(p.r - center.r) <= 1 &&
      Math.abs(p.c - center.c) <= 1
    ) {
      const roll = rollD20();
      if (roll < WEB_DC) {
        snaredNames.push(`${PIECE_DEFS[p.type].shortName} (d20:${roll})`);
        return { ...p, stunnedTurns: Math.max(p.stunnedTurns ?? 0, 2) };
      }
    }
    return p;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const snareNote = snaredNames.length > 0 ? ` Заплутані (2 ходи): ${snaredNames.join(', ')}.` : '';
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} сплітає Павутину 3×3 навколо ${formatCoord(center.r, center.c)} на 3 раунди.${snareNote}`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    webZones: tickWebZonesOnTurnEnd(nextWebZones),
    nextSummonSeq: nextSeq + 1,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: center, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 6. DISPEL MAGIC (Spellbreaker 3x / Archmage 3x) — radius 4
export function getDispelTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'spellbreaker', 'dispel_magic')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  const enemy = oppositeSide(caster.side);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const ownTrapKeys = new Set((state.traps ?? []).filter((t) => t.side === caster.side).map((t) => `${t.r},${t.c}`));
  const webMap = buildWebMap(state.webZones);
  const slowMap = buildSlowMap(state.slowZones);
  const targets: Coord[] = [];

  const dispelRange = 4 + getHillRangeBonus(caster, state.hills);

  for (let r = Math.max(0, caster.r - dispelRange); r <= Math.min(BOARD_ROWS - 1, caster.r + dispelRange); r++) {
    for (let c = Math.max(0, caster.c - dispelRange); c <= Math.min(BOARD_COLS - 1, caster.c + dispelRange); c++) {
      const key = `${r},${c}`;
      const occ = grid[r][c];
      const hasPieceEffect =
        Boolean(occ) &&
        ((occ!.side === enemy && Boolean(occ!.isSummon)) ||
          (occ!.wardsLeft ?? 0) > 0 ||
          (occ!.invisibleTurns ?? 0) > 0 ||
          (occ!.stunnedTurns ?? 0) > 0 ||
          (occ!.sanctuaryTurns ?? 0) > 0 ||
          (occ!.mirrorImages ?? 0) > 0 ||
          Boolean(occ!.hastedReady) ||
          (occ!.acidTurns ?? 0) > 0);
      const hasBar = barricadeMap.has(key);
      const hasWeb = webMap.has(key);
      const hasSlow = slowMap.has(key);
      const hasOwnTrap = ownTrapKeys.has(key);

      if (!hasPieceEffect && !hasBar && !hasWeb && !hasSlow && !hasOwnTrap) continue;

      if (hasBar || hasWeb || hasSlow) {
        const remBars = (state.barricades ?? []).filter((b) => !(b.r === r && b.c === c));
        const remWebs = (state.webZones ?? []).filter(
          (w) => Math.abs(w.r - r) > 1 || Math.abs(w.c - c) > 1
        );
        const remSlows = (state.slowZones ?? []).filter(
          (s) => Math.abs(s.r - r) > 1 || Math.abs(s.c - c) > 1
        );
        if (isKingInCheck(grid, state.pieces, caster.side, remBars, remWebs, remSlows, state.rivers, state.bridges, state.fortifications)) continue;
      }

      targets.push({ r, c });
    }
  }
  return targets;
}

export function applyDispelMagic(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'spellbreaker', 'dispel_magic')) return state;
  const dist = Math.max(Math.abs(targetCoord.r - caster.r), Math.abs(targetCoord.c - caster.c));
  const dispelRange = 4 + getHillRangeBonus(caster, state.hills);
  if (dist > dispelRange || !inBounds(targetCoord.r, targetCoord.c)) return state;

  const enemy = oppositeSide(caster.side);
  const nextBarricades = (state.barricades ?? []).filter(
    (b) => !(b.r === targetCoord.r && b.c === targetCoord.c)
  );
  const nextTraps = (state.traps ?? []).filter(
    (t) => !(t.r === targetCoord.r && t.c === targetCoord.c)
  );
  const nextWebZones = (state.webZones ?? []).filter(
    (w) => Math.abs(w.r - targetCoord.r) > 1 || Math.abs(w.c - targetCoord.c) > 1
  );
  const nextSlowZones = (state.slowZones ?? []).filter(
    (s) => Math.abs(s.r - targetCoord.r) > 1 || Math.abs(s.c - targetCoord.c) > 1
  );

  const clearedBar = nextBarricades.length < (state.barricades ?? []).length;
  const clearedTrap = nextTraps.length < (state.traps ?? []).length;
  const clearedWeb = nextWebZones.length < (state.webZones ?? []).length;
  const clearedSlow = nextSlowZones.length < (state.slowZones ?? []).length;

  let destroyedSummonName: string | null = null;
  let strippedTargetName: string | null = null;
  const nextPieces: BattlePiece[] = [];

  for (const p of state.pieces) {
    let cur = p.uid === caster.uid ? consumeSpellCharge(p, 'spellbreaker', 'dispel_magic') : p;
    if (cur.r === targetCoord.r && cur.c === targetCoord.c) {
      if (cur.side === enemy && cur.isSummon) {
        destroyedSummonName = PIECE_DEFS[cur.type].name;
        continue;
      }
      const hadBuffs =
        (cur.wardsLeft ?? 0) > 0 ||
        (cur.invisibleTurns ?? 0) > 0 ||
        (cur.stunnedTurns ?? 0) > 0 ||
        (cur.sanctuaryTurns ?? 0) > 0 ||
        (cur.mirrorImages ?? 0) > 0 ||
        Boolean(cur.hastedReady) ||
        (cur.acidTurns ?? 0) > 0 ||
        (cur.panicTurns ?? 0) > 0 ||
        (cur.frailtyTurns ?? 0) > 0 ||
        (cur.soulLinkTurns ?? 0) > 0;
      if (hadBuffs) {
        strippedTargetName = cur.side === 'player' ? `${PIECE_DEFS[cur.type].name} ${cur.name}` : PIECE_DEFS[cur.type].name;
        cur = {
          ...cur,
          wardsLeft: undefined,
          invisibleTurns: undefined,
          stunnedTurns: undefined,
          sanctuaryTurns: undefined,
          mirrorImages: undefined,
          mirrorTurns: undefined,
          hastedReady: undefined,
          acidTurns: undefined,
          panicTurns: undefined,
          frailtyTurns: undefined,
          soulLinkTurns: undefined,
          soulLinkUid: undefined,
        };
      }
    }
    nextPieces.push(cur);
  }

  const effects: string[] = [];
  if (destroyedSummonName) effects.push(`розвіяно прикликану істоту «${destroyedSummonName}»`);
  if (strippedTargetName) effects.push(`знято чари/ефекти з ${strippedTargetName}`);
  if (clearedBar) effects.push('знесено барикаду');
  if (clearedWeb) effects.push('розвіяно павутину');
  if (clearedSlow) effects.push('розвіяно сповільнення');
  if (clearedTrap) effects.push('знешкоджено пастку');

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} застосовує Розсіювання чар по ${formatCoord(targetCoord.r, targetCoord.c)}: ${effects.join(', ') || 'простір очищено'}.`,
      tone: destroyedSummonName ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    barricades: nextBarricades,
    traps: nextTraps,
    webZones: tickWebZonesOnTurnEnd(nextWebZones),
    slowZones: nextSlowZones,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + (destroyedSummonName ? 1 : 0),
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    halfMoveClock: destroyedSummonName || clearedBar ? 0 : state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 7. MISTY STEP (Rift Mage 3x / Archmage 3x) — self teleport up to radius 4
export function getMistyStepSquares(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastRiftSpell(caster, 'misty_step')) return [];

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const squares: Coord[] = [];

  for (let r = Math.max(0, caster.r - 4); r <= Math.min(BOARD_ROWS - 1, caster.r + 4); r++) {
    for (let c = Math.max(0, caster.c - 4); c <= Math.min(BOARD_COLS - 1, caster.c + 4); c++) {
      if (r === caster.r && c === caster.c) continue;
      if (grid[r][c] !== null || barricadeMap.has(`${r},${c}`)) continue;
      const nextPieces = state.pieces.map((p) => (p.uid === caster.uid ? { ...p, r, c } : p));
      const nextGrid = buildBoardGrid(nextPieces);
      if (!isKingInCheck(nextGrid, nextPieces, caster.side, state.barricades, state.webZones, state.slowZones)) {
        squares.push({ r, c });
      }
    }
  }
  return squares;
}

export function applyMistyStep(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastRiftSpell(caster, 'misty_step')) return state;
  const valid = getMistyStepSquares(state, casterUid).some((sq) => sq.r === targetCoord.r && sq.c === targetCoord.c);
  if (!valid) return state;

  const nextPieces = state.pieces.map((p) => {
    if (p.uid !== caster.uid) return p;
    return {
      ...consumeRiftSpell(p, 'misty_step'),
      r: targetCoord.r,
      c: targetCoord.c,
      hasMoved: true,
    };
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} зникає у Туманному кроці (${formatCoord(caster.r, caster.c)} ✦ ${formatCoord(targetCoord.r, targetCoord.c)}).`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 8. VORTEX TRANSPOSITION (Rift Mage 2x / Archmage 3x) — swap 2 non-leader allies within radius 5
export function getTranspositionSecondTargets(
  state: BattleState,
  casterUid: string,
  firstCoord: Coord
): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastRiftSpell(caster, 'transposition')) return [];
  const first = state.pieces.find(
    (p) => p.r === firstCoord.r && p.c === firstCoord.c && p.side === caster.side && !p.isLeader
  );
  if (!first || Math.max(Math.abs(first.r - caster.r), Math.abs(first.c - caster.c)) > 5) return [];

  const targets: Coord[] = [];
  for (const second of state.pieces) {
    if (second.uid === first.uid || second.side !== caster.side || second.isLeader) continue;
    if (Math.max(Math.abs(second.r - caster.r), Math.abs(second.c - caster.c)) > 5) continue;

    const nextPieces = state.pieces.map((p) => {
      if (p.uid === first.uid) return { ...p, r: second.r, c: second.c };
      if (p.uid === second.uid) return { ...p, r: first.r, c: first.c };
      return p;
    });
    const nextGrid = buildBoardGrid(nextPieces);
    if (!isKingInCheck(nextGrid, nextPieces, caster.side, state.barricades, state.webZones, state.slowZones)) {
      targets.push({ r: second.r, c: second.c });
    }
  }
  return targets;
}

export function getTranspositionFirstTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastRiftSpell(caster, 'transposition')) return [];
  const targets: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== caster.side || p.isLeader) continue;
    if (Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) > 5) continue;
    if (getTranspositionSecondTargets(state, casterUid, { r: p.r, c: p.c }).length > 0) {
      targets.push({ r: p.r, c: p.c });
    }
  }
  return targets;
}

export function applyTransposition(
  state: BattleState,
  casterUid: string,
  firstCoord: Coord,
  secondCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const first = state.pieces.find(
    (p) => p.r === firstCoord.r && p.c === firstCoord.c && p.side === caster?.side && !p.isLeader
  );
  const second = state.pieces.find(
    (p) => p.r === secondCoord.r && p.c === secondCoord.c && p.side === caster?.side && !p.isLeader
  );
  if (!caster || !first || !second || first.uid === second.uid || !canCastRiftSpell(caster, 'transposition')) {
    return state;
  }
  if (!getTranspositionSecondTargets(state, casterUid, firstCoord).some((sq) => sq.r === secondCoord.r && sq.c === secondCoord.c)) {
    return state;
  }

  const nextPieces = state.pieces.map((p) => {
    let cur = p.uid === caster.uid ? consumeRiftSpell(p, 'transposition') : p;
    if (cur.uid === first.uid) cur = { ...cur, r: secondCoord.r, c: secondCoord.c, hasMoved: true };
    else if (cur.uid === second.uid) cur = { ...cur, r: firstCoord.r, c: firstCoord.c, hasMoved: true };
    return cur;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const fName = PIECE_DEFS[first.type].shortName;
    const sName = PIECE_DEFS[second.type].shortName;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} застосовує Вихрову рокіровку: ${fName} (${formatCoord(firstCoord.r, firstCoord.c)}) ⇄ ${sName} (${formatCoord(secondCoord.r, secondCoord.c)}).`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: firstCoord, to: secondCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// ---------- D&D SPELLS PACK II: HASTE, SLOW, CHAIN LIGHTNING, ACID ARROW, WALL OF STONE, VAMPIRIC TOUCH, MIRROR IMAGE, BANISHMENT ----------

export const CHAIN_LIGHTNING_DCS = [10, 12, 14] as const;
export const ACID_ARROW_DC = 11;
export const VAMPIRIC_DC = 10;
export const BANISHMENT_DC = 12;

function canCastHaste(p: BattlePiece): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'chronomancer') return (p.hasteChargesLeft ?? 0) > 0;
  return canCastSpellKind(p, 'chronomancer', 'haste');
}

function consumeHaste(p: BattlePiece): BattlePiece {
  if (p.type === 'chronomancer') {
    return { ...p, hasteChargesLeft: Math.max(0, (p.hasteChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'chronomancer', 'haste');
}

function canCastSlow(p: BattlePiece): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'chronomancer' || p.type === 'telepath') return (p.slowChargesLeft ?? 0) > 0;
  return canCastSpellKind(p, 'chronomancer', 'slow');
}

function consumeSlow(p: BattlePiece): BattlePiece {
  if (p.type === 'chronomancer' || p.type === 'telepath') {
    return { ...p, slowChargesLeft: Math.max(0, (p.slowChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'chronomancer', 'slow');
}

function canCastChainLightning(p: BattlePiece): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'storm_mage') return (p.chainLightningChargesLeft ?? 0) > 0;
  return canCastSpellKind(p, 'storm_mage', 'chain_lightning');
}

function consumeChainLightning(p: BattlePiece): BattlePiece {
  if (p.type === 'storm_mage') {
    return { ...p, chainLightningChargesLeft: Math.max(0, (p.chainLightningChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'storm_mage', 'chain_lightning');
}

function canCastWallOfStone(p: BattlePiece): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'sculptor') return (p.wallChargesLeft ?? 0) > 0;
  return canCastSpellKind(p, 'geomancer', 'wall_of_stone');
}

function consumeWallOfStone(p: BattlePiece): BattlePiece {
  if (p.type === 'sculptor') {
    return { ...p, wallChargesLeft: Math.max(0, (p.wallChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'geomancer', 'wall_of_stone');
}

function canCastVampiricTouch(p: BattlePiece): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'necromancer') return (p.vampiricChargesLeft ?? 0) > 0;
  return canCastSpellKind(p, 'blood_mage', 'vampiric_touch');
}

function consumeVampiricTouch(p: BattlePiece): BattlePiece {
  if (p.type === 'necromancer') {
    return { ...p, vampiricChargesLeft: Math.max(0, (p.vampiricChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'blood_mage', 'vampiric_touch');
}

function canCastMirrorImage(p: BattlePiece): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'illusionist') return (p.mirrorImageChargesLeft ?? 0) > 0;
  return canCastSpellKind(p, 'illusionist', 'mirror_image');
}

function consumeMirrorImageCast(p: BattlePiece): BattlePiece {
  if (p.type === 'illusionist') {
    return { ...p, mirrorImageChargesLeft: Math.max(0, (p.mirrorImageChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'illusionist', 'mirror_image');
}

function canCastBanishment(p: BattlePiece): boolean {
  if ((p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'rift_mage') return (p.banishmentChargesLeft ?? 0) > 0;
  return canCastSpellKind(p, 'inquisitor', 'banishment');
}

function consumeBanishment(p: BattlePiece): BattlePiece {
  if (p.type === 'rift_mage') {
    return { ...p, banishmentChargesLeft: Math.max(0, (p.banishmentChargesLeft ?? 0) - 1) };
  }
  return consumeSpellCharge(p, 'inquisitor', 'banishment');
}

// 9. HASTE (Chronomancer 2x / Archmage 3x / Adventurer)
export function getHasteTargets(state: BattleState, casterUid: string): Coord[] {
  if (state.activeHastedUid) return [];
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastHaste(caster)) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  return state.pieces
    .filter(
      (p) =>
        p.side === caster.side &&
        !p.isLeader &&
        (p.stunnedTurns ?? 0) === 0 &&
        !p.hastedReady &&
        Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) <= 3
    )
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyHaste(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const ally = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side === caster?.side &&
      !p.isLeader &&
      (p.stunnedTurns ?? 0) === 0 &&
      !p.hastedReady
  );
  if (!caster || !ally || !canCastHaste(caster)) return state;
  if (Math.max(Math.abs(ally.r - caster.r), Math.abs(ally.c - caster.c)) > 3) return state;

  const nextPieces = state.pieces.map((p) => {
    let cur = p.uid === caster.uid ? consumeHaste(p) : p;
    if (cur.uid === ally.uid) cur = { ...cur, hastedReady: true };
    return cur;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const aName = ally.side === 'player' ? `${PIECE_DEFS[ally.type].name} ${ally.name}` : PIECE_DEFS[ally.type].name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} накладає Прискорення на ${aName} (${formatCoord(targetCoord.r, targetCoord.c)}) — наступний її хід дасть подвійний ривок!`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 10. SLOW (Chronomancer 2x / Telepath 1x / Archmage 3x / Adventurer)
export function getSlowCastTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSlow(caster)) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  const existingCenters = new Set((state.slowZones ?? []).map((s) => `${s.r},${s.c}`));
  const squares: Coord[] = [];
  const slowRange = 4 + getHillRangeBonus(caster, state.hills);
  for (let cr = Math.max(0, caster.r - slowRange); cr <= Math.min(BOARD_ROWS - 1, caster.r + slowRange); cr++) {
    for (let cc = Math.max(0, caster.c - slowRange); cc <= Math.min(BOARD_COLS - 1, caster.c + slowRange); cc++) {
      if (existingCenters.has(`${cr},${cc}`)) continue;
      squares.push({ r: cr, c: cc });
    }
  }
  return squares;
}

export function applySlowSpell(
  state: BattleState,
  casterUid: string,
  center: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSlow(caster)) return state;
  const dist = Math.max(Math.abs(center.r - caster.r), Math.abs(center.c - caster.c));
  const slowRange = 4 + getHillRangeBonus(caster, state.hills);
  if (dist > slowRange || !inBounds(center.r, center.c)) return state;

  const nextSeq = state.nextSummonSeq;
  const newSlow: BattleSlowZone = {
    id: `slow-${caster.side}-${nextSeq}`,
    r: center.r,
    c: center.c,
    side: caster.side,
    turnsLeft: 7,
  };
  const nextSlowZones = [...(state.slowZones ?? []), newSlow];
  const enemy = oppositeSide(caster.side);

  let affectedCount = 0;
  const nextPieces = state.pieces.map((p) => {
    let cur = p.uid === caster.uid ? consumeSlow(p) : p;
    if (
      cur.side === enemy &&
      Math.abs(cur.r - center.r) <= 1 &&
      Math.abs(cur.c - center.c) <= 1
    ) {
      affectedCount++;
      if (cur.hastedReady) cur = { ...cur, hastedReady: undefined };
    }
    return cur;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const hitNote = affectedCount > 0 ? ` (${affectedCount} вор. під сповільненням!)` : '';
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} накладає Сповільнення 3×3 навколо ${formatCoord(center.r, center.c)} на 3 раунди${hitNote}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    slowZones: nextSlowZones,
    nextSummonSeq: nextSeq + 1,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: center, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 11. CHAIN LIGHTNING (Storm Mage 1x secondary / Archmage 3x / Adventurer)
export function getChainLightningTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastChainLightning(caster)) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  const enemy = oppositeSide(caster.side);
  const chainRange = 4 + getHillRangeBonus(caster, state.hills);
  return state.pieces
    .filter(
      (p) =>
        p.side === enemy &&
        !p.isLeader &&
        (p.invisibleTurns ?? 0) === 0 &&
        Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) <= chainRange
    )
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyChainLightning(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const first = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side !== caster?.side &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0
  );
  if (!caster || !first || !canCastChainLightning(caster)) return state;
  const chainRange = 4 + getHillRangeBonus(caster, state.hills);
  if (Math.max(Math.abs(first.r - caster.r), Math.abs(first.c - caster.c)) > chainRange) return state;

  const enemy = oppositeSide(caster.side);
  const chain: BattlePiece[] = [first];
  const hitUids = new Set([first.uid]);

  for (let hop = 1; hop < 3; hop++) {
    const prev = chain[chain.length - 1];
    let best: BattlePiece | null = null;
    let bestDist = 99;
    for (const p of state.pieces) {
      if (p.side !== enemy || p.isLeader || (p.invisibleTurns ?? 0) > 0 || hitUids.has(p.uid)) continue;
      const d = Math.max(Math.abs(p.r - prev.r), Math.abs(p.c - prev.c));
      if (d <= 2 && d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (!best) break;
    chain.push(best);
    hitUids.add(best.uid);
  }

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const occupiedKeys = new Set(state.pieces.map((p) => `${p.r},${p.c}`));
  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];
  const outcomesText: string[] = [];
  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;
  let enemyKills = 0;

  const dcByUid = new Map<string, number>();
  chain.forEach((p, idx) => dcByUid.set(p.uid, CHAIN_LIGHTNING_DCS[idx] ?? 10));

  for (const p of state.pieces) {
    if (p.uid === caster.uid) {
      nextPieces.push(consumeChainLightning(p));
      continue;
    }
    const dc = dcByUid.get(p.uid);
    if (dc !== undefined) {
      const pName = PIECE_DEFS[p.type].shortName;
      const shieldRoll = p.type === 'shieldbearer' && !p.shieldBroken ? rollD20() : null;
      if (shieldRoll !== null && shieldRoll >= SHIELD_DEFENSE_DC) {
        nextPieces.push(p);
        outcomesText.push(`${pName} (Щит d20:${shieldRoll} ≥ ${SHIELD_DEFENSE_DC})`);
        continue;
      }
      const sanctuaryRoll = (p.sanctuaryTurns ?? 0) > 0 ? rollD20() : null;
      if (sanctuaryRoll !== null && sanctuaryRoll < SANCTUARY_DC) {
        nextPieces.push(p);
        outcomesText.push(`${pName} (Святилище d20:${sanctuaryRoll})`);
        continue;
      }
      const mirrorRes = tryMirrorImageBlock(p, recordLog);
      if (mirrorRes.blocked) {
        nextPieces.push(consumeMirrorImage(p));
        outcomesText.push(`${pName} (Дзеркало d20:${mirrorRes.roll})`);
        continue;
      }
      const defD20Bonus =
        getBannerD20Modifier(state, p) +
        (hasHornAuraMode(state.pieces, p, 'defense', state.hills, state.fortifications) ? 2 : 0) +
        (isSquareShieldWallProtected(state.pieces, p.side, p.r, p.c) ? 2 : 0);
      const roll = Math.max(1, Math.min(20, rollD20() + defD20Bonus));
      const wardSuppressed = isInInquisitorAura(state.pieces, p.r, p.c, state.hills, state.fortifications);
      if (roll >= dc) {
        nextPieces.push(p);
        outcomesText.push(`${pName} (d20:${roll} ≥ ${dc} → ухилився)`);
      } else if ((p.wardsLeft ?? 0) > 0 && !wardSuppressed) {
        const wSq = findWardRetreatSquare(grid, barricadeMap, p);
        if (wSq && !occupiedKeys.has(`${wSq.r},${wSq.c}`)) {
          occupiedKeys.delete(`${p.r},${p.c}`);
          occupiedKeys.add(`${wSq.r},${wSq.c}`);
          nextPieces.push({ ...p, r: wSq.r, c: wSq.c, hasMoved: true, wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1) });
          outcomesText.push(`${pName} (d20:${roll} → захист відвів на ${formatCoord(wSq.r, wSq.c)})`);
        } else {
          occupiedKeys.delete(`${p.r},${p.c}`);
          if (!p.isSummon) nextCaptured.push({ ...p });
          const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
          nextDroppedBanners = dropRes.banners;
          nextSeq = dropRes.nextSeq;
          enemyKills++;
          outcomesText.push(`${pName} (d20:${roll} < ${dc} → знищено!)`);
        }
      } else if ((p.hitsLeft ?? 1) > 1) {
        const left = (p.hitsLeft ?? 1) - 1;
        nextPieces.push({ ...p, hitsLeft: left });
        outcomesText.push(`${pName} (d20:${roll} < ${dc} → броня -1, лишилось ${left})`);
      } else {
        occupiedKeys.delete(`${p.r},${p.c}`);
        if (!p.isSummon) nextCaptured.push({ ...p });
        const dropRes = handleCaptureBannerDrop(p, { r: p.r, c: p.c }, nextDroppedBanners, nextSeq);
        nextDroppedBanners = dropRes.banners;
        nextSeq = dropRes.nextSeq;
        enemyKills++;
        outcomesText.push(`${pName} (d20:${roll} < ${dc} → знищено!)`);
      }
      continue;
    }
    nextPieces.push(p);
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} пускає Ланцюгову блискавку по ${formatCoord(targetCoord.r, targetCoord.c)} (${chain.length} ціл.): ${outcomesText.join('; ')}.`,
      tone: enemyKills > 0 ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const clearedMortars = clearUnmovedMortarBrace(nextPieces, state.turn);
  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearedMortars, state.turn, nextSide),
    captured: nextCaptured,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + enemyKills,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(clearedMortars, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: enemyKills > 0 ? 0 : state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 12. ACID ARROW (Alchemist 2x / Archmage 3x / Adventurer)
export function getAcidArrowTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastSpellKind(caster, 'alchemist', 'acid_arrow')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  const enemy = oppositeSide(caster.side);
  const acidRange = 4 + getHillRangeBonus(caster, state.hills);
  return state.pieces
    .filter(
      (p) =>
        p.side === enemy &&
        !p.isLeader &&
        (p.invisibleTurns ?? 0) === 0 &&
        Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) <= acidRange
    )
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyAcidArrow(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const target = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side !== caster?.side &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0
  );
  if (!caster || !target || !canCastSpellKind(caster, 'alchemist', 'acid_arrow')) return state;
  const acidRange = 4 + getHillRangeBonus(caster, state.hills);
  if (Math.max(Math.abs(target.r - caster.r), Math.abs(target.c - caster.c)) > acidRange) return state;

  const shieldRoll = target.type === 'shieldbearer' && !target.shieldBroken ? rollD20() : null;
  const shieldBlocked = shieldRoll !== null && shieldRoll >= SHIELD_DEFENSE_DC;
  const sanctuaryRoll = !shieldBlocked && (target.sanctuaryTurns ?? 0) > 0 ? rollD20() : null;
  const sanctuaryBlocked = sanctuaryRoll !== null && sanctuaryRoll < SANCTUARY_DC;
  const mirrorRes =
    !shieldBlocked && !sanctuaryBlocked
      ? tryMirrorImageBlock(target, recordLog)
      : { blocked: false, roll: null };
  const mirrorBlocked = mirrorRes.blocked;
  const mirrorRoll = mirrorRes.roll;
  const defD20Bonus =
    getBannerD20Modifier(state, target) +
    (hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ? 2 : 0);
  const roll =
    shieldBlocked || sanctuaryBlocked || mirrorBlocked
      ? null
      : Math.max(1, Math.min(20, rollD20() + defD20Bonus));
  const immediateFail = roll !== null && roll < ACID_ARROW_DC;

  let didStripWard = false;
  let didCrackArmor = false;
  let didKill = false;
  let appliedBurn = false;

  if (!shieldBlocked && !sanctuaryBlocked && !mirrorBlocked) {
    if (immediateFail) {
      if ((target.wardsLeft ?? 0) > 0) {
        didStripWard = true;
        appliedBurn = true;
      } else if ((target.hitsLeft ?? 1) > 1) {
        didCrackArmor = true;
        appliedBurn = true;
      } else {
        didKill = true;
      }
    } else {
      appliedBurn = true;
    }
  }

  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];
  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;
  for (const p of state.pieces) {
    if (p.uid === caster.uid) {
      nextPieces.push(consumeSpellCharge(p, 'alchemist', 'acid_arrow'));
    } else if (p.uid === target.uid) {
      if (mirrorBlocked) {
        nextPieces.push(consumeMirrorImage(p));
      } else if (didKill) {
        if (!p.isSummon) nextCaptured.push({ ...p });
        const dropRes = handleCaptureBannerDrop(p, targetCoord, nextDroppedBanners, nextSeq);
        nextDroppedBanners = dropRes.banners;
        nextSeq = dropRes.nextSeq;
      } else if (didStripWard) {
        nextPieces.push({
          ...p,
          wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1) || undefined,
          acidTurns: 2,
        });
      } else if (didCrackArmor) {
        nextPieces.push({
          ...p,
          hitsLeft: Math.max(1, (p.hitsLeft ?? 1) - 1),
          acidTurns: 2,
        });
      } else if (appliedBurn) {
        nextPieces.push({ ...p, acidTurns: 2 });
      } else {
        nextPieces.push(p);
      }
    } else {
      nextPieces.push(p);
    }
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const tName = PIECE_DEFS[target.type].name;
    let msg: string;
    if (shieldBlocked && shieldRoll !== null) {
      msg = `${actor} випускає Кислотну стрілу в ${tName}, але Щитник (d20:${shieldRoll} ≥ ${SHIELD_DEFENSE_DC}) відбиває її щитом!`;
    } else if (sanctuaryBlocked && sanctuaryRoll !== null) {
      msg = `${actor} цілить Кислотною стрілою в ${tName}, але Святилище (d20:${sanctuaryRoll} < ${SANCTUARY_DC}) зриває постріл!`;
    } else if (mirrorBlocked && mirrorRoll !== null) {
      msg = `${actor} стріляє Кислотною стрілою у ${tName}, але розчиняє лише дзеркального двійника (d20:${mirrorRoll})!`;
    } else if (didKill) {
      msg = `${actor} вражає Кислотною стрілою ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}): d20:${roll} < ${ACID_ARROW_DC} — кислота розчиняє ціль!`;
    } else if (didStripWard) {
      msg = `${actor} вражає Кислотною стрілою ${tName}: d20:${roll} — знято 1 захист, кислота роз’їдає ціль ще 2 ходи!`;
    } else if (didCrackArmor) {
      msg = `${actor} вражає Кислотною стрілою ${tName}: d20:${roll} — броня тріснула (-1 уд.), кислота діє ще 2 ходи!`;
    } else {
      msg = `${actor} обпікає Кислотною стрілою ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}): d20:${roll} ≥ ${ACID_ARROW_DC} — ціль витримала удар, але кислота роз’їдає її в кінці ходу!`;
    }
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: msg,
      tone: didKill ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const clearedMortars = clearUnmovedMortarBrace(nextPieces, state.turn);
  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearedMortars, state.turn, nextSide),
    captured: nextCaptured,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + (didKill && target.side === 'enemy' ? 1 : 0),
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(clearedMortars, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: didKill ? 0 : state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 13. WALL OF STONE (Geomancer 3x / Sculptor 1x / Archmage 3x / Adventurer)
export function getWallLineCoords(center: Coord, orientation: 'h' | 'v'): Coord[] {
  return orientation === 'h'
    ? [
        { r: center.r, c: center.c - 1 },
        { r: center.r, c: center.c },
        { r: center.r, c: center.c + 1 },
      ]
    : [
        { r: center.r - 1, c: center.c },
        { r: center.r, c: center.c },
        { r: center.r + 1, c: center.c },
      ];
}

export function getWallOfStoneTargets(
  state: BattleState,
  casterUid: string,
  orientation: 'h' | 'v' = 'h'
): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastWallOfStone(caster)) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  const barricadeMap = buildBarricadeMap(state.barricades);
  const trapKeys = new Set((state.traps ?? []).map((t) => `${t.r},${t.c}`));
  const mineKeys = new Set((state.mines ?? []).map((m) => `${m.r},${m.c}`));
  const centers: Coord[] = [];

  for (let r = Math.max(0, caster.r - 4); r <= Math.min(BOARD_ROWS - 1, caster.r + 4); r++) {
    for (let c = Math.max(0, caster.c - 4); c <= Math.min(BOARD_COLS - 1, caster.c + 4); c++) {
      const segs = getWallLineCoords({ r, c }, orientation);
      const valid = segs.every((sq) => {
        if (!inBounds(sq.r, sq.c)) return false;
        const key = `${sq.r},${sq.c}`;
        return grid[sq.r][sq.c] === null && !barricadeMap.has(key) && !trapKeys.has(key) && !mineKeys.has(key);
      });
      if (valid) centers.push({ r, c });
    }
  }
  return centers;
}

export function applyWallOfStone(
  state: BattleState,
  casterUid: string,
  center: Coord,
  orientation: 'h' | 'v' = 'h',
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastWallOfStone(caster)) return state;
  const valid = getWallOfStoneTargets(state, casterUid, orientation).some(
    (sq) => sq.r === center.r && sq.c === center.c
  );
  if (!valid) return state;

  let nextSeq = state.nextSummonSeq;
  const segs = getWallLineCoords(center, orientation);
  const newBars: BattleBarricade[] = segs.map((sq) => ({
    id: `bar-${caster.side}-${nextSeq++}`,
    r: sq.r,
    c: sq.c,
    side: caster.side,
  }));

  const nextPieces = state.pieces.map((p) => (p.uid === caster.uid ? consumeWallOfStone(p) : p));
  const nextBarricades = [...(state.barricades ?? []), ...newBars];

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const dirLabel = orientation === 'h' ? 'горизонтальну' : 'вертикальну';
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} підіймає ${dirLabel} Кам’яну стіну з 3 блоків на ${segs.map((s) => formatCoord(s.r, s.c)).join(', ')}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    barricades: nextBarricades,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: center, kind: 'barricade' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 14. VAMPIRIC TOUCH (Blood Mage 3x / Necromancer 1x / Archmage 3x / Adventurer)
export function getVampiricTouchTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastVampiricTouch(caster)) return [];
  const grid = buildBoardGrid(state.pieces);
  const inCheckNow = isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones);
  const enemy = oppositeSide(caster.side);
  const targets: Coord[] = [];

  for (const p of state.pieces) {
    if (p.side !== enemy || p.isLeader || (p.invisibleTurns ?? 0) > 0) continue;
    const dist = Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c));
    if (dist !== 1) continue;
    if (inCheckNow) {
      const simPieces = state.pieces.filter((x) => x.uid !== p.uid);
      const simGrid = buildBoardGrid(simPieces);
      if (isKingInCheck(simGrid, simPieces, caster.side, state.barricades, state.webZones, state.slowZones)) continue;
    }
    targets.push({ r: p.r, c: p.c });
  }
  return targets;
}

export function applyVampiricTouch(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const target = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side !== caster?.side &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0
  );
  if (!caster || !target || !canCastVampiricTouch(caster)) return state;
  if (Math.max(Math.abs(target.r - caster.r), Math.abs(target.c - caster.c)) !== 1) return state;

  const shieldRoll = target.type === 'shieldbearer' && !target.shieldBroken ? rollD20() : null;
  const shieldBlocked = shieldRoll !== null && shieldRoll >= SHIELD_DEFENSE_DC;
  const sanctuaryRoll = !shieldBlocked && (target.sanctuaryTurns ?? 0) > 0 ? rollD20() : null;
  const sanctuaryBlocked = sanctuaryRoll !== null && sanctuaryRoll < SANCTUARY_DC;
  const mirrorRes =
    !shieldBlocked && !sanctuaryBlocked
      ? tryMirrorImageBlock(target, recordLog)
      : { blocked: false, roll: null };
  const mirrorBlocked = mirrorRes.blocked;
  const mirrorRoll = mirrorRes.roll;
  const defD20Bonus =
    getBannerD20Modifier(state, target) +
    (hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ? 2 : 0);
  const roll =
    shieldBlocked || sanctuaryBlocked || mirrorBlocked
      ? null
      : Math.max(1, Math.min(20, rollD20() + defD20Bonus));
  const drained = roll !== null && roll < VAMPIRIC_DC;

  let didKill = false;
  let didCrackArmor = false;
  let didStripWard = false;
  let healNote = '';

  if (drained) {
    if ((target.wardsLeft ?? 0) > 0) didStripWard = true;
    else if ((target.hitsLeft ?? 1) > 1) didCrackArmor = true;
    else didKill = true;
  }

  const nextCaptured = [...state.captured];
  const nextPieces: BattlePiece[] = [];
  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;
  for (const p of state.pieces) {
    if (p.uid === caster.uid) {
      let updated = consumeVampiricTouch(p);
      if (drained) {
        if (updated.wounds > 0) {
          updated = { ...updated, wounds: Math.max(0, updated.wounds - 1) };
          healNote = ' і зцілює 1 свою рану';
        } else {
          updated = { ...updated, wardsLeft: (updated.wardsLeft ?? 0) + 1 };
          healNote = ' і набуває +1 кривавий захист';
        }
      }
      nextPieces.push(updated);
    } else if (p.uid === target.uid) {
      if (mirrorBlocked) {
        nextPieces.push(consumeMirrorImage(p));
      } else if (didKill) {
        if (!p.isSummon) nextCaptured.push({ ...p });
        const dropRes = handleCaptureBannerDrop(p, targetCoord, nextDroppedBanners, nextSeq);
        nextDroppedBanners = dropRes.banners;
        nextSeq = dropRes.nextSeq;
      } else if (didStripWard) {
        nextPieces.push({ ...p, wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1) || undefined });
      } else if (didCrackArmor) {
        nextPieces.push({ ...p, hitsLeft: Math.max(1, (p.hitsLeft ?? 1) - 1) });
      } else {
        nextPieces.push(p);
      }
    } else {
      nextPieces.push(p);
    }
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const tName = PIECE_DEFS[target.type].name;
    let msg: string;
    if (shieldBlocked && shieldRoll !== null) {
      msg = `${actor} застосовує Вампірський дотик на ${tName}, але Щитник (d20:${shieldRoll} ≥ ${SHIELD_DEFENSE_DC}) відбиває руку!`;
    } else if (sanctuaryBlocked && sanctuaryRoll !== null) {
      msg = `${actor} тягнеться Вампірським дотиком до ${tName}, але Святилище (d20:${sanctuaryRoll}) блокує закляття!`;
    } else if (mirrorBlocked && mirrorRoll !== null) {
      msg = `${actor} б’є Вампірським дотиком у ${tName}, але розсіює лише дзеркального двійника (d20:${mirrorRoll})!`;
    } else if (didKill) {
      msg = `${actor} висмоктує життя з ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}, d20:${roll} < ${VAMPIRIC_DC})${healNote}!`;
    } else if (didStripWard || didCrackArmor) {
      msg = `${actor} пронизує Вампірським дотиком ${tName} (d20:${roll} < ${VAMPIRIC_DC}, знято захист/броню)${healNote}!`;
    } else {
      msg = `${actor} атакує Вампірським дотиком ${tName} (d20:${roll} ≥ ${VAMPIRIC_DC}) — жертва вирвалась!`;
    }
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: msg,
      tone: didKill ? 'capture' : 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const clearedMortars = clearUnmovedMortarBrace(nextPieces, state.turn);
  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearedMortars, state.turn, nextSide),
    captured: nextCaptured,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    enemyCapturedCount: state.enemyCapturedCount + (didKill && target.side === 'enemy' ? 1 : 0),
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(clearedMortars, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: didKill ? 0 : state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 15. MIRROR IMAGE (Illusionist 2x / Archmage 3x / Adventurer)
export function getMirrorImageTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastMirrorImage(caster)) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  return state.pieces
    .filter(
      (p) =>
        p.side === caster.side &&
        !p.isLeader &&
        Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) <= 3
    )
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyMirrorImage(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const ally = state.pieces.find(
    (p) => p.r === targetCoord.r && p.c === targetCoord.c && p.side === caster?.side && !p.isLeader
  );
  if (!caster || !ally || !canCastMirrorImage(caster)) return state;
  if (Math.max(Math.abs(ally.r - caster.r), Math.abs(ally.c - caster.c)) > 3) return state;

  const nextPieces = state.pieces.map((p) => {
    let cur = p.uid === caster.uid ? consumeMirrorImageCast(p) : p;
    if (cur.uid === ally.uid) cur = { ...cur, mirrorImages: 3, mirrorTurns: 4 };
    return cur;
  });

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const aName = ally.side === 'player' ? `${PIECE_DEFS[ally.type].name} ${ally.name}` : PIECE_DEFS[ally.type].name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: `${actor} створює 3 дзеркальні двійники біля ${aName} (${formatCoord(targetCoord.r, targetCoord.c)}) на 4 ходи!`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

// 16. BANISHMENT (Inquisitor 3x / Rift Mage 1x / Archmage 3x / Adventurer)
export function getBanishmentTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastBanishment(caster)) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones)) return [];

  const enemy = oppositeSide(caster.side);
  return state.pieces
    .filter(
      (p) =>
        p.side === enemy &&
        !p.isLeader &&
        (p.invisibleTurns ?? 0) === 0 &&
        Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) <= 4
    )
    .map((p) => ({ r: p.r, c: p.c }));
}

export function applyBanishment(
  state: BattleState,
  casterUid: string,
  targetCoord: Coord,
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  const target = state.pieces.find(
    (p) =>
      p.r === targetCoord.r &&
      p.c === targetCoord.c &&
      p.side !== caster?.side &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0
  );
  if (!caster || !target || !canCastBanishment(caster)) return state;
  if (Math.max(Math.abs(target.r - caster.r), Math.abs(target.c - caster.c)) > 4) return state;

  const defD20Bonus =
    getBannerD20Modifier(state, target) +
    (hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ? 2 : 0);
  const roll = Math.max(1, Math.min(20, rollD20() + defD20Bonus));
  const banished = roll < BANISHMENT_DC;
  const nextBanished: BattleBanishedPiece[] = [...(state.banishedPieces ?? [])];
  const nextPieces: BattlePiece[] = [];

  for (const p of state.pieces) {
    if (p.uid === caster.uid) {
      nextPieces.push(consumeBanishment(p));
      continue;
    }
    if (p.uid === target.uid && banished) {
      nextBanished.push({ piece: { ...p, stunnedTurns: undefined, acidTurns: undefined }, turnsLeft: 5 });
      continue;
    }
    nextPieces.push(p);
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const cName = PIECE_DEFS[caster.type].name;
    const actor = caster.side === 'player' ? `${cName} ${caster.name}` : cName;
    const tName = target.side === 'player' ? `${PIECE_DEFS[target.type].name} ${target.name}` : PIECE_DEFS[target.type].name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: caster.side,
      text: banished
        ? `${actor} застосовує Вигнання на ${tName} (${formatCoord(targetCoord.r, targetCoord.c)}, d20:${roll} < ${BANISHMENT_DC}) — ціль зникає у потойбіччі на 2 раунди!`
        : `${actor} намагається вигнати ${tName} (d20:${roll} ≥ ${BANISHMENT_DC}), але ворог встояв!`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const clearedMortars = clearUnmovedMortarBrace(nextPieces, state.turn);
  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearedMortars, state.turn, nextSide),
    banishedPieces: nextBanished,
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: targetCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(clearedMortars, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

function findReturnSquareForBanished(
  origin: Coord,
  occupiedKeys: Set<string>,
  barricadeKeys: Set<string>
): Coord | null {
  if (inBounds(origin.r, origin.c) && !occupiedKeys.has(`${origin.r},${origin.c}`) && !barricadeKeys.has(`${origin.r},${origin.c}`)) {
    return origin;
  }
  for (let dist = 1; dist <= Math.max(BOARD_ROWS, BOARD_COLS); dist++) {
    for (let dr = -dist; dr <= dist; dr++) {
      for (let dc = -dist; dc <= dist; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== dist) continue;
        const nr = origin.r + dr;
        const nc = origin.c + dc;
        if (!inBounds(nr, nc)) continue;
        const key = `${nr},${nc}`;
        if (!occupiedKeys.has(key) && !barricadeKeys.has(key)) {
          return { r: nr, c: nc };
        }
      }
    }
  }
  return null;
}

function completeTurnState(
  draftState: BattleState,
  endingSide: Side,
  recordLog: boolean
): BattleState {
  const nextState: BattleState = {
    ...draftState,
    slowZones: tickSlowZonesOnTurnEnd(draftState.slowZones),
  };

  if (recordLog) {
    const survivingPieces: BattlePiece[] = [];
    const nextCaptured = [...nextState.captured];
    const nextLog = [...nextState.log];
    let nextLogId = nextState.nextLogId;
    let enemyKills = 0;
    const activeFireZones = nextState.fireZones ?? [];

    for (const p of nextState.pieces) {
      let curPiece: BattlePiece | null = p;

      if (curPiece && curPiece.side === endingSide && (curPiece.acidTurns ?? 0) > 0 && !curPiece.isLeader) {
        const roll = rollD20();
        const pLabel =
          curPiece.side === 'player'
            ? `${PIECE_DEFS[curPiece.type].name} ${curPiece.name}`
            : PIECE_DEFS[curPiece.type].name;
        if (roll < ACID_ARROW_DC) {
          if ((curPiece.wardsLeft ?? 0) > 0) {
            const remWards = (curPiece.wardsLeft ?? 0) - 1;
            const remAcid = (curPiece.acidTurns ?? 0) > 1 ? (curPiece.acidTurns ?? 0) - 1 : undefined;
            curPiece = { ...curPiece, wardsLeft: remWards > 0 ? remWards : undefined, acidTurns: remAcid };
            nextLog.unshift({
              id: nextLogId++,
              turn: nextState.turnNumber,
              side: oppositeSide(endingSide),
              text: `Кислота (d20:${roll} < ${ACID_ARROW_DC}) роз’їдає 1 магічний захист на ${pLabel}.`,
              tone: 'special',
            });
          } else if ((curPiece.hitsLeft ?? 1) > 1) {
            const remHits = (curPiece.hitsLeft ?? 1) - 1;
            const remAcid = (curPiece.acidTurns ?? 0) > 1 ? (curPiece.acidTurns ?? 0) - 1 : undefined;
            curPiece = { ...curPiece, hitsLeft: remHits, acidTurns: remAcid };
            nextLog.unshift({
              id: nextLogId++,
              turn: nextState.turnNumber,
              side: oppositeSide(endingSide),
              text: `Кислота (d20:${roll} < ${ACID_ARROW_DC}) тріскає броню ${pLabel} (лишилось ударів: ${remHits}).`,
              tone: 'special',
            });
          } else {
            if (!curPiece.isSummon) nextCaptured.push({ ...curPiece, acidTurns: undefined });
            if (curPiece.side === 'enemy') enemyKills++;
            nextLog.unshift({
              id: nextLogId++,
              turn: nextState.turnNumber,
              side: oppositeSide(endingSide),
              text: `Кислота (d20:${roll} < ${ACID_ARROW_DC}) остаточно розчиняє ${pLabel}!`,
              tone: 'capture',
            });
            curPiece = null;
          }
        } else {
          curPiece = { ...curPiece, acidTurns: undefined };
          nextLog.unshift({
            id: nextLogId++,
            turn: nextState.turnNumber,
            side: curPiece.side,
            text: `Кислота на ${pLabel} нейтралізована (d20:${roll} ≥ ${ACID_ARROW_DC}).`,
            tone: 'neutral',
          });
        }
      }

      if (
        curPiece &&
        curPiece.side === endingSide &&
        !curPiece.isLeader &&
        activeFireZones.some((fz) => fz.side !== endingSide && fz.r === curPiece!.r && fz.c === curPiece!.c)
      ) {
        const roll = rollD20();
        const pLabel =
          curPiece.side === 'player'
            ? `${PIECE_DEFS[curPiece.type].name} ${curPiece.name}`
            : PIECE_DEFS[curPiece.type].name;
        if (roll < FIRE_DC) {
          if ((curPiece.wardsLeft ?? 0) > 0) {
            const remWards = (curPiece.wardsLeft ?? 0) - 1;
            curPiece = { ...curPiece, wardsLeft: remWards > 0 ? remWards : undefined };
            nextLog.unshift({
              id: nextLogId++,
              turn: nextState.turnNumber,
              side: oppositeSide(endingSide),
              text: `Палаюча смола (d20:${roll} < ${FIRE_DC}) спалює 1 магічний захист на ${pLabel}.`,
              tone: 'special',
            });
          } else if ((curPiece.hitsLeft ?? 1) > 1) {
            const remHits = (curPiece.hitsLeft ?? 1) - 1;
            curPiece = { ...curPiece, hitsLeft: remHits };
            nextLog.unshift({
              id: nextLogId++,
              turn: nextState.turnNumber,
              side: oppositeSide(endingSide),
              text: `Палаюча смола (d20:${roll} < ${FIRE_DC}) завдає 1 опік ${pLabel} (лишилось ударів: ${remHits}).`,
              tone: 'special',
            });
          } else {
            if (!curPiece.isSummon) nextCaptured.push({ ...curPiece });
            if (curPiece.side === 'enemy') enemyKills++;
            nextLog.unshift({
              id: nextLogId++,
              turn: nextState.turnNumber,
              side: oppositeSide(endingSide),
              text: `Палаюча смола (d20:${roll} < ${FIRE_DC}) спопеляє ${pLabel}!`,
              tone: 'capture',
            });
            curPiece = null;
          }
        } else {
          nextLog.unshift({
            id: nextLogId++,
            turn: nextState.turnNumber,
            side: curPiece.side,
            text: `${pLabel} витримує вогонь смоли (d20:${roll} ≥ ${FIRE_DC}).`,
            tone: 'neutral',
          });
        }
      }

      if (curPiece) survivingPieces.push(curPiece);
    }
    if (nextLog.length > 80) nextLog.length = 80;
    nextState.pieces = survivingPieces;
    nextState.captured = nextCaptured;
    nextState.log = nextLog;
    nextState.nextLogId = nextLogId;
    nextState.enemyCapturedCount += enemyKills;
  } else {
    nextState.pieces = nextState.pieces.map((p) => {
      if (p.side === endingSide && (p.acidTurns ?? 0) > 0) {
        const rem = (p.acidTurns ?? 0) > 1 ? (p.acidTurns ?? 0) - 1 : undefined;
        return { ...p, acidTurns: rem };
      }
      return p;
    });
  }
  nextState.fireZones = tickFireZonesOnTurnEnd(draftState.fireZones);
  nextState.silenceZones = tickCellZones(draftState.silenceZones);
  nextState.darknessZones = tickCellZones(draftState.darknessZones);
  nextState.iceZones = tickCellZones(draftState.iceZones);

  if (nextState.banishedPieces && nextState.banishedPieces.length > 0) {
    const remainingBanished: BattleBanishedPiece[] = [];
    const occupiedKeys = new Set(nextState.pieces.map((p) => `${p.r},${p.c}`));
    const barricadeKeys = new Set((nextState.barricades ?? []).map((b) => `${b.r},${b.c}`));
    const updatedPieces = [...nextState.pieces];
    const nextLog = recordLog ? [...nextState.log] : nextState.log;
    let nextLogId = nextState.nextLogId;

    for (const entry of nextState.banishedPieces) {
      const nextTurns = entry.turnsLeft - 1;
      if (nextTurns > 0) {
        remainingBanished.push({ piece: entry.piece, turnsLeft: nextTurns });
        continue;
      }
      const sq = findReturnSquareForBanished(
        { r: entry.piece.r, c: entry.piece.c },
        occupiedKeys,
        barricadeKeys
      );
      if (sq) {
        occupiedKeys.add(`${sq.r},${sq.c}`);
        updatedPieces.push({ ...entry.piece, r: sq.r, c: sq.c, hasMoved: true });
        if (recordLog) {
          const pName =
            entry.piece.side === 'player'
              ? `${PIECE_DEFS[entry.piece.type].name} ${entry.piece.name}`
              : PIECE_DEFS[entry.piece.type].name;
          nextLog.unshift({
            id: nextLogId++,
            turn: nextState.turnNumber,
            side: entry.piece.side,
            text: `${pName} повертається з вигнання на ${formatCoord(sq.r, sq.c)}.`,
            tone: 'special',
          });
        }
      } else {
        remainingBanished.push({ piece: entry.piece, turnsLeft: 1 });
      }
    }
    if (recordLog && nextLog.length > 80) nextLog.length = 80;
    nextState.pieces = updatedPieces;
    nextState.banishedPieces = remainingBanished;
    nextState.log = nextLog;
    nextState.nextLogId = nextLogId;
  }

  // Clear mortarMovedLastTurn for unmoved mortars when a non-move action ended the turn
  if (nextState.lastMove && nextState.lastMove.kind !== 'move' && nextState.lastMove.kind !== 'retreat' && nextState.lastMove.kind !== 'capture' && nextState.lastMove.kind !== 'trap') {
    nextState.pieces = clearUnmovedMortarBrace(nextState.pieces, endingSide);
  }

  // Inquisitor Anti-Magic Aura («Зона чистого заліза»): reveals invisibility & dispels mirror images
  const inqRes = applyInquisitorAuraSuppress(
    nextState.pieces,
    nextState.hills,
    nextState.fortifications
  );
  nextState.pieces = inqRes.pieces;
  if (recordLog && inqRes.suppressedLabels.length > 0) {
    const nextLog = [...nextState.log];
    nextLog.unshift({
      id: nextState.nextLogId++,
      turn: nextState.turnNumber,
      side: 'system',
      text: `Аура Інквізитора «Зона чистого заліза» розкриває та розсіює чари: ${inqRes.suppressedLabels.join(', ')}.`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
    nextState.log = nextLog;
  }

  if (recordLog) {
    return finalizeTurnOutcome(nextState);
  }
  const g = buildBoardGrid(nextState.pieces);
  nextState.inCheck = isKingInCheck(
    g,
    nextState.pieces,
    nextState.turn,
    nextState.barricades,
    nextState.webZones,
    nextState.slowZones,
    nextState.rivers,
    nextState.bridges,
    nextState.fortifications
  )
    ? nextState.turn
    : null;
  return nextState;
}

export interface MoveResult {
  state: BattleState;
  didCapture: boolean;
  didRetreat: boolean;
  didPromote: boolean;
  didCastle: boolean;
  didDepart: boolean;
  didReverse: boolean;
  gaveCheck: boolean;
}

function hasAnySpecialBattleAction(state: BattleState, side: Side): boolean {
  if (state.activeHastedUid) return false;
  if (hasAnyLegalRevive(state, side)) return true;
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    if (p.rangedAttacksLeft > 0 && getRangedTargets(state, p.uid).length > 0) return true;
    const kind = PIECE_DEFS[p.type].specialKind;
    if (kind === 'sculpt_pawn' || p.type === 'archmage') {
      if ((p.stoneSummonsLeft ?? 0) > 0 && getSummonSquares(state, p.uid, 'stone_pawn').length > 0) return true;
      if ((p.ironSummonsLeft ?? 0) > 0 && getSummonSquares(state, p.uid, 'iron_pawn').length > 0) return true;
    }
    if (kind === 'telepath_arts' || p.type === 'archmage') {
      if ((p.mindControlChargesLeft ?? 0) > 0 && getTelepathMindControlTargets(state, p.uid).length > 0) return true;
      if ((p.stunChargesLeft ?? 0) > 0 && getTelepathStunTargets(state, p.uid).length > 0) return true;
      if ((p.invisChargesLeft ?? 0) > 0 && getTelepathInvisTargets(state, p.uid).length > 0) return true;
    }
    if (kind === 'rift_arts' || p.type === 'archmage') {
      if (getMistyStepSquares(state, p.uid).length > 0) return true;
      if (getTranspositionFirstTargets(state, p.uid).length > 0) return true;
      if (canCastBanishment(p) && getBanishmentTargets(state, p.uid).length > 0) return true;
    }
    if (canCastHaste(p) && getHasteTargets(state, p.uid).length > 0) return true;
    if (canCastSlow(p) && getSlowCastTargets(state, p.uid).length > 0) return true;
    if (canCastChainLightning(p) && getChainLightningTargets(state, p.uid).length > 0) return true;
    if (canCastWallOfStone(p) && (getWallOfStoneTargets(state, p.uid, 'h').length > 0 || getWallOfStoneTargets(state, p.uid, 'v').length > 0)) return true;
    if (canCastVampiricTouch(p) && getVampiricTouchTargets(state, p.uid).length > 0) return true;
    if (canCastMirrorImage(p) && getMirrorImageTargets(state, p.uid).length > 0) return true;
    if (canCastBanishment(p) && getBanishmentTargets(state, p.uid).length > 0) return true;

    if (p.type === 'mortar' && getMortarShellTargets(state, p.uid).length > 0) return true;
    if (p.type === 'hornblower' && canToggleHornRhythm(state, p.uid)) return true;
    if (p.type === 'heavy_crossbowman' && canToggleEntrench(state, p.uid)) return true;
    if (p.type === 'fire_thrower' && getFireThrowTargets(state, p.uid).length > 0) return true;

    const activeKinds: SpecialAbilityKind[] = [];
    if (kind && p.specialChargesLeft > 0) activeKinds.push(kind);
    if (p.bonusSpell && (p.bonusSpellChargesLeft ?? 0) > 0) activeKinds.push(p.bonusSpell);
    if (p.type === 'archmage') {
      for (const ak of ARCHMAGE_SPELL_KINDS) {
        if ((p.archmageSpellsLeft?.[ak] ?? 0) > 0) activeKinds.push(ak);
      }
    }
    for (const ak of activeKinds) {
      if (ak === 'raise_skeleton' && getSummonSquares(state, p.uid, 'skeleton').length > 0) return true;
      if (ak === 'summon_elemental' && getSummonSquares(state, p.uid, 'elemental_pawn').length > 0) return true;
      if (ak === 'summon_illusion' && getSummonSquares(state, p.uid, 'illusory_queen').length > 0) return true;
      if (ak === 'magic_storm' && getMagicStormOptions(state, p.uid).length > 0) return true;
      if (ak === 'magic_bolts' && getMagicBoltTargets(state, p.uid).length > 0) return true;
      if (ak === 'magic_arrow' && getMagicArrowTargets(state, p.uid).length > 0) return true;
      if (ak === 'place_trap' && getTrapSquares(state, p.uid).length > 0) return true;
      if (ak === 'build_barricade' && getBarricadeSquares(state, p.uid).length > 0) return true;
      if (ak === 'engineer_ops') {
        if (getEngineerBuildFortCoord(state, p.uid)) return true;
        if (getEngineerBridgeSquares(state, p.uid).length > 0) return true;
        if (getEngineerDemolishTargets(state, p.uid).length > 0) return true;
        if (getEngineerReloadTargets(state, p.uid).length > 0) return true;
      }
      if (ak === 'cast_ward' && getWardTargets(state, p.uid).length > 0) return true;
      if (ak === 'sanctuary' && getSanctuaryTargets(state, p.uid).length > 0) return true;
      if (ak === 'command_retreat' && getCommandRetreatTargets(state, p.uid).length > 0) return true;
      if (ak === 'fireball' && getFireballOptions(state, p.uid).length > 0) return true;
      if (ak === 'thunderwave' && getThunderwaveTargets(state, p.uid).length > 0) return true;
      if (ak === 'web_spell' && getWebCastTargets(state, p.uid).length > 0) return true;
      if (ak === 'dispel_magic' && getDispelTargets(state, p.uid).length > 0) return true;
      if (ak === 'misty_step' && getMistyStepSquares(state, p.uid).length > 0) return true;
      if (ak === 'transposition' && getTranspositionFirstTargets(state, p.uid).length > 0) return true;
      if (ak === 'acid_arrow' && getAcidArrowTargets(state, p.uid).length > 0) return true;
    }
    for (const nk of NEW_PACK_SPELL_KINDS) {
      if (!canCastNewPackSpell(state, p, nk)) continue;
      if (nk === 'fear_aura' && getFearAuraTargets(state, p.uid).length > 0) return true;
      if (nk === 'silence_zone' && getSilenceZoneTargets(state, p.uid).length > 0) return true;
      if (nk === 'darkness_zone' && getDarknessZoneTargets(state, p.uid).length > 0) return true;
      if (
        nk === 'ice_sheet' &&
        (getIceSheetTargets(state, p.uid, 'h').length > 0 || getIceSheetTargets(state, p.uid, 'v').length > 0)
      ) {
        return true;
      }
      if (nk === 'soul_link' && getSoulLinkTargets(state, p.uid).length > 0) return true;
      if (
        nk === 'earthquake' &&
        (getEarthquakeTargets(state, p.uid, 'h').length > 0 || getEarthquakeTargets(state, p.uid, 'v').length > 0)
      ) {
        return true;
      }
      if (nk === 'frailty_curse' && getFrailtyCurseTargets(state, p.uid).length > 0) return true;
      if (nk === 'holy_purge' && getHolyPurgeTargets(state, p.uid).length > 0) return true;
    }
  }
  return false;
}

function finalizeTurnOutcome(next: BattleState): BattleState {
  const grid = buildBoardGrid(next.pieces);
  const check = isKingInCheck(
    grid,
    next.pieces,
    next.turn,
    next.barricades,
    next.webZones,
    next.slowZones,
    next.rivers,
    next.bridges,
    next.fortifications
  );
  next.inCheck = check ? next.turn : null;

  const legalMoves = generateAllLegalMoves(next, next.turn, false);
  const canAct = legalMoves.length > 0 || hasAnySpecialBattleAction(next, next.turn);

  if (!canAct) {
    if (check) {
      next.outcome = next.turn === 'enemy' ? 'victory' : 'defeat_checkmate';
      next.log.unshift({
        id: next.nextLogId++,
        turn: next.turnNumber,
        side: 'system',
        text:
          next.outcome === 'victory'
            ? 'Мат ворожому командиру! Перемога!'
            : 'Мат вашому Королю. Загін зазнав поразки.',
        tone: 'check',
      });
    } else {
      next.outcome = 'stalemate';
      next.log.unshift({
        id: next.nextLogId++,
        turn: next.turnNumber,
        side: 'system',
        text: 'Пат — жодна фігура не може зробити хід. Бій завершено внічию.',
        tone: 'neutral',
      });
    }
  } else if (next.halfMoveClock >= 160) {
    next.outcome = 'stalemate';
    next.log.unshift({
      id: next.nextLogId++,
      turn: next.turnNumber,
      side: 'system',
      text: 'Довга облога без втрат (80 ходів). Бій завершено внічию.',
      tone: 'neutral',
    });
  } else if (check) {
    next.log.unshift({
      id: next.nextLogId++,
      turn: next.turnNumber,
      side: oppositeSide(next.turn),
      text: next.turn === 'enemy' ? 'Шах ворожому Королю!' : 'Шах вашому Королю!',
      tone: 'check',
    });
  }

  return next;
}

export function applyMove(state: BattleState, move: ChessMove, recordLog = true): MoveResult {
  const mover = state.pieces.find((p) => p.uid === move.pieceUid);
  if (!mover) {
    return {
      state,
      didCapture: false,
      didRetreat: false,
      didPromote: false,
      didCastle: false,
      didDepart: false,
      didReverse: false,
      gaveCheck: false,
    };
  }

  const grid = buildBoardGrid(state.pieces);
  const barricadeMap = buildBarricadeMap(state.barricades);
  const target = move.capturedUid
    ? state.pieces.find((p) => p.uid === move.capturedUid)
    : undefined;

  let didRetreat = false;
  let usedWardRetreat = false;
  let retreatCoord: Coord | null = null;
  let didSanctuaryBlock = false;
  let sanctuaryRoll: number | null = null;
  let didMirrorBlock = false;
  let mirrorRoll: number | null = null;
  let didDamageArmor = false;
  let didCapture = false;
  let didMoverCaptureTarget = false;
  let didPromote = false;
  const didCastle = Boolean(move.castleSide);
  const didDestroyBarricade = Boolean(move.destroyBarricadeId);

  const isRamCharge =
    mover.type === 'battering_ram' &&
    Math.max(Math.abs(move.to.r - move.from.r), Math.abs(move.to.c - move.from.c)) >= 2;
  const canCrushFort =
    mover.type === 'siege_golem' ||
    mover.type === 'battering_ram' ||
    mover.type === 'doppelsoeldner';

  const fortAtDest = (state.fortifications ?? []).find(
    (f) => f.r === move.to.r && f.c === move.to.c && f.side !== mover.side
  );
  const nextFortifications = fortAtDest
    ? (state.fortifications ?? []).filter((f) => f.id !== fortAtDest.id)
    : state.fortifications ?? [];
  const didFortBlock = Boolean(target && fortAtDest && !canCrushFort);
  const didCrushFort = Boolean(fortAtDest && (!target || canCrushFort));

  let ramDamageHits = 1;
  let ramShoveDest: Coord | null = null;
  let ramShoveResult: 'none' | 'pushed' | 'crushed' | 'drowned' | 'blocked_immune' = 'none';
  let didPikeBlock = false;
  let pikeRoll: number | null = null;
  let pikeDC = 12;

  if (target && !didFortBlock) {
    if (target.type === 'pikeman' && PIKE_WALL_CAVALRY_TYPES.has(mover.type)) {
      pikeDC = getPikemanDefenseDC(state.pieces, target);
      if (recordLog) {
        const atkBonus =
          getBannerD20Modifier(state, mover) +
          (hasHornAuraMode(state.pieces, mover, 'attack', state.hills, state.fortifications) ? 2 : 0);
        pikeRoll = rollD20() + atkBonus;
        if (pikeRoll < pikeDC) {
          didPikeBlock = true;
        }
      }
    }
    if (!didPikeBlock && recordLog && (target.sanctuaryTurns ?? 0) > 0) {
      sanctuaryRoll = rollD20();
      if (sanctuaryRoll < SANCTUARY_DC) {
        didSanctuaryBlock = true;
      }
    }
    if (!didPikeBlock && !didSanctuaryBlock) {
      const mirrorRes = tryMirrorImageBlock(target, recordLog);
      if (mirrorRes.blocked) {
        didMirrorBlock = true;
        mirrorRoll = mirrorRes.roll;
      }
    }
    if (!didPikeBlock && !didSanctuaryBlock && !didMirrorBlock) {
      const targetWardSuppressed = isInInquisitorAura(
        state.pieces,
        target.r,
        target.c,
        state.hills,
        state.fortifications
      );
      const ignoreShieldRetreat =
        mover.type === 'executioner' ||
        mover.type === 'doppelsoeldner' ||
        (mover.type === 'berserker' && (mover.hitsLeft ?? 1) === 1) ||
        (target.frailtyTurns ?? 0) > 0 ||
        isRamCharge;
      if (!ignoreShieldRetreat) {
        if ((target.wardsLeft ?? 0) > 0 && !targetWardSuppressed) {
          retreatCoord = findWardRetreatSquare(grid, barricadeMap, target, move.from, move.to);
          if (retreatCoord) {
            didRetreat = true;
            usedWardRetreat = true;
          }
        } else if (target.retreatsLeft > 0) {
          retreatCoord = findShieldRetreatSquare(grid, barricadeMap, target, move.from, move.to);
          if (retreatCoord) didRetreat = true;
        }
      }
      if (!didRetreat) {
        const dmg =
          (isRamCharge && target.type !== 'pikeman' ? 2 : 1) +
          ((target.frailtyTurns ?? 0) > 0 ? 1 : 0);
        ramDamageHits = dmg;
        if ((target.hitsLeft ?? 1) > dmg) {
          didDamageArmor = true;
          if (isRamCharge) {
            const knockbackImmune =
              target.isLeader ||
              target.type === 'berserker' ||
              isSquareShieldWallProtected(state.pieces, target.side, target.r, target.c) ||
              hasHornAuraMode(state.pieces, target, 'defense', state.hills, state.fortifications) ||
              hasActiveBannerKnockbackImmunity(state, target);
            if (knockbackImmune) {
              ramShoveResult = 'blocked_immune';
            } else {
              const sDr = Math.sign(move.to.r - move.from.r);
              const sDc = Math.sign(move.to.c - move.from.c);
              const sr = target.r + sDr;
              const sc = target.c + sDc;
              const riverSet = buildRiverSet(state.rivers);
              const bridgeSet = buildBridgeSet(state.bridges);
              if (!inBounds(sr, sc) || grid[sr][sc] !== null || barricadeMap.has(`${sr},${sc}`)) {
                ramShoveResult = 'crushed';
                didDamageArmor = false;
              } else if (riverSet.has(`${sr},${sc}`) && !bridgeSet.has(`${sr},${sc}`) && target.type !== 'griffon') {
                ramShoveResult = 'drowned';
                didDamageArmor = false;
              } else {
                ramShoveResult = 'pushed';
                ramShoveDest = { r: sr, c: sc };
              }
            }
          }
        }
      }
    }
  }

  const nextBarricades = move.destroyBarricadeId
    ? (state.barricades ?? []).filter((b) => b.id !== move.destroyBarricadeId)
    : state.barricades ?? [];

  let nextTraps = state.traps ?? [];
  let triggeredTrap: BattleTrap | null = null;
  if (
    recordLog &&
    !didFortBlock &&
    !didSanctuaryBlock &&
    !didMirrorBlock &&
    (!didDamageArmor || ramShoveResult === 'pushed') &&
    (mover.invisibleTurns ?? 0) === 0
  ) {
    const found = nextTraps.find(
      (t) => t.r === move.to.r && t.c === move.to.c && t.side !== mover.side
    );
    if (found) {
      triggeredTrap = found;
      nextTraps = nextTraps.filter((t) => t.id !== found.id);
    }
  }

  const strikeBlocked =
    didFortBlock ||
    didPikeBlock ||
    didSanctuaryBlock ||
    didMirrorBlock ||
    (didDamageArmor && ramShoveResult !== 'pushed');
  const doesCaravaneerDepart =
    !strikeBlocked && mover.type === 'caravaneer' && move.to.r === promotionRow(mover.side);
  const doesMerchantDepart =
    !strikeBlocked && mover.type === 'merchant' && move.to.r === promotionRow(mover.side);
  const doesThiefReverse =
    !strikeBlocked && mover.type === 'thief' && !mover.reversed && move.to.r === promotionRow(mover.side);
  const doesThiefDepart =
    !strikeBlocked && mover.type === 'thief' && Boolean(mover.reversed) && move.to.r === homeRow(mover.side);

  let nextMines = state.mines ?? [];
  let doesDiggerCollectMine = false;
  if (!strikeBlocked && mover.type === 'digger' && !mover.reversed) {
    const foundMine = nextMines.find((m) => m.r === move.to.r && m.c === move.to.c);
    if (foundMine) {
      doesDiggerCollectMine = true;
      nextMines = nextMines.filter((m) => m.id !== foundMine.id);
    }
  }
  const doesDiggerDepart =
    !strikeBlocked && mover.type === 'digger' && Boolean(mover.reversed) && move.to.r === homeRow(mover.side);

  const didDepart = doesCaravaneerDepart || doesMerchantDepart || doesThiefDepart || doesDiggerDepart;
  const didReverse = doesThiefReverse || doesDiggerCollectMine;

  let departGold = 0;
  if (mover.side === 'player') {
    if (doesCaravaneerDepart) {
      departGold = Math.floor((PIECE_DEFS.caravaneer.hireCost ?? 80) / 2);
    } else if (doesMerchantDepart) {
      departGold = MERCHANT_GOLD_REWARD;
    } else if (doesThiefDepart) {
      departGold = THIEF_GOLD_REWARD;
    } else if (doesDiggerDepart) {
      departGold = DIGGER_GOLD_REWARD;
    }
  }

  const nextCaptured = [...state.captured];
  const nextDeparted = [...(state.departedUnits ?? [])];
  const nextPieces: BattlePiece[] = [];
  let nextDroppedBanners = state.droppedBanners ?? [];
  let nextSeq = state.nextSummonSeq;
  let promotedTo: PieceType | undefined;

  let trapEffect: 'captured' | 'ward_retreat' | 'armor_hit' | 'leader_escaped' | null = null;
  let trapWardCoord: Coord | null = null;
  let webSnareRoll: number | null = null;
  let bannerEvent: 'picked_up' | 'destroyed' | null = null;
  let hornDashFatigued = false;

  const isHasteSecondMove = state.activeHastedUid === mover.uid;

  for (const p of state.pieces) {
    if (p.uid === mover.uid) {
      const lethargyStun = isHasteSecondMove ? Math.max(p.stunnedTurns ?? 0, 2) : p.stunnedTurns;
      if (strikeBlocked) {
        nextPieces.push({
          ...p,
          hasMoved: true,
          hastedReady: isHasteSecondMove ? undefined : p.hastedReady,
          stunnedTurns: didPikeBlock ? Math.max(lethargyStun ?? 0, 2) : lethargyStun,
        });
        continue;
      }
      if (didDepart) {
        if (mover.side === 'player') {
          nextDeparted.push({
            rosterId: mover.rosterId,
            name: mover.name,
            type: mover.type,
            goldEarned: departGold,
          });
        }
        continue;
      }
      if (triggeredTrap) {
        if (p.isLeader) {
          trapEffect = 'leader_escaped';
        } else if ((p.wardsLeft ?? 0) > 0) {
          const wSq = findWardRetreatSquare(
            grid,
            barricadeMap,
            { ...p, r: move.to.r, c: move.to.c },
            undefined,
            move.to
          );
          if (wSq) {
            trapEffect = 'ward_retreat';
            trapWardCoord = wSq;
            nextPieces.push({
              ...p,
              r: wSq.r,
              c: wSq.c,
              hasMoved: true,
              wardsLeft: Math.max(0, (p.wardsLeft ?? 0) - 1),
              hastedReady: undefined,
              stunnedTurns: lethargyStun,
            });
            continue;
          }
          trapEffect = 'captured';
          didCapture = true;
          if (!p.isSummon) nextCaptured.push({ ...p });
          const dropRes = handleCaptureBannerDrop(p, move.to, nextDroppedBanners, nextSeq);
          nextDroppedBanners = dropRes.banners;
          nextSeq = dropRes.nextSeq;
          continue;
        } else if ((p.hitsLeft ?? 1) > 1) {
          trapEffect = 'armor_hit';
          nextPieces.push({
            ...p,
            r: move.to.r,
            c: move.to.c,
            hasMoved: true,
            hitsLeft: (p.hitsLeft ?? 1) - 1,
            hastedReady: undefined,
            stunnedTurns: lethargyStun,
          });
          continue;
        } else {
          trapEffect = 'captured';
          didCapture = true;
          if (!p.isSummon) nextCaptured.push({ ...p });
          const dropRes = handleCaptureBannerDrop(p, move.to, nextDroppedBanners, nextSeq);
          nextDroppedBanners = dropRes.banners;
          nextSeq = dropRes.nextSeq;
          continue;
        }
      }

      const updated: BattlePiece = {
        ...p,
        r: move.to.r,
        c: move.to.c,
        hasMoved: true,
        reversed: didReverse ? true : p.reversed,
        stunnedTurns: lethargyStun,
      };
      if (updated.type === 'mortar') {
        const landedOnVantage =
          isPieceOnHill(updated, state.hills) ||
          nextFortifications.some(
            (f) => f.r === updated.r && f.c === updated.c && f.side === updated.side
          );
        updated.mortarMovedLastTurn = !landedOnVantage;
      }

      const bannerAtDest = nextDroppedBanners.find(
        (b) => b.r === updated.r && b.c === updated.c
      );
      if (bannerAtDest) {
        if (bannerAtDest.side === updated.side && !updated.isLeader && updated.type !== 'banner_bearer' && !updated.hasBanner) {
          updated.hasBanner = true;
          nextDroppedBanners = nextDroppedBanners.filter((b) => b.id !== bannerAtDest.id);
          bannerEvent = 'picked_up';
        } else if (bannerAtDest.side !== updated.side) {
          nextDroppedBanners = nextDroppedBanners.filter((b) => b.id !== bannerAtDest.id);
          bannerEvent = 'destroyed';
        }
      }

      if (needsPromotion(p, move.to.r)) {
        const promo = move.promotion ?? 'queen';
        const pDef = PIECE_DEFS[promo];
        updated.type = promo;
        updated.battlePromotedTo = promo;
        updated.revivesLeft = pDef.maxRevives;
        updated.retreatsLeft = pDef.maxRetreats;
        updated.rangedAttacksLeft = pDef.maxRangedAttacks ?? 0;
        updated.specialChargesLeft = pDef.maxSpecialCharges ?? 0;
        updated.hitsLeft = pDef.maxHits;
        updated.stoneSummonsLeft = promo === 'sculptor' || promo === 'archmage' ? 3 : undefined;
        updated.ironSummonsLeft = promo === 'sculptor' || promo === 'archmage' ? 3 : undefined;
        updated.mindControlChargesLeft = promo === 'telepath' ? 1 : promo === 'archmage' ? 3 : undefined;
        updated.stunChargesLeft = promo === 'telepath' ? 5 : promo === 'archmage' ? 3 : undefined;
        updated.invisChargesLeft = promo === 'telepath' ? 2 : promo === 'archmage' ? 3 : undefined;
        updated.mistyStepChargesLeft = promo === 'rift_mage' ? 3 : undefined;
        updated.transpositionChargesLeft = promo === 'rift_mage' ? 2 : undefined;
        updated.hasteChargesLeft = promo === 'chronomancer' ? 2 : undefined;
        updated.slowChargesLeft = promo === 'chronomancer' ? 2 : promo === 'telepath' ? 1 : undefined;
        updated.chainLightningChargesLeft = promo === 'storm_mage' ? 1 : undefined;
        updated.wallChargesLeft = promo === 'sculptor' ? 1 : undefined;
        updated.vampiricChargesLeft = promo === 'necromancer' ? 1 : undefined;
        updated.mirrorImageChargesLeft = promo === 'illusionist' ? 2 : undefined;
        updated.banishmentChargesLeft = promo === 'rift_mage' ? 1 : undefined;
        updated.archmageSpellsLeft = promo === 'archmage' ? createArchmageSpells() : undefined;
        updated.packSpellsLeft = createPackSpells(promo);
        updated.bonusSpell = undefined;
        updated.bonusSpellChargesLeft = undefined;
        updated.hastedReady = undefined;
        updated.entrenched = undefined;
        updated.reloadingTurns = undefined;
        updated.shieldBroken = undefined;
        didPromote = true;
        promotedTo = promo;
      }

      if (
        recordLog &&
        !updated.isLeader &&
        (updated.invisibleTurns ?? 0) === 0 &&
        (state.webZones ?? []).some(
          (w) =>
            w.side !== updated.side &&
            Math.abs(w.r - updated.r) <= 1 &&
            Math.abs(w.c - updated.c) <= 1
        )
      ) {
        const roll = rollD20();
        if (roll < WEB_DC) {
          webSnareRoll = roll;
          updated.stunnedTurns = Math.max(updated.stunnedTurns ?? 0, 2);
          updated.hastedReady = undefined;
        }
      }

      if (
        move.isHornDash &&
        !target &&
        !didDestroyBarricade &&
        !didCrushFort &&
        bannerEvent !== 'destroyed'
      ) {
        updated.fatiguedTurns = Math.max(updated.fatiguedTurns ?? 0, 2);
        hornDashFatigued = true;
      }

      // Ice Sheet sliding mechanic: non-flying piece stepping onto ice slides 1 extra tile
      if (
        !strikeBlocked &&
        !triggeredTrap &&
        !didDepart &&
        updated.type !== 'griffon' &&
        (state.iceZones ?? []).some((iz) => iz.r === updated.r && iz.c === updated.c)
      ) {
        const sDr = Math.sign(move.to.r - move.from.r);
        const sDc = Math.sign(move.to.c - move.from.c);
        if (sDr !== 0 || sDc !== 0) {
          const ir = updated.r + sDr;
          const ic = updated.c + sDc;
          const occSet = new Set(
            state.pieces.filter((x) => x.uid !== updated.uid && !(didMoverCaptureTarget && x.uid === target?.uid)).map((x) => `${x.r},${x.c}`)
          );
          const barSet = new Set((nextBarricades ?? []).map((b) => `${b.r},${b.c}`));
          const riverSet = buildRiverSet(state.rivers);
          const bridgeSet = buildBridgeSet(state.bridges);
          if (!inBounds(ir, ic) || occSet.has(`${ir},${ic}`) || barSet.has(`${ir},${ic}`)) {
            updated.stunnedTurns = Math.max(updated.stunnedTurns ?? 0, 2);
          } else if (riverSet.has(`${ir},${ic}`) && !bridgeSet.has(`${ir},${ic}`) && !updated.isLeader) {
            if (!updated.isSummon) nextCaptured.push({ ...updated });
            continue;
          } else {
            updated.r = ir;
            updated.c = ic;
          }
        }
      }

      nextPieces.push(updated);
    } else if (target && p.uid === target.uid) {
      if (didFortBlock || didPikeBlock || didSanctuaryBlock) {
        nextPieces.push(p);
      } else if (didMirrorBlock) {
        nextPieces.push(consumeMirrorImage(p));
      } else if (didRetreat && retreatCoord) {
        nextPieces.push({
          ...p,
          r: retreatCoord.r,
          c: retreatCoord.c,
          hasMoved: true,
          wardsLeft: usedWardRetreat ? Math.max(0, (p.wardsLeft ?? 0) - 1) : p.wardsLeft,
          retreatsLeft: !usedWardRetreat ? Math.max(0, p.retreatsLeft - 1) : p.retreatsLeft,
        });
      } else if (didDamageArmor) {
        if (ramShoveResult === 'pushed' && ramShoveDest) {
          nextPieces.push({
            ...p,
            r: ramShoveDest.r,
            c: ramShoveDest.c,
            hasMoved: true,
            hitsLeft: Math.max(1, (p.hitsLeft ?? 1) - ramDamageHits),
          });
        } else {
          nextPieces.push({ ...p, hitsLeft: Math.max(1, (p.hitsLeft ?? 1) - ramDamageHits) });
        }
      } else {
        didCapture = true;
        didMoverCaptureTarget = true;
        // Summons vanish completely upon capture
        if (!p.isSummon) {
          nextCaptured.push({ ...p });
        }
        const dropRes = handleCaptureBannerDrop(p, move.to, nextDroppedBanners, nextSeq);
        nextDroppedBanners = dropRes.banners;
        nextSeq = dropRes.nextSeq;
      }
    } else if (move.castleSide && p.side === mover.side && p.type === 'rook' && p.r === mover.r) {
      if (move.castleSide === 'kingside' && p.c === BOARD_COLS - 1) nextPieces.push({ ...p, c: 6, hasMoved: true });
      else if (move.castleSide === 'queenside' && p.c === 0) nextPieces.push({ ...p, c: 3, hasMoved: true });
      else nextPieces.push(p);
    } else {
      nextPieces.push(p);
    }
  }

  let nextEnPassant = null;
  if (
    !strikeBlocked &&
    !triggeredTrap &&
    isFrontline(mover.type) &&
    EN_PASSANT_CAPABLE.has(mover.type) &&
    Math.abs(move.to.r - move.from.r) === 2
  ) {
    nextEnPassant = {
      target: { r: (move.from.r + move.to.r) / 2, c: move.from.c },
      victimUid: mover.uid,
      victimPos: { r: move.to.r, c: move.to.c },
      vulnerableSide: mover.side,
    };
  }

  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const moverDef = PIECE_DEFS[mover.type];
    const fromStr = formatCoord(move.from.r, move.from.c);
    const toStr = formatCoord(move.to.r, move.to.c);
    const actor = mover.side === 'player' ? `${moverDef.name} ${mover.name}` : moverDef.name;

    if (didCastle) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} виконує ${move.castleSide === 'kingside' ? 'коротку' : 'довгу'} рокіровку (${fromStr} → ${toStr}).`,
        tone: 'special',
      });
    } else if (didDestroyBarricade) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} руйнує загородження (${fromStr} → ${toStr}).`,
        tone: 'capture',
      });
    } else if (didFortBlock && target) {
      const tDef = PIECE_DEFS[target.type];
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} штурмує ${tDef.name} (${fromStr} → ${toStr}), але редут поглинає удар і руйнується!`,
        tone: 'special',
      });
    } else if (didPikeBlock && target && pikeRoll !== null) {
      const tDef = PIECE_DEFS[target.type];
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} налітає на ${tDef.name} (${fromStr} → ${toStr}), але натикається на стіну пік (d20 [${pikeRoll}] < ${pikeDC}) і приголомшується на 1 хід!`,
        tone: 'special',
      });
    } else if (didSanctuaryBlock && target && sanctuaryRoll !== null) {
      const tDef = PIECE_DEFS[target.type];
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} атакує ${tDef.name} (${fromStr} → ${toStr}), але Святилище (d20 [${sanctuaryRoll}] < ${SANCTUARY_DC}) відводить удар!`,
        tone: 'special',
      });
    } else if (didMirrorBlock && target && mirrorRoll !== null) {
      const tDef = PIECE_DEFS[target.type];
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${actor} б’є ${tDef.name} (${fromStr} → ${toStr}), але знищує лише дзеркального двійника (d20 [${mirrorRoll}] ≤ ${MIRROR_IMAGE_MAX_ROLL})!`,
        tone: 'special',
      });
    } else if (didRetreat && target && retreatCoord) {
      const tDef = PIECE_DEFS[target.type];
      const shieldReason = usedWardRetreat ? 'під магічним захистом відступає' : 'відбиває удар і відступає';
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: target.side,
        text: `${tDef.name}${target.side === 'player' ? ` ${target.name}` : ''} ${shieldReason} на ${formatCoord(retreatCoord.r, retreatCoord.c)}!`,
        tone: 'special',
      });
    } else if (didDamageArmor && target) {
      const tDef = PIECE_DEFS[target.type];
      const leftHits = Math.max(1, (target.hitsLeft ?? 1) - ramDamageHits);
      const shoveNote =
        ramShoveResult === 'pushed' && ramShoveDest
          ? ` і відкинуто на ${formatCoord(ramShoveDest.r, ramShoveDest.c)}`
          : ramShoveResult === 'blocked_immune'
            ? ' (стійкість строю утримала від поштовху)'
            : '';
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} ${isRamCharge ? 'таранним розгоном ' : ''}завдає ${ramDamageHits} уд. по ${tDef.name} (${toStr})${didCrushFort ? ', проламуючи редут,' : ''} — лишилось ударів: ${leftHits}${shoveNote}.`,
        tone: 'special',
      });
    } else if (didCapture && target) {
      const tDef = PIECE_DEFS[target.type];
      const epNote = move.isEnPassant ? ' (на проході)' : '';
      const crushNote = didCrushFort ? ' (редут розтрощено!)' : '';
      const ramShoveKill =
        ramShoveResult === 'drowned'
          ? ' (скинуто в річку!)'
          : ramShoveResult === 'crushed'
            ? ' (розчавлено об перешкоду!)'
            : isRamCharge
              ? ' (таранний розгін — пробито захист!)'
              : '';
      const pierceNote =
        mover.type === 'executioner' && ((target.wardsLeft ?? 0) > 0 || target.retreatsLeft > 0)
          ? ' (пробито захист!)'
          : '';
      const vanishNote = target.isSummon ? ' — зникає з гри' : '';
      const alchemistNote =
        didMoverCaptureTarget && mover.type === 'alchemist' && mover.side === 'player'
          ? ' (+5 з. трансмутації)'
          : '';
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} б’є ${tDef.name} (${fromStr} × ${toStr})${epNote}${crushNote}${ramShoveKill}${pierceNote}${vanishNote}${alchemistNote}.`,
        tone: 'capture',
      });
    } else {
      const fortSmash = didCrushFort ? ' (зруйновано ворожий редут)' : '';
      const hornNote = move.isHornDash ? ' (ривок під звуки рогу)' : '';
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor}: ${fromStr} → ${toStr}${hornNote}${fortSmash}.`,
        tone: didCrushFort || move.isHornDash ? 'special' : 'neutral',
      });
    }

    if (bannerEvent === 'picked_up') {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} піднімає союзний стяг на ${toStr} — аура відновлена!`,
        tone: 'special',
      });
    } else if (bannerEvent === 'destroyed') {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} розтоптує ворожий стяг на ${toStr}${mover.side === 'player' ? ' (+20 з.)' : ''}!`,
        tone: 'capture',
      });
    }

    if (hornDashFatigued) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} завершує ривок атаки без бою та відчуває втому (наступний хід — до 1 кл.).`,
        tone: 'neutral',
      });
    }

    if (webSnareRoll !== null) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: oppositeSide(mover.side),
        text: `${actor} потрапляє у Павутину на ${toStr} (d20 [${webSnareRoll}] < ${WEB_DC}) — скутий на 2 ходи!`,
        tone: 'special',
      });
    }

    if (triggeredTrap && trapEffect) {
      let trapMsg: string;
      if (trapEffect === 'leader_escaped') {
        trapMsg = `Пастка на ${toStr} спрацювала, але лідер ${actor} вирвався!`;
      } else if (trapEffect === 'ward_retreat' && trapWardCoord) {
        trapMsg = `Пастка на ${toStr}! Магічний захист врятував ${actor} і відвів на ${formatCoord(trapWardCoord.r, trapWardCoord.c)}.`;
      } else if (trapEffect === 'armor_hit') {
        trapMsg = `Пастка на ${toStr} завдає удару ${actor} (лишилось ударів: ${(mover.hitsLeft ?? 1) - 1})!`;
      } else {
        trapMsg = `Пастка на ${toStr} спрацювала — ${actor} потрапляє у полон${mover.isSummon ? ' і зникає з поля' : ''}!`;
      }
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: triggeredTrap.side,
        text: trapMsg,
        tone: trapEffect === 'captured' ? 'capture' : 'special',
      });
    }

    if (didPromote && promotedTo) {
      const pDef = PIECE_DEFS[promotedTo];
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: `${actor} підвищується до рангу «${pDef.name}»!`,
        tone: 'promotion',
      });
    }
    if (didReverse) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text: doesDiggerCollectMine
          ? `${actor} видобув руду в шахті на ${toStr} і вирушає на 1-й ряд!`
          : `${actor} дістався останнього ряду, розвертає хід і вирушає назад!`,
        tone: 'special',
      });
    }
    if (didDepart) {
      nextLog.unshift({
        id: nextLogId++,
        turn: state.turnNumber,
        side: mover.side,
        text:
          mover.side === 'player'
            ? doesCaravaneerDepart || doesMerchantDepart
              ? `${actor} дістався останнього ряду, приніс +${departGold} з. і без штрафів покинув партію!`
              : doesDiggerDepart
                ? `${actor} повернувся з рудою на 1-й ряд, приніс +${departGold} з. і без штрафів покинув гру!`
                : `${actor} повернувся на 1-й ряд, приніс +${departGold} з. і без штрафів покинув гру!`
            : `${actor} завершив шлях і покинув партію.`,
        tone: 'special',
      });
    }
    if (nextLog.length > 80) nextLog.length = 80;
  }

  let slExtraKills = 0;
  if (
    target &&
    (didCapture || didDamageArmor || usedWardRetreat) &&
    target.soulLinkUid &&
    (target.soulLinkTurns ?? 0) > 0
  ) {
    const sl = triggerSoulLink(target, nextPieces, nextCaptured, nextLog, nextLogId, state.turnNumber, recordLog);
    nextPieces.splice(0, nextPieces.length, ...sl.pieces);
    nextCaptured.splice(0, nextCaptured.length, ...sl.captured);
    if (recordLog) {
      nextLog.splice(0, nextLog.length, ...sl.log);
      nextLogId = sl.nextLogId;
    }
    slExtraKills = sl.extraEnemyKills;
  }

  const enemyCapAdd =
    (didCapture && target?.side === 'enemy' ? 1 : 0) +
    (trapEffect === 'captured' && mover.side === 'enemy' ? 1 : 0) +
    slExtraKills;

  const resetClock =
    didCapture || didRetreat || didDamageArmor || didDestroyBarricade || didFortBlock || didCrushFort || didDepart || didReverse || Boolean(triggeredTrap) || isFrontline(mover.type);

  const immediateGoldAdd =
    departGold +
    (didMoverCaptureTarget && mover.type === 'alchemist' && mover.side === 'player' ? 5 : 0) +
    (bannerEvent === 'destroyed' && mover.side === 'player' ? 20 : 0);

  // Check if mover had Haste ready and can take an immediate 2nd move without giving check
  const nextEnemySide = oppositeSide(state.turn);
  const hasteCandidate = !isHasteSecondMove && mover.hastedReady && !strikeBlocked && !didDepart && !didPromote && !triggeredTrap && webSnareRoll === null
    ? nextPieces.find((p) => p.uid === mover.uid)
    : undefined;

  if (hasteCandidate) {
    const g1 = buildBoardGrid(nextPieces);
    const enemyInCheck1 = isKingInCheck(g1, nextPieces, nextEnemySide, nextBarricades, state.webZones, state.slowZones, state.rivers, state.bridges, nextFortifications);
    if (!enemyInCheck1) {
      const clearedPieces = nextPieces.map((p) =>
        p.uid === hasteCandidate.uid ? { ...p, hastedReady: undefined } : p
      );
      const midState: BattleState = {
        ...state,
        turn: state.turn,
        turnNumber: state.turnNumber,
        activeHastedUid: hasteCandidate.uid,
        pieces: clearedPieces,
        captured: nextCaptured,
        traps: nextTraps,
        barricades: nextBarricades,
        fortifications: nextFortifications,
        mines: nextMines,
        droppedBanners: nextDroppedBanners,
        nextSummonSeq: nextSeq,
        enPassant: nextEnPassant,
        lastMove: {
          from: move.from,
          to: move.to,
          kind: didRetreat ? 'retreat' : didCapture || didDestroyBarricade ? 'capture' : 'move',
        },
        inCheck: null,
        log: nextLog,
        nextLogId,
        retreatsTriggered:
          state.retreatsTriggered +
          (didRetreat && target?.side === 'player' ? 1 : 0),
        enemyCapturedCount: state.enemyCapturedCount + enemyCapAdd,
        battleGoldEarned: (state.battleGoldEarned ?? 0) + immediateGoldAdd,
        departedUnits: nextDeparted,
        halfMoveClock: resetClock ? 0 : state.halfMoveClock + 1,
      };
      if (generateLegalMovesForPiece(midState, hasteCandidate.uid, false).length > 0) {
        if (recordLog) {
          const mDef = PIECE_DEFS[mover.type];
          const actor = mover.side === 'player' ? `${mDef.name} ${mover.name}` : mDef.name;
          midState.log = [
            {
              id: midState.nextLogId++,
              turn: state.turnNumber,
              side: mover.side,
              text: `${actor} використовує Прискорення — доступний негайний 2-й хід цією фігурою!`,
              tone: 'special' as const,
            },
            ...midState.log,
          ].slice(0, 80);
        }
        return {
          state: midState,
          didCapture,
          didRetreat,
          didPromote,
          didCastle,
          didDepart,
          didReverse,
          gaveCheck: false,
        };
      }
    }
  }

  const hastedCleared = nextPieces.map((p) =>
    p.uid === mover.uid && p.hastedReady ? { ...p, hastedReady: undefined } : p
  );
  const finalPieces = clearUnmovedMortarBrace(
    hastedCleared,
    state.turn,
    mover.type === 'mortar' ? mover.uid : undefined
  );

  if (isHasteSecondMove && recordLog) {
    const mDef = PIECE_DEFS[mover.type];
    const actor = mover.side === 'player' ? `${mDef.name} ${mover.name}` : mDef.name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: mover.side,
      text: `${actor} завершує подвійний ривок і відчуває втому (пропустить 1 наступний хід).`,
      tone: 'neutral',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = nextEnemySide;
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const draftState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    activeHastedUid: undefined,
    pieces: tickStatusesOnTurnEnd(finalPieces, state.turn, nextSide),
    captured: nextCaptured,
    traps: nextTraps,
    barricades: nextBarricades,
    fortifications: nextFortifications,
    mines: nextMines,
    droppedBanners: nextDroppedBanners,
    nextSummonSeq: nextSeq,
    enPassant: nextEnPassant,
    lastMove: {
      from: move.from,
      to: strikeBlocked ? move.from : move.to,
      kind: triggeredTrap
        ? 'trap'
        : didFortBlock || didSanctuaryBlock || didMirrorBlock
          ? 'spell'
          : didRetreat
            ? 'retreat'
            : didCapture || didDestroyBarricade || didCrushFort
              ? 'capture'
              : 'move',
    },
    inCheck: null,
    log: nextLog,
    nextLogId,
    retreatsTriggered:
      state.retreatsTriggered +
      (didRetreat && target?.side === 'player' ? 1 : 0) +
      (trapEffect === 'ward_retreat' && mover.side === 'player' ? 1 : 0),
    enemyCapturedCount: state.enemyCapturedCount + enemyCapAdd,
    battleGoldEarned:
      (state.battleGoldEarned ?? 0) +
      immediateGoldAdd +
      countAlchemistTurnGold(finalPieces, state.turn),
    departedUnits: nextDeparted,
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: resetClock ? 0 : state.halfMoveClock + 1,
  };

  const nextState = completeTurnState(draftState, state.turn, recordLog);

  return {
    state: nextState,
    didCapture,
    didRetreat: didRetreat || trapEffect === 'ward_retreat',
    didPromote,
    didCastle,
    didDepart,
    didReverse,
    gaveCheck: nextState.inCheck !== null,
  };
}

export function applyRevive(
  state: BattleState,
  healerUid: string,
  capturedUid: string,
  target: Coord,
  recordLog = true
): BattleState {
  const healer = state.pieces.find((p) => p.uid === healerUid);
  const fallen = state.captured.find((p) => p.uid === capturedUid && !p.isSummon);
  if (!healer || !fallen || healer.revivesLeft <= 0 || (healer.stunnedTurns ?? 0) > 0) return state;

  const nextPieces = state.pieces.map((p) =>
    p.uid === healerUid ? { ...p, revivesLeft: p.revivesLeft - 1 } : p
  );
  nextPieces.push({
    ...fallen,
    r: target.r,
    c: target.c,
    hasMoved: true,
    stunnedTurns: undefined,
    invisibleTurns: undefined,
  });

  const nextCaptured = state.captured.filter((p) => p.uid !== capturedUid);
  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    const hDef = PIECE_DEFS[healer.type];
    const fDef = PIECE_DEFS[fallen.type];
    const actor = healer.side === 'player' ? `${hDef.name} ${healer.name}` : hDef.name;
    const ally = fallen.side === 'player' ? `${fDef.name} ${fallen.name}` : fDef.name;
    nextLog.unshift({
      id: nextLogId++,
      turn: state.turnNumber,
      side: healer.side,
      text: `${actor} піднімає ${ally} на ${formatCoord(target.r, target.c)} (рану бою знято).`,
      tone: 'special',
    });
    if (nextLog.length > 80) nextLog.length = 80;
  }

  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;

  const nextState: BattleState = {
    ...state,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(nextPieces, state.turn, nextSide),
    captured: nextCaptured,
    enPassant: null,
    lastMove: { from: { r: healer.r, c: healer.c }, to: target, kind: 'revive' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    revivesUsed: state.revivesUsed + (healer.side === 'player' ? 1 : 0),
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(state.webZones),
    halfMoveClock: 0,
  };

  return completeTurnState(nextState, state.turn, recordLog);
}

export function retreatBattle(state: BattleState): BattleState {
  const nextOutcome: BattleOutcome = 'retreat';
  return {
    ...state,
    outcome: nextOutcome,
    log: [
      {
        id: state.nextLogId,
        turn: state.turnNumber,
        side: 'system',
        text: 'Оголошено відступ. Уцілілі воїни залишають поле бою.',
        tone: 'neutral',
      },
      ...state.log,
    ],
    nextLogId: state.nextLogId + 1,
  };
}

// =========================================================================
// NEW 8 SPELLS PACK
// =========================================================================

function triggerSoulLink(
  victim: BattlePiece,
  pieces: BattlePiece[],
  captured: BattlePiece[],
  log: BattleLogEntry[],
  nextLogId: number,
  turnNumber: number,
  recordLog: boolean
): {
  pieces: BattlePiece[];
  captured: BattlePiece[];
  log: BattleLogEntry[];
  nextLogId: number;
  extraEnemyKills: number;
} {
  if (!victim.soulLinkUid || (victim.soulLinkTurns ?? 0) <= 0) {
    return { pieces, captured, log, nextLogId, extraEnemyKills: 0 };
  }
  const partnerIdx = pieces.findIndex((p) => p.uid === victim.soulLinkUid && !p.isLeader);
  if (partnerIdx < 0) return { pieces, captured, log, nextLogId, extraEnemyKills: 0 };
  const partner = pieces[partnerIdx];
  const roll = recordLog ? rollD20() : 20;
  const nextPieces = [...pieces];
  const nextCaptured = [...captured];
  const nextLog = recordLog ? [...log] : log;
  let logId = nextLogId;
  let extraEnemyKills = 0;

  if (recordLog && roll < SOUL_LINK_DC) {
    const pName =
      partner.side === 'player' ? `${PIECE_DEFS[partner.type].name} ${partner.name}` : PIECE_DEFS[partner.type].name;
    if ((partner.wardsLeft ?? 0) > 0) {
      const rem = (partner.wardsLeft ?? 0) - 1;
      nextPieces[partnerIdx] = { ...partner, wardsLeft: rem > 0 ? rem : undefined };
      nextLog.unshift({
        id: logId++,
        turn: turnNumber,
        side: oppositeSide(partner.side),
        text: `Кайдани душі (d20:${roll} < ${SOUL_LINK_DC}) передають біль — ${pName} втрачає 1 магічний захист!`,
        tone: 'special',
      });
    } else if ((partner.hitsLeft ?? 1) > 1) {
      const rem = (partner.hitsLeft ?? 1) - 1;
      nextPieces[partnerIdx] = { ...partner, hitsLeft: rem };
      nextLog.unshift({
        id: logId++,
        turn: turnNumber,
        side: oppositeSide(partner.side),
        text: `Кайдани душі (d20:${roll} < ${SOUL_LINK_DC}) передають біль — ${pName} втрачає 1 од. міцності (лиш. ${rem})!`,
        tone: 'special',
      });
    } else {
      nextPieces.splice(partnerIdx, 1);
      if (!partner.isSummon) nextCaptured.push({ ...partner });
      if (partner.side === 'enemy') extraEnemyKills++;
      nextLog.unshift({
        id: logId++,
        turn: turnNumber,
        side: oppositeSide(partner.side),
        text: `Кайдани душі (d20:${roll} < ${SOUL_LINK_DC}) обривають життя пов’язаного ${pName}!`,
        tone: 'capture',
      });
    }
    if (nextLog.length > 80) nextLog.length = 80;
  }
  return { pieces: nextPieces, captured: nextCaptured, log: nextLog, nextLogId: logId, extraEnemyKills };
}

function finalizeNewSpellTurn(
  state: BattleState,
  caster: BattlePiece,
  toCoord: Coord,
  nextPieces: BattlePiece[],
  extra: Partial<BattleState>,
  logText: string,
  tone: BattleLogEntry['tone'],
  recordLog: boolean
): BattleState {
  const nextLog = recordLog ? [...state.log] : [];
  let nextLogId = state.nextLogId;
  if (recordLog) {
    nextLog.unshift({ id: nextLogId++, turn: state.turnNumber, side: caster.side, text: logText, tone });
    if (nextLog.length > 80) nextLog.length = 80;
  }
  const nextSide = oppositeSide(state.turn);
  const nextTurnNumber = nextSide === 'player' ? state.turnNumber + 1 : state.turnNumber;
  const nextState: BattleState = {
    ...state,
    ...extra,
    turn: nextSide,
    turnNumber: nextTurnNumber,
    pieces: tickStatusesOnTurnEnd(clearUnmovedMortarBrace(nextPieces, state.turn), state.turn, nextSide),
    enPassant: null,
    lastMove: { from: { r: caster.r, c: caster.c }, to: toCoord, kind: 'spell' },
    inCheck: null,
    log: nextLog,
    nextLogId,
    battleGoldEarned: (state.battleGoldEarned ?? 0) + countAlchemistTurnGold(nextPieces, state.turn),
    webZones: tickWebZonesOnTurnEnd(extra.webZones ?? state.webZones),
    halfMoveClock: state.halfMoveClock + 1,
  };
  return completeTurnState(nextState, state.turn, recordLog);
}

// 1. FEAR AURA (Жах 3x3 — Necromancer / Warlock / Archmage)
export function getFearAuraTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'fear_aura')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 4 + getHillRangeBonus(caster, state.hills);
  const enemy = oppositeSide(caster.side);
  const seen = new Set<string>();
  const out: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== enemy || p.isLeader || p.type === 'berserker' || (p.invisibleTurns ?? 0) > 0) continue;
    if (Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) > range) continue;
    const k = `${p.r},${p.c}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push({ r: p.r, c: p.c });
    }
  }
  return out;
}

export function applyFearAura(state: BattleState, casterUid: string, center: Coord, recordLog = true): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'fear_aura')) return state;
  const enemy = oppositeSide(caster.side);
  const grid = buildBoardGrid(state.pieces);
  const barMap = buildBarricadeMap(state.barricades);
  const backStep = -forwardDir(enemy);
  let panicked = 0;

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) return consumeNewPackSpell(p, 'fear_aura');
    if (
      p.side === enemy &&
      !p.isLeader &&
      (p.invisibleTurns ?? 0) === 0 &&
      Math.abs(p.r - center.r) <= 1 &&
      Math.abs(p.c - center.c) <= 1
    ) {
      if (p.type === 'berserker' || hasActiveBannerKnockbackImmunity(state, p)) return p;
      const roll = rollD20() + getBannerD20Modifier(state, p) + frailtyMod(p);
      if (roll < FEAR_DC) {
        panicked++;
        let nr = p.r;
        let nc = p.c;
        const br = p.r + backStep;
        if (inBounds(br, p.c) && !grid[br][p.c] && !barMap.has(`${br},${p.c}`)) {
          nr = br;
        }
        return { ...p, r: nr, c: nc, hasMoved: nr !== p.r || p.hasMoved, panicTurns: 3 };
      }
    }
    return p;
  });

  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    center,
    nextPieces,
    {},
    `${actor} насилає Жах (3×3) на ${formatCoord(center.r, center.c)} — у паніку впало ворогів: ${panicked} (d20 < ${FEAR_DC}).`,
    'special',
    recordLog
  );
}

// 2. SILENCE ZONE (Безмов’я 3x3 — Inquisitor / Spellbreaker / Archmage)
export function getSilenceZoneTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'silence_zone')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 4 + getHillRangeBonus(caster, state.hills);
  const out: Coord[] = [];
  for (let dr = -range; dr <= range; dr++) {
    for (let dc = -range; dc <= range; dc++) {
      const r = caster.r + dr;
      const c = caster.c + dc;
      if (inBounds(r, c)) out.push({ r, c });
    }
  }
  return out;
}

export function applySilenceZone(state: BattleState, casterUid: string, center: Coord, recordLog = true): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'silence_zone')) return state;
  const nextSeq = state.nextSummonSeq + 1;
  const nextSilence: BattleSilenceZone[] = [
    ...(state.silenceZones ?? []),
    { id: `sil-${state.nextSummonSeq}`, r: center.r, c: center.c, side: caster.side, turnsLeft: 5 },
  ];
  const nextPieces = state.pieces.map((p) => (p.uid === caster.uid ? consumeNewPackSpell(p, 'silence_zone') : p));
  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    center,
    nextPieces,
    { silenceZones: nextSilence, nextSummonSeq: nextSeq },
    `${actor} накладає Безмов’я (3×3) на ${formatCoord(center.r, center.c)} — магія, порох та мортири заблоковані на 2 ходи.`,
    'special',
    recordLog
  );
}

// 3. DARKNESS ZONE (Завіса темряви 3x3 — Illusionist / Telepath / Archmage)
export function getDarknessZoneTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'darkness_zone')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 4 + getHillRangeBonus(caster, state.hills);
  const out: Coord[] = [];
  for (let dr = -range; dr <= range; dr++) {
    for (let dc = -range; dc <= range; dc++) {
      const r = caster.r + dr;
      const c = caster.c + dc;
      if (inBounds(r, c)) out.push({ r, c });
    }
  }
  return out;
}

export function applyDarknessZone(state: BattleState, casterUid: string, center: Coord, recordLog = true): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'darkness_zone')) return state;
  const nextSeq = state.nextSummonSeq + 1;
  const nextDark: BattleDarknessZone[] = [
    ...(state.darknessZones ?? []),
    { id: `drk-${state.nextSummonSeq}`, r: center.r, c: center.c, side: caster.side, turnsLeft: 5 },
  ];
  const nextPieces = state.pieces.map((p) => (p.uid === caster.uid ? consumeNewPackSpell(p, 'darkness_zone') : p));
  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    center,
    nextPieces,
    { darknessZones: nextDark, nextSummonSeq: nextSeq },
    `${actor} розгортає Завісу темряви (3×3) на ${formatCoord(center.r, center.c)} — постріли крізь дим заблоковано на 2 ходи.`,
    'special',
    recordLog
  );
}

// 4. ICE SHEET (Ожеледиця 1x3 — Elementalist / Storm Mage / Archmage)
export function getIceSheetTargets(state: BattleState, casterUid: string, orientation: 'h' | 'v'): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'ice_sheet')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 4 + getHillRangeBonus(caster, state.hills);
  const out: Coord[] = [];
  for (let dr = -range; dr <= range; dr++) {
    for (let dc = -range; dc <= range; dc++) {
      const r = caster.r + dr;
      const c = caster.c + dc;
      if (!inBounds(r, c)) continue;
      if (orientation === 'h' && (!inBounds(r, c - 1) || !inBounds(r, c + 1))) continue;
      if (orientation === 'v' && (!inBounds(r - 1, c) || !inBounds(r + 1, c))) continue;
      out.push({ r, c });
    }
  }
  return out;
}

export function applyIceSheet(
  state: BattleState,
  casterUid: string,
  center: Coord,
  orientation: 'h' | 'v',
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'ice_sheet')) return state;
  const line = getWallLineCoords(center, orientation);
  const lineKeys = new Set(line.map((q) => `${q.r},${q.c}`));
  let nextSeq = state.nextSummonSeq;
  const nextIce: BattleIceZone[] = [
    ...(state.iceZones ?? []).filter((z) => !lineKeys.has(`${z.r},${z.c}`)),
    ...line.map((q) => ({ id: `ice-${nextSeq++}`, r: q.r, c: q.c, side: caster.side, turnsLeft: 5 })),
  ];
  const nextFire = (state.fireZones ?? []).filter((f) => !lineKeys.has(`${f.r},${f.c}`));
  const extinguished = (state.fireZones ?? []).length - nextFire.length;
  const nextPieces = state.pieces.map((p) => (p.uid === caster.uid ? consumeNewPackSpell(p, 'ice_sheet') : p));
  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    center,
    nextPieces,
    { iceZones: nextIce, fireZones: nextFire, nextSummonSeq: nextSeq },
    `${actor} вкриває Ожеледицею лінію біля ${formatCoord(center.r, center.c)}${extinguished > 0 ? ' (загашено смолу)' : ''} на 2 ходи.`,
    'special',
    recordLog
  );
}

// 5. SOUL LINK (Кайдани душі — Blood Mage / Warlock / Archmage)
export function getSoulLinkTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'soul_link')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 4 + getHillRangeBonus(caster, state.hills);
  const enemy = oppositeSide(caster.side);
  const out: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== enemy || p.isLeader || (p.invisibleTurns ?? 0) > 0) continue;
    if (Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) > range) continue;
    const hasNeighbor = state.pieces.some(
      (a) => a.side === enemy && a.uid !== p.uid && !a.isLeader && Math.max(Math.abs(a.r - p.r), Math.abs(a.c - p.c)) === 1
    );
    if (hasNeighbor) out.push({ r: p.r, c: p.c });
  }
  return out;
}

export function applySoulLink(state: BattleState, casterUid: string, targetCoord: Coord, recordLog = true): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'soul_link')) return state;
  const enemy = oppositeSide(caster.side);
  const primary = state.pieces.find(
    (p) => p.side === enemy && !p.isLeader && p.r === targetCoord.r && p.c === targetCoord.c
  );
  if (!primary) return state;
  const partner = state.pieces.find(
    (a) =>
      a.side === enemy &&
      a.uid !== primary.uid &&
      !a.isLeader &&
      Math.max(Math.abs(a.r - primary.r), Math.abs(a.c - primary.c)) === 1
  );
  if (!partner) return state;
  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) return consumeNewPackSpell(p, 'soul_link');
    if (p.uid === primary.uid) return { ...p, soulLinkUid: partner.uid, soulLinkTurns: 4 };
    if (p.uid === partner.uid) return { ...p, soulLinkUid: primary.uid, soulLinkTurns: 4 };
    return p;
  });
  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    targetCoord,
    nextPieces,
    {},
    `${actor} сковує Кайданами душі ${PIECE_DEFS[primary.type].name} та ${PIECE_DEFS[partner.type].name} на 3 ходи (d20 < ${SOUL_LINK_DC}).`,
    'special',
    recordLog
  );
}

// 6. EARTHQUAKE (Землетрус 1x4 — Geomancer / Archmage)
export function getEarthquakeLineCoords(center: Coord, orientation: 'h' | 'v'): Coord[] {
  const raw =
    orientation === 'h'
      ? [
          { r: center.r, c: center.c - 1 },
          { r: center.r, c: center.c },
          { r: center.r, c: center.c + 1 },
          { r: center.r, c: center.c + 2 },
        ]
      : [
          { r: center.r - 1, c: center.c },
          { r: center.r, c: center.c },
          { r: center.r + 1, c: center.c },
          { r: center.r + 2, c: center.c },
        ];
  return raw.filter((q) => inBounds(q.r, q.c));
}

export function getEarthquakeTargets(state: BattleState, casterUid: string, orientation: 'h' | 'v'): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'earthquake')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 5 + getHillRangeBonus(caster, state.hills);
  const out: Coord[] = [];
  for (let dr = -range; dr <= range; dr++) {
    for (let dc = -range; dc <= range; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = caster.r + dr;
      const c = caster.c + dc;
      if (!inBounds(r, c)) continue;
      if (getEarthquakeLineCoords({ r, c }, orientation).length >= 3) {
        out.push({ r, c });
      }
    }
  }
  return out;
}

export function applyEarthquake(
  state: BattleState,
  casterUid: string,
  center: Coord,
  orientation: 'h' | 'v',
  recordLog = true
): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'earthquake')) return state;
  const lineKeys = new Set(getEarthquakeLineCoords(center, orientation).map((q) => `${q.r},${q.c}`));
  const nextBars = (state.barricades ?? []).filter((b) => !lineKeys.has(`${b.r},${b.c}`));
  const nextForts = (state.fortifications ?? []).filter((f) => !lineKeys.has(`${f.r},${f.c}`));
  const destroyed =
    (state.barricades ?? []).length - nextBars.length + ((state.fortifications ?? []).length - nextForts.length);
  let stunnedCount = 0;

  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) return consumeNewPackSpell(p, 'earthquake');
    if (lineKeys.has(`${p.r},${p.c}`) && p.type !== 'griffon' && !p.isLeader) {
      let cur: BattlePiece = { ...p };
      if (cur.type === 'heavy_crossbowman' && cur.entrenched) cur.entrenched = false;
      if (cur.type === 'mortar') cur.mortarMovedLastTurn = true;
      const roll = rollD20() + getBannerD20Modifier(state, p) + frailtyMod(p);
      if (roll < EARTHQUAKE_DC) {
        cur.stunnedTurns = Math.max(cur.stunnedTurns ?? 0, 2);
        stunnedCount++;
      }
      return cur;
    }
    return p;
  });

  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    center,
    nextPieces,
    { barricades: nextBars, fortifications: nextForts },
    `${actor} викликає Землетрус біля ${formatCoord(center.r, center.c)}: зруйновано укріплень — ${destroyed}, приголомшено — ${stunnedCount} (d20 < ${EARTHQUAKE_DC}).`,
    'special',
    recordLog
  );
}

// 7. FRAILTY CURSE (Прокляття крихкості — Necromancer / Alchemist / Archmage)
export function getFrailtyCurseTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'frailty_curse')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 4 + getHillRangeBonus(caster, state.hills);
  const enemy = oppositeSide(caster.side);
  const out: Coord[] = [];
  for (const p of state.pieces) {
    if (p.side !== enemy || p.isLeader || (p.invisibleTurns ?? 0) > 0) continue;
    if (Math.max(Math.abs(p.r - caster.r), Math.abs(p.c - caster.c)) <= range) {
      out.push({ r: p.r, c: p.c });
    }
  }
  return out;
}

export function applyFrailtyCurse(state: BattleState, casterUid: string, targetCoord: Coord, recordLog = true): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'frailty_curse')) return state;
  const enemy = oppositeSide(caster.side);
  const target = state.pieces.find(
    (p) => p.side === enemy && !p.isLeader && p.r === targetCoord.r && p.c === targetCoord.c
  );
  if (!target) return state;
  const nextPieces = state.pieces.map((p) => {
    if (p.uid === caster.uid) return consumeNewPackSpell(p, 'frailty_curse');
    if (p.uid === target.uid) return { ...p, frailtyTurns: 4 };
    return p;
  });
  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    targetCoord,
    nextPieces,
    {},
    `${actor} проклинає ${PIECE_DEFS[target.type].name} Крихкістю на 3 ходи (-3 d20, без Стіни щитів, +1 шкода).`,
    'special',
    recordLog
  );
}

// 8. HOLY PURGE (Вогонь святого очищення 3x3 — Cleric / Inquisitor / Archmage)
export function getHolyPurgeTargets(state: BattleState, casterUid: string): Coord[] {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'holy_purge')) return [];
  const grid = buildBoardGrid(state.pieces);
  if (isKingInCheck(grid, state.pieces, caster.side, state.barricades, state.webZones, state.slowZones, state.rivers, state.bridges, state.fortifications)) {
    return [];
  }
  const range = 4 + getHillRangeBonus(caster, state.hills);
  const out: Coord[] = [];
  for (let dr = -range; dr <= range; dr++) {
    for (let dc = -range; dc <= range; dc++) {
      const r = caster.r + dr;
      const c = caster.c + dc;
      if (inBounds(r, c)) out.push({ r, c });
    }
  }
  return out;
}

export function applyHolyPurge(state: BattleState, casterUid: string, center: Coord, recordLog = true): BattleState {
  const caster = state.pieces.find((p) => p.uid === casterUid);
  if (!caster || !canCastNewPackSpell(state, caster, 'holy_purge')) return state;
  const enemy = oppositeSide(caster.side);
  const inZone = (r: number, c: number) => Math.abs(r - center.r) <= 1 && Math.abs(c - center.c) <= 1;

  const nextWeb = (state.webZones ?? []).filter((z) => !(z.side === enemy && inZone(z.r, z.c)));
  const nextSlow = (state.slowZones ?? []).filter((z) => !(z.side === enemy && inZone(z.r, z.c)));
  const nextFire = (state.fireZones ?? []).filter((z) => !(z.side === enemy && inZone(z.r, z.c)));

  const nextPieces: BattlePiece[] = [];
  let cleansed = 0;
  let banishedSummons = 0;

  for (const p of state.pieces) {
    if (p.uid === caster.uid) {
      nextPieces.push(consumeNewPackSpell(p, 'holy_purge'));
      continue;
    }
    if (inZone(p.r, p.c)) {
      if (p.side === caster.side) {
        const hadDebuff =
          Boolean(p.acidTurns || p.panicTurns || p.frailtyTurns || p.stunnedTurns || p.soulLinkTurns);
        if (hadDebuff) cleansed++;
        nextPieces.push({
          ...p,
          acidTurns: undefined,
          panicTurns: undefined,
          frailtyTurns: undefined,
          stunnedTurns: undefined,
          soulLinkTurns: undefined,
          soulLinkUid: undefined,
        });
        continue;
      }
      if (p.side === enemy && p.isSummon) {
        const roll = rollD20();
        if (roll < HOLY_PURGE_DC) {
          banishedSummons++;
          continue;
        }
      }
    }
    nextPieces.push(p);
  }

  const actor = caster.side === 'player' ? `${PIECE_DEFS[caster.type].name} ${caster.name}` : PIECE_DEFS[caster.type].name;
  return finalizeNewSpellTurn(
    state,
    caster,
    center,
    nextPieces,
    { webZones: nextWeb, slowZones: nextSlow, fireZones: nextFire },
    `${actor} запалює Вогонь очищення (3×3) на ${formatCoord(center.r, center.c)}: очищено союзників — ${cleansed}, розвіяно прикликів — ${banishedSummons}.`,
    'special',
    recordLog
  );
}

