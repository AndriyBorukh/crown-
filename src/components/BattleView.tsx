import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Ban,
  BookMarked,
  Clock,
  CloudFog,
  Coins,
  Copy,
  Crosshair,
  Crown,
  Droplets,
  EyeOff,
  Flame,
  Flag,
  Ghost,
  Hammer,
  HeartPulse,
  Hourglass,
  Link2,
  ListOrdered,
  Lock,
  Mountain,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Snowflake,
  Sparkles,
  StepForward,
  Sun,
  Swords,
  Target,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  BOARD_COLS,
  BOARD_ROWS,
  formatCoord,
  isFrontline,
  PIECE_DEFS,
  RANGED_HIT_DC,
  SPECIAL_SPELL_LABELS,
} from '../data/pieces';
import { DISTRICT_MAP, KINGDOM_MAP, PROVINCE_MAP } from '../data/world';
import { chooseAIMove } from '../engine/ai';
import {
  ACID_ARROW_DC,
  applyAcidArrow,
  applyBanishment,
  applyBuildBarricade,
  applyCastWard,
  applyChainLightning,
  applyCommandRetreat,
  applyDarknessZone,
  applyDispelMagic,
  applyEarthquake,
  applyEngineerBuildBridge,
  applyEngineerBuildFort,
  applyEngineerDemolish,
  applyEngineerReload,
  applyFearAura,
  applyFireball,
  applyFireThrow,
  applyFrailtyCurse,
  applyHaste,
  applyHolyPurge,
  applyIceSheet,
  applyMagicArrow,
  applyMagicBolts,
  applyMagicStorm,
  applyMirrorImage,
  applyMistyStep,
  applyMortarShell,
  applyMove,
  applyPlaceTrap,
  applyRangedAttack,
  applyRevive,
  applySanctuary,
  applySilenceZone,
  applySlowSpell,
  applySoulLink,
  applySummon,
  applyTelepathInvis,
  applyTelepathMindControl,
  applyTelepathStun,
  applyThunderwave,
  applyToggleEntrench,
  applyToggleHornRhythm,
  applyTransposition,
  applyVampiricTouch,
  applyWallOfStone,
  applyWebSpell,
  BANISHMENT_DC,
  canCastNewPackSpell,
  canToggleEntrench,
  canToggleHornRhythm,
  CHAIN_LIGHTNING_DCS,
  COMMAND_DC,
  EARTHQUAKE_DC,
  FEAR_DC,
  FIRE_DC,
  FIREBALL_DC,
  generateLegalMovesForPiece,
  getAcidArrowTargets,
  getActiveHornModeForPiece,
  getAuraRadius,
  getBanishmentTargets,
  getBannerD20Modifier,
  getBarricadeSquares,
  getChainLightningTargets,
  getCommandRetreatTargets,
  getDarknessZoneTargets,
  getDispelTargets,
  getEarthquakeLineCoords,
  getEarthquakeTargets,
  getEngineerBridgeSquares,
  getEngineerBuildFortCoord,
  getEngineerDemolishTargets,
  getEngineerReloadTargets,
  getFearAuraTargets,
  getFireballOptions,
  getFireThrowTargets,
  getFrailtyCurseTargets,
  getHasteTargets,
  getHolyPurgeTargets,
  getIceSheetTargets,
  getMagicArrowTargets,
  getMagicBoltTargets,
  getMagicStormOptions,
  getMirrorImageTargets,
  getMistyStepSquares,
  getMortarShellTargets,
  getNecromancerSkeletonSources,
  getPikemanDefenseDC,
  getPromotionChoices,
  getRangedTargets,
  getRevivableCaptured,
  getReviveSquares,
  getSanctuaryTargets,
  getShieldWallKeys,
  getSilenceZoneTargets,
  getSlowCastTargets,
  getSoulLinkTargets,
  getSummonSquares,
  getTelepathInvisTargets,
  getTelepathMindControlTargets,
  getTelepathStunTargets,
  getThunderwaveTargets,
  getTranspositionFirstTargets,
  getTranspositionSecondTargets,
  getTrapSquares,
  getVampiricTouchTargets,
  getWallLineCoords,
  getWallOfStoneTargets,
  getWardTargets,
  getWebCastTargets,
  HOLY_PURGE_DC,
  isInInquisitorAura,
  isLegionaryTestudoProtected,
  isMortarBraced,
  isSilencedByZone,
  isSquareShieldWallProtected,
  MAGIC_STORM_DC,
  MORTAR_DC,
  needsPromotion,
  retreatBattle,
  SANCTUARY_DC,
  SOUL_LINK_DC,
  THUNDERWAVE_DC,
  VAMPIRIC_DC,
  WARLOCK_BOLTS_DC,
  WEB_DC,
} from '../engine/chess';
import type {
  BattleBanner,
  BattleBarricade,
  BattleDarknessZone,
  BattleFireZone,
  BattleFortification,
  BattleIceZone,
  BattleMine,
  BattlePiece,
  BattleReport,
  BattleSilenceZone,
  BattleSlowZone,
  BattleState,
  BattleTrap,
  BattleWebZone,
  ChessMove,
  Coord,
  PieceType,
  SpecialAbilityKind,
} from '../types/game';
import { ConfirmModal } from './ConfirmModal';
import { PieceIcon, WoundPips } from './PieceIcon';
import { PieceMoveDiagram } from './PieceMoveDiagram';
import { PieceReferenceView } from './PieceReferenceView';

const hasSpecialSpell = (p: BattlePiece | null, kind: SpecialAbilityKind): boolean =>
  Boolean(
    p &&
      ((PIECE_DEFS[p.type].specialKind === kind && p.specialChargesLeft > 0) ||
        (p.type === 'archmage' && (p.archmageSpellsLeft?.[kind] ?? 0) > 0) ||
        (p.bonusSpell === kind && (p.bonusSpellChargesLeft ?? 0) > 0))
  );

const spellChargesFor = (p: BattlePiece, kind: SpecialAbilityKind): number => {
  if (p.type === 'archmage') {
    return p.archmageSpellsLeft?.[kind] ?? 0;
  }
  if (PIECE_DEFS[p.type].specialKind === kind && p.bonusSpell === kind) {
    return p.specialChargesLeft + (p.bonusSpellChargesLeft ?? 0);
  }
  if (p.bonusSpell === kind) {
    return p.bonusSpellChargesLeft ?? 0;
  }
  return p.specialChargesLeft;
};

const hasRiftSpell = (p: BattlePiece | null, kind: 'misty_step' | 'transposition'): boolean => {
  if (!p || (p.stunnedTurns ?? 0) > 0) return false;
  if (p.type === 'rift_mage') {
    return kind === 'misty_step'
      ? (p.mistyStepChargesLeft ?? 0) > 0
      : (p.transpositionChargesLeft ?? 0) > 0;
  }
  return hasSpecialSpell(p, kind);
};

const riftSpellChargesFor = (p: BattlePiece, kind: 'misty_step' | 'transposition'): number => {
  if (p.type === 'rift_mage') {
    return kind === 'misty_step'
      ? p.mistyStepChargesLeft ?? 0
      : p.transpositionChargesLeft ?? 0;
  }
  return spellChargesFor(p, kind);
};

type SecondaryPackSpell =
  | 'haste'
  | 'slow'
  | 'chain_lightning'
  | 'acid_arrow'
  | 'wall_of_stone'
  | 'vampiric_touch'
  | 'mirror_image'
  | 'banishment';

const hasPackSpell = (p: BattlePiece | null, kind: SecondaryPackSpell): boolean => {
  if (!p || (p.stunnedTurns ?? 0) > 0) return false;
  if (kind === 'haste' && p.type === 'chronomancer') return (p.hasteChargesLeft ?? 0) > 0;
  if (kind === 'slow' && (p.type === 'chronomancer' || p.type === 'telepath')) return (p.slowChargesLeft ?? 0) > 0;
  if (kind === 'chain_lightning' && p.type === 'storm_mage') return (p.chainLightningChargesLeft ?? 0) > 0;
  if (kind === 'wall_of_stone' && p.type === 'sculptor') return (p.wallChargesLeft ?? 0) > 0;
  if (kind === 'vampiric_touch' && p.type === 'necromancer') return (p.vampiricChargesLeft ?? 0) > 0;
  if (kind === 'mirror_image' && p.type === 'illusionist') return (p.mirrorImageChargesLeft ?? 0) > 0;
  if (kind === 'banishment' && p.type === 'rift_mage') return (p.banishmentChargesLeft ?? 0) > 0;
  return hasSpecialSpell(p, kind);
};

const packSpellChargesFor = (p: BattlePiece, kind: SecondaryPackSpell): number => {
  if (kind === 'haste' && p.type === 'chronomancer') return p.hasteChargesLeft ?? 0;
  if (kind === 'slow' && (p.type === 'chronomancer' || p.type === 'telepath')) return p.slowChargesLeft ?? 0;
  if (kind === 'chain_lightning' && p.type === 'storm_mage') return p.chainLightningChargesLeft ?? 0;
  if (kind === 'wall_of_stone' && p.type === 'sculptor') return p.wallChargesLeft ?? 0;
  if (kind === 'vampiric_touch' && p.type === 'necromancer') return p.vampiricChargesLeft ?? 0;
  if (kind === 'mirror_image' && p.type === 'illusionist') return p.mirrorImageChargesLeft ?? 0;
  if (kind === 'banishment' && p.type === 'rift_mage') return p.banishmentChargesLeft ?? 0;
  return spellChargesFor(p, kind);
};

type NewPackSpell =
  | 'fear_aura'
  | 'silence_zone'
  | 'darkness_zone'
  | 'ice_sheet'
  | 'soul_link'
  | 'earthquake'
  | 'frailty_curse'
  | 'holy_purge';

const newPackSpellChargesFor = (p: BattlePiece, kind: NewPackSpell): number => {
  if (p.type === 'archmage') return p.archmageSpellsLeft?.[kind] ?? 0;
  const native = p.packSpellsLeft?.[kind] ?? 0;
  const bonus = p.bonusSpell === kind ? p.bonusSpellChargesLeft ?? 0 : 0;
  return native + bonus;
};

const hasNewPackSpellCharges = (p: BattlePiece | null, kind: NewPackSpell): boolean =>
  Boolean(p && (p.stunnedTurns ?? 0) === 0 && newPackSpellChargesFor(p, kind) > 0);

type PlayerAbilityMode =
  | { kind: 'revive'; capturedUid: string }
  | { kind: 'ranged' }
  | { kind: 'magic_arrow' }
  | { kind: 'raise_skeleton'; source: { kind: 'soul' | 'corpse'; id: string; label: string } }
  | { kind: 'summon_elemental' }
  | { kind: 'summon_illusion' }
  | { kind: 'summon_stone' }
  | { kind: 'summon_iron' }
  | { kind: 'magic_storm' }
  | { kind: 'magic_bolts' }
  | { kind: 'place_trap' }
  | { kind: 'build_barricade' }
  | { kind: 'cast_ward' }
  | { kind: 'telepath_mind_control' }
  | { kind: 'telepath_stun' }
  | { kind: 'telepath_invis' }
  | { kind: 'sanctuary' }
  | { kind: 'command_retreat' }
  | { kind: 'fireball' }
  | { kind: 'thunderwave' }
  | { kind: 'web_spell' }
  | { kind: 'dispel_magic' }
  | { kind: 'misty_step' }
  | { kind: 'transposition'; firstCoord?: Coord }
  | { kind: 'haste' }
  | { kind: 'slow' }
  | { kind: 'chain_lightning' }
  | { kind: 'acid_arrow' }
  | { kind: 'wall_of_stone' }
  | { kind: 'vampiric_touch' }
  | { kind: 'mirror_image' }
  | { kind: 'banishment' }
  | { kind: 'engineer_bridge' }
  | { kind: 'engineer_demolish' }
  | { kind: 'engineer_reload' }
  | { kind: 'mortar_shell' }
  | { kind: 'fire_throw' }
  | { kind: 'fear_aura' }
  | { kind: 'silence_zone' }
  | { kind: 'darkness_zone' }
  | { kind: 'ice_sheet' }
  | { kind: 'soul_link' }
  | { kind: 'earthquake' }
  | { kind: 'frailty_curse' }
  | { kind: 'holy_purge' }
  | null;

interface PlannedMoveItem {
  id: number;
  pieceUid: string;
  pieceType: PieceType;
  pieceName: string;
  from: Coord;
  to: Coord;
  isCaptureHint: boolean;
}

interface BattleViewProps {
  battle: BattleState;
  report: BattleReport | null;
  onUpdateBattle: (next: BattleState) => void;
  onBattleResolved: (finished: BattleState) => void;
  onCloseReport: () => void;
}

export const BattleView: React.FC<BattleViewProps> = ({
  battle,
  report,
  onUpdateBattle,
  onBattleResolved,
  onCloseReport,
}) => {
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [inspectPieceUid, setInspectPieceUid] = useState<string | null>(null);
  const [pendingPromotionMove, setPendingPromotionMove] = useState<{
    move: ChessMove;
    piece: BattlePiece;
  } | null>(null);
  const [abilityMode, setAbilityMode] = useState<PlayerAbilityMode>(null);
  const [hoveredStormCenter, setHoveredStormCenter] = useState<Coord | null>(null);
  const [wallOrientation, setWallOrientation] = useState<'h' | 'v'>('h');
  const [confirmRetreatOpen, setConfirmRetreatOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [planMode, setPlanMode] = useState(false);
  const [planAutoRun, setPlanAutoRun] = useState(false);
  const [plannedMoves, setPlannedMoves] = useState<PlannedMoveItem[]>([]);
  const [planSeq, setPlanSeq] = useState(1);
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  const district = DISTRICT_MAP[battle.districtId];
  const province = PROVINCE_MAP[battle.provinceId];
  const kingdom = KINGDOM_MAP[battle.kingdomId];

  const pieceByPos = useMemo(() => {
    const map = new Map<string, BattlePiece>();
    for (const p of battle.pieces) {
      map.set(`${p.r},${p.c}`, p);
    }
    return map;
  }, [battle.pieces]);

  // Build virtual state by applying queued moves sequentially (without advancing enemy turn)
  // so players can chain multiple moves for the same piece or move a piece into a newly cleared lane.
  const planningState = useMemo<BattleState>(() => {
    if (plannedMoves.length === 0) {
      return { ...battle, turn: 'player', inCheck: null };
    }
    let pieces = battle.pieces.map((p) => ({ ...p }));
    let barricades = (battle.barricades ?? []).map((b) => ({ ...b }));
    for (const step of plannedMoves) {
      const idx = pieces.findIndex((p) => p.uid === step.pieceUid);
      if (idx === -1) continue;
      // Remove any enemy piece or barricade virtually standing on target square
      pieces = pieces.filter((p) => p.uid === step.pieceUid || !(p.r === step.to.r && p.c === step.to.c));
      barricades = barricades.filter((b) => !(b.r === step.to.r && b.c === step.to.c));
      pieces = pieces.map((p) =>
        p.uid === step.pieceUid
          ? {
              ...p,
              r: step.to.r,
              c: step.to.c,
              hasMoved: true,
              hastedReady: undefined,
            }
          : p
      );
    }
    return {
      ...battle,
      turn: 'player',
      activeHastedUid: undefined,
      inCheck: null,
      pieces,
      barricades,
    };
  }, [battle, plannedMoves]);

  const planningPieceByPos = useMemo(() => {
    const map = new Map<string, BattlePiece>();
    for (const p of planningState.pieces) {
      map.set(`${p.r},${p.c}`, p);
    }
    return map;
  }, [planningState.pieces]);

  const plannedMovedOriginKeys = useMemo(() => {
    const set = new Set<string>();
    for (const step of plannedMoves) {
      set.add(`${step.from.r},${step.from.c}`);
    }
    return set;
  }, [plannedMoves]);

  const plannedGhostDestByPos = useMemo(() => {
    const map = new Map<string, PlannedMoveItem>();
    for (const step of plannedMoves) {
      map.set(`${step.to.r},${step.to.c}`, step);
    }
    return map;
  }, [plannedMoves]);

  const playerTrapByPos = useMemo(() => {
    const map = new Map<string, BattleTrap>();
    for (const t of battle.traps ?? []) {
      if (t.side === 'player') map.set(`${t.r},${t.c}`, t);
    }
    return map;
  }, [battle.traps]);

  const barricadeByPos = useMemo(() => {
    const map = new Map<string, BattleBarricade>();
    for (const b of battle.barricades ?? []) {
      map.set(`${b.r},${b.c}`, b);
    }
    return map;
  }, [battle.barricades]);

  const mineByPos = useMemo(() => {
    const map = new Map<string, BattleMine>();
    for (const m of battle.mines ?? []) {
      map.set(`${m.r},${m.c}`, m);
    }
    return map;
  }, [battle.mines]);

  const webCellMap = useMemo(() => {
    const map = new Map<string, BattleWebZone>();
    for (const w of battle.webZones ?? []) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const sr = w.r + dr;
          const sc = w.c + dc;
          if (sr >= 0 && sr < BOARD_ROWS && sc >= 0 && sc < BOARD_COLS) {
            map.set(`${sr},${sc}`, w);
          }
        }
      }
    }
    return map;
  }, [battle.webZones]);

  const slowCellMap = useMemo(() => {
    const map = new Map<string, BattleSlowZone>();
    for (const sz of battle.slowZones ?? []) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const sr = sz.r + dr;
          const sc = sz.c + dc;
          if (sr >= 0 && sr < BOARD_ROWS && sc >= 0 && sc < BOARD_COLS) {
            map.set(`${sr},${sc}`, sz);
          }
        }
      }
    }
    return map;
  }, [battle.slowZones]);

  const fireCellMap = useMemo(() => {
    const map = new Map<string, BattleFireZone>();
    for (const fz of battle.fireZones ?? []) {
      map.set(`${fz.r},${fz.c}`, fz);
    }
    return map;
  }, [battle.fireZones]);

  const silenceCellMap = useMemo(() => {
    const map = new Map<string, BattleSilenceZone>();
    for (const z of battle.silenceZones ?? []) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const sr = z.r + dr;
          const sc = z.c + dc;
          if (sr >= 0 && sr < BOARD_ROWS && sc >= 0 && sc < BOARD_COLS) {
            map.set(`${sr},${sc}`, z);
          }
        }
      }
    }
    return map;
  }, [battle.silenceZones]);

  const darknessCellMap = useMemo(() => {
    const map = new Map<string, BattleDarknessZone>();
    for (const z of battle.darknessZones ?? []) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const sr = z.r + dr;
          const sc = z.c + dc;
          if (sr >= 0 && sr < BOARD_ROWS && sc >= 0 && sc < BOARD_COLS) {
            map.set(`${sr},${sc}`, z);
          }
        }
      }
    }
    return map;
  }, [battle.darknessZones]);

  const iceCellMap = useMemo(() => {
    const map = new Map<string, BattleIceZone>();
    for (const z of battle.iceZones ?? []) {
      map.set(`${z.r},${z.c}`, z);
    }
    return map;
  }, [battle.iceZones]);

  const fortByPos = useMemo(() => {
    const map = new Map<string, BattleFortification>();
    for (const f of battle.fortifications ?? []) {
      map.set(`${f.r},${f.c}`, f);
    }
    return map;
  }, [battle.fortifications]);

  const riverSet = useMemo(() => {
    const set = new Set<string>();
    for (const sq of battle.rivers ?? []) {
      set.add(`${sq.r},${sq.c}`);
    }
    return set;
  }, [battle.rivers]);

  const bridgeSet = useMemo(() => {
    const set = new Set<string>();
    for (const sq of battle.bridges ?? []) {
      set.add(`${sq.r},${sq.c}`);
    }
    return set;
  }, [battle.bridges]);

  const hillSet = useMemo(() => {
    const set = new Set<string>();
    for (const sq of battle.hills ?? []) {
      set.add(`${sq.r},${sq.c}`);
    }
    return set;
  }, [battle.hills]);

  const shieldWallKeys = useMemo(() => getShieldWallKeys(battle.pieces), [battle.pieces]);

  const droppedBannerByPos = useMemo(() => {
    const map = new Map<string, BattleBanner>();
    for (const b of battle.droppedBanners ?? []) {
      map.set(`${b.r},${b.c}`, b);
    }
    return map;
  }, [battle.droppedBanners]);

  const activeHastedPiece = useMemo(
    () =>
      battle.activeHastedUid
        ? battle.pieces.find((p) => p.uid === battle.activeHastedUid) ?? null
        : null,
    [battle.activeHastedUid, battle.pieces]
  );

  const effectiveSelectedUid =
    !planMode && battle.turn === 'player' && battle.activeHastedUid ? battle.activeHastedUid : selectedUid;

  const selectedPiece = useMemo(() => {
    const sourcePieces = planMode ? planningState.pieces : battle.pieces;
    return sourcePieces.find((p) => p.uid === effectiveSelectedUid) ?? null;
  }, [planMode, planningState.pieces, battle.pieces, effectiveSelectedUid]);

  const inspectedPiece = useMemo(() => {
    if (selectedPiece) return selectedPiece;
    if (inspectPieceUid) {
      return battle.pieces.find((p) => p.uid === inspectPieceUid) ?? null;
    }
    return null;
  }, [selectedPiece, inspectPieceUid, battle.pieces]);

  const inspectedAuraSet = useMemo(() => {
    const set = new Set<string>();
    if (!inspectedPiece || (inspectedPiece.stunnedTurns ?? 0) > 0) return set;
    const hasAura =
      inspectedPiece.type === 'banner_bearer' ||
      Boolean(inspectedPiece.hasBanner) ||
      inspectedPiece.type === 'hornblower' ||
      inspectedPiece.type === 'inquisitor';
    if (!hasAura) return set;
    const rad = getAuraRadius(inspectedPiece, battle.hills, battle.fortifications);
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        const sr = inspectedPiece.r + dr;
        const sc = inspectedPiece.c + dc;
        if (sr >= 0 && sr < BOARD_ROWS && sc >= 0 && sc < BOARD_COLS) {
          set.add(`${sr},${sc}`);
        }
      }
    }
    return set;
  }, [inspectedPiece, battle.hills, battle.fortifications]);

  const isPlayerTurnActive = battle.turn === 'player' && !battle.outcome && !report;
  const canUseSpecialActions = isPlayerTurnActive && !battle.activeHastedUid && !planMode;

  const legalMoves = useMemo(() => {
    if (planMode) {
      if (!selectedPiece || selectedPiece.side !== 'player' || battle.outcome || report) {
        return [];
      }
      return generateLegalMovesForPiece(planningState, selectedPiece.uid, false);
    }
    if (!selectedPiece || selectedPiece.side !== 'player' || !isPlayerTurnActive || abilityMode) {
      return [];
    }
    return generateLegalMovesForPiece(battle, selectedPiece.uid, false);
  }, [planMode, planningState, battle, selectedPiece, isPlayerTurnActive, abilityMode, report]);

  const legalMoveByTarget = useMemo(() => {
    const map = new Map<string, ChessMove>();
    for (const m of legalMoves) {
      map.set(`${m.to.r},${m.to.c}`, m);
    }
    return map;
  }, [legalMoves]);

  const revivableAllies = useMemo(
    () => getRevivableCaptured(battle, 'player'),
    [battle]
  );

  const skeletonSources = useMemo(
    () => getNecromancerSkeletonSources(battle, 'player'),
    [battle]
  );

  const rangedTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || inspectedPiece.rangedAttacksLeft <= 0 || !isPlayerTurnActive) {
      return [];
    }
    return getRangedTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const magicArrowTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'magic_arrow') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getMagicArrowTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const stormOptions = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'magic_storm') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getMagicStormOptions(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const boltTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'magic_bolts') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getMagicBoltTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const trapSquares = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'place_trap') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getTrapSquares(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const barricadeSquares = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'build_barricade') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getBarricadeSquares(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const wardTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'cast_ward') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getWardTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const telepathMindControlTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      (inspectedPiece.type !== 'telepath' && inspectedPiece.type !== 'archmage') ||
      (inspectedPiece.mindControlChargesLeft ?? 0) <= 0 ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getTelepathMindControlTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const telepathStunTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      (inspectedPiece.type !== 'telepath' && inspectedPiece.type !== 'archmage') ||
      (inspectedPiece.stunChargesLeft ?? 0) <= 0 ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getTelepathStunTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const telepathInvisTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      (inspectedPiece.type !== 'telepath' && inspectedPiece.type !== 'archmage') ||
      (inspectedPiece.invisChargesLeft ?? 0) <= 0 ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getTelepathInvisTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const sanctuaryTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'sanctuary') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getSanctuaryTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const commandRetreatTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'command_retreat') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getCommandRetreatTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const fireballOptions = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'fireball') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getFireballOptions(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const thunderwaveTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'thunderwave') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getThunderwaveTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const webCastTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'web_spell') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getWebCastTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const dispelTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'dispel_magic') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getDispelTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const mistyStepSquares = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasRiftSpell(inspectedPiece, 'misty_step') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getMistyStepSquares(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const transpositionTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasRiftSpell(inspectedPiece, 'transposition') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    if (abilityMode?.kind === 'transposition' && abilityMode.firstCoord) {
      return getTranspositionSecondTargets(battle, inspectedPiece.uid, abilityMode.firstCoord);
    }
    return getTranspositionFirstTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive, abilityMode]);

  const summonSquares = useMemo(() => {
    if (!selectedPiece || selectedPiece.side !== 'player' || !isPlayerTurnActive || !abilityMode) {
      return [];
    }
    if (abilityMode.kind === 'revive') {
      return getReviveSquares(battle, selectedPiece.uid, abilityMode.capturedUid);
    }
    if (abilityMode.kind === 'raise_skeleton') {
      return getSummonSquares(battle, selectedPiece.uid, 'skeleton');
    }
    if (abilityMode.kind === 'summon_elemental') {
      return getSummonSquares(battle, selectedPiece.uid, 'elemental_pawn');
    }
    if (abilityMode.kind === 'summon_illusion') {
      return getSummonSquares(battle, selectedPiece.uid, 'illusory_queen');
    }
    if (abilityMode.kind === 'summon_stone') {
      return getSummonSquares(battle, selectedPiece.uid, 'stone_pawn');
    }
    if (abilityMode.kind === 'summon_iron') {
      return getSummonSquares(battle, selectedPiece.uid, 'iron_pawn');
    }
    return [];
  }, [battle, selectedPiece, isPlayerTurnActive, abilityMode]);

  const hasteTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !hasPackSpell(inspectedPiece, 'haste') || !canUseSpecialActions) {
      return [];
    }
    return getHasteTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, canUseSpecialActions]);

  const slowCastTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !hasPackSpell(inspectedPiece, 'slow') || !canUseSpecialActions) {
      return [];
    }
    return getSlowCastTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, canUseSpecialActions]);

  const chainLightningTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasPackSpell(inspectedPiece, 'chain_lightning') ||
      !canUseSpecialActions
    ) {
      return [];
    }
    return getChainLightningTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, canUseSpecialActions]);

  const acidArrowTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasPackSpell(inspectedPiece, 'acid_arrow') ||
      !canUseSpecialActions
    ) {
      return [];
    }
    return getAcidArrowTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, canUseSpecialActions]);

  const wallOfStoneTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasPackSpell(inspectedPiece, 'wall_of_stone') ||
      !canUseSpecialActions
    ) {
      return [];
    }
    return getWallOfStoneTargets(battle, inspectedPiece.uid, wallOrientation);
  }, [battle, inspectedPiece, canUseSpecialActions, wallOrientation]);

  const vampiricTouchTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasPackSpell(inspectedPiece, 'vampiric_touch') ||
      !canUseSpecialActions
    ) {
      return [];
    }
    return getVampiricTouchTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, canUseSpecialActions]);

  const mirrorImageTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasPackSpell(inspectedPiece, 'mirror_image') ||
      !canUseSpecialActions
    ) {
      return [];
    }
    return getMirrorImageTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, canUseSpecialActions]);

  const banishmentTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasPackSpell(inspectedPiece, 'banishment') ||
      !canUseSpecialActions
    ) {
      return [];
    }
    return getBanishmentTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, canUseSpecialActions]);

  const engineerFortCoord = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'engineer_ops') ||
      !isPlayerTurnActive
    ) {
      return null;
    }
    return getEngineerBuildFortCoord(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const engineerBridgeSquares = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'engineer_ops') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getEngineerBridgeSquares(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const engineerDemolishTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'engineer_ops') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getEngineerDemolishTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const engineerReloadTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'engineer_ops') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getEngineerReloadTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const mortarShellTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      !hasSpecialSpell(inspectedPiece, 'mortar_shell') ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getMortarShellTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const fireThrowTargets = useMemo(() => {
    if (
      !inspectedPiece ||
      inspectedPiece.side !== 'player' ||
      inspectedPiece.type !== 'fire_thrower' ||
      inspectedPiece.rangedAttacksLeft <= 0 ||
      !isPlayerTurnActive
    ) {
      return [];
    }
    return getFireThrowTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const fearTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'fear_aura') || !isPlayerTurnActive) {
      return [];
    }
    return getFearAuraTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const silenceTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'silence_zone') || !isPlayerTurnActive) {
      return [];
    }
    return getSilenceZoneTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const darknessTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'darkness_zone') || !isPlayerTurnActive) {
      return [];
    }
    return getDarknessZoneTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const iceTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'ice_sheet') || !isPlayerTurnActive) {
      return [];
    }
    return getIceSheetTargets(battle, inspectedPiece.uid, wallOrientation);
  }, [battle, inspectedPiece, isPlayerTurnActive, wallOrientation]);

  const soulLinkTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'soul_link') || !isPlayerTurnActive) {
      return [];
    }
    return getSoulLinkTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const earthquakeTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'earthquake') || !isPlayerTurnActive) {
      return [];
    }
    return getEarthquakeTargets(battle, inspectedPiece.uid, wallOrientation);
  }, [battle, inspectedPiece, isPlayerTurnActive, wallOrientation]);

  const frailtyTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'frailty_curse') || !isPlayerTurnActive) {
      return [];
    }
    return getFrailtyCurseTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const holyPurgeTargets = useMemo(() => {
    if (!inspectedPiece || inspectedPiece.side !== 'player' || !canCastNewPackSpell(battle, inspectedPiece, 'holy_purge') || !isPlayerTurnActive) {
      return [];
    }
    return getHolyPurgeTargets(battle, inspectedPiece.uid);
  }, [battle, inspectedPiece, isPlayerTurnActive]);

  const abilityTargetSet = useMemo(() => {
    const set = new Set<string>();
    if (!abilityMode || battle.activeHastedUid) return set;
    if (
      abilityMode.kind === 'revive' ||
      abilityMode.kind === 'raise_skeleton' ||
      abilityMode.kind === 'summon_elemental' ||
      abilityMode.kind === 'summon_illusion' ||
      abilityMode.kind === 'summon_stone' ||
      abilityMode.kind === 'summon_iron'
    ) {
      for (const sq of summonSquares) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'ranged') {
      for (const sq of rangedTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'magic_arrow') {
      for (const sq of magicArrowTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'magic_bolts') {
      for (const sq of boltTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'magic_storm') {
      for (const opt of stormOptions) set.add(`${opt.center.r},${opt.center.c}`);
    } else if (abilityMode.kind === 'place_trap') {
      for (const sq of trapSquares) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'build_barricade') {
      for (const sq of barricadeSquares) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'cast_ward') {
      for (const sq of wardTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'telepath_mind_control') {
      for (const sq of telepathMindControlTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'telepath_stun') {
      for (const sq of telepathStunTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'telepath_invis') {
      for (const sq of telepathInvisTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'sanctuary') {
      for (const sq of sanctuaryTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'command_retreat') {
      for (const sq of commandRetreatTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'fireball') {
      for (const opt of fireballOptions) set.add(`${opt.center.r},${opt.center.c}`);
    } else if (abilityMode.kind === 'thunderwave') {
      for (const sq of thunderwaveTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'web_spell') {
      for (const sq of webCastTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'dispel_magic') {
      for (const sq of dispelTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'misty_step') {
      for (const sq of mistyStepSquares) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'transposition') {
      for (const sq of transpositionTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'haste') {
      for (const sq of hasteTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'slow') {
      for (const sq of slowCastTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'chain_lightning') {
      for (const sq of chainLightningTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'acid_arrow') {
      for (const sq of acidArrowTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'wall_of_stone') {
      for (const sq of wallOfStoneTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'vampiric_touch') {
      for (const sq of vampiricTouchTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'mirror_image') {
      for (const sq of mirrorImageTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'banishment') {
      for (const sq of banishmentTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'engineer_bridge') {
      for (const sq of engineerBridgeSquares) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'engineer_demolish') {
      for (const sq of engineerDemolishTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'engineer_reload') {
      for (const sq of engineerReloadTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'mortar_shell') {
      for (const sq of mortarShellTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'fire_throw') {
      for (const sq of fireThrowTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'fear_aura') {
      for (const sq of fearTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'silence_zone') {
      for (const sq of silenceTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'darkness_zone') {
      for (const sq of darknessTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'ice_sheet') {
      for (const sq of iceTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'soul_link') {
      for (const sq of soulLinkTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'earthquake') {
      for (const sq of earthquakeTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'frailty_curse') {
      for (const sq of frailtyTargets) set.add(`${sq.r},${sq.c}`);
    } else if (abilityMode.kind === 'holy_purge') {
      for (const sq of holyPurgeTargets) set.add(`${sq.r},${sq.c}`);
    }
    return set;
  }, [
    battle.activeHastedUid,
    abilityMode,
    summonSquares,
    rangedTargets,
    magicArrowTargets,
    boltTargets,
    stormOptions,
    trapSquares,
    barricadeSquares,
    wardTargets,
    telepathMindControlTargets,
    telepathStunTargets,
    telepathInvisTargets,
    sanctuaryTargets,
    commandRetreatTargets,
    fireballOptions,
    thunderwaveTargets,
    webCastTargets,
    dispelTargets,
    mistyStepSquares,
    transpositionTargets,
    hasteTargets,
    slowCastTargets,
    chainLightningTargets,
    acidArrowTargets,
    wallOfStoneTargets,
    vampiricTouchTargets,
    mirrorImageTargets,
    banishmentTargets,
    engineerBridgeSquares,
    engineerDemolishTargets,
    engineerReloadTargets,
    mortarShellTargets,
    fireThrowTargets,
    fearTargets,
    silenceTargets,
    darknessTargets,
    iceTargets,
    soulLinkTargets,
    earthquakeTargets,
    frailtyTargets,
    holyPurgeTargets,
  ]);

  const stormBandPreviewSet = useMemo(() => {
    const set = new Set<string>();
    if (abilityMode?.kind === 'magic_storm') {
      const match = hoveredStormCenter
        ? stormOptions.find((o) => o.center.r === hoveredStormCenter.r && o.center.c === hoveredStormCenter.c)
        : stormOptions[0];
      if (match) {
        for (const sq of match.affectedSquares) set.add(`${sq.r},${sq.c}`);
      }
      return set;
    }
    if (abilityMode?.kind === 'fireball') {
      const match = hoveredStormCenter
        ? fireballOptions.find((o) => o.center.r === hoveredStormCenter.r && o.center.c === hoveredStormCenter.c)
        : fireballOptions[0];
      if (match) {
        for (const sq of match.affectedSquares) set.add(`${sq.r},${sq.c}`);
      }
      return set;
    }
    if (
      (abilityMode?.kind === 'web_spell' ||
        abilityMode?.kind === 'slow' ||
        abilityMode?.kind === 'mortar_shell' ||
        abilityMode?.kind === 'fear_aura' ||
        abilityMode?.kind === 'silence_zone' ||
        abilityMode?.kind === 'darkness_zone' ||
        abilityMode?.kind === 'holy_purge') &&
      hoveredStormCenter
    ) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const sr = hoveredStormCenter.r + dr;
          const sc = hoveredStormCenter.c + dc;
          if (sr >= 0 && sr < BOARD_ROWS && sc >= 0 && sc < BOARD_COLS) {
            set.add(`${sr},${sc}`);
          }
        }
      }
      return set;
    }
    if ((abilityMode?.kind === 'wall_of_stone' || abilityMode?.kind === 'ice_sheet') && hoveredStormCenter) {
      for (const sq of getWallLineCoords(hoveredStormCenter, wallOrientation)) {
        if (sq.r >= 0 && sq.r < BOARD_ROWS && sq.c >= 0 && sq.c < BOARD_COLS) {
          set.add(`${sq.r},${sq.c}`);
        }
      }
      return set;
    }
    if (abilityMode?.kind === 'earthquake' && hoveredStormCenter) {
      for (const sq of getEarthquakeLineCoords(hoveredStormCenter, wallOrientation)) {
        if (sq.r >= 0 && sq.r < BOARD_ROWS && sq.c >= 0 && sq.c < BOARD_COLS) {
          set.add(`${sq.r},${sq.c}`);
        }
      }
      return set;
    }
    return set;
  }, [abilityMode, hoveredStormCenter, stormOptions, fireballOptions, wallOrientation]);

  const enemyCapturedList = useMemo(
    () => battle.captured.filter((p) => p.side === 'enemy'),
    [battle.captured]
  );

  const playerCapturedList = useMemo(
    () => battle.captured.filter((p) => p.side === 'player'),
    [battle.captured]
  );

  // Trigger outcome resolution if battle already ended
  useEffect(() => {
    if (battle.outcome && !report) {
      onBattleResolved(battle);
    }
  }, [battle, report, onBattleResolved]);

  // Run AI turn automatically when it is enemy's turn
  useEffect(() => {
    if (battle.turn !== 'enemy' || battle.outcome || report) return;

    const timer = window.setTimeout(() => {
      const action = chooseAIMove(battle);
      if (!action) return;

      let nextState: BattleState;
      if (action.kind === 'move') {
        const res = applyMove(battle, action.move, true);
        nextState = res.state;
        if (res.didDepart) soundEngine.playCoin();
        else if (res.didRetreat) soundEngine.playRetreat();
        else if (res.didCapture) soundEngine.playCapture();
        else soundEngine.playMove();
        if (res.gaveCheck) soundEngine.playCheck();
      } else if (action.kind === 'revive') {
        nextState = applyRevive(
          battle,
          action.healerUid,
          action.capturedUid,
          action.target,
          true
        );
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'ranged') {
        const res = applyRangedAttack(battle, action.shooterUid, action.target, true);
        nextState = res.state;
        if (res.didRetreat) soundEngine.playRetreat();
        else if (res.didCapture) soundEngine.playCapture();
        else soundEngine.playMove();
        if (res.gaveCheck) soundEngine.playCheck();
      } else if (action.kind === 'magic_arrow') {
        const res = applyMagicArrow(battle, action.archerUid, action.target, true);
        nextState = res.state;
        if (res.didRetreat) soundEngine.playRetreat();
        else if (res.didCapture) soundEngine.playCapture();
        else soundEngine.playMove();
        if (res.gaveCheck) soundEngine.playCheck();
      } else if (action.kind === 'summon') {
        nextState = applySummon(
          battle,
          action.casterUid,
          action.spawnType,
          action.target,
          action.source,
          true
        );
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'trap') {
        nextState = applyPlaceTrap(battle, action.trapperUid, action.target, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'barricade') {
        nextState = applyBuildBarricade(battle, action.builderUid, action.target, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'ward') {
        nextState = applyCastWard(battle, action.mageUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'telepath_mind_control') {
        nextState = applyTelepathMindControl(battle, action.telepathUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'telepath_stun') {
        nextState = applyTelepathStun(battle, action.telepathUid, action.target, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'telepath_invis') {
        nextState = applyTelepathInvis(battle, action.telepathUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'storm') {
        nextState = applyMagicStorm(battle, action.mageUid, action.center, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'sanctuary') {
        nextState = applySanctuary(battle, action.casterUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'command_retreat') {
        nextState = applyCommandRetreat(battle, action.casterUid, action.target, true);
        soundEngine.playRetreat();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'fireball') {
        nextState = applyFireball(battle, action.casterUid, action.center, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'thunderwave') {
        nextState = applyThunderwave(battle, action.casterUid, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'web_spell') {
        nextState = applyWebSpell(battle, action.casterUid, action.center, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'dispel_magic') {
        nextState = applyDispelMagic(battle, action.casterUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'misty_step') {
        nextState = applyMistyStep(battle, action.casterUid, action.target, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'transposition') {
        nextState = applyTransposition(battle, action.casterUid, action.first, action.second, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'haste') {
        nextState = applyHaste(battle, action.casterUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'slow') {
        nextState = applySlowSpell(battle, action.casterUid, action.center, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'chain_lightning') {
        nextState = applyChainLightning(battle, action.casterUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'acid_arrow') {
        nextState = applyAcidArrow(battle, action.casterUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'wall_of_stone') {
        nextState = applyWallOfStone(battle, action.casterUid, action.center, action.orientation, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'vampiric_touch') {
        nextState = applyVampiricTouch(battle, action.casterUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'mirror_image') {
        nextState = applyMirrorImage(battle, action.casterUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'banishment') {
        nextState = applyBanishment(battle, action.casterUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'engineer_fort') {
        nextState = applyEngineerBuildFort(battle, action.engineerUid, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'engineer_bridge') {
        nextState = applyEngineerBuildBridge(battle, action.engineerUid, action.target, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'engineer_demolish') {
        nextState = applyEngineerDemolish(battle, action.engineerUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'engineer_reload') {
        nextState = applyEngineerReload(battle, action.engineerUid, action.target, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'mortar_shell') {
        nextState = applyMortarShell(battle, action.mortarUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'horn_rhythm') {
        nextState = applyToggleHornRhythm(battle, action.hornUid, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'entrench_toggle') {
        nextState = applyToggleEntrench(battle, action.unitUid, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'fire_throw') {
        nextState = applyFireThrow(battle, action.unitUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'fear_aura') {
        nextState = applyFearAura(battle, action.casterUid, action.center, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'silence_zone') {
        nextState = applySilenceZone(battle, action.casterUid, action.center, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'darkness_zone') {
        nextState = applyDarknessZone(battle, action.casterUid, action.center, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'ice_sheet') {
        nextState = applyIceSheet(battle, action.casterUid, action.center, action.orientation, true);
        soundEngine.playMove();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'soul_link') {
        nextState = applySoulLink(battle, action.casterUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'earthquake') {
        nextState = applyEarthquake(battle, action.casterUid, action.center, action.orientation, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'frailty_curse') {
        nextState = applyFrailtyCurse(battle, action.casterUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      } else if (action.kind === 'holy_purge') {
        nextState = applyHolyPurge(battle, action.casterUid, action.center, true);
        soundEngine.playRevive();
        if (nextState.inCheck) soundEngine.playCheck();
      } else {
        nextState = applyMagicBolts(battle, action.warlockUid, action.target, true);
        soundEngine.playCapture();
        if (nextState.inCheck) soundEngine.playCheck();
      }

      if (nextState.outcome === 'victory') soundEngine.playVictory();
      else if (nextState.outcome === 'defeat_checkmate') soundEngine.playDefeat();

      onUpdateBattle(nextState);
      if (nextState.outcome) {
        onBattleResolved(nextState);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [battle, report, onUpdateBattle, onBattleResolved]);

  const finishPlayerAction = (nextState: BattleState) => {
    if (nextState.outcome === 'victory') soundEngine.playVictory();
    else if (nextState.outcome === 'defeat_checkmate') soundEngine.playDefeat();

    setSelectedUid(nextState.turn === 'player' && nextState.activeHastedUid ? nextState.activeHastedUid : null);
    setAbilityMode(null);
    setHoveredStormCenter(null);
    setPendingPromotionMove(null);
    onUpdateBattle(nextState);
    if (nextState.outcome) {
      onBattleResolved(nextState);
    }
  };

  const executePlayerMove = (move: ChessMove) => {
    const res = applyMove(battle, move, true);
    if (res.didDepart) soundEngine.playCoin();
    else if (res.didRetreat) soundEngine.playRetreat();
    else if (res.didPromote || res.didReverse) soundEngine.playPromote();
    else if (res.didCapture) soundEngine.playCapture();
    else soundEngine.playMove();

    if (res.gaveCheck) soundEngine.playCheck();
    finishPlayerAction(res.state);
  };

  // Clear queue if battle switches to a different district or finishes
  useEffect(() => {
    setPlannedMoves([]);
    setPlanMode(false);
    setPlanAutoRun(false);
    setPlanNotice(null);
  }, [battle.districtId, battle.provinceId]);

  useEffect(() => {
    if (battle.outcome) {
      setPlanAutoRun(false);
      setPlanMode(false);
    }
  }, [battle.outcome]);

  const executeNextPlannedMove = (keepAutoRun: boolean) => {
    if (battle.turn !== 'player' || battle.outcome || report || pendingPromotionMove) return;
    if (plannedMoves.length === 0) {
      setPlanAutoRun(false);
      return;
    }
    const [head, ...rest] = plannedMoves;
    const livePiece = battle.pieces.find((p) => p.uid === head.pieceUid);
    if (!livePiece || livePiece.side !== 'player') {
      setPlanAutoRun(false);
      setPlanNotice(`План зупинено: ${head.pieceName} більше не на полі (побито, у вигнанні або перейшла до ворога).`);
      return;
    }
    if (battle.activeHastedUid && battle.activeHastedUid !== head.pieceUid) {
      setPlanAutoRun(false);
      setPlanNotice('План на паузі: завершіть 2-й хід прискореної фігури.');
      return;
    }
    const liveLegal = generateLegalMovesForPiece(battle, livePiece.uid, false);
    const matched = liveLegal.find(
      (m) =>
        m.from.r === head.from.r &&
        m.from.c === head.from.c &&
        m.to.r === head.to.r &&
        m.to.c === head.to.c
    );
    if (!matched) {
      setPlanAutoRun(false);
      setPlanNotice(
        `План зупинено: хід ${head.pieceName} (${formatCoord(head.from.r, head.from.c)}→${formatCoord(head.to.r, head.to.c)}) зараз недоступний.`
      );
      return;
    }
    setPlannedMoves(rest);
    setPlanNotice(null);
    if (rest.length === 0 && keepAutoRun) {
      setPlanAutoRun(false);
    }
    if (needsPromotion(livePiece, matched.to.r)) {
      setPlanAutoRun(false);
      setPendingPromotionMove({ move: matched, piece: livePiece });
      return;
    }
    executePlayerMove(matched);
  };

  useEffect(() => {
    if (!planAutoRun || planMode || battle.turn !== 'player' || battle.outcome || report || pendingPromotionMove) {
      return;
    }
    if (plannedMoves.length === 0) {
      setPlanAutoRun(false);
      return;
    }
    const timer = window.setTimeout(() => {
      executeNextPlannedMove(true);
    }, 360);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planAutoRun, planMode, battle, report, pendingPromotionMove, plannedMoves]);

  const executePlayerAbilityAt = (coord: Coord) => {
    if (!selectedPiece || !abilityMode) return;

    if (abilityMode.kind === 'revive') {
      const nextState = applyRevive(battle, selectedPiece.uid, abilityMode.capturedUid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'ranged') {
      const res = applyRangedAttack(battle, selectedPiece.uid, coord, true);
      if (res.didRetreat) soundEngine.playRetreat();
      else if (res.didCapture) soundEngine.playCapture();
      else soundEngine.playMove();
      if (res.gaveCheck) soundEngine.playCheck();
      finishPlayerAction(res.state);
      return;
    }

    if (abilityMode.kind === 'magic_arrow') {
      const res = applyMagicArrow(battle, selectedPiece.uid, coord, true);
      if (res.didRetreat) soundEngine.playRetreat();
      else if (res.didCapture) soundEngine.playCapture();
      else soundEngine.playMove();
      if (res.gaveCheck) soundEngine.playCheck();
      finishPlayerAction(res.state);
      return;
    }

    if (abilityMode.kind === 'raise_skeleton') {
      const nextState = applySummon(
        battle,
        selectedPiece.uid,
        'skeleton',
        coord,
        abilityMode.source,
        true
      );
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'summon_elemental') {
      const nextState = applySummon(battle, selectedPiece.uid, 'elemental_pawn', coord, undefined, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'summon_illusion') {
      const nextState = applySummon(battle, selectedPiece.uid, 'illusory_queen', coord, undefined, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'summon_stone') {
      const nextState = applySummon(battle, selectedPiece.uid, 'stone_pawn', coord, undefined, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'summon_iron') {
      const nextState = applySummon(battle, selectedPiece.uid, 'iron_pawn', coord, undefined, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'place_trap') {
      const nextState = applyPlaceTrap(battle, selectedPiece.uid, coord, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'build_barricade') {
      const nextState = applyBuildBarricade(battle, selectedPiece.uid, coord, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'cast_ward') {
      const nextState = applyCastWard(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'telepath_mind_control') {
      const nextState = applyTelepathMindControl(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'telepath_stun') {
      const nextState = applyTelepathStun(battle, selectedPiece.uid, coord, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'telepath_invis') {
      const nextState = applyTelepathInvis(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'magic_storm') {
      const nextState = applyMagicStorm(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'magic_bolts') {
      const nextState = applyMagicBolts(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'sanctuary') {
      const nextState = applySanctuary(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'command_retreat') {
      const nextState = applyCommandRetreat(battle, selectedPiece.uid, coord, true);
      soundEngine.playRetreat();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'fireball') {
      const nextState = applyFireball(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'thunderwave') {
      const nextState = applyThunderwave(battle, selectedPiece.uid, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'web_spell') {
      const nextState = applyWebSpell(battle, selectedPiece.uid, coord, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'dispel_magic') {
      const nextState = applyDispelMagic(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'misty_step') {
      const nextState = applyMistyStep(battle, selectedPiece.uid, coord, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'transposition') {
      if (!abilityMode.firstCoord) {
        setAbilityMode({ kind: 'transposition', firstCoord: coord });
        return;
      }
      const nextState = applyTransposition(
        battle,
        selectedPiece.uid,
        abilityMode.firstCoord,
        coord,
        true
      );
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'haste') {
      const nextState = applyHaste(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'slow') {
      const nextState = applySlowSpell(battle, selectedPiece.uid, coord, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'chain_lightning') {
      const nextState = applyChainLightning(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'acid_arrow') {
      const nextState = applyAcidArrow(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'wall_of_stone') {
      const nextState = applyWallOfStone(battle, selectedPiece.uid, coord, wallOrientation, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'vampiric_touch') {
      const nextState = applyVampiricTouch(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'mirror_image') {
      const nextState = applyMirrorImage(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'banishment') {
      const nextState = applyBanishment(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'engineer_bridge') {
      const nextState = applyEngineerBuildBridge(battle, selectedPiece.uid, coord, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'engineer_demolish') {
      const nextState = applyEngineerDemolish(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'engineer_reload') {
      const nextState = applyEngineerReload(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'mortar_shell') {
      const nextState = applyMortarShell(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'fire_throw') {
      const nextState = applyFireThrow(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'fear_aura') {
      const nextState = applyFearAura(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'silence_zone') {
      const nextState = applySilenceZone(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'darkness_zone') {
      const nextState = applyDarknessZone(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'ice_sheet') {
      const nextState = applyIceSheet(battle, selectedPiece.uid, coord, wallOrientation, true);
      soundEngine.playMove();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'soul_link') {
      const nextState = applySoulLink(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'earthquake') {
      const nextState = applyEarthquake(battle, selectedPiece.uid, coord, wallOrientation, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'frailty_curse') {
      const nextState = applyFrailtyCurse(battle, selectedPiece.uid, coord, true);
      soundEngine.playCapture();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
      return;
    }

    if (abilityMode.kind === 'holy_purge') {
      const nextState = applyHolyPurge(battle, selectedPiece.uid, coord, true);
      soundEngine.playRevive();
      if (nextState.inCheck) soundEngine.playCheck();
      finishPlayerAction(nextState);
    }
  };

  const handleSquareClick = (r: number, c: number) => {
    if (battle.outcome || pendingPromotionMove) return;

    const key = `${r},${c}`;

    // Planning Mode: click virtual piece & destination to queue sequential moves
    if (planMode) {
      const move = legalMoveByTarget.get(key);
      if (move && selectedPiece) {
        const nextItem: PlannedMoveItem = {
          id: planSeq,
          pieceUid: selectedPiece.uid,
          pieceType: selectedPiece.type,
          pieceName: selectedPiece.name,
          from: { r: move.from.r, c: move.from.c },
          to: { r: move.to.r, c: move.to.c },
          isCaptureHint: Boolean(move.capturedUid || move.destroyBarricadeId),
        };
        setPlanSeq((prev) => prev + 1);
        setPlannedMoves((prev) => [...prev, nextItem]);
        setPlanNotice(null);
        // Keep the same piece selected so players can chain consecutive moves smoothly
        setSelectedUid(selectedPiece.uid);
        soundEngine.playMove();
        return;
      }

      const occVirtual = planningPieceByPos.get(key);
      if (occVirtual) {
        setInspectPieceUid(occVirtual.uid);
        if (occVirtual.side === 'player') {
          setSelectedUid(occVirtual.uid === selectedUid ? null : occVirtual.uid);
        } else {
          setSelectedUid(null);
        }
      } else {
        setSelectedUid(null);
      }
      return;
    }

    if (battle.turn !== 'player') return;

    if (abilityMode && !battle.activeHastedUid && abilityTargetSet.has(key)) {
      executePlayerAbilityAt({ r, c });
      return;
    }

    // If executing a legal move from selected piece
    const move = legalMoveByTarget.get(key);
    if (move && selectedPiece) {
      if (needsPromotion(selectedPiece, move.to.r)) {
        setPendingPromotionMove({ move, piece: selectedPiece });
      } else {
        executePlayerMove(move);
      }
      return;
    }

    if (battle.activeHastedUid) {
      setSelectedUid(battle.activeHastedUid);
      setInspectPieceUid(battle.activeHastedUid);
      return;
    }

    // Otherwise select/inspect a piece on that square
    const occ = pieceByPos.get(key);
    setAbilityMode(null);
    setHoveredStormCenter(null);
    if (occ) {
      setInspectPieceUid(occ.uid);
      if (occ.side === 'player') {
        setSelectedUid(occ.uid === selectedUid ? null : occ.uid);
      } else {
        setSelectedUid(null);
      }
    } else {
      setSelectedUid(null);
    }
  };

  const handleConfirmRetreat = () => {
    setConfirmRetreatOpen(false);
    const finished = retreatBattle(battle);
    onUpdateBattle(finished);
    onBattleResolved(finished);
  };

  const handleTogglePlanMode = () => {
    setAbilityMode(null);
    setHoveredStormCenter(null);
    setPlanMode((prev) => {
      const next = !prev;
      if (next) {
        setPlanAutoRun(false);
        setPlanNotice(null);
      }
      return next;
    });
  };

  const handleStartPlanAutoRun = () => {
    if (plannedMoves.length === 0 || battle.outcome) return;
    setPlanMode(false);
    setAbilityMode(null);
    setHoveredStormCenter(null);
    setPlanNotice(null);
    setPlanAutoRun(true);
  };

  const handleRemovePlannedMove = (index: number) => {
    setPlannedMoves((prev) => {
      const removed = prev[index];
      if (!removed) return prev;
      const next: PlannedMoveItem[] = [];
      let blockedPieceUid: string | null = removed.pieceUid;
      let expectedFrom: Coord = removed.to;
      for (let i = 0; i < prev.length; i++) {
        if (i === index) continue;
        const item = prev[i];
        if (
          i > index &&
          blockedPieceUid &&
          item.pieceUid === blockedPieceUid &&
          item.from.r === expectedFrom.r &&
          item.from.c === expectedFrom.c
        ) {
          expectedFrom = item.to;
          continue;
        }
        next.push(item);
      }
      if (next.length === 0) {
        setPlanAutoRun(false);
      }
      return next;
    });
    setPlanNotice(null);
  };

  const promotionChoices: PieceType[] = pendingPromotionMove
    ? getPromotionChoices(pendingPromotionMove.piece.type)
    : [];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-y-contain lg:flex-row lg:overflow-hidden">
      {/* Main Chessboard Stage */}
      <div className="flex shrink-0 flex-col items-center justify-start p-3 sm:p-4 lg:min-h-0 lg:flex-1 lg:justify-center lg:overflow-y-auto lg:p-6">
        {/* Top Battle Bar */}
        <div className="mb-3 flex w-full max-w-[660px] flex-wrap items-center justify-between gap-2 rounded border border-[#2D261F] bg-[#16120F] px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-display text-lg font-bold text-[#F5ECD9] sm:text-xl">
                {district?.name ?? province?.name ?? 'Бій'}
              </h1>
              <span className="truncate text-xs font-medium text-[#9E917B]">
                · {province?.name} ({kingdom?.shortName}) · {battle.isRaid ? 'Рейд' : 'Штурм'}
                {(battle.rivers?.length ?? 0) > 0 ? ' · Річка' : ''}
                {(battle.hills?.length ?? 0) > 0 ? ' · Пагорби' : ''}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
              <span
                className={`font-medium ${
                  battle.turn === 'player' ? 'text-[#DFC082]' : 'text-[#A89A83]'
                }`}
              >
                {battle.outcome
                  ? 'Бій завершено'
                  : battle.turn === 'player'
                    ? `Ваш хід · Хід ${battle.turnNumber}`
                    : 'Ворог обмірковує хід…'}
              </span>
              {battle.inCheck && !battle.outcome && (
                <span className="inline-flex items-center gap-1 font-semibold text-[#E56C6C]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {battle.inCheck === 'player' ? 'Шах вашому Королю!' : 'Шах ворогу!'}
                </span>
              )}
              {(battle.battleGoldEarned ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#DFC082]">
                  <Coins className="h-3.5 w-3.5" />
                  +{battle.battleGoldEarned} з.
                </span>
              )}
              {(battle.banishedPieces?.length ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-[#C5B2F2] tabular-nums">
                  <Hourglass className="h-3.5 w-3.5" />
                  У вигнанні:{' '}
                  {battle.banishedPieces!
                    .map((bp) => `${PIECE_DEFS[bp.piece.type].shortName} (${Math.max(1, Math.ceil(bp.turnsLeft / 2))} р.)`)
                    .join(', ')}
                </span>
              )}
            </div>
          </div>

          {!battle.outcome && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReferenceOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#3D342A] bg-[#1F1A15] px-3 py-1.5 text-xs font-semibold text-[#D2C4AC] transition-colors hover:border-[#635340] hover:bg-[#2A231B] whitespace-nowrap"
                title="Відкрити довідку всіх фігур"
              >
                <BookMarked className="h-3.5 w-3.5" />
                <span>Довідка</span>
              </button>
              <button
                type="button"
                onClick={handleTogglePlanMode}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  planMode
                    ? 'border-[#DFB858] bg-[#332711] text-[#FBE6A4]'
                    : plannedMoves.length > 0
                      ? 'border-[#7D6633] bg-[#241C11] text-[#E6CE8E] hover:border-[#A8863E] hover:bg-[#2E2415]'
                      : 'border-[#3D342A] bg-[#1F1A15] text-[#D2C4AC] hover:border-[#635340] hover:bg-[#2A231B]'
                }`}
                aria-pressed={planMode}
                title="Планувати послідовність ходів"
              >
                <ListOrdered className="h-3.5 w-3.5" />
                <span>План</span>
                {plannedMoves.length > 0 && (
                  <span className="ml-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#DFC082] px-1 font-mono text-[10px] font-bold text-[#1A140C] tabular-nums">
                    {plannedMoves.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRetreatOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#4D342E] bg-[#211614] px-3 py-1.5 text-xs font-semibold text-[#E5B8B2] transition-colors hover:border-[#784940] hover:bg-[#2C1B18] whitespace-nowrap"
              >
                <Flag className="h-3.5 w-3.5" />
                Відступити
              </button>
            </div>
          )}
        </div>

        {/* Move Planner Mode / Auto-Run / Notice Banners */}
        {planMode && !battle.outcome && (
          <div className="mb-2.5 flex w-full max-w-[660px] flex-wrap items-center justify-between gap-2 rounded border border-[#A88234] bg-[#261E0E] px-3.5 py-2 text-xs text-[#F5DE9B]">
            <span className="inline-flex items-center gap-2">
              <ListOrdered className="h-4 w-4 shrink-0 text-[#F2C85B]" />
              <span>
                Режим планування: обирайте свої фігури та ставте ходи по черзі (можна складати кілька ходів для однієї фігури).
              </span>
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {plannedMoves.length > 0 && (
                <button
                  type="button"
                  onClick={handleStartPlanAutoRun}
                  className="inline-flex items-center gap-1 rounded border border-[#DFB858] bg-[#3E2F12] px-2.5 py-1 font-semibold text-[#FBE8AE] hover:bg-[#4F3C18]"
                >
                  <Play className="h-3 w-3" />
                  Виконати
                </button>
              )}
              <button
                type="button"
                onClick={() => setPlanMode(false)}
                className="rounded border border-[#8A6D30] px-2.5 py-1 font-medium text-[#F5DE9B] hover:bg-[#362A14]"
              >
                Готово
              </button>
            </div>
          </div>
        )}

        {!planMode && planAutoRun && !battle.outcome && (
          <div className="mb-2.5 flex w-full max-w-[660px] items-center justify-between gap-2 rounded border border-[#4E7A5F] bg-[#14241B] px-3.5 py-2 text-xs text-[#CBEAD8]">
            <span className="inline-flex items-center gap-2">
              <Play className="h-3.5 w-3.5 shrink-0 text-[#72D0A0]" />
              <span>
                Автовиконання плану: залишилось <strong className="font-mono tabular-nums">{plannedMoves.length}</strong> ход.
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPlanAutoRun(false)}
              className="inline-flex items-center gap-1 rounded border border-[#4E7A5F] px-2.5 py-1 font-medium text-[#CBEAD8] hover:bg-[#1E3628]"
            >
              <Pause className="h-3 w-3" />
              Пауза
            </button>
          </div>
        )}

        {planNotice && (
          <div className="mb-2.5 flex w-full max-w-[660px] items-center justify-between gap-2 rounded border border-[#8F5A34] bg-[#291B12] px-3.5 py-2 text-xs text-[#F2C7A2]">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#E89B5B]" />
              <span>{planNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setPlanNotice(null)}
              className="rounded p-1 text-[#D4A780] hover:bg-[#3B2618] hover:text-[#F8DEC4]"
              aria-label="Сховати повідомлення"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Haste 2nd Move Banner */}
        {isPlayerTurnActive && activeHastedPiece && (
          <div className="mb-2.5 flex w-full max-w-[660px] items-center gap-2.5 rounded border border-[#A88234] bg-[#29200E] px-3.5 py-2 text-xs font-medium text-[#F7E09E]">
            <Hourglass className="h-4 w-4 shrink-0 text-[#F2C85B]" />
            <span>
              Прискорення: {PIECE_DEFS[activeHastedPiece.type].name} {activeHastedPiece.name} робить 2-й хід! (Після ривка 1 хід втоми.)
            </span>
          </div>
        )}

        {/* Active Ability / Summon Banner */}
        {abilityMode && (
          <div className="mb-2.5 flex w-full max-w-[660px] items-center justify-between gap-3 rounded border border-[#3E6A52] bg-[#14251C] px-3.5 py-2 text-xs text-[#CBEAD9]">
            <span className="inline-flex items-center gap-2">
              <Wand2 className="h-4 w-4 shrink-0 text-[#72D0A0]" />
              {abilityMode.kind === 'revive' &&
                'Оберіть підсвічену зеленим клітинку, щоб повернути союзника у стрій (пропускає хід).'}
              {abilityMode.kind === 'raise_skeleton' &&
                `Оберіть підсвічену клітинку, щоб підняти Скелета («${abilityMode.source.label}»).`}
              {abilityMode.kind === 'summon_elemental' &&
                'Оберіть підсвічену клітинку, щоб викликати Елементального пішака.'}
              {abilityMode.kind === 'summon_illusion' &&
                'Оберіть підсвічену клітинку, щоб викликати Ілюзорного ферзя.'}
              {abilityMode.kind === 'summon_stone' &&
                'Оберіть підсвічену клітинку, щоб створити Кам’яного пішака (2 удари).'}
              {abilityMode.kind === 'summon_iron' &&
                'Оберіть підсвічену клітинку, щоб створити Залізного пішака (3 удари).'}
              {abilityMode.kind === 'place_trap' &&
                'Оберіть вільну клітинку в радіусі 2 для встановлення прихованої пастки.'}
              {abilityMode.kind === 'build_barricade' &&
                'Оберіть суміжну вільну клітинку для зведення загородження.'}
              {abilityMode.kind === 'cast_ward' &&
                'Оберіть союзну фігуру, щоб накласти на неї +2 магічні захисти (відступає при ударі).'}
              {abilityMode.kind === 'telepath_mind_control' &&
                'Оберіть ворожу фігуру (крім лідера), щоб переманити її на свій бік.'}
              {abilityMode.kind === 'telepath_stun' &&
                'Оберіть ворожу фігуру (крім лідера), щоб скувати її на місці на 4 ходи.'}
              {abilityMode.kind === 'telepath_invis' &&
                'Оберіть союзну фігуру, щоб зробити її невидимою на 4 ходи (не можна побити).'}
              {abilityMode.kind === 'ranged' &&
                `Оберіть ворога в радіусі атаки для пострілу (d20 ≥ ${RANGED_HIT_DC} на влучання).`}
              {abilityMode.kind === 'magic_arrow' &&
                'Оберіть ворога в радіусі 4 для закляття «Магічна стріла».'}
              {abilityMode.kind === 'magic_storm' &&
                `Оберіть підсвічений центр Магічного шторму (ряд із 3 клітинок, кидок d20 проти Скл. ${MAGIC_STORM_DC}).`}
              {abilityMode.kind === 'magic_bolts' &&
                `Оберіть ворога у радіусі 2 клітинок для удару 3 магічними стрілами (3×d20 проти Скл. ${WARLOCK_BOLTS_DC}).`}
              {abilityMode.kind === 'sanctuary' &&
                `Оберіть союзника: накладе Святилище на 1 раунд (ворог кидає d20 ≥ ${SANCTUARY_DC}, щоб влучити).`}
              {abilityMode.kind === 'command_retreat' &&
                `Оберіть ворога у радіусі 3: Наказ відступити змусить його відійти (d20 ≥ ${COMMAND_DC}, без вільних клітин — оглушення).`}
              {abilityMode.kind === 'fireball' &&
                `Оберіть центр Вогняної кулі 3×3 (радіус 5): випалює павутину, пастки та загородження, d20 ≥ ${FIREBALL_DC}.`}
              {abilityMode.kind === 'thunderwave' &&
                `Натисніть на сусіднього ворога або підтвердіть удар у панелі: Хвиля грому 3×3 (d20 < ${THUNDERWAVE_DC} — відкидання на 2 кл.).`}
              {abilityMode.kind === 'web_spell' &&
                `Оберіть центр Павутини 3×3 (радіус 3): блокує ковзання фігур і заплутує при d20 < ${WEB_DC}.`}
              {abilityMode.kind === 'dispel_magic' &&
                'Оберіть ціль у радіусі 4: Розвіювання чар знімає ефекти та знищує приклики, павутину, пастки чи загородження.'}
              {abilityMode.kind === 'misty_step' &&
                'Оберіть вільну клітинку в радіусі 3 для телепорту «Туманний крок».'}
              {abilityMode.kind === 'transposition' &&
                (abilityMode.firstCoord
                  ? `Оберіть другого союзника в радіусі 4 від мага (крім ${formatCoord(abilityMode.firstCoord.r, abilityMode.firstCoord.c)}), щоб поміняти їх місцями.`
                  : 'Крок 1/2: оберіть першого союзника (крім лідера) у радіусі 4 для обміну місцями.')}
              {abilityMode.kind === 'haste' &&
                'Оберіть союзника (крім лідера) у радіусі 3: отримає Прискорення (подвійний хід наступним рухом, потім 1 хід втоми).'}
              {abilityMode.kind === 'slow' &&
                'Оберіть центр зони Сповільнення 3×3 (радіус 4): на 3 раунди обмежує ковзання ворога до 2 клітинок і блокує дальні постріли.'}
              {abilityMode.kind === 'chain_lightning' &&
                `Оберіть першого ворога у радіусі 4: Ланцюгова блискавка перескакує ще на 2 ворогів (Скл. ${CHAIN_LIGHTNING_DCS.join(' / ')}).`}
              {abilityMode.kind === 'acid_arrow' &&
                `Оберіть ворога у радіусі 4: Кислотна стріла (d20 < ${ACID_ARROW_DC} або роз’їдає 2 ходи наприкінці ходу цілі).`}
              {abilityMode.kind === 'wall_of_stone' &&
                `Оберіть центр Кам’яної стіни з 3 блоків (орієнтація: ${wallOrientation === 'h' ? 'Горизонтальна ↔' : 'Вертикальна ↕'}).`}
              {abilityMode.kind === 'vampiric_touch' &&
                `Оберіть суміжного ворога: Вампірський дотик (d20 < ${VAMPIRIC_DC}) забирає ціль і лікує 1 рану або дає +1 захист.`}
              {abilityMode.kind === 'mirror_image' &&
                'Оберіть союзника (крім лідера) у радіусі 3: створює 3 дзеркальні двійники на 4 ходи (d20 ≤ 12 поглинає удар).'}
              {abilityMode.kind === 'banishment' &&
                `Оберіть ворога (крім лідера) у радіусі 4: Вигнання (d20 < ${BANISHMENT_DC}) прибирає ціль у потойбіччя на 2 раунди.`}
              {abilityMode.kind === 'engineer_bridge' &&
                'Оберіть суміжну клітинку річки, щоб навести понтонний міст для вільного переходу військ.'}
              {abilityMode.kind === 'engineer_demolish' &&
                'Оберіть суміжну ворожу пастку, загородження або редут, щоб безпечно їх знешкодити.'}
              {abilityMode.kind === 'engineer_reload' &&
                'Оберіть суміжну союзну мортиру (закріпить лафет і +1 залп) або стрільця (+1 постріл).'}
              {abilityMode.kind === 'mortar_shell' &&
                `Оберіть ціль на відстані 3–6 (на пагорбі +1): 3×3 залп мортири ігнорує редут, руйнує укріплення та сіє осколки (Скл. ${MORTAR_DC} / 14).`}
              {abilityMode.kind === 'fire_throw' &&
                `Оберіть клітинку в радіусі 2 (на пагорбі +1): спалює ворожі загородження/редути, збиває окоп і лафет та залишає вогонь на 2 ходи (d20 < ${FIRE_DC}).`}
              {abilityMode.kind === 'fear_aura' &&
                `Оберіть центр Жаху 3×3 (рад. 4): вороги (крім лідерів, берсерків і під прапором) при d20 < ${FEAR_DC} тікають на 1 кл. назад і впадають у паніку на 2 ходи.`}
              {abilityMode.kind === 'silence_zone' &&
                'Оберіть центр Безмов’я 3×3 (рад. 4): на 2 раунди блокує закляття, порох (аркебуза/пластун), магічну стрілу і залп мортири.'}
              {abilityMode.kind === 'darkness_zone' &&
                'Оберіть центр Завіси темряви 3×3 (рад. 4): на 2 раунди блокує всі дальні постріли в зону, із зони та крізь неї.'}
              {abilityMode.kind === 'ice_sheet' &&
                `Оберіть центр Ожеледиці (3 кл., орієнтація: ${wallOrientation === 'h' ? '↔ Гориз.' : '↕ Верт.'}): гасить вогонь; не-летючі фігури ковзають на 1 кл. далі.`}
              {abilityMode.kind === 'soul_link' &&
                `Оберіть ворога (крім лідера) з сусіднім ворогом: пов’язує пару на 2 ходи — при ударі по одному другий перевіряє d20 < ${SOUL_LINK_DC} на каскадну шкоду.`}
              {abilityMode.kind === 'earthquake' &&
                `Оберіть центр Землетрусу (4 кл., ${wallOrientation === 'h' ? '↔ Гориз.' : '↕ Верт.'}): руйнує редути й барикади, збиває окоп/лафет і приголомшує (d20 < ${EARTHQUAKE_DC}).`}
              {abilityMode.kind === 'frailty_curse' &&
                'Оберіть ворога (рад. 4): Прокляття крихкості (-3 до d20, вимикає стіну щитів/черепаху/відступ щитом і +1 шкоди) на 2 ходи.'}
              {abilityMode.kind === 'holy_purge' &&
                `Оберіть центр Вогню очищення 3×3 (рад. 4): знімає дебафи з союзників, прибирає ворожі зони та розвіює прикликів (d20 < ${HOLY_PURGE_DC}).`}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {(abilityMode.kind === 'wall_of_stone' ||
                abilityMode.kind === 'ice_sheet' ||
                abilityMode.kind === 'earthquake') && (
                <button
                  type="button"
                  onClick={() => setWallOrientation((prev) => (prev === 'h' ? 'v' : 'h'))}
                  className="rounded border border-[#A6874E] bg-[#292014] px-2.5 py-1 font-medium text-[#F5DFB0] hover:bg-[#362A1A]"
                >
                  {wallOrientation === 'h' ? '↔ Гориз.' : '↕ Верт.'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAbilityMode(null);
                  setHoveredStormCenter(null);
                }}
                className="rounded border border-[#3E6A52] px-2.5 py-1 font-medium text-[#CBEAD9] hover:bg-[#1E3629]"
              >
                Скасувати
              </button>
            </div>
          </div>
        )}

        {/* 10x16 Interactive Chessboard */}
        <div className="relative w-full max-w-[min(92vw,390px)] lg:max-w-[min(45vh,400px)] xl:max-w-[min(48vh,430px)]">
          <div
            className="grid aspect-[10/16] w-full grid-cols-10 grid-rows-[repeat(16,minmax(0,1fr))] overflow-hidden rounded border-2 border-[#4A3C2E] bg-[#18130F] shadow-2xl"
            role="grid"
            aria-label="Шахівниця 10 на 16"
          >
            {Array.from({ length: BOARD_ROWS }).map((_, r) =>
              Array.from({ length: BOARD_COLS }).map((__, c) => {
                const key = `${r},${c}`;
                const isLight = (r + c) % 2 === 0;
                const occ = pieceByPos.get(key);
                const virtualOcc = planMode ? planningPieceByPos.get(key) : occ;
                const isVirtuallyMovedAway =
                  planMode &&
                  Boolean(occ) &&
                  plannedMovedOriginKeys.has(key) &&
                  virtualOcc?.uid !== occ?.uid;
                const ghostStep = planMode ? plannedGhostDestByPos.get(key) : undefined;
                const playerTrap = playerTrapByPos.get(key);
                const barricade = barricadeByPos.get(key);
                const mine = mineByPos.get(key);
                const fort = fortByPos.get(key);
                const isRiver = riverSet.has(key);
                const isBridge = bridgeSet.has(key);
                const isUnbridgedRiver = isRiver && !isBridge;
                const isHill = hillSet.has(key);
                const webZone = webCellMap.get(key);
                const slowZone = slowCellMap.get(key);
                const fireZone = fireCellMap.get(key);
                const silenceZone = silenceCellMap.get(key);
                const darknessZone = darknessCellMap.get(key);
                const iceZone = iceCellMap.get(key);
                const isShieldWall = shieldWallKeys.has(key);
                const droppedBanner = droppedBannerByPos.get(key);
                const inInspectedAura = inspectedAuraSet.has(key);
                const isSelected = virtualOcc?.uid === effectiveSelectedUid;
                const isTranspositionFirst =
                  abilityMode?.kind === 'transposition' &&
                  abilityMode.firstCoord?.r === r &&
                  abilityMode.firstCoord?.c === c;
                const legalMove = legalMoveByTarget.get(key);
                const isAbilityTarget = abilityTargetSet.has(key);
                const isSummonHighlight =
                  isAbilityTarget &&
                  (abilityMode?.kind === 'revive' ||
                    abilityMode?.kind === 'raise_skeleton' ||
                    abilityMode?.kind === 'summon_elemental' ||
                    abilityMode?.kind === 'summon_illusion' ||
                    abilityMode?.kind === 'summon_stone' ||
                    abilityMode?.kind === 'summon_iron' ||
                    abilityMode?.kind === 'place_trap' ||
                    abilityMode?.kind === 'build_barricade' ||
                    abilityMode?.kind === 'engineer_bridge' ||
                    abilityMode?.kind === 'engineer_reload' ||
                    abilityMode?.kind === 'cast_ward' ||
                    abilityMode?.kind === 'telepath_invis' ||
                    abilityMode?.kind === 'sanctuary' ||
                    abilityMode?.kind === 'web_spell' ||
                    abilityMode?.kind === 'misty_step' ||
                    abilityMode?.kind === 'transposition' ||
                    abilityMode?.kind === 'haste' ||
                    abilityMode?.kind === 'slow' ||
                    abilityMode?.kind === 'wall_of_stone' ||
                    abilityMode?.kind === 'mirror_image' ||
                    abilityMode?.kind === 'silence_zone' ||
                    abilityMode?.kind === 'darkness_zone' ||
                    abilityMode?.kind === 'ice_sheet' ||
                    abilityMode?.kind === 'holy_purge');
                const isHostileAbilityTarget =
                  isAbilityTarget &&
                  (abilityMode?.kind === 'ranged' ||
                    abilityMode?.kind === 'magic_arrow' ||
                    abilityMode?.kind === 'magic_bolts' ||
                    abilityMode?.kind === 'magic_storm' ||
                    abilityMode?.kind === 'telepath_mind_control' ||
                    abilityMode?.kind === 'telepath_stun' ||
                    abilityMode?.kind === 'command_retreat' ||
                    abilityMode?.kind === 'fireball' ||
                    abilityMode?.kind === 'thunderwave' ||
                    abilityMode?.kind === 'dispel_magic' ||
                    abilityMode?.kind === 'chain_lightning' ||
                    abilityMode?.kind === 'acid_arrow' ||
                    abilityMode?.kind === 'vampiric_touch' ||
                    abilityMode?.kind === 'banishment' ||
                    abilityMode?.kind === 'engineer_demolish' ||
                    abilityMode?.kind === 'mortar_shell' ||
                    abilityMode?.kind === 'fire_throw' ||
                    abilityMode?.kind === 'fear_aura' ||
                    abilityMode?.kind === 'soul_link' ||
                    abilityMode?.kind === 'earthquake' ||
                    abilityMode?.kind === 'frailty_curse');
                const isStormBand = stormBandPreviewSet.has(key);

                const isLastMoveFrom =
                  battle.lastMove?.from.r === r && battle.lastMove?.from.c === c;
                const isLastMoveTo =
                  battle.lastMove?.to.r === r && battle.lastMove?.to.c === c;
                const isCheckedKing =
                  occ && occ.isLeader && battle.inCheck === occ.side;

                let bgClass = isLight ? 'bg-[#C8B594]' : 'bg-[#6E563F]';
                if (isUnbridgedRiver) {
                  bgClass = isLight ? 'bg-[#356380]' : 'bg-[#254962]';
                } else if (isBridge) {
                  bgClass = isLight ? 'bg-[#866C44]' : 'bg-[#604B2E]';
                } else if (isHill) {
                  bgClass = isLight ? 'bg-[#BDA876]' : 'bg-[#816C44]';
                }
                if (isLastMoveFrom || isLastMoveTo) {
                  bgClass = isUnbridgedRiver
                    ? isLight
                      ? 'bg-[#467A98]'
                      : 'bg-[#305E7C]'
                    : isLight
                      ? 'bg-[#D3BD79]'
                      : 'bg-[#866C36]';
                }
                if (isSelected || isTranspositionFirst) {
                  bgClass = 'bg-[#B99241]';
                }
                if (isSummonHighlight) {
                  bgClass =
                    abilityMode?.kind === 'wall_of_stone'
                      ? isLight
                        ? 'bg-[#B89862]'
                        : 'bg-[#73562D]'
                      : abilityMode?.kind === 'slow'
                        ? isLight
                          ? 'bg-[#877AB8]'
                          : 'bg-[#4C427E]'
                        : isLight
                          ? 'bg-[#689E7E]'
                          : 'bg-[#3C6C51]';
                } else if (isStormBand) {
                  bgClass =
                    abilityMode?.kind === 'fireball'
                      ? isLight
                        ? 'bg-[#BD7A56]'
                        : 'bg-[#7A4024]'
                      : abilityMode?.kind === 'wall_of_stone'
                        ? isLight
                          ? 'bg-[#AD8D58]'
                          : 'bg-[#664C27]'
                        : abilityMode?.kind === 'slow'
                          ? isLight
                            ? 'bg-[#786BA6]'
                            : 'bg-[#41386B]'
                          : isLight
                            ? 'bg-[#6C88A8]'
                            : 'bg-[#3C5472]';
                }
                if (isHostileAbilityTarget) {
                  bgClass =
                    abilityMode?.kind === 'fireball'
                      ? isLight
                        ? 'bg-[#CC8352]'
                        : 'bg-[#8B4722]'
                      : isLight
                        ? 'bg-[#88A2BA]'
                        : 'bg-[#425B74]';
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSquareClick(r, c)}
                    onMouseEnter={() => {
                      if (
                        (abilityMode?.kind === 'magic_storm' ||
                          abilityMode?.kind === 'fireball' ||
                          abilityMode?.kind === 'web_spell' ||
                          abilityMode?.kind === 'slow' ||
                          abilityMode?.kind === 'wall_of_stone' ||
                          abilityMode?.kind === 'mortar_shell' ||
                          abilityMode?.kind === 'fear_aura' ||
                          abilityMode?.kind === 'silence_zone' ||
                          abilityMode?.kind === 'darkness_zone' ||
                          abilityMode?.kind === 'ice_sheet' ||
                          abilityMode?.kind === 'earthquake' ||
                          abilityMode?.kind === 'holy_purge') &&
                        isAbilityTarget
                      ) {
                        setHoveredStormCenter({ r, c });
                      }
                    }}
                    aria-label={`${formatCoord(r, c)}${isUnbridgedRiver ? ' Річка' : ''}${isBridge ? ' Понтонний міст' : ''}${isHill ? ' Пагорб' : ''}${fort ? ' Редут' : ''}${isShieldWall ? ' Стіна щитів' : ''}${droppedBanner ? ' Впалий прапор' : ''}${occ ? ` ${PIECE_DEFS[occ.type].name}` : barricade ? ' Загородження' : mine ? ' Шахта' : playerTrap ? ' Пастка' : ''}${webZone ? ' Павутина' : ''}${slowZone ? ' Сповільнення' : ''}`}
                    className={`relative flex aspect-square items-center justify-center p-0.5 transition-colors focus:outline-none ${bgClass} ${
                      isCheckedKing ? 'board-check-glow' : ''
                    } ${inInspectedAura && !isSelected ? 'ring-1 ring-inset ring-[#E5C170]/50' : ''} ${
                      isShieldWall ? 'shadow-[inset_0_-2px_0_rgba(223,192,130,0.85)]' : ''
                    }`}
                  >
                    {/* Coordinates on edges */}
                    {c === 0 && (
                      <span
                        className={`pointer-events-none absolute top-0.5 left-0.5 z-10 text-[8px] font-mono leading-none sm:text-[9px] ${
                          isUnbridgedRiver ? 'text-[#CBE8FA]' : isLight ? 'text-[#5A4633]' : 'text-[#D6C3A5]'
                        }`}
                      >
                        {BOARD_ROWS - r}
                      </span>
                    )}
                    {r === BOARD_ROWS - 1 && (
                      <span
                        className={`pointer-events-none absolute right-0.5 bottom-0.5 z-10 text-[8px] font-mono leading-none sm:text-[9px] ${
                          isUnbridgedRiver ? 'text-[#CBE8FA]' : isLight ? 'text-[#5A4633]' : 'text-[#D6C3A5]'
                        }`}
                      >
                        {String.fromCharCode(97 + c)}
                      </span>
                    )}

                    {/* River Wave Terrain Layer */}
                    {isUnbridgedRiver && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
                        aria-hidden="true"
                      >
                        <path
                          d="M2 10 Q8 6 14 10 T26 10 T32 10"
                          fill="none"
                          stroke="#9FD8F5"
                          strokeWidth="1.2"
                        />
                        <path
                          d="M0 19 Q7 15 14 19 T28 19"
                          fill="none"
                          stroke="#7FC5EA"
                          strokeWidth="1.1"
                        />
                        <path
                          d="M4 26 Q11 23 18 26 T30 26"
                          fill="none"
                          stroke="#6AB2DA"
                          strokeWidth="1"
                        />
                      </svg>
                    )}

                    {/* Pontoon Bridge Deck over River */}
                    {isBridge && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
                        aria-hidden="true"
                      >
                        <path d="M0 5 Q8 3 16 5 T32 5 M0 27 Q8 29 16 27 T32 27" fill="none" stroke="#5393B8" strokeWidth="1.2" />
                        <rect x="6" y="1" width="20" height="30" fill="#7C5C34" stroke="#2D1E0E" strokeWidth="1.1" />
                        <path d="M7 6 H25 M7 11 H25 M7 16 H25 M7 21 H25 M7 26 H25" stroke="#422E17" strokeWidth="1" />
                        <path d="M6.5 1 V31 M25.5 1 V31" stroke="#D9AE5E" strokeWidth="1.4" />
                      </svg>
                    )}

                    {/* Hill Elevation Contour Overlay */}
                    {isHill && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 27 L11 15 L17 20 L23 11 L29 27 Z"
                          fill="rgba(56,42,20,0.22)"
                          stroke={isLight ? '#574223' : '#DFC58D'}
                          strokeWidth="1"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M20 7.5 L23 3.5 L26 7.5 Z"
                          fill={isLight ? '#5B4523' : '#E8CFA0'}
                        />
                      </svg>
                    )}

                    {/* Fortification / Redoubt Stone Battlements */}
                    {fort && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        aria-hidden="true"
                      >
                        <rect
                          x="1.5"
                          y="1.5"
                          width="29"
                          height="29"
                          rx="2"
                          fill={fort.side === 'player' ? 'rgba(210,174,98,0.16)' : 'rgba(186,74,66,0.18)'}
                          stroke={fort.side === 'player' ? '#E4C37A' : '#D96A62'}
                          strokeWidth="1.6"
                        />
                        <rect x="1" y="1" width="4.5" height="4.5" fill={fort.side === 'player' ? '#DFC082' : '#C85A52'} stroke="#1B140C" strokeWidth="0.7" />
                        <rect x="26.5" y="1" width="4.5" height="4.5" fill={fort.side === 'player' ? '#DFC082' : '#C85A52'} stroke="#1B140C" strokeWidth="0.7" />
                        <rect x="1" y="26.5" width="4.5" height="4.5" fill={fort.side === 'player' ? '#DFC082' : '#C85A52'} stroke="#1B140C" strokeWidth="0.7" />
                        <rect x="26.5" y="26.5" width="4.5" height="4.5" fill={fort.side === 'player' ? '#DFC082' : '#C85A52'} stroke="#1B140C" strokeWidth="0.7" />
                      </svg>
                    )}

                    {/* Druid Web Zone Cobweb Overlay */}
                    {webZone && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
                        aria-hidden="true"
                      >
                        <path
                          d="M0 0 L32 32 M32 0 L0 32 M16 0 L16 32 M0 16 L32 16"
                          stroke={webZone.side === 'player' ? '#D6ECFF' : '#D9CCF2'}
                          strokeWidth="0.9"
                        />
                        <circle
                          cx="16"
                          cy="16"
                          r="7"
                          fill="none"
                          stroke={webZone.side === 'player' ? '#D6ECFF' : '#D9CCF2'}
                          strokeWidth="0.8"
                          strokeDasharray="2.5 2"
                        />
                        <circle
                          cx="16"
                          cy="16"
                          r="12.5"
                          fill="none"
                          stroke={webZone.side === 'player' ? '#D6ECFF' : '#D9CCF2'}
                          strokeWidth="0.7"
                          strokeDasharray="3 2.5"
                        />
                      </svg>
                    )}

                    {/* Chronomancer Slow Zone Aura Overlay */}
                    {slowZone && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
                        aria-hidden="true"
                      >
                        <rect
                          x="1.5"
                          y="1.5"
                          width="29"
                          height="29"
                          fill={slowZone.side === 'player' ? 'rgba(98,125,212,0.16)' : 'rgba(165,92,190,0.18)'}
                          stroke={slowZone.side === 'player' ? '#9CB4FA' : '#DF9BF2'}
                          strokeWidth="1"
                          strokeDasharray="3 2.5"
                        />
                        <circle
                          cx="16"
                          cy="16"
                          r="9"
                          fill="none"
                          stroke={slowZone.side === 'player' ? '#B5C8FF' : '#E7B0FA'}
                          strokeWidth="0.8"
                          strokeDasharray="2 2"
                        />
                      </svg>
                    )}

                    {/* Fire Thrower Burning Pitch Zone Overlay */}
                    {fireZone && (
                      <div
                        className="pointer-events-none absolute inset-0 flex items-end justify-start bg-gradient-to-t from-[#E85D1A]/40 via-[#F28C28]/18 to-transparent ring-1 ring-inset ring-[#F59B38]/65"
                        aria-hidden="true"
                      >
                        <Flame className="m-0.5 h-3 w-3 text-[#FFD06B] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
                      </div>
                    )}

                    {/* Silence Zone Overlay */}
                    {silenceZone && (
                      <div
                        className="pointer-events-none absolute inset-0 border border-dashed border-[#A69CC8]/70 bg-[#5C5482]/22"
                        aria-hidden="true"
                      >
                        <VolumeX className="m-0.5 h-2.5 w-2.5 text-[#D8D0F5]/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
                      </div>
                    )}

                    {/* Darkness Zone Smoke Veil Overlay */}
                    {darknessZone && (
                      <div
                        className="pointer-events-none absolute inset-0 bg-[#0A0C14]/60 ring-1 ring-inset ring-[#465178]/60"
                        aria-hidden="true"
                      >
                        <CloudFog className="m-0.5 h-2.5 w-2.5 text-[#9EA9CC]/75" />
                      </div>
                    )}

                    {/* Ice Sheet Overlay */}
                    {iceZone && (
                      <div
                        className="pointer-events-none absolute inset-0 flex items-start justify-end bg-gradient-to-br from-[#A6E8FA]/35 via-[#6BC8E8]/22 to-[#3FA3CC]/30 ring-1 ring-inset ring-[#9AEBFF]/75"
                        aria-hidden="true"
                      >
                        <Snowflake className="m-0.5 h-2.5 w-2.5 text-[#E8FAFF] drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
                      </div>
                    )}

                    {/* Player Trap Marker (hidden from enemy, visible to player) */}
                    {playerTrap && !occ && !barricade && (
                      <svg
                        viewBox="0 0 24 24"
                        className="pointer-events-none h-[62%] w-[62%] opacity-85"
                        aria-hidden="true"
                      >
                        <path
                          d="M4 16 C6 9 18 9 20 16 Z"
                          fill="#2D231B"
                          stroke="#DFC082"
                          strokeWidth="1.4"
                        />
                        <path
                          d="M6.5 14 L8 11 L9.5 14 L12 10.5 L14.5 14 L16 11 L17.5 14"
                          fill="none"
                          stroke="#E5B96B"
                          strokeWidth="1.3"
                        />
                      </svg>
                    )}

                    {/* Barricade Timber Palisade */}
                    {barricade && !occ && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none h-[80%] w-[80%] drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]"
                        aria-hidden="true"
                      >
                        <path
                          d="M4 26 L6 8 L9.5 5 L12 9 L16 4 L20 9 L22.5 5 L26 8 L28 26 Z"
                          fill={barricade.side === 'player' ? '#5E462C' : '#3C1D1B'}
                          stroke="#140E09"
                          strokeWidth="1.4"
                        />
                        <rect
                          x="4"
                          y="14"
                          width="24"
                          height="3.5"
                          rx="0.8"
                          fill={barricade.side === 'player' ? '#C99D4B' : '#964038'}
                          stroke="#140E09"
                          strokeWidth="1"
                        />
                        <rect
                          x="5"
                          y="21"
                          width="22"
                          height="3"
                          rx="0.8"
                          fill={barricade.side === 'player' ? '#8A6B39' : '#632924'}
                          stroke="#140E09"
                          strokeWidth="1"
                        />
                      </svg>
                    )}

                    {/* Gold Ore Mine Shaft */}
                    {mine && !occ && !barricade && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none h-[82%] w-[82%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]"
                        aria-hidden="true"
                      >
                        <path
                          d="M4 27 L7 10 Q16 3 25 10 L28 27 Z"
                          fill="#2B231C"
                          stroke="#140E09"
                          strokeWidth="1.4"
                        />
                        <path
                          d="M9.5 27 L10.5 13 Q16 9 21.5 13 L22.5 27 Z"
                          fill="#120E0B"
                          stroke="#6B5130"
                          strokeWidth="1.3"
                        />
                        <path
                          d="M8.5 12.5 L23.5 12.5"
                          stroke="#9E763B"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <polygon points="14,22 16,18 19,21 17,24" fill="#F2C85B" stroke="#4D3612" strokeWidth="0.8" />
                        <polygon points="11,25 13,22 15,25" fill="#DFB048" />
                        <polygon points="19,25 20.5,22.5 22,25" fill="#F7D878" />
                      </svg>
                    )}

                    {/* Dropped War Banner Marker */}
                    {droppedBanner && !occ && !barricade && (
                      <svg
                        viewBox="0 0 32 32"
                        className="pointer-events-none h-[78%] w-[78%] drop-shadow-[0_2px_2px_rgba(0,0,0,0.55)]"
                        aria-hidden="true"
                      >
                        <path d="M9 26 L22 7" stroke="#E5C890" strokeWidth="1.8" strokeLinecap="round" />
                        <path
                          d="M21 8.5 L28 11 L23 14.5 L25.5 18 L17 14.5 Z"
                          fill={droppedBanner.side === 'player' ? '#D4A548' : '#A8423B'}
                          stroke="#18120C"
                          strokeWidth="1.1"
                        />
                      </svg>
                    )}

                    {/* Legal Move Indicator (Empty Square) */}
                    {legalMove && !(planMode ? virtualOcc : occ) && !barricade && (
                      <span className="pointer-events-none h-2.5 w-2.5 rounded-full bg-[#1C1610]/45 ring-1 ring-[#F4E8D0]/40 sm:h-3 sm:w-3" />
                    )}

                    {/* Legal Capture / En Passant / Break Barricade Ring */}
                    {legalMove && ((planMode ? virtualOcc : occ) || legalMove.isEnPassant || legalMove.destroyBarricadeId) && (
                      <span className="pointer-events-none absolute inset-1 rounded-full border-2 border-[#B93535] sm:inset-1.5" />
                    )}

                    {/* Summon / Revive / Placement Target Indicator */}
                    {isSummonHighlight && !occ && (
                      <span className="pointer-events-none h-3 w-3 rounded-full border-2 border-[#E3FAEE] bg-[#5BB887]/70" />
                    )}
                    {isSummonHighlight && occ && (
                      <span className="pointer-events-none absolute inset-1 rounded-full border-2 border-[#72E0A8] shadow-[0_0_8px_rgba(114,224,168,0.5)] sm:inset-1.5" />
                    )}

                    {/* Ranged / Spell Hostile Target Ring */}
                    {isHostileAbilityTarget && (
                      <span className="pointer-events-none absolute inset-1 rounded-full border-2 border-[#7ED8FF] shadow-[0_0_8px_rgba(126,216,255,0.5)] sm:inset-1.5" />
                    )}

                    {/* Piece SVG */}
                    {occ && (
                      <div
                        className={`relative flex h-full w-full items-center justify-center ${
                          isVirtuallyMovedAway || (planMode && !virtualOcc)
                            ? 'opacity-30 grayscale-[35%]'
                            : (occ.invisibleTurns ?? 0) > 0
                              ? 'opacity-65'
                              : ''
                        }`}
                      >
                        <PieceIcon
                          type={occ.type}
                          side={occ.side}
                          className="h-[88%] w-[88%] drop-shadow-[0_2px_2px_rgba(0,0,0,0.42)]"
                        />
                        {occ.wounds > 0 && occ.side === 'player' && (
                          <span
                            className={`pointer-events-none absolute top-0.5 ${(occ.sanctuaryTurns ?? 0) > 0 ? 'right-3.5' : 'right-0.5'} h-1.5 w-1.5 rounded-full bg-[#D64545] ring-1 ring-[#18120C] sm:h-2 sm:w-2`}
                            title={`Поранень: ${occ.wounds}/3`}
                          />
                        )}
                        {(occ.sanctuaryTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute top-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-[#F5D67B] font-mono text-[8px] font-bold text-[#241905] ring-1 ring-[#1A140C] shadow-[0_0_6px_rgba(245,214,123,0.6)] tabular-nums"
                            title={`Святилище: ${occ.sanctuaryTurns} ход.`}
                          >
                            {occ.sanctuaryTurns}
                          </span>
                        )}
                        {(occ.wardsLeft ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute top-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-[#4B9CE2] font-mono text-[8px] font-bold text-[#0B1722] ring-1 ring-[#101820]"
                            title={`Магічний захист: ${occ.wardsLeft}`}
                          >
                            {occ.wardsLeft}
                          </span>
                        )}
                        {(occ.invisibleTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-[#B79CE8] font-mono text-[8px] font-bold text-[#140D22] ring-1 ring-[#101820] tabular-nums"
                            title={`Невидимість: ${occ.invisibleTurns} ход.`}
                          >
                            {occ.invisibleTurns}
                          </span>
                        )}
                        {(occ.stunnedTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#E08A4B] font-mono text-[8px] font-bold text-[#1E0F05] ring-1 ring-[#1A140C] tabular-nums"
                            title={`Знерухомлено: ${occ.stunnedTurns} ход.`}
                          >
                            {occ.stunnedTurns}
                          </span>
                        )}
                        {(occ.hitsLeft ?? 1) > 1 && (occ.stunnedTurns ?? 0) === 0 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#DFC082] font-mono text-[8px] font-bold text-[#14100B] ring-1 ring-[#1A140C]"
                            title={`Міцність статуї: ${occ.hitsLeft} уд.`}
                          >
                            {occ.hitsLeft}
                          </span>
                        )}
                        {(occ.hastedReady || battle.activeHastedUid === occ.uid) && (
                          <span
                            className="pointer-events-none absolute top-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-[#F7D154] font-mono text-[8px] font-bold text-[#241905] ring-1 ring-[#1A140C] shadow-[0_0_6px_rgba(247,209,84,0.65)]"
                            title="Прискорення (подвійний хід)"
                          >
                            2×
                          </span>
                        )}
                        {(occ.mirrorImages ?? 0) > 0 && (occ.invisibleTurns ?? 0) === 0 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-[#8CE0E8] font-mono text-[8px] font-bold text-[#092024] ring-1 ring-[#101820] tabular-nums"
                            title={`Дзеркальні двійники: ${occ.mirrorImages}`}
                          >
                            {occ.mirrorImages}
                          </span>
                        )}
                        {(occ.acidTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 flex h-3 w-3 items-center justify-center rounded-full bg-[#8FE048] font-mono text-[8px] font-bold text-[#112405] ring-1 ring-[#1A140C] tabular-nums"
                            title={`Кислота роз’їдає: ${occ.acidTurns} ход.`}
                          >
                            {occ.acidTurns}
                          </span>
                        )}
                        {occ.type === 'digger' && occ.reversed && (occ.invisibleTurns ?? 0) === 0 && (occ.mirrorImages ?? 0) === 0 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full bg-[#F2C85B] ring-1 ring-[#1A140C]"
                            title="Несе руду з шахти"
                          />
                        )}
                        {occ.hasBanner && occ.type !== 'banner_bearer' && (
                          <span
                            className="pointer-events-none absolute top-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#DFC082] font-mono text-[8px] font-bold text-[#1A1208] ring-1 ring-[#140E08]"
                            title="Несе піднятий прапор (+2 d20 союзникам)"
                          >
                            П
                          </span>
                        )}
                        {occ.type === 'hornblower' && (
                          <span
                            className={`pointer-events-none absolute bottom-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-sm font-mono text-[8px] font-bold ring-1 ring-[#140E08] ${
                              (occ.hornMode ?? 'defense') === 'attack'
                                ? 'bg-[#E2735B] text-[#1D0906]'
                                : 'bg-[#6DB8DF] text-[#081A24]'
                            }`}
                            title={
                              (occ.hornMode ?? 'defense') === 'attack'
                                ? 'Ритм рогу: Атака'
                                : 'Ритм рогу: Оборона'
                            }
                          >
                            {(occ.hornMode ?? 'defense') === 'attack' ? 'А' : 'О'}
                          </span>
                        )}
                        {occ.type === 'mortar' && !isMortarBraced(battle, occ) && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#E59247] font-mono text-[8px] font-bold text-[#1D1004] ring-1 ring-[#140E08]"
                            title="Лафет розхитаний після переміщення"
                          >
                            Л
                          </span>
                        )}
                        {occ.type === 'heavy_crossbowman' && occ.entrenched && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#6FB990] font-mono text-[8px] font-bold text-[#081C11] ring-1 ring-[#140E08]"
                            title="Окопаний за павезою: захист від стріл, може стріляти, не рухається"
                          >
                            О
                          </span>
                        )}
                        {occ.type === 'arquebusier' && (occ.reloadingTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#E59247] font-mono text-[8px] font-bold text-[#1D1004] ring-1 ring-[#140E08]"
                            title="Перезарядка аркебузи — постріл стане доступний наступного ходу"
                          >
                            З
                          </span>
                        )}
                        {occ.shieldBroken && (
                          <span
                            className="pointer-events-none absolute bottom-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#B84A39] font-mono text-[8px] font-bold text-[#FFF2EC] ring-1 ring-[#140E08]"
                            title="Щит / павезу зламано пілумом назавжди"
                          >
                            Щ
                          </span>
                        )}
                        {(occ.fatiguedTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute top-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#9D8563] font-mono text-[8px] font-bold text-[#19120A] ring-1 ring-[#140E08]"
                            title="Втома після ривка: хід не далі 1 клітинки"
                          >
                            В
                          </span>
                        )}
                        {(occ.panicTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute top-0.5 left-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#D960A4] font-mono text-[8px] font-bold text-[#FFF2FA] ring-1 ring-[#140E08]"
                            title={`Паніка (${occ.panicTurns} ход.): не може атакувати, стріляти й чаклувати`}
                          >
                            Ж
                          </span>
                        )}
                        {(occ.frailtyTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute top-0.5 right-0.5 flex h-3 w-3 items-center justify-center rounded-sm bg-[#8C52D9] font-mono text-[8px] font-bold text-[#F5EEFF] ring-1 ring-[#140E08]"
                            title={`Крихкість (${occ.frailtyTurns} ход.): -3 d20, без щита й черепахи, +1 шкоди`}
                          >
                            К
                          </span>
                        )}
                        {(occ.soulLinkTurns ?? 0) > 0 && (
                          <span
                            className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#B847E0]/75"
                            title={`Кайдани душі (${occ.soulLinkTurns} ход.)`}
                          />
                        )}
                      </div>
                    )}
                    {/* Planned Ghost Piece Preview */}
                    {ghostStep && virtualOcc && virtualOcc.uid === ghostStep.pieceUid && virtualOcc.uid !== occ?.uid && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-70">
                        <PieceIcon
                          type={ghostStep.pieceType}
                          side="player"
                          className="h-[82%] w-[82%] drop-shadow-[0_0_6px_rgba(242,200,91,0.55)]"
                        />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Planned Moves Route Arrows Overlay */}
          {plannedMoves.length > 0 && (
            <svg
              viewBox="0 0 100 160"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="plan-arrow-head"
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="3.1"
                  refY="2.1"
                  orient="auto"
                >
                  <polygon points="0,0 4.2,2.1 0,4.2" fill="#F2C85B" />
                </marker>
                <marker
                  id="plan-arrow-head-capture"
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="3.1"
                  refY="2.1"
                  orient="auto"
                >
                  <polygon points="0,0 4.2,2.1 0,4.2" fill="#E8736A" />
                </marker>
              </defs>
              {plannedMoves.map((step, idx) => {
                const x1 = step.from.c * 10 + 5;
                const y1 = step.from.r * 10 + 5;
                const x2 = step.to.c * 10 + 5;
                const y2 = step.to.r * 10 + 5;
                const dx = x2 - x1;
                const dy = y2 - y1;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;
                const ex = x2 - ux * 2.2;
                const ey = y2 - uy * 2.2;
                return (
                  <g key={step.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={ex}
                      y2={ey}
                      stroke="#140F0A"
                      strokeWidth="1.65"
                      strokeOpacity="0.65"
                      strokeLinecap="round"
                    />
                    <line
                      x1={x1}
                      y1={y1}
                      x2={ex}
                      y2={ey}
                      stroke={step.isCaptureHint ? '#E8736A' : '#F2C85B'}
                      strokeWidth="0.95"
                      strokeDasharray="2.2 1.4"
                      strokeLinecap="round"
                      markerEnd={step.isCaptureHint ? 'url(#plan-arrow-head-capture)' : 'url(#plan-arrow-head)'}
                    />
                    <circle
                      cx={x2}
                      cy={y2}
                      r="2.6"
                      fill="#1B150E"
                      stroke={step.isCaptureHint ? '#E8736A' : '#F2C85B'}
                      strokeWidth="0.65"
                    />
                    <text
                      x={x2}
                      y={y2 + 0.95}
                      textAnchor="middle"
                      fontSize="3.1"
                      fontWeight="700"
                      fill="#FBE8AE"
                      fontFamily="monospace"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Right Tactical Panel: Inspector + Revive + Captured + Log */}
      <aside className="w-full shrink-0 border-t border-[#2E2720] bg-[#16120F] p-4 pb-12 sm:p-5 lg:w-[340px] lg:overflow-y-auto lg:border-l lg:border-t-0 lg:pb-6 xl:w-[360px]">
        <div className="space-y-5">
          {/* Selected / Inspected Piece Card */}
          <div className="rounded border border-[#2D261F] bg-[#1B1713] p-3.5">
            {inspectedPiece ? (
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#382F26] bg-[#14110E]">
                    <PieceIcon type={inspectedPiece.type} side={inspectedPiece.side} size={38} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-xl font-bold leading-tight text-[#F5ECD9]">
                        {inspectedPiece.name}
                      </span>
                      {inspectedPiece.isLeader && (
                        <Crown className="h-3.5 w-3.5 shrink-0 text-[#DFC082]" />
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#A89A83]">
                      <span className="text-[#DFC082]">{PIECE_DEFS[inspectedPiece.type].name}</span>
                      <span>· {inspectedPiece.side === 'player' ? 'Союзник' : 'Ворог'}</span>
                      {inspectedPiece.isSummon ? (
                        <span>· Прикликана істота</span>
                      ) : (
                        !isFrontline(inspectedPiece.type) && (
                          <span className="font-mono tabular-nums">Рів. {inspectedPiece.level}</span>
                        )
                      )}
                    </div>
                    {inspectedPiece.side === 'player' && !inspectedPiece.isSummon && (
                      <div className="mt-1.5 flex items-center gap-2 text-xs text-[#B2A48E]">
                        <span>Поранення:</span>
                        <WoundPips wounds={inspectedPiece.wounds} compact />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-[#2A231C] pt-2.5">
                  <PieceMoveDiagram type={inspectedPiece.type} size={66} />
                  <div className="min-w-0 flex-1 space-y-1 text-xs leading-relaxed">
                    <p className="text-[#E5D9C3]">
                      <span className="font-semibold text-[#DFC082]">Хід: </span>
                      {PIECE_DEFS[inspectedPiece.type].moveSummary}
                    </p>
                    <p className="text-[#BEB098]">
                      <span className="font-semibold text-[#E07A7A]">Удар: </span>
                      {PIECE_DEFS[inspectedPiece.type].captureSummary}
                    </p>
                  </div>
                </div>

                {PIECE_DEFS[inspectedPiece.type].specialSummary && (
                  <p className="text-xs leading-relaxed text-[#9E917B]">
                    {PIECE_DEFS[inspectedPiece.type].specialSummary}
                  </p>
                )}
                {inspectedPiece.type === 'thief' && (
                  <p
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                      inspectedPiece.reversed
                        ? 'border-[#5B4828] bg-[#221B12] text-[#DFC082]'
                        : 'border-[#2E2720] bg-[#16120E] text-[#BEB098]'
                    }`}
                  >
                    {inspectedPiece.reversed
                      ? 'Стан: повертається зі здобиччю на 1-й ряд (+20 з.).'
                      : 'Стан: прямує вперед до останнього ряду.'}
                  </p>
                )}
                {inspectedPiece.type === 'digger' && (
                  <p
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                      inspectedPiece.reversed
                        ? 'border-[#5B4828] bg-[#221B12] text-[#DFC082]'
                        : 'border-[#2E2720] bg-[#16120E] text-[#BEB098]'
                    }`}
                  >
                    {inspectedPiece.reversed
                      ? 'Стан: несе руду з шахти на 1-й ряд (+15 з.).'
                      : 'Стан: шукає шахту з рудою на полі бою.'}
                  </p>
                )}

                {(inspectedPiece.stunnedTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#6E4427] bg-[#24160D] px-2.5 py-1.5 text-xs font-medium text-[#F0AE78] tabular-nums">
                    Скутий паралічем: не може рухатись та діяти ще {inspectedPiece.stunnedTurns} ход.
                  </p>
                )}
                {(inspectedPiece.invisibleTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#56427A] bg-[#1B1529] px-2.5 py-1.5 text-xs font-medium text-[#D6C4FA] tabular-nums">
                    Невидимий: не можна побити ще {inspectedPiece.invisibleTurns} ход. ворога.
                  </p>
                )}
                {(inspectedPiece.sanctuaryTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#6E5623] bg-[#241C0C] px-2.5 py-1.5 text-xs font-medium text-[#F5D67B] tabular-nums">
                    Святилище: ворог має викинути d20 ≥ {SANCTUARY_DC}, щоб влучити ({inspectedPiece.sanctuaryTurns} ход.).
                  </p>
                )}
                {(inspectedPiece.hastedReady || battle.activeHastedUid === inspectedPiece.uid) && (
                  <p className="rounded border border-[#8A6D22] bg-[#29200C] px-2.5 py-1.5 text-xs font-medium text-[#F7DC88]">
                    {battle.activeHastedUid === inspectedPiece.uid
                      ? 'Прискорення активно: зробіть 2-й хід цієї фігури.'
                      : 'Прискорення готове: наступний хід дасть подвійний ривок (потім 1 хід втоми).'}
                  </p>
                )}
                {(inspectedPiece.mirrorImages ?? 0) > 0 && (
                  <p className="rounded border border-[#2C6B78] bg-[#102429] px-2.5 py-1.5 text-xs font-medium text-[#9CECF5] tabular-nums">
                    Дзеркальні двійники ({inspectedPiece.mirrorImages} шт., {inspectedPiece.mirrorTurns ?? 0} ход.): d20 ≤ 12 перехоплює атаку.
                  </p>
                )}
                {(inspectedPiece.acidTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#496E23] bg-[#18240D] px-2.5 py-1.5 text-xs font-medium text-[#B8F07D] tabular-nums">
                    Кислота роз’їдає фігуру ({inspectedPiece.acidTurns} ход.): у кінці ходу кидок d20 &lt; {ACID_ARROW_DC}.
                  </p>
                )}
                {(inspectedPiece.fatiguedTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#735D3E] bg-[#211A11] px-2.5 py-1.5 text-xs font-medium text-[#E5CFA8]">
                    Втома: цього ходу рух обмежено до 1 клітинки.
                  </p>
                )}
                {inspectedPiece.hasBanner && inspectedPiece.type !== 'banner_bearer' && (
                  <p className="rounded border border-[#7D6633] bg-[#241C0E] px-2.5 py-1.5 text-xs font-medium text-[#F2D58B]">
                    Прапороносець за сумісництвом: несе прапор і поширює ауру +2 d20 та захист від відкидання.
                  </p>
                )}
                {inspectedPiece.type === 'mortar' && (
                  <p
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                      isMortarBraced(battle, inspectedPiece)
                        ? 'border-[#45684C] bg-[#142217] text-[#BFE8C7]'
                        : 'border-[#7A4D28] bg-[#26170C] text-[#F2BF8F]'
                    }`}
                  >
                    {isMortarBraced(battle, inspectedPiece)
                      ? 'Лафет закріплено: мортира готова до артилерійського залпу.'
                      : 'Лафет розхитаний після переміщення: стрільба можлива після простою 1 хід або перезаряджання інженером.'}
                  </p>
                )}
                {inspectedPiece.type === 'heavy_crossbowman' && (
                  <p
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                      inspectedPiece.entrenched
                        ? 'border-[#45684C] bg-[#142217] text-[#BFE8C7]'
                        : 'border-[#7A5E2E] bg-[#241C10] text-[#EBD6A8]'
                    }`}
                  >
                    {inspectedPiece.entrenched
                      ? 'Окопаний за павезою: повний захист від стріл (від магічних d20 ≥ 10), нерухомий, дальність 6 кл. (+1 на пагорбі).'
                      : 'Похідний лад: може рухатись як піхотинець, але для стрільби потрібно спершу окопатися.'}
                  </p>
                )}
                {inspectedPiece.type === 'arquebusier' && (
                  <p
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                      (inspectedPiece.reloadingTurns ?? 0) > 0
                        ? 'border-[#7A4D28] bg-[#26170C] text-[#F2BF8F]'
                        : 'border-[#45684C] bg-[#142217] text-[#BFE8C7]'
                    }`}
                  >
                    {(inspectedPiece.reloadingTurns ?? 0) > 0
                      ? 'Перезарядка ствола: постріл доступний через 1 хід (Інженер може перезарядити миттєво).'
                      : 'Заряджено: бронебійний постріл на 5 кл. (+1 на пагорбі) ігнорує щити, павезу й знімає 2 од. броні.'}
                  </p>
                )}
                {inspectedPiece.type === 'pikeman' && (
                  <p className="rounded border border-[#4D5A6E] bg-[#141A24] px-2.5 py-1.5 text-xs font-medium text-[#CBD8EB] tabular-nums">
                    Стіна пік проти кінноти й тарана: d20 ≥ {getPikemanDefenseDC(battle.pieces, inspectedPiece)}{' '}
                    {getPikemanDefenseDC(battle.pieces, inspectedPiece) > 12
                      ? '(посилено сусіднім пікінером / щитником).'
                      : '(+2 DC поруч із пікінером або щитником).'}
                  </p>
                )}
                {inspectedPiece.type === 'slinger' && (
                  <p className="rounded border border-[#5D533C] bg-[#1E1A12] px-2.5 py-1.5 text-xs font-medium text-[#E7D8B6]">
                    Праща (5 кл. з пагорба): збиває окоп арбалетчика, лафет мортири та приголомшує щитників / броню.
                  </p>
                )}
                {inspectedPiece.type === 'cossack_plastun' && (
                  <p className="rounded border border-[#3B5E6E] bg-[#121F26] px-2.5 py-1.5 text-xs font-medium text-[#BEE2F2]">
                    Форсує річки вбрід; після кожного пострілу автоматично відходить на 1 клітинку назад.
                  </p>
                )}
                {inspectedPiece.type === 'legionary' && (
                  <p
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                      isLegionaryTestudoProtected(battle.pieces, inspectedPiece)
                        ? 'border-[#8A6D33] bg-[#241C0E] text-[#F2D99B]'
                        : 'border-[#5D4C2F] bg-[#1C160F] text-[#DFC88E]'
                    }`}
                  >
                    {isLegionaryTestudoProtected(battle.pieces, inspectedPiece)
                      ? 'Черепаха активна: +3 DC проти ворожих стріл (поруч союзний Легіонер). Пілум ламає щит / павезу.'
                      : '1 пілум на 2 кл. (+1 на пагорбі): назавжди ламає щит Щитника чи павезу окопаного арбалетчика. Поруч із Легіонером — Черепаха (+3 DC).'}
                  </p>
                )}
                {inspectedPiece.type === 'doppelsoeldner' && (
                  <p className="rounded border border-[#6E443B] bg-[#241411] px-2.5 py-1.5 text-xs font-medium text-[#F2C5BC]">
                    Прорив ладу: б’є прямо й по діагоналі вперед, ігнорує ворожі редути та відступ щитом Щитника.
                  </p>
                )}
                {inspectedPiece.type === 'berserker' && (
                  <p
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                      (inspectedPiece.hitsLeft ?? 1) === 1
                        ? 'border-[#9C3B31] bg-[#2A110E] text-[#FFC0B8]'
                        : 'border-[#6E4B35] bg-[#221710] text-[#ECC9A8]'
                    }`}
                  >
                    {(inspectedPiece.hitsLeft ?? 1) === 1
                      ? 'Шал (поранений!): наступний удар у ближньому бою ігнорує відступ щитом ворога. Імунний до страху, відкидання й пращі.'
                      : 'Шал: витримує 2 удари, імунний до страху, відкидання (Громова хвиля, таран) і приголомшення пращею.'}
                  </p>
                )}
                {inspectedPiece.type === 'fire_thrower' && (
                  <p className="rounded border border-[#8A4C24] bg-[#26150B] px-2.5 py-1.5 text-xs font-medium text-[#F7C794]">
                    Кидає смолу на 2 кл. (+1 на пагорбі): спалює загородження й редути, збиває окоп / лафет і залишає вогонь на 2 ходи (d20 &lt; {FIRE_DC}).
                  </p>
                )}
                {inspectedPiece.shieldBroken && (
                  <p className="rounded border border-[#8C382B] bg-[#28100C] px-2.5 py-1.5 text-xs font-medium text-[#F5B7AB]">
                    Щит / павезу назавжди зламано пілумом — захист щитом і окопування недоступні.
                  </p>
                )}
                {(inspectedPiece.panicTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#9E3F76] bg-[#29101E] px-2.5 py-1.5 text-xs font-medium text-[#FFBCE0]">
                    Паніка ({inspectedPiece.panicTurns} ход.): може лише відходити, без атак, пострілів і заклять.
                  </p>
                )}
                {(inspectedPiece.frailtyTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#6E3FA8] bg-[#1E112E] px-2.5 py-1.5 text-xs font-medium text-[#E2C9FF]">
                    Прокляття крихкості ({inspectedPiece.frailtyTurns} ход.): -3 до d20, без стіни щитів/черепахи/відступу щитом, +1 шкоди.
                  </p>
                )}
                {(inspectedPiece.soulLinkTurns ?? 0) > 0 && (
                  <p className="rounded border border-[#8738A6] bg-[#24102B] px-2.5 py-1.5 text-xs font-medium text-[#F0C4FF]">
                    Кайдани душі ({inspectedPiece.soulLinkTurns} ход.): при ураженні цієї фігури пов’язана ціль перевіряє d20 &lt; {SOUL_LINK_DC} на каскадну шкоду.
                  </p>
                )}
                {isSilencedByZone(inspectedPiece, battle.silenceZones) && (
                  <p className="rounded border border-[#63598A] bg-[#181524] px-2.5 py-1.5 text-xs font-medium text-[#D6CEF5]">
                    Зона Безмов’я: закляття, порох (аркебуза / пластун), магічна стріла і залп мортири заблоковані.
                  </p>
                )}
                {(inspectedPiece.type === 'banner_bearer' ||
                  inspectedPiece.hasBanner ||
                  inspectedPiece.type === 'hornblower' ||
                  inspectedPiece.type === 'inquisitor') && (
                  <p className="rounded border border-[#5D4C2F] bg-[#1F1910] px-2.5 py-1.5 text-xs font-medium text-[#DFC88E] tabular-nums">
                    {getAuraRadius(inspectedPiece, battle.hills, battle.fortifications) === 4
                      ? 'Сигнальна висота активна: радіус аури розширено до 4 кл. (пагорб / редут).'
                      : 'Радіус аури: 2 кл. (на пагорбі або у власному редуті — 4 кл.).'}
                  </p>
                )}
                {(() => {
                  const inShieldWall = isSquareShieldWallProtected(
                    battle.pieces,
                    inspectedPiece.side,
                    inspectedPiece.r,
                    inspectedPiece.c
                  );
                  const bannerMod = getBannerD20Modifier(battle, inspectedPiece);
                  const hornMode = getActiveHornModeForPiece(
                    battle.pieces,
                    inspectedPiece,
                    battle.hills,
                    battle.fortifications
                  );
                  const inInqAura = isInInquisitorAura(
                    battle.pieces,
                    inspectedPiece.r,
                    inspectedPiece.c,
                    battle.hills,
                    battle.fortifications
                  );
                  if (!inShieldWall && bannerMod === 0 && !hornMode && !inInqAura) return null;
                  return (
                    <div className="space-y-1.5 text-xs">
                      {inShieldWall && (
                        <p className="rounded border border-[#6E5931] bg-[#211A0E] px-2.5 py-1.5 font-medium text-[#EBD6A0]">
                          Стіна щитів: +3 до ухилення від пострілів, +2 від магії площі, захист від осколків та відкидання.
                        </p>
                      )}
                      {bannerMod > 0 && (
                        <p className="rounded border border-[#735D28] bg-[#241C0C] px-2.5 py-1.5 font-medium text-[#F5DB92]">
                          Аура прапора: +2 до кидків d20 і захист від відкидання.
                        </p>
                      )}
                      {bannerMod < 0 && (
                        <p className="rounded border border-[#6E3631] bg-[#241110] px-2.5 py-1.5 font-medium text-[#EEB0AA]">
                          Втрачений стяг поруч: -2 до кидків d20 (можна підібрати союзником).
                        </p>
                      )}
                      {hornMode === 'attack' && (
                        <p className="rounded border border-[#7A3F2D] bg-[#26140F] px-2.5 py-1.5 font-medium text-[#F5B9A6]">
                          Ритм Атаки: +2 до атакувальних d20 і +1 кл. ривку вперед (втома без взяття).
                        </p>
                      )}
                      {hornMode === 'defense' && (
                        <p className="rounded border border-[#325D78] bg-[#11202B] px-2.5 py-1.5 font-medium text-[#A9DCFA]">
                          Ритм Оборони: +2 до захисних d20, імунітет до відкидання та підкорення.
                        </p>
                      )}
                      {inInqAura && (
                        <p className="rounded border border-[#5D4C6E] bg-[#1C1624] px-2.5 py-1.5 font-medium text-[#D6C4EE]">
                          Зона чистого заліза (Інквізитор): блокує невидимість, двійників і магічні відступи.
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* Current Square Terrain / Fortification Status */}
                {(() => {
                  const posKey = `${inspectedPiece.r},${inspectedPiece.c}`;
                  const onFort = fortByPos.get(posKey);
                  const onHill = hillSet.has(posKey);
                  const onBridge = bridgeSet.has(posKey);
                  const onRiver = riverSet.has(posKey) && !onBridge;
                  if (!onFort && !onHill && !onBridge && !onRiver) return null;
                  return (
                    <div className="space-y-1.5 text-xs">
                      {onFort && (
                        <p className="flex items-center gap-1.5 rounded border border-[#725B30] bg-[#241C0F] px-2.5 py-1.5 font-medium text-[#EAD39C]">
                          <Shield className="h-3.5 w-3.5 shrink-0 text-[#DFC082]" />
                          У редуті: поглинає 1 прямий удар і блокує простріл гармат.
                        </p>
                      )}
                      {onHill && (
                        <p className="flex items-center gap-1.5 rounded border border-[#615230] bg-[#211B10] px-2.5 py-1.5 font-medium text-[#DFC88E]">
                          <Mountain className="h-3.5 w-3.5 shrink-0 text-[#DFC082]" />
                          На пагорбі: +1 до дальності та +2 до ухилення від пострілів.
                        </p>
                      )}
                      {onRiver && (
                        <p className="flex items-center gap-1.5 rounded border border-[#2F5B78] bg-[#11202B] px-2.5 py-1.5 font-medium text-[#9DD3F2]">
                          <Droplets className="h-3.5 w-3.5 shrink-0 text-[#7EC4E8]" />
                          У руслі річки: ковзні фігури зупиняються тут перед виходом.
                        </p>
                      )}
                      {onBridge && (
                        <p className="flex items-center gap-1.5 rounded border border-[#5D492C] bg-[#1F180F] px-2.5 py-1.5 font-medium text-[#DFC89A]">
                          На понтонному мосту: вільний перехід через річку.
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* Special Charges Remaining */}
                {(inspectedPiece.retreatsLeft > 0 ||
                  (inspectedPiece.wardsLeft ?? 0) > 0 ||
                  (inspectedPiece.hitsLeft ?? 1) > 1 ||
                  inspectedPiece.revivesLeft > 0 ||
                  inspectedPiece.rangedAttacksLeft > 0 ||
                  inspectedPiece.specialChargesLeft > 0 ||
                  Boolean(inspectedPiece.bonusSpell && (inspectedPiece.bonusSpellChargesLeft ?? 0) > 0) ||
                  (inspectedPiece.stoneSummonsLeft ?? 0) > 0 ||
                  (inspectedPiece.ironSummonsLeft ?? 0) > 0 ||
                  (inspectedPiece.hasteChargesLeft ?? 0) > 0 ||
                  (inspectedPiece.slowChargesLeft ?? 0) > 0 ||
                  (inspectedPiece.chainLightningChargesLeft ?? 0) > 0 ||
                  (inspectedPiece.wallChargesLeft ?? 0) > 0 ||
                  (inspectedPiece.vampiricChargesLeft ?? 0) > 0 ||
                  (inspectedPiece.mirrorImageChargesLeft ?? 0) > 0 ||
                  (inspectedPiece.banishmentChargesLeft ?? 0) > 0 ||
                  inspectedPiece.type === 'telepath' ||
                  inspectedPiece.type === 'rift_mage' ||
                  inspectedPiece.type === 'chronomancer' ||
                  inspectedPiece.type === 'archmage' ||
                  inspectedPiece.type === 'alchemist') && (
                  <div className="flex flex-wrap gap-3 border-t border-[#2A231C] pt-2 text-xs">
                    {inspectedPiece.type === 'alchemist' && inspectedPiece.side === 'player' && (
                      <span className="inline-flex items-center gap-1 text-[#E5C170]">
                        <Sparkles className="h-3.5 w-3.5" />
                        Трансмутація: +1 з./хід · +5 з. за взяття
                      </span>
                    )}
                    {inspectedPiece.retreatsLeft > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#DFC082]">
                        <Shield className="h-3.5 w-3.5" />
                        Відступ щитом: {inspectedPiece.retreatsLeft}
                      </span>
                    )}
                    {(inspectedPiece.wardsLeft ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#7CC0F5]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Магічні захисти: {inspectedPiece.wardsLeft}
                      </span>
                    )}
                    {(inspectedPiece.hitsLeft ?? 1) > 1 && (
                      <span className="inline-flex items-center gap-1 text-[#DFC082]">
                        <Shield className="h-3.5 w-3.5" />
                        Міцність: {inspectedPiece.hitsLeft} уд.
                      </span>
                    )}
                    {inspectedPiece.revivesLeft > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#68C794]">
                        <HeartPulse className="h-3.5 w-3.5" />
                        Підйомів залишилось: {inspectedPiece.revivesLeft}
                      </span>
                    )}
                    {inspectedPiece.rangedAttacksLeft > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#7ED8FF]">
                        <Crosshair className="h-3.5 w-3.5" />
                        Пострілів: {inspectedPiece.rangedAttacksLeft}
                      </span>
                    )}
                    {inspectedPiece.specialChargesLeft > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#B79CE8]">
                        <Wand2 className="h-3.5 w-3.5" />
                        Зарядів вміння: {inspectedPiece.specialChargesLeft}
                      </span>
                    )}
                    {inspectedPiece.bonusSpell && (inspectedPiece.bonusSpellChargesLeft ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#D0A6FA]">
                        <Sparkles className="h-3.5 w-3.5" />
                        Закляття 8+ р.: {SPECIAL_SPELL_LABELS[inspectedPiece.bonusSpell]} ({inspectedPiece.bonusSpellChargesLeft})
                      </span>
                    )}
                    {(inspectedPiece.type === 'sculptor' || inspectedPiece.type === 'archmage') && (
                      <span className="inline-flex items-center gap-1 text-[#D8B477]">
                        <Hammer className="h-3.5 w-3.5" />
                        Статуї: {inspectedPiece.stoneSummonsLeft ?? 0} кам. / {inspectedPiece.ironSummonsLeft ?? 0} зал.
                      </span>
                    )}
                    {(inspectedPiece.type === 'telepath' || inspectedPiece.type === 'archmage') && (
                      <span className="inline-flex items-center gap-1 text-[#D0A6FA] tabular-nums">
                        <Wand2 className="h-3.5 w-3.5" />
                        Псіоніка: {inspectedPiece.mindControlChargesLeft ?? 0} підк. / {inspectedPiece.stunChargesLeft ?? 0} скув. / {inspectedPiece.invisChargesLeft ?? 0} невид.
                      </span>
                    )}
                    {inspectedPiece.type === 'rift_mage' && (
                      <span className="inline-flex items-center gap-1 text-[#8FD4F5] tabular-nums">
                        <Navigation className="h-3.5 w-3.5" />
                        Простір: {inspectedPiece.mistyStepChargesLeft ?? 0} крок / {inspectedPiece.transpositionChargesLeft ?? 0} обмін / {inspectedPiece.banishmentChargesLeft ?? 0} вигн.
                      </span>
                    )}
                    {inspectedPiece.type === 'chronomancer' && (
                      <span className="inline-flex items-center gap-1 text-[#F2C85B] tabular-nums">
                        <Hourglass className="h-3.5 w-3.5" />
                        Час: {inspectedPiece.hasteChargesLeft ?? 0} приск. / {inspectedPiece.slowChargesLeft ?? 0} спов.
                      </span>
                    )}
                  </div>
                )}

                {/* Archer / Crossbowman / Ranger / Arcane Archer Ranged Attack Trigger */}
                {inspectedPiece.side === 'player' &&
                  inspectedPiece.type !== 'fire_thrower' &&
                  inspectedPiece.rangedAttacksLeft > 0 &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={rangedTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'ranged' ? null : { kind: 'ranged' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'ranged'
                            ? 'border-[#6CC4EE] bg-[#172836] text-[#E6F6FF]'
                            : rangedTargets.length > 0
                              ? 'border-[#335066] bg-[#14202B] text-[#C8E6F7] hover:bg-[#1B2B39]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Crosshair className="h-4 w-4 shrink-0 text-[#7ED8FF]" />
                          {inspectedPiece.type === 'legionary'
                            ? `Кинути пілум (d20 ≥ ${RANGED_HIT_DC}) (${inspectedPiece.rangedAttacksLeft})`
                            : `Постріл (d20 ≥ ${RANGED_HIT_DC}) (${inspectedPiece.rangedAttacksLeft})`}
                        </span>
                        <span className="font-mono text-[11px]">
                          {rangedTargets.length > 0
                            ? abilityMode?.kind === 'ranged'
                              ? 'Оберіть ціль'
                              : `${rangedTargets.length} ціл.`
                            : inspectedPiece.type === 'heavy_crossbowman' && !inspectedPiece.entrenched
                              ? 'Потрібен окоп'
                              : inspectedPiece.type === 'arquebusier' && (inspectedPiece.reloadingTurns ?? 0) > 0
                                ? 'Перезарядка'
                                : 'Немає цілей'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Fire Thrower Pitch Pot Trigger */}
                {inspectedPiece.side === 'player' &&
                  inspectedPiece.type === 'fire_thrower' &&
                  inspectedPiece.rangedAttacksLeft > 0 &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={fireThrowTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'fire_throw' ? null : { kind: 'fire_throw' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'fire_throw'
                            ? 'border-[#F29A42] bg-[#361E0E] text-[#FFE8CE]'
                            : fireThrowTargets.length > 0
                              ? 'border-[#7E4720] bg-[#24150B] text-[#F5C898] hover:bg-[#301C0E]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Flame className="h-4 w-4 shrink-0 text-[#F59B38]" />
                          Кинути смолу (d20 &lt; {FIRE_DC}) ({inspectedPiece.rangedAttacksLeft})
                        </span>
                        <span className="font-mono text-[11px]">
                          {fireThrowTargets.length > 0
                            ? abilityMode?.kind === 'fire_throw'
                              ? 'Оберіть клітинку'
                              : `${fireThrowTargets.length} кл.`
                            : 'Немає цілей'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Arcane Archer / Adventurer Magic Arrow */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'magic_arrow') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={magicArrowTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'magic_arrow' ? null : { kind: 'magic_arrow' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'magic_arrow'
                            ? 'border-[#B694F2] bg-[#241B36] text-[#F1E8FF]'
                            : magicArrowTargets.length > 0
                              ? 'border-[#4B386B] bg-[#1A1524] text-[#DFD1F5] hover:bg-[#221B30]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Sparkles className="h-4 w-4 shrink-0 text-[#D0A6FA]" />
                          Магічна стріла ({spellChargesFor(inspectedPiece, 'magic_arrow')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {magicArrowTargets.length > 0
                            ? abilityMode?.kind === 'magic_arrow'
                              ? 'Оберіть ціль'
                              : `${magicArrowTargets.length} ціл.`
                            : 'Немає в рад. 4'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Trapper Place Trap */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'place_trap') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={trapSquares.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'place_trap' ? null : { kind: 'place_trap' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'place_trap'
                            ? 'border-[#5BB887] bg-[#193024] text-[#E6F8EE]'
                            : trapSquares.length > 0
                              ? 'border-[#335241] bg-[#16221C] text-[#CBEAD9] hover:bg-[#1C2C24]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Target className="h-4 w-4 shrink-0 text-[#72D0A0]" />
                          Поставити пастку ({spellChargesFor(inspectedPiece, 'place_trap')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {trapSquares.length > 0
                            ? abilityMode?.kind === 'place_trap'
                              ? 'Оберіть поле'
                              : 'Встановити'
                            : 'Немає місця'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Builder Build Barricade */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'build_barricade') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={barricadeSquares.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'build_barricade' ? null : { kind: 'build_barricade' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'build_barricade'
                            ? 'border-[#DFC082] bg-[#2D2315] text-[#FAF0DA]'
                            : barricadeSquares.length > 0
                              ? 'border-[#57452B] bg-[#211A11] text-[#E5D3B3] hover:bg-[#2A2116]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Hammer className="h-4 w-4 shrink-0 text-[#DFC082]" />
                          Звести загородження ({spellChargesFor(inspectedPiece, 'build_barricade')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {barricadeSquares.length > 0
                            ? abilityMode?.kind === 'build_barricade'
                              ? 'Оберіть поле'
                              : 'Побудувати'
                            : 'Немає місця'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Engineer Field Engineering (Fortification / Bridge / Demolish) */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'engineer_ops') &&
                  canUseSpecialActions && (
                    <div className="space-y-1.5 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={!engineerFortCoord}
                        onClick={() => {
                          const nextState = applyEngineerBuildFort(battle, inspectedPiece.uid, true);
                          soundEngine.playMove();
                          if (nextState.inCheck) soundEngine.playCheck();
                          finishPlayerAction(nextState);
                        }}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          engineerFortCoord
                            ? 'border-[#57452B] bg-[#211A11] text-[#E5D3B3] hover:bg-[#2A2116]'
                            : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Shield className="h-4 w-4 shrink-0 text-[#DFC082]" />
                          Спорудити редут на місці ({spellChargesFor(inspectedPiece, 'engineer_ops')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {engineerFortCoord ? 'Побудувати' : 'Недоступно'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={engineerBridgeSquares.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'engineer_bridge' ? null : { kind: 'engineer_bridge' });
                        }}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'engineer_bridge'
                            ? 'border-[#73C7E8] bg-[#162936] text-[#E6F8FF]'
                            : engineerBridgeSquares.length > 0
                              ? 'border-[#335368] bg-[#142029] text-[#CBE7F5] hover:bg-[#1B2B36]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Droplets className="h-4 w-4 shrink-0 text-[#7EC4E8]" />
                          Навести понтонний міст ({spellChargesFor(inspectedPiece, 'engineer_ops')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {engineerBridgeSquares.length > 0
                            ? abilityMode?.kind === 'engineer_bridge'
                              ? 'Оберіть річку'
                              : `${engineerBridgeSquares.length} кл.`
                            : 'Немає річки'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={engineerDemolishTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'engineer_demolish' ? null : { kind: 'engineer_demolish' });
                        }}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'engineer_demolish'
                            ? 'border-[#E08A4B] bg-[#2C1A0E] text-[#FCEAD9]'
                            : engineerDemolishTargets.length > 0
                              ? 'border-[#5C3A20] bg-[#21150D] text-[#ECC9AD] hover:bg-[#291B11]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Trash2 className="h-4 w-4 shrink-0 text-[#E59866]" />
                          Розмінувати / Зруйнувати ({spellChargesFor(inspectedPiece, 'engineer_ops')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {engineerDemolishTargets.length > 0
                            ? abilityMode?.kind === 'engineer_demolish'
                              ? 'Оберіть ціль'
                              : `${engineerDemolishTargets.length} ціл.`
                            : 'Немає цілей'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={engineerReloadTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'engineer_reload' ? null : { kind: 'engineer_reload' });
                        }}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'engineer_reload'
                            ? 'border-[#DFC082] bg-[#2D2315] text-[#FAF0DA]'
                            : engineerReloadTargets.length > 0
                              ? 'border-[#57452B] bg-[#211A11] text-[#E5D3B3] hover:bg-[#2A2116]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Wrench className="h-4 w-4 shrink-0 text-[#DFC082]" />
                          Перезарядити / закріпити ({spellChargesFor(inspectedPiece, 'engineer_ops')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {engineerReloadTargets.length > 0
                            ? abilityMode?.kind === 'engineer_reload'
                              ? 'Оберіть союзника'
                              : `${engineerReloadTargets.length} ціл.`
                            : 'Немає поруч'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Ward Mage Cast Ward */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'cast_ward') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={wardTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'cast_ward' ? null : { kind: 'cast_ward' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'cast_ward'
                            ? 'border-[#6CC4EE] bg-[#172836] text-[#E6F6FF]'
                            : wardTargets.length > 0
                              ? 'border-[#335066] bg-[#14202B] text-[#C8E6F7] hover:bg-[#1B2B39]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <ShieldCheck className="h-4 w-4 shrink-0 text-[#7CC0F5]" />
                          Накласти 2 захисти ({spellChargesFor(inspectedPiece, 'cast_ward')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {wardTargets.length > 0
                            ? abilityMode?.kind === 'cast_ward'
                              ? 'Оберіть союзника'
                              : `${wardTargets.length} союз.`
                            : 'Недоступно'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Telepath / Archmage Psionic Spells */}
                {inspectedPiece.side === 'player' &&
                  (inspectedPiece.type === 'telepath' || inspectedPiece.type === 'archmage') &&
                  (inspectedPiece.stunnedTurns ?? 0) === 0 &&
                  ((inspectedPiece.mindControlChargesLeft ?? 0) > 0 ||
                    (inspectedPiece.stunChargesLeft ?? 0) > 0 ||
                    (inspectedPiece.invisChargesLeft ?? 0) > 0) &&
                  canUseSpecialActions && (
                    <div className="space-y-1.5 border-t border-[#2A231C] pt-3">
                      {(inspectedPiece.mindControlChargesLeft ?? 0) > 0 && (
                        <button
                          type="button"
                          disabled={telepathMindControlTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setAbilityMode(
                              abilityMode?.kind === 'telepath_mind_control'
                                ? null
                                : { kind: 'telepath_mind_control' }
                            );
                          }}
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'telepath_mind_control'
                              ? 'border-[#C594F2] bg-[#251A36] text-[#F1E8FF]'
                              : telepathMindControlTargets.length > 0
                                ? 'border-[#4B386B] bg-[#1A1524] text-[#DFD1F5] hover:bg-[#221B30]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
                            <Sparkles className="h-4 w-4 shrink-0 text-[#D0A6FA]" />
                            Переманити ворога ({inspectedPiece.mindControlChargesLeft})
                          </span>
                          <span className="font-mono text-[11px] tabular-nums whitespace-nowrap">
                            {telepathMindControlTargets.length > 0
                              ? abilityMode?.kind === 'telepath_mind_control'
                                ? 'Оберіть ціль'
                                : `${telepathMindControlTargets.length} вор.`
                              : 'Недоступно'}
                          </span>
                        </button>
                      )}
                      {(inspectedPiece.stunChargesLeft ?? 0) > 0 && (
                        <button
                          type="button"
                          disabled={telepathStunTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setAbilityMode(
                              abilityMode?.kind === 'telepath_stun'
                                ? null
                                : { kind: 'telepath_stun' }
                            );
                          }}
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'telepath_stun'
                              ? 'border-[#E08A4B] bg-[#2C1A0E] text-[#FCEAD9]'
                              : telepathStunTargets.length > 0
                                ? 'border-[#5C3A20] bg-[#21150D] text-[#ECC9AD] hover:bg-[#291B11]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
                            <Lock className="h-4 w-4 shrink-0 text-[#F0A46B]" />
                            Скувати на 4 ходи ({inspectedPiece.stunChargesLeft})
                          </span>
                          <span className="font-mono text-[11px] tabular-nums whitespace-nowrap">
                            {telepathStunTargets.length > 0
                              ? abilityMode?.kind === 'telepath_stun'
                                ? 'Оберіть ціль'
                                : `${telepathStunTargets.length} вор.`
                              : 'Недоступно'}
                          </span>
                        </button>
                      )}
                      {(inspectedPiece.invisChargesLeft ?? 0) > 0 && (
                        <button
                          type="button"
                          disabled={telepathInvisTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setAbilityMode(
                              abilityMode?.kind === 'telepath_invis'
                                ? null
                                : { kind: 'telepath_invis' }
                            );
                          }}
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'telepath_invis'
                              ? 'border-[#73C7E8] bg-[#162936] text-[#E6F8FF]'
                              : telepathInvisTargets.length > 0
                                ? 'border-[#335368] bg-[#142029] text-[#CBE7F5] hover:bg-[#1B2B36]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
                            <EyeOff className="h-4 w-4 shrink-0 text-[#8FD4F5]" />
                            Невидимість на 4 ходи ({inspectedPiece.invisChargesLeft})
                          </span>
                          <span className="font-mono text-[11px] tabular-nums whitespace-nowrap">
                            {telepathInvisTargets.length > 0
                              ? abilityMode?.kind === 'telepath_invis'
                                ? 'Оберіть союзника'
                                : `${telepathInvisTargets.length} союз.`
                              : 'Недоступно'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                {/* Sculptor / Archmage Summon Stone / Iron Pawns */}
                {inspectedPiece.side === 'player' &&
                  (PIECE_DEFS[inspectedPiece.type].specialKind === 'sculpt_pawn' || inspectedPiece.type === 'archmage') &&
                  ((inspectedPiece.stoneSummonsLeft ?? 0) > 0 || (inspectedPiece.ironSummonsLeft ?? 0) > 0) &&
                  canUseSpecialActions && (
                    <div className="space-y-1.5 border-t border-[#2A231C] pt-3">
                      {(inspectedPiece.stoneSummonsLeft ?? 0) > 0 && (() => {
                        const sqs = getSummonSquares(battle, inspectedPiece.uid, 'stone_pawn');
                        const isActive = abilityMode?.kind === 'summon_stone';
                        return (
                          <button
                            type="button"
                            disabled={sqs.length === 0}
                            onClick={() => {
                              setSelectedUid(inspectedPiece.uid);
                              setAbilityMode(isActive ? null : { kind: 'summon_stone' });
                            }}
                            className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                              isActive
                                ? 'border-[#DFC082] bg-[#2D2315] text-[#FAF0DA]'
                                : sqs.length > 0
                                  ? 'border-[#57452B] bg-[#211A11] text-[#E5D3B3] hover:bg-[#2A2116]'
                                  : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 font-medium">
                              <Hammer className="h-4 w-4 shrink-0 text-[#DFC082]" />
                              Кам’яний пішак · 2 уд. ({inspectedPiece.stoneSummonsLeft})
                            </span>
                            <span className="font-mono text-[11px]">
                              {sqs.length > 0 ? (isActive ? 'Оберіть поле' : 'Створити') : 'Немає місця'}
                            </span>
                          </button>
                        );
                      })()}
                      {(inspectedPiece.ironSummonsLeft ?? 0) > 0 && (() => {
                        const sqs = getSummonSquares(battle, inspectedPiece.uid, 'iron_pawn');
                        const isActive = abilityMode?.kind === 'summon_iron';
                        return (
                          <button
                            type="button"
                            disabled={sqs.length === 0}
                            onClick={() => {
                              setSelectedUid(inspectedPiece.uid);
                              setAbilityMode(isActive ? null : { kind: 'summon_iron' });
                            }}
                            className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                              isActive
                                ? 'border-[#73C7E8] bg-[#162936] text-[#E6F8FF]'
                                : sqs.length > 0
                                  ? 'border-[#335368] bg-[#142029] text-[#CBE7F5] hover:bg-[#1B2B36]'
                                  : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 font-medium">
                              <Shield className="h-4 w-4 shrink-0 text-[#8ECAF0]" />
                              Залізний пішак · 3 уд. ({inspectedPiece.ironSummonsLeft})
                            </span>
                            <span className="font-mono text-[11px]">
                              {sqs.length > 0 ? (isActive ? 'Оберіть поле' : 'Створити') : 'Немає місця'}
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  )}

                {/* Necromancer Raise Skeleton */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'raise_skeleton') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#B79CE8]">
                        <span>Підняти Скелета ({spellChargesFor(inspectedPiece, 'raise_skeleton')})</span>
                      </div>
                      {skeletonSources.length === 0 ? (
                        <p className="text-[11px] text-[#8E8170]">
                          Поки немає померлих (3 рани) чи полеглих у цьому бою.
                        </p>
                      ) : (
                        <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
                          {skeletonSources.slice(0, 8).map((src) => {
                            const sqs = getSummonSquares(battle, inspectedPiece.uid, 'skeleton');
                            const isActive =
                              abilityMode?.kind === 'raise_skeleton' && abilityMode.source.id === src.id;
                            return (
                              <button
                                key={`${src.kind}-${src.id}`}
                                type="button"
                                disabled={sqs.length === 0}
                                onClick={() => {
                                  setSelectedUid(inspectedPiece.uid);
                                  setAbilityMode(
                                    isActive
                                      ? null
                                      : { kind: 'raise_skeleton', source: { kind: src.kind, id: src.id, label: src.label } }
                                  );
                                }}
                                className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                                  isActive
                                    ? 'border-[#A782E8] bg-[#251A36] text-[#F1E8FF]'
                                    : sqs.length > 0
                                      ? 'border-[#453463] bg-[#1A1524] text-[#D8C9F2] hover:bg-[#221B30]'
                                      : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                                }`}
                              >
                                <span className="min-w-0 truncate">
                                  <span className="block truncate font-medium">{src.label}</span>
                                  <span className="block truncate text-[10px] text-[#9E91B8]">{src.subLabel}</span>
                                </span>
                                <span className="shrink-0 font-mono text-[11px]">
                                  {sqs.length > 0 ? (isActive ? 'Оберіть поле' : 'Підняти') : 'Немає місця'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                {/* Elementalist Summon Elemental Pawn */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'summon_elemental') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      {(() => {
                        const sqs = getSummonSquares(battle, inspectedPiece.uid, 'elemental_pawn');
                        const isActive = abilityMode?.kind === 'summon_elemental';
                        return (
                          <button
                            type="button"
                            disabled={sqs.length === 0}
                            onClick={() => {
                              setSelectedUid(inspectedPiece.uid);
                              setAbilityMode(isActive ? null : { kind: 'summon_elemental' });
                            }}
                            className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                              isActive
                                ? 'border-[#73C7E8] bg-[#162936] text-[#E6F8FF]'
                                : sqs.length > 0
                                  ? 'border-[#335368] bg-[#142029] text-[#CBE7F5] hover:bg-[#1B2B36]'
                                  : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 font-medium">
                              <Flame className="h-4 w-4 shrink-0 text-[#7AD2F5]" />
                              Елементальний пішак ({spellChargesFor(inspectedPiece, 'summon_elemental')})
                            </span>
                            <span className="font-mono text-[11px]">
                              {sqs.length > 0 ? (isActive ? 'Оберіть поле' : 'Викликати') : 'Немає місця'}
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  )}

                {/* Illusionist Summon Illusory Queen */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'summon_illusion') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      {(() => {
                        const sqs = getSummonSquares(battle, inspectedPiece.uid, 'illusory_queen');
                        const isActive = abilityMode?.kind === 'summon_illusion';
                        return (
                          <button
                            type="button"
                            disabled={sqs.length === 0}
                            onClick={() => {
                              setSelectedUid(inspectedPiece.uid);
                              setAbilityMode(isActive ? null : { kind: 'summon_illusion' });
                            }}
                            className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                              isActive
                                ? 'border-[#B694F2] bg-[#241B36] text-[#F1E8FF]'
                                : sqs.length > 0
                                  ? 'border-[#4B386B] bg-[#1A1524] text-[#DFD1F5] hover:bg-[#221B30]'
                                  : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 font-medium">
                              <Ghost className="h-4 w-4 shrink-0 text-[#C5A6FA]" />
                              Ілюзорний ферзь ({spellChargesFor(inspectedPiece, 'summon_illusion')})
                            </span>
                            <span className="font-mono text-[11px]">
                              {sqs.length > 0 ? (isActive ? 'Оберіть поле' : 'Викликати') : 'Немає місця'}
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  )}

                {/* Mage Magic Storm */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'magic_storm') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={stormOptions.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setHoveredStormCenter(stormOptions[0]?.center ?? null);
                          setAbilityMode(abilityMode?.kind === 'magic_storm' ? null : { kind: 'magic_storm' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'magic_storm'
                            ? 'border-[#73C7E8] bg-[#162936] text-[#E6F8FF]'
                            : stormOptions.length > 0
                              ? 'border-[#335368] bg-[#142029] text-[#CBE7F5] hover:bg-[#1B2B36]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Zap className="h-4 w-4 shrink-0 text-[#7AD2F5]" />
                          Магічний шторм ({spellChargesFor(inspectedPiece, 'magic_storm')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {stormOptions.length > 0
                            ? abilityMode?.kind === 'magic_storm'
                              ? 'Оберіть центр'
                              : `${stormOptions.length} напр.`
                            : 'Немає ворогів за 2 кр.'}
                        </span>
                      </button>

                      {abilityMode?.kind === 'magic_storm' && stormOptions.length > 0 && (
                        <div className="grid grid-cols-2 gap-1.5">
                          {stormOptions.map((opt) => (
                            <button
                              key={`${opt.center.r}-${opt.center.c}`}
                              type="button"
                              onMouseEnter={() => setHoveredStormCenter(opt.center)}
                              onClick={() => {
                                const nextState = applyMagicStorm(battle, inspectedPiece.uid, opt.center, true);
                                soundEngine.playCapture();
                                if (nextState.inCheck) soundEngine.playCheck();
                                finishPlayerAction(nextState);
                              }}
                              className="rounded border border-[#3E6380] bg-[#172533] px-2.5 py-1.5 text-left text-[11px] text-[#D7ECFC] hover:bg-[#1E3144]"
                            >
                              Ряд {formatCoord(opt.center.r, opt.center.c)} ({opt.enemyCount} вор.)
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                {/* Warlock 3 Magic Bolts */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'magic_bolts') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={boltTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'magic_bolts' ? null : { kind: 'magic_bolts' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'magic_bolts'
                            ? 'border-[#C594F2] bg-[#251A36] text-[#F1E8FF]'
                            : boltTargets.length > 0
                              ? 'border-[#4B386B] bg-[#1A1524] text-[#DFD1F5] hover:bg-[#221B30]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Sparkles className="h-4 w-4 shrink-0 text-[#D0A6FA]" />
                          3 магічні стріли ({spellChargesFor(inspectedPiece, 'magic_bolts')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {boltTargets.length > 0
                            ? abilityMode?.kind === 'magic_bolts'
                              ? 'Оберіть ціль'
                              : `${boltTargets.length} ціл.`
                            : 'Немає в рад. 2'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Cleric / Archmage Sanctuary */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'sanctuary') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={sanctuaryTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'sanctuary' ? null : { kind: 'sanctuary' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'sanctuary'
                            ? 'border-[#F5D67B] bg-[#2E240E] text-[#FFF3D1]'
                            : sanctuaryTargets.length > 0
                              ? 'border-[#634E23] bg-[#221B0E] text-[#EDD9A8] hover:bg-[#2B2212]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <ShieldCheck className="h-4 w-4 shrink-0 text-[#F5D67B]" />
                          Святилище (d20 ≥ {SANCTUARY_DC}) ({spellChargesFor(inspectedPiece, 'sanctuary')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {sanctuaryTargets.length > 0
                            ? abilityMode?.kind === 'sanctuary'
                              ? 'Оберіть союзника'
                              : `${sanctuaryTargets.length} союз.`
                            : 'Недоступно'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Paladin / Archmage Command: Retreat */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'command_retreat') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={commandRetreatTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(
                            abilityMode?.kind === 'command_retreat' ? null : { kind: 'command_retreat' }
                          );
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'command_retreat'
                            ? 'border-[#E6B86E] bg-[#2E2110] text-[#FFF0D6]'
                            : commandRetreatTargets.length > 0
                              ? 'border-[#614521] bg-[#22180D] text-[#EBD2AE] hover:bg-[#2B1F11]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Shield className="h-4 w-4 shrink-0 text-[#E6B86E]" />
                          Наказ: Відступити ({spellChargesFor(inspectedPiece, 'command_retreat')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {commandRetreatTargets.length > 0
                            ? abilityMode?.kind === 'command_retreat'
                              ? 'Оберіть ворога'
                              : `${commandRetreatTargets.length} ціл.`
                            : 'Немає в рад. 3'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Pyromancer / Archmage Fireball */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'fireball') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={fireballOptions.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setHoveredStormCenter(fireballOptions[0]?.center ?? null);
                          setAbilityMode(abilityMode?.kind === 'fireball' ? null : { kind: 'fireball' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'fireball'
                            ? 'border-[#F08A4B] bg-[#361D10] text-[#FFEADB]'
                            : fireballOptions.length > 0
                              ? 'border-[#6E391F] bg-[#26140C] text-[#F2CCB6] hover:bg-[#30190F]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Flame className="h-4 w-4 shrink-0 text-[#F28C52]" />
                          Вогняна куля 3×3 ({spellChargesFor(inspectedPiece, 'fireball')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {fireballOptions.length > 0
                            ? abilityMode?.kind === 'fireball'
                              ? 'Оберіть центр'
                              : `${fireballOptions.length} точок`
                            : 'Немає цілей в рад. 5'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Storm Mage / Archmage Thunderwave */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'thunderwave') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={thunderwaveTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'thunderwave' ? null : { kind: 'thunderwave' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'thunderwave'
                            ? 'border-[#73C7E8] bg-[#162936] text-[#E6F8FF]'
                            : thunderwaveTargets.length > 0
                              ? 'border-[#335368] bg-[#142029] text-[#CBE7F5] hover:bg-[#1B2B36]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Wind className="h-4 w-4 shrink-0 text-[#7AD2F5]" />
                          Хвиля грому 3×3 ({spellChargesFor(inspectedPiece, 'thunderwave')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {thunderwaveTargets.length > 0
                            ? abilityMode?.kind === 'thunderwave'
                              ? 'Готово'
                              : `${thunderwaveTargets.length} поруч`
                            : 'Ворог не поруч'}
                        </span>
                      </button>
                      {abilityMode?.kind === 'thunderwave' && thunderwaveTargets.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextState = applyThunderwave(battle, inspectedPiece.uid, true);
                            soundEngine.playCapture();
                            if (nextState.inCheck) soundEngine.playCheck();
                            finishPlayerAction(nextState);
                          }}
                          className="w-full rounded border border-[#5AAED4] bg-[#1B3447] px-3 py-1.5 text-xs font-semibold text-[#E8F7FF] hover:bg-[#224159]"
                        >
                          Відкинути всіх поруч ({thunderwaveTargets.length} вор.)
                        </button>
                      )}
                    </div>
                  )}

                {/* Druid / Archmage Web */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'web_spell') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={webCastTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setHoveredStormCenter(null);
                          setAbilityMode(abilityMode?.kind === 'web_spell' ? null : { kind: 'web_spell' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'web_spell'
                            ? 'border-[#6CC798] bg-[#173024] text-[#E6F8EE]'
                            : webCastTargets.length > 0
                              ? 'border-[#335241] bg-[#16221C] text-[#CBEAD9] hover:bg-[#1C2C24]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Target className="h-4 w-4 shrink-0 text-[#86D9AE]" />
                          Павутина 3×3 ({spellChargesFor(inspectedPiece, 'web_spell')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {webCastTargets.length > 0
                            ? abilityMode?.kind === 'web_spell'
                              ? 'Оберіть центр'
                              : 'Радіус 3'
                            : 'Недоступно'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Spellbreaker / Archmage Dispel Magic */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'dispel_magic') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={dispelTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'dispel_magic' ? null : { kind: 'dispel_magic' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'dispel_magic'
                            ? 'border-[#E08A8A] bg-[#36181A] text-[#FFE8E8]'
                            : dispelTargets.length > 0
                              ? 'border-[#613134] bg-[#241314] text-[#F0C9C9] hover:bg-[#2E181A]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Ban className="h-4 w-4 shrink-0 text-[#EB9494]" />
                          Розвіяти чари ({spellChargesFor(inspectedPiece, 'dispel_magic')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {dispelTargets.length > 0
                            ? abilityMode?.kind === 'dispel_magic'
                              ? 'Оберіть ціль'
                              : `${dispelTargets.length} ціл.`
                            : 'Немає цілей'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Rift Mage / Archmage Misty Step & Transposition */}
                {inspectedPiece.side === 'player' &&
                  (hasRiftSpell(inspectedPiece, 'misty_step') || hasRiftSpell(inspectedPiece, 'transposition')) &&
                  canUseSpecialActions && (
                    <div className="space-y-1.5 border-t border-[#2A231C] pt-3">
                      {hasRiftSpell(inspectedPiece, 'misty_step') && (
                        <button
                          type="button"
                          disabled={mistyStepSquares.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setAbilityMode(abilityMode?.kind === 'misty_step' ? null : { kind: 'misty_step' });
                          }}
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'misty_step'
                              ? 'border-[#73C7E8] bg-[#162936] text-[#E6F8FF]'
                              : mistyStepSquares.length > 0
                                ? 'border-[#335368] bg-[#142029] text-[#CBE7F5] hover:bg-[#1B2B36]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Navigation className="h-4 w-4 shrink-0 text-[#8FD4F5]" />
                            Туманний крок ({riftSpellChargesFor(inspectedPiece, 'misty_step')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {mistyStepSquares.length > 0
                              ? abilityMode?.kind === 'misty_step'
                                ? 'Оберіть поле'
                                : `${mistyStepSquares.length} кл.`
                              : 'Недоступно'}
                          </span>
                        </button>
                      )}
                      {hasRiftSpell(inspectedPiece, 'transposition') && (
                        <button
                          type="button"
                          disabled={transpositionTargets.length === 0 && abilityMode?.kind !== 'transposition'}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setAbilityMode(abilityMode?.kind === 'transposition' ? null : { kind: 'transposition' });
                          }}
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'transposition'
                              ? 'border-[#B694F2] bg-[#241B36] text-[#F1E8FF]'
                              : transpositionTargets.length > 0
                                ? 'border-[#4B386B] bg-[#1A1524] text-[#DFD1F5] hover:bg-[#221B30]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <RefreshCw className="h-4 w-4 shrink-0 text-[#C5A6FA]" />
                            Обмін місцями ({riftSpellChargesFor(inspectedPiece, 'transposition')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {abilityMode?.kind === 'transposition'
                              ? abilityMode.firstCoord
                                ? 'Оберіть 2-го'
                                : 'Оберіть 1-го'
                              : transpositionTargets.length > 0
                                ? `${transpositionTargets.length} союз.`
                                : 'Недоступно'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                {/* Haste (Chronomancer / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'haste') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={hasteTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'haste' ? null : { kind: 'haste' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'haste'
                            ? 'border-[#F2C85B] bg-[#30240E] text-[#FFF3D1]'
                            : hasteTargets.length > 0
                              ? 'border-[#634E23] bg-[#221B0E] text-[#EDD9A8] hover:bg-[#2B2212]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Hourglass className="h-4 w-4 shrink-0 text-[#F2C85B]" />
                          Прискорення (2× хід) ({packSpellChargesFor(inspectedPiece, 'haste')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {hasteTargets.length > 0
                            ? abilityMode?.kind === 'haste'
                              ? 'Оберіть союзника'
                              : `${hasteTargets.length} союз.`
                            : 'Недоступно'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Slow 3x3 (Chronomancer / Telepath / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'slow') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={slowCastTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setHoveredStormCenter(null);
                          setAbilityMode(abilityMode?.kind === 'slow' ? null : { kind: 'slow' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'slow'
                            ? 'border-[#9B89E8] bg-[#221C38] text-[#EFEAFF]'
                            : slowCastTargets.length > 0
                              ? 'border-[#463973] bg-[#181429] text-[#D3C8F7] hover:bg-[#201A36]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Clock className="h-4 w-4 shrink-0 text-[#A896F5]" />
                          Сповільнення 3×3 ({packSpellChargesFor(inspectedPiece, 'slow')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {slowCastTargets.length > 0
                            ? abilityMode?.kind === 'slow'
                              ? 'Оберіть центр'
                              : 'Радіус 4'
                            : 'Недоступно'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Chain Lightning (Storm Mage / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'chain_lightning') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={chainLightningTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(
                            abilityMode?.kind === 'chain_lightning' ? null : { kind: 'chain_lightning' }
                          );
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'chain_lightning'
                            ? 'border-[#7ED8FF] bg-[#162B38] text-[#E6F8FF]'
                            : chainLightningTargets.length > 0
                              ? 'border-[#33586E] bg-[#14222C] text-[#CBE9FA] hover:bg-[#1B2E3B]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Zap className="h-4 w-4 shrink-0 text-[#7ED8FF]" />
                          Ланцюгова блискавка ({packSpellChargesFor(inspectedPiece, 'chain_lightning')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {chainLightningTargets.length > 0
                            ? abilityMode?.kind === 'chain_lightning'
                              ? 'Оберіть ціль'
                              : `${chainLightningTargets.length} вор.`
                            : 'Немає в рад. 4'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Acid Arrow (Alchemist / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'acid_arrow') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={acidArrowTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'acid_arrow' ? null : { kind: 'acid_arrow' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'acid_arrow'
                            ? 'border-[#96E053] bg-[#1B2C11] text-[#EEFFD9]'
                            : acidArrowTargets.length > 0
                              ? 'border-[#496E24] bg-[#15210D] text-[#D1F2AE] hover:bg-[#1C2C12]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Droplets className="h-4 w-4 shrink-0 text-[#96E053]" />
                          Кислотна стріла ({packSpellChargesFor(inspectedPiece, 'acid_arrow')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {acidArrowTargets.length > 0
                            ? abilityMode?.kind === 'acid_arrow'
                              ? 'Оберіть ціль'
                              : `${acidArrowTargets.length} вор.`
                            : 'Немає в рад. 4'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Wall of Stone (Geomancer / Sculptor / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'wall_of_stone') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={wallOfStoneTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setHoveredStormCenter(null);
                            setAbilityMode(abilityMode?.kind === 'wall_of_stone' ? null : { kind: 'wall_of_stone' });
                          }}
                          className={`flex min-h-[42px] flex-1 items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'wall_of_stone'
                              ? 'border-[#D9B675] bg-[#2E2414] text-[#FAF0DA]'
                              : wallOfStoneTargets.length > 0
                                ? 'border-[#5E4A2A] bg-[#211A10] text-[#E6D4B3] hover:bg-[#2B2214]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Mountain className="h-4 w-4 shrink-0 text-[#D9B675]" />
                            Кам’яна стіна ({packSpellChargesFor(inspectedPiece, 'wall_of_stone')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {wallOfStoneTargets.length > 0
                              ? abilityMode?.kind === 'wall_of_stone'
                                ? 'Оберіть центр'
                                : `${wallOfStoneTargets.length} точок`
                              : 'Немає місця'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setWallOrientation((prev) => (prev === 'h' ? 'v' : 'h'))}
                          title="Змінити орієнтацію стіни"
                          className="flex min-h-[42px] shrink-0 items-center rounded border border-[#5E4A2A] bg-[#211A10] px-2.5 text-xs font-mono font-semibold text-[#DFC082] hover:bg-[#2B2214]"
                        >
                          {wallOrientation === 'h' ? '↔ 3×1' : '↕ 1×3'}
                        </button>
                      </div>
                    </div>
                  )}

                {/* Vampiric Touch (Blood Mage / Necromancer / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'vampiric_touch') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={vampiricTouchTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(
                            abilityMode?.kind === 'vampiric_touch' ? null : { kind: 'vampiric_touch' }
                          );
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'vampiric_touch'
                            ? 'border-[#E66573] bg-[#36161B] text-[#FFE8EC]'
                            : vampiricTouchTargets.length > 0
                              ? 'border-[#662B34] bg-[#241215] text-[#F2C7CE] hover:bg-[#2E171B]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <HeartPulse className="h-4 w-4 shrink-0 text-[#EB7582]" />
                          Вампірський дотик ({packSpellChargesFor(inspectedPiece, 'vampiric_touch')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {vampiricTouchTargets.length > 0
                            ? abilityMode?.kind === 'vampiric_touch'
                              ? 'Оберіть ціль'
                              : `${vampiricTouchTargets.length} поруч`
                            : 'Ворог не поруч'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Mirror Image (Illusionist / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'mirror_image') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={mirrorImageTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'mirror_image' ? null : { kind: 'mirror_image' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'mirror_image'
                            ? 'border-[#73DCE8] bg-[#142D33] text-[#E6FCFF]'
                            : mirrorImageTargets.length > 0
                              ? 'border-[#2E5D66] bg-[#122226] text-[#C8EEF2] hover:bg-[#192E33]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Copy className="h-4 w-4 shrink-0 text-[#84E4F0]" />
                          Дзеркальні двійники ({packSpellChargesFor(inspectedPiece, 'mirror_image')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {mirrorImageTargets.length > 0
                            ? abilityMode?.kind === 'mirror_image'
                              ? 'Оберіть союзника'
                              : `${mirrorImageTargets.length} союз.`
                            : 'Недоступно'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Banishment (Inquisitor / Rift Mage / Archmage / Adventurer) */}
                {inspectedPiece.side === 'player' &&
                  hasPackSpell(inspectedPiece, 'banishment') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={banishmentTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setAbilityMode(abilityMode?.kind === 'banishment' ? null : { kind: 'banishment' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'banishment'
                            ? 'border-[#C594F2] bg-[#251A36] text-[#F1E8FF]'
                            : banishmentTargets.length > 0
                              ? 'border-[#4B386B] bg-[#1A1524] text-[#DFD1F5] hover:bg-[#221B30]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Sparkles className="h-4 w-4 shrink-0 text-[#D0A6FA]" />
                          Вигнання 2 раунди ({packSpellChargesFor(inspectedPiece, 'banishment')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {banishmentTargets.length > 0
                            ? abilityMode?.kind === 'banishment'
                              ? 'Оберіть ціль'
                              : `${banishmentTargets.length} вор.`
                            : 'Немає в рад. 4'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* 8 New Spells */}
                {inspectedPiece.side === 'player' && canUseSpecialActions && (
                  <>
                    {hasNewPackSpellCharges(inspectedPiece, 'fear_aura') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={fearTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setHoveredStormCenter(null);
                            setAbilityMode(abilityMode?.kind === 'fear_aura' ? null : { kind: 'fear_aura' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'fear_aura'
                              ? 'border-[#E068A8] bg-[#361626] text-[#FFE8F4]'
                              : fearTargets.length > 0
                                ? 'border-[#733256] bg-[#26111D] text-[#F5C6DE] hover:bg-[#301625]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Ghost className="h-4 w-4 shrink-0 text-[#F282C0]" />
                            Жах 3×3 ({newPackSpellChargesFor(inspectedPiece, 'fear_aura')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : fearTargets.length > 0
                                  ? abilityMode?.kind === 'fear_aura'
                                    ? 'Оберіть центр'
                                    : `${fearTargets.length} ціл.`
                                  : 'Немає цілей'}
                          </span>
                        </button>
                      </div>
                    )}

                    {hasNewPackSpellCharges(inspectedPiece, 'silence_zone') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={silenceTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setHoveredStormCenter(null);
                            setAbilityMode(abilityMode?.kind === 'silence_zone' ? null : { kind: 'silence_zone' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'silence_zone'
                              ? 'border-[#A69CC8] bg-[#232036] text-[#F0ECFF]'
                              : silenceTargets.length > 0
                                ? 'border-[#4D456E] bg-[#181624] text-[#D8D0F5] hover:bg-[#201D30]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <VolumeX className="h-4 w-4 shrink-0 text-[#BEB4E8]" />
                            Безмов’я 3×3 ({newPackSpellChargesFor(inspectedPiece, 'silence_zone')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : silenceTargets.length > 0
                                  ? abilityMode?.kind === 'silence_zone'
                                    ? 'Оберіть центр'
                                    : 'Готово'
                                  : 'Недоступно'}
                          </span>
                        </button>
                      </div>
                    )}

                    {hasNewPackSpellCharges(inspectedPiece, 'darkness_zone') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={darknessTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setHoveredStormCenter(null);
                            setAbilityMode(abilityMode?.kind === 'darkness_zone' ? null : { kind: 'darkness_zone' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'darkness_zone'
                              ? 'border-[#7E8DB8] bg-[#181E2E] text-[#E6ECFF]'
                              : darknessTargets.length > 0
                                ? 'border-[#3C4663] bg-[#121622] text-[#C8D1EB] hover:bg-[#191F30]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <CloudFog className="h-4 w-4 shrink-0 text-[#9EA9CC]" />
                            Завіса темряви 3×3 ({newPackSpellChargesFor(inspectedPiece, 'darkness_zone')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : darknessTargets.length > 0
                                  ? abilityMode?.kind === 'darkness_zone'
                                    ? 'Оберіть центр'
                                    : 'Готово'
                                  : 'Недоступно'}
                          </span>
                        </button>
                      </div>
                    )}

                    {hasNewPackSpellCharges(inspectedPiece, 'ice_sheet') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={iceTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setHoveredStormCenter(null);
                            setAbilityMode(abilityMode?.kind === 'ice_sheet' ? null : { kind: 'ice_sheet' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'ice_sheet'
                              ? 'border-[#80E5FF] bg-[#122C36] text-[#E8FAFF]'
                              : iceTargets.length > 0
                                ? 'border-[#33697A] bg-[#0F2026] text-[#BEEFFF] hover:bg-[#142A33]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Snowflake className="h-4 w-4 shrink-0 text-[#8AE8FF]" />
                            Ожеледиця 1×3 ({newPackSpellChargesFor(inspectedPiece, 'ice_sheet')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : iceTargets.length > 0
                                  ? abilityMode?.kind === 'ice_sheet'
                                    ? `${wallOrientation === 'h' ? '↔' : '↕'} лінія`
                                    : 'Готово'
                                  : 'Недоступно'}
                          </span>
                        </button>
                      </div>
                    )}

                    {hasNewPackSpellCharges(inspectedPiece, 'soul_link') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={soulLinkTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setAbilityMode(abilityMode?.kind === 'soul_link' ? null : { kind: 'soul_link' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'soul_link'
                              ? 'border-[#C866EB] bg-[#2D1436] text-[#F9E8FF]'
                              : soulLinkTargets.length > 0
                                ? 'border-[#642C7A] bg-[#201026] text-[#E6BDF5] hover:bg-[#281430]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Link2 className="h-4 w-4 shrink-0 text-[#D47DF5]" />
                            Кайдани душі ({newPackSpellChargesFor(inspectedPiece, 'soul_link')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : soulLinkTargets.length > 0
                                  ? abilityMode?.kind === 'soul_link'
                                    ? 'Оберіть ціль'
                                    : `${soulLinkTargets.length} пар.`
                                  : 'Немає пар'}
                          </span>
                        </button>
                      </div>
                    )}

                    {hasNewPackSpellCharges(inspectedPiece, 'earthquake') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={earthquakeTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setHoveredStormCenter(null);
                            setAbilityMode(abilityMode?.kind === 'earthquake' ? null : { kind: 'earthquake' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'earthquake'
                              ? 'border-[#D99B52] bg-[#332210] text-[#FFF0DC]'
                              : earthquakeTargets.length > 0
                                ? 'border-[#6E4D24] bg-[#24180C] text-[#F0CFA5] hover:bg-[#2E1F0F]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Mountain className="h-4 w-4 shrink-0 text-[#E5AE63]" />
                            Землетрус 1×4 ({newPackSpellChargesFor(inspectedPiece, 'earthquake')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : earthquakeTargets.length > 0
                                  ? abilityMode?.kind === 'earthquake'
                                    ? `${wallOrientation === 'h' ? '↔' : '↕'} 4 кл.`
                                    : 'Готово'
                                  : 'Недоступно'}
                          </span>
                        </button>
                      </div>
                    )}

                    {hasNewPackSpellCharges(inspectedPiece, 'frailty_curse') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={frailtyTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setAbilityMode(abilityMode?.kind === 'frailty_curse' ? null : { kind: 'frailty_curse' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'frailty_curse'
                              ? 'border-[#A66BEB] bg-[#241536] text-[#F2E8FF]'
                              : frailtyTargets.length > 0
                                ? 'border-[#54347A] bg-[#191026] text-[#DDC4FA] hover:bg-[#211533]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <ShieldAlert className="h-4 w-4 shrink-0 text-[#BA87F5]" />
                            Крихкість ({newPackSpellChargesFor(inspectedPiece, 'frailty_curse')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : frailtyTargets.length > 0
                                  ? abilityMode?.kind === 'frailty_curse'
                                    ? 'Оберіть ціль'
                                    : `${frailtyTargets.length} вор.`
                                  : 'Немає в рад. 4'}
                          </span>
                        </button>
                      </div>
                    )}

                    {hasNewPackSpellCharges(inspectedPiece, 'holy_purge') && (
                      <div className="space-y-2 border-t border-[#2A231C] pt-3">
                        <button
                          type="button"
                          disabled={holyPurgeTargets.length === 0}
                          onClick={() => {
                            setSelectedUid(inspectedPiece.uid);
                            setHoveredStormCenter(null);
                            setAbilityMode(abilityMode?.kind === 'holy_purge' ? null : { kind: 'holy_purge' });
                          }}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                            abilityMode?.kind === 'holy_purge'
                              ? 'border-[#F5D67A] bg-[#362C12] text-[#FFF8DE]'
                              : holyPurgeTargets.length > 0
                                ? 'border-[#7D6A2E] bg-[#241E0E] text-[#F5E0A2] hover:bg-[#2E2611]'
                                : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Sun className="h-4 w-4 shrink-0 text-[#FFE07D]" />
                            Очищення 3×3 ({newPackSpellChargesFor(inspectedPiece, 'holy_purge')})
                          </span>
                          <span className="font-mono text-[11px]">
                            {isSilencedByZone(inspectedPiece, battle.silenceZones)
                              ? 'Безмов’я'
                              : (inspectedPiece.panicTurns ?? 0) > 0
                                ? 'Паніка'
                                : holyPurgeTargets.length > 0
                                  ? abilityMode?.kind === 'holy_purge'
                                    ? 'Оберіть центр'
                                    : 'Готово'
                                  : 'Недоступно'}
                          </span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Mortar Artillery Shell */}
                {inspectedPiece.side === 'player' &&
                  hasSpecialSpell(inspectedPiece, 'mortar_shell') &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={mortarShellTargets.length === 0}
                        onClick={() => {
                          setSelectedUid(inspectedPiece.uid);
                          setHoveredStormCenter(null);
                          setAbilityMode(abilityMode?.kind === 'mortar_shell' ? null : { kind: 'mortar_shell' });
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          abilityMode?.kind === 'mortar_shell'
                            ? 'border-[#E08A4B] bg-[#361D10] text-[#FFEADB]'
                            : mortarShellTargets.length > 0
                              ? 'border-[#6E391F] bg-[#26140C] text-[#F2CCB6] hover:bg-[#30190F]'
                              : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Crosshair className="h-4 w-4 shrink-0 text-[#F28C52]" />
                          Залп мортири 3×3 ({spellChargesFor(inspectedPiece, 'mortar_shell')})
                        </span>
                        <span className="font-mono text-[11px]">
                          {mortarShellTargets.length > 0
                            ? abilityMode?.kind === 'mortar_shell'
                              ? 'Оберіть ціль'
                              : `${mortarShellTargets.length} ціл.`
                            : isMortarBraced(battle, inspectedPiece)
                              ? 'Немає в рад. 3–6'
                              : 'Закріпіть лафет'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Hornblower Rhythm Switch */}
                {inspectedPiece.side === 'player' &&
                  inspectedPiece.type === 'hornblower' &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={!canToggleHornRhythm(battle, inspectedPiece.uid)}
                        onClick={() => {
                          const nextState = applyToggleHornRhythm(battle, inspectedPiece.uid, true);
                          soundEngine.playMove();
                          if (nextState.inCheck) soundEngine.playCheck();
                          finishPlayerAction(nextState);
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          !canToggleHornRhythm(battle, inspectedPiece.uid)
                            ? 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                            : (inspectedPiece.hornMode ?? 'defense') === 'attack'
                              ? 'border-[#3B6D8C] bg-[#13222E] text-[#CBE7FA] hover:bg-[#192E3E]'
                              : 'border-[#7D4230] bg-[#29150F] text-[#FAD1C4] hover:bg-[#361C14]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Volume2 className="h-4 w-4 shrink-0 text-[#DFC082]" />
                          {(inspectedPiece.hornMode ?? 'defense') === 'attack'
                            ? 'Перемкнути на Ритм Оборони'
                            : 'Перемкнути на Ритм Атаки'}
                        </span>
                        <span className="font-mono text-[11px]">
                          {(inspectedPiece.hornMode ?? 'defense') === 'attack' ? 'Зараз: АТК' : 'Зараз: ОБР'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Heavy Crossbowman Entrench Toggle */}
                {inspectedPiece.side === 'player' &&
                  inspectedPiece.type === 'heavy_crossbowman' &&
                  canUseSpecialActions && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <button
                        type="button"
                        disabled={!canToggleEntrench(battle, inspectedPiece.uid)}
                        onClick={() => {
                          const nextState = applyToggleEntrench(battle, inspectedPiece.uid, true);
                          soundEngine.playMove();
                          if (nextState.inCheck) soundEngine.playCheck();
                          finishPlayerAction(nextState);
                        }}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                          !canToggleEntrench(battle, inspectedPiece.uid)
                            ? 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                            : inspectedPiece.entrenched
                              ? 'border-[#6E5B37] bg-[#241E12] text-[#F1DFBA] hover:bg-[#302818]'
                              : 'border-[#3E6E4E] bg-[#14261B] text-[#C6F0D4] hover:bg-[#1B3324]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <ShieldCheck className="h-4 w-4 shrink-0 text-[#7AD99E]" />
                          {inspectedPiece.entrenched
                            ? 'Згорнути окоп (повернути рух)'
                            : 'Окопатися з павезою'}
                        </span>
                        <span className="font-mono text-[11px]">
                          {inspectedPiece.entrenched ? 'В окопі' : 'На марші'}
                        </span>
                      </button>
                    </div>
                  )}

                {/* Healer Revive Trigger for Player Turn */}
                {inspectedPiece.side === 'player' &&
                  inspectedPiece.revivesLeft > 0 &&
                  canUseSpecialActions &&
                  revivableAllies.length > 0 && (
                    <div className="space-y-2 border-t border-[#2A231C] pt-3">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#68C794]">
                        Підняти побитого союзника
                      </div>
                      <div className="space-y-1.5">
                        {revivableAllies.map((ally) => {
                          const sqs = getReviveSquares(battle, inspectedPiece.uid, ally.uid);
                          const isActive =
                            abilityMode?.kind === 'revive' && abilityMode.capturedUid === ally.uid;
                          return (
                            <button
                              key={ally.uid}
                              type="button"
                              disabled={sqs.length === 0}
                              onClick={() => {
                                setSelectedUid(inspectedPiece.uid);
                                setAbilityMode(isActive ? null : { kind: 'revive', capturedUid: ally.uid });
                              }}
                              className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded border px-3 py-1.5 text-left text-xs transition-colors ${
                                isActive
                                  ? 'border-[#5BB887] bg-[#193024] text-[#E6F8EE]'
                                  : sqs.length > 0
                                    ? 'border-[#335241] bg-[#16221C] text-[#CBEAD9] hover:bg-[#1C2C24]'
                                    : 'cursor-not-allowed border-[#2A231C] bg-[#15120F] text-[#726757]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <PieceIcon type={ally.type} side="player" size={20} />
                                <span className="truncate font-medium">
                                  {ally.name} ({PIECE_DEFS[ally.type].shortName})
                                </span>
                              </span>
                              <span className="shrink-0 font-mono text-[11px]">
                                {sqs.length > 0 ? (isActive ? 'Оберіть поле' : 'Підняти') : 'Немає місця'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
              </div>
            ) : (
              <div className="text-xs leading-relaxed text-[#9E917B]">
                Торкніться будь-якої своєї фігури, щоб побачити доступні ходи, схему руху та особливі вміння.
              </div>
            )}
          </div>

          {/* Planned Move Queue Card */}
          {(planMode || plannedMoves.length > 0 || planNotice) && (
            <div className="rounded border border-[#4A3B22] bg-[#191510] p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#DFC082]">
                  <ListOrdered className="h-3.5 w-3.5" />
                  <span>Черга ходів</span>
                </div>
                <span className="font-mono text-xs tabular-nums text-[#A89A83]">
                  {plannedMoves.length}
                </span>
              </div>

              <div className="mb-2.5 grid grid-cols-2 gap-1.5">
                {planAutoRun ? (
                  <button
                    type="button"
                    onClick={() => setPlanAutoRun(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded border border-[#A88234] bg-[#2D2211] px-2.5 py-1.5 text-xs font-semibold text-[#F7E09E] hover:bg-[#3A2C16]"
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Пауза
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={plannedMoves.length === 0 || Boolean(battle.outcome)}
                    onClick={handleStartPlanAutoRun}
                    className="inline-flex items-center justify-center gap-1.5 rounded border border-[#4E7A5F] bg-[#16271D] px-2.5 py-1.5 text-xs font-semibold text-[#CBEAD8] hover:bg-[#1E3628] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Виконати
                  </button>
                )}

                <button
                  type="button"
                  disabled={!isPlayerTurnActive || planMode || plannedMoves.length === 0}
                  onClick={() => executeNextPlannedMove(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-[#453A2E] bg-[#211C16] px-2.5 py-1.5 text-xs font-medium text-[#E5D8BF] hover:bg-[#2C251D] disabled:cursor-not-allowed disabled:opacity-45"
                  title="Виконати наступний запланований хід"
                >
                  <StepForward className="h-3.5 w-3.5" />
                  1 крок
                </button>

                <button
                  type="button"
                  disabled={plannedMoves.length === 0}
                  onClick={() => {
                    setPlannedMoves((prev) => {
                      const next = prev.slice(0, -1);
                      if (next.length === 0) setPlanAutoRun(false);
                      return next;
                    });
                    setPlanNotice(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-[#3B3228] bg-[#1D1814] px-2.5 py-1.5 text-xs font-medium text-[#CFC1A7] hover:bg-[#29221C] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Назад
                </button>

                <button
                  type="button"
                  disabled={plannedMoves.length === 0 && !planNotice}
                  onClick={() => {
                    setPlannedMoves([]);
                    setPlanAutoRun(false);
                    setPlanNotice(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-[#4D342E] bg-[#211614] px-2.5 py-1.5 text-xs font-medium text-[#E5B8B2] hover:bg-[#2C1B18] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Очистити
                </button>
              </div>

              {planNotice && (
                <div className="mb-2.5 rounded border border-[#7A4E2E] bg-[#261910] px-2.5 py-1.5 text-[11px] leading-snug text-[#F0C5A0]">
                  {planNotice}
                </div>
              )}

              {plannedMoves.length === 0 ? (
                <p className="text-xs leading-relaxed text-[#8E816D]">
                  Черга порожня. Натисніть «План» угорі, оберіть союзну фігуру й задайте послідовність ходів.
                </p>
              ) : (
                <ol className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                  {plannedMoves.map((step, idx) => (
                    <li
                      key={step.id}
                      className={`flex items-center gap-2 rounded border px-2 py-1.5 text-xs ${
                        idx === 0 && planAutoRun
                          ? 'border-[#5D8C6E] bg-[#17261D] text-[#E6F7ED]'
                          : 'border-[#332B22] bg-[#14110E] text-[#DDD0B8]'
                      }`}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2B2217] font-mono text-[10px] font-bold text-[#F2C85B] ring-1 ring-[#6B5427] tabular-nums">
                        {idx + 1}
                      </span>
                      <PieceIcon type={step.pieceType} side="player" size={20} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium leading-tight text-[#EFE4CE]">
                          {step.pieceName}
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#A89A83] tabular-nums">
                          <span>
                            {formatCoord(step.from.r, step.from.c)}→{formatCoord(step.to.r, step.to.c)}
                          </span>
                          {step.isCaptureHint && (
                            <span className="rounded bg-[#3B1E1E] px-1 text-[10px] font-bold text-[#F09A94]">
                              ×
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePlannedMove(idx)}
                        className="rounded p-1 text-[#8E816D] transition-colors hover:bg-[#2B211A] hover:text-[#E8C5B8]"
                        title="Прибрати крок із черги"
                        aria-label={`Прибрати крок ${idx + 1}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {/* Captured Pieces Summary */}
          <div className="rounded border border-[#2D261F] bg-[#191512] p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
              <span>Побиті у цьому бою</span>
              <span className="font-mono tabular-nums text-[#9E917B]">
                {battle.captured.length}
              </span>
            </div>
            {battle.captured.length === 0 ? (
              <p className="text-xs text-[#7E7260]">Втрат поки немає.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {playerCapturedList.length > 0 && (
                  <div>
                    <div className="mb-1 text-[11px] text-[#D88282]">Ваші втрати:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {playerCapturedList.map((p) => (
                        <span
                          key={p.uid}
                          title={`${p.name} (${PIECE_DEFS[p.type].name})`}
                          className="inline-flex items-center gap-1 rounded border border-[#422828] bg-[#211515] px-1.5 py-0.5 text-[11px] text-[#E8C5C5]"
                        >
                          <PieceIcon type={p.type} side="player" size={16} />
                          {p.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {enemyCapturedList.length > 0 && (
                  <div>
                    <div className="mb-1 text-[11px] text-[#8AC49F]">Здобуто ворогів:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {enemyCapturedList.map((p) => (
                        <span
                          key={p.uid}
                          title={PIECE_DEFS[p.type].name}
                          className="inline-flex items-center gap-1 rounded border border-[#2B3D32] bg-[#16201A] px-1.5 py-0.5 text-[11px] text-[#C6E0D0]"
                        >
                          <PieceIcon type={p.type} side="enemy" size={16} />
                          {PIECE_DEFS[p.type].shortName}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Chronological Battle Log */}
          <div className="rounded border border-[#2D261F] bg-[#191512] p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
              <Swords className="h-3.5 w-3.5 text-[#DFC082]" />
              <span>Перебіг бою</span>
            </div>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {battle.log.map((entry) => {
                const toneColor =
                  entry.tone === 'check'
                    ? 'text-[#E87A7A]'
                    : entry.tone === 'promotion'
                      ? 'text-[#DFC082]'
                      : entry.tone === 'special'
                        ? 'text-[#73C79A]'
                        : entry.tone === 'capture'
                          ? 'text-[#E3B88E]'
                          : 'text-[#BDB099]';
                return (
                  <div
                    key={entry.id}
                    className="border-b border-[#251F19] pb-1.5 last:border-b-0 last:pb-0"
                  >
                    <span className="mr-1.5 font-mono text-[10px] tabular-nums text-[#7C705E]">
                      [{entry.turn}]
                    </span>
                    <span className={toneColor}>{entry.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Promotion Choice Modal */}
      {pendingPromotionMove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="promo-modal-title"
        >
          <div
            className={`animate-modal-reveal max-h-[88dvh] w-full overflow-y-auto rounded-md border border-[#5B492A] bg-[#191511] p-5 shadow-2xl sm:p-6 ${
              promotionChoices.length > 8 ? 'max-w-3xl' : 'max-w-lg'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="promo-modal-title" className="font-display text-2xl font-bold text-[#F5ECD9]">
                  Підвищення на останній лінії
                </h2>
                <p className="mt-1 text-xs text-[#C2B59E]">
                  {pendingPromotionMove.piece.type === 'militia'
                    ? `${pendingPromotionMove.piece.name} (Ополченець) тимчасово стане обраним офіцером у цьому бою, а після перемоги назавжди стане Пішаком.`
                    : pendingPromotionMove.piece.type === 'recruit'
                      ? `${pendingPromotionMove.piece.name} (Рекрут) може бути прокачаний у будь-яку фігуру гри, окрім Короля, і назавжди збереже обраний ранг.`
                      : `Оберіть новий ранг для ${pendingPromotionMove.piece.name}. Після перемоги цей боєць назавжди збереже обрану фігуру.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingPromotionMove(null)}
                aria-label="Скасувати хід"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded text-[#9E917B] hover:bg-[#27211B] hover:text-[#F0E6D2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className={`mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 ${
                promotionChoices.length > 8 ? 'lg:grid-cols-3' : ''
              }`}
            >
              {promotionChoices.map((promoType) => {
                const def = PIECE_DEFS[promoType];
                return (
                  <button
                    key={promoType}
                    type="button"
                    onClick={() =>
                      executePlayerMove({
                        ...pendingPromotionMove.move,
                        promotion: promoType,
                      })
                    }
                    className="flex min-h-[56px] items-center gap-3 rounded border border-[#423627] bg-[#211B15] p-3 text-left transition-colors hover:border-[#9E7E46] hover:bg-[#2B231B]"
                  >
                    <PieceIcon type={promoType} side="player" size={34} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F5ECD9]">{def.name}</div>
                      <div className="line-clamp-2 text-[11px] leading-snug text-[#A89A83]">
                        {def.moveSummary}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Retreat Confirmation */}
      <ConfirmModal
        open={confirmRetreatOpen}
        title="Відступити з поля бою?"
        description="Військо залишить позиції. Усі воїни, які вже були побиті в цьому бою, отримають по 1 пораненню (3 поранення призводять до загибелі). Золото та досвід за бій не нараховуються."
        confirmLabel="Оголосити відступ"
        danger
        onConfirm={handleConfirmRetreat}
        onCancel={() => setConfirmRetreatOpen(false)}
      />

      {/* In-Battle Piece Reference Overlay */}
      {referenceOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#110F0D]/95 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Довідка фігур"
        >
          <div className="h-full w-full overflow-hidden">
            <PieceReferenceView onClose={() => setReferenceOpen(false)} />
          </div>
        </div>
      )}

      {/* Post-Battle Resolution Report Modal */}
      {report && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <div className="animate-modal-reveal flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-md border border-[#564732] bg-[#181410] shadow-2xl">
            <div className="shrink-0 border-b border-[#2D251E] bg-[#1D1813] px-6 py-4">
              <div className="flex items-center gap-2.5">
                {report.outcome === 'victory' ? (
                  <Award className="h-6 w-6 shrink-0 text-[#DFC082]" />
                ) : (
                  <Skull className="h-6 w-6 shrink-0 text-[#D65A5A]" />
                )}
                <div>
                  <h2 id="report-modal-title" className="font-display text-2xl font-bold text-[#F5ECD9]">
                    {report.outcome === 'victory'
                      ? report.isRaid
                        ? 'Рейд успішний!'
                        : report.provinceNewlyConquered
                          ? 'Провінцію підкорено!'
                          : 'Район підкорено!'
                      : report.outcome === 'defeat_checkmate'
                        ? 'Поразка матом'
                        : report.outcome === 'stalemate'
                          ? 'Нічия (Пат)'
                          : 'Організований відступ'}
                  </h2>
                  <p className="text-xs text-[#A89A83]">
                    {report.districtName} · {report.provinceName} ({report.kingdomName}) · Загін «
                    {report.squadName}»
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-sm">
              {/* Gold & XP Rewards */}
              {(report.outcome === 'victory' || report.totalGoldAwarded > 0) && (
                <div className="rounded border border-[#4D3F27] bg-[#211B13] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F5ECD9]">
                      <Coins className="h-4 w-4 text-[#DFC082]" />
                      Здобуто золота: +{report.totalGoldAwarded} з.
                    </span>
                    {report.outcome === 'victory' && (
                      <span className="font-mono text-xs tabular-nums text-[#DFC082]">
                        Офіцерам: +{report.xpPerOfficer} XP
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#C2B59E]">
                    {report.outcome === 'victory'
                      ? `Базова нагорода +${report.baseGoldAwarded} з. · Данина областей +${report.tributeGoldAwarded} з.`
                      : 'Виручка за доставлені в бою трофеї та каравани.'}
                    {report.battleGoldAwarded > 0
                      ? `${report.outcome === 'victory' ? ' · ' : ' '}Каравани, злодії та копачі +${report.battleGoldAwarded} з.`
                      : ''}
                  </p>
                  {report.outcome === 'victory' && (
                    <p className="mt-2 text-xs font-medium text-[#DFC082]">
                      {report.provinceNewlyConquered
                        ? `Усі райони провінції «${report.provinceName}» (${report.conqueredDistrictsInProvince}/${report.totalDistrictsInProvince}) захоплено!`
                        : `Райони провінції «${report.provinceName}»: ${report.conqueredDistrictsInProvince}/${report.totalDistrictsInProvince}.`}
                    </p>
                  )}
                  {report.unlockedProvinces.length > 0 && (
                    <p className="mt-1 text-xs font-medium text-[#79CF9E]">
                      Відкрито нові області: {report.unlockedProvinces.join(', ')}.
                    </p>
                  )}
                </div>
              )}

              {/* Penalty-Free Departed Units (Caravaneer / Thief) */}
              {report.departed.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#DFC082]">
                    Завершили шлях без штрафів
                  </div>
                  <div className="space-y-1">
                    {report.departed.map((d, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded border border-[#493B25] bg-[#1E1812] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#F5ECD9]">
                          {d.name} ({PIECE_DEFS[d.type].name})
                        </span>
                        <span className="font-mono text-[#DFC082]">
                          +{d.goldEarned} з. · без поранень
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Succession Note */}
              {report.successionNote && (
                <div className="rounded border border-[#5B4828] bg-[#221B12] p-3.5 text-xs leading-relaxed text-[#F0DFBE]">
                  {report.successionNote}
                </div>
              )}

              {/* Level Ups & Evolutions */}
              {report.levelUps.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#DFC082]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Підвищення досвіду офіцерів</span>
                  </div>
                  <div className="space-y-1">
                    {report.levelUps.map((lu, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded border border-[#342B20] bg-[#1D1813] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#F2E8D4]">{lu.name}</span>
                        <span className="text-[#DFC082]">
                          Рівень {lu.newLevel}
                          {lu.evolvedTo
                            ? ` → Новий ранг: ${PIECE_DEFS[lu.evolvedTo].name}!`
                            : ''}
                          {lu.unlockedSpell
                            ? ` · Закляття: ${SPECIAL_SPELL_LABELS[lu.unlockedSpell]}`
                            : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Frontline Promotions */}
              {report.promotions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#79CF9E]">
                    Підвищення піхоти
                  </div>
                  <div className="space-y-1">
                    {report.promotions.map((pr, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded border border-[#2C3E32] bg-[#16201A] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#E8F4ED]">{pr.name}</span>
                        <span className="text-[#8AD8AC]">
                          {PIECE_DEFS[pr.fromType].name} → {PIECE_DEFS[pr.toType].name}
                          {pr.wasMilitia ? ' (ополчення стало пішаком)' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Wounded */}
              {report.wounded.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#E2A572]">
                    Поранені воїни
                  </div>
                  <div className="space-y-1">
                    {report.wounded.map((w, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded border border-[#3E2D24] bg-[#201713] px-3 py-2 text-xs"
                      >
                        <span className="text-[#F0DFD0]">
                          {w.name} ({PIECE_DEFS[w.type].name})
                          {w.isLeader ? ' · Лідер' : ''}
                        </span>
                        <span className="font-mono tabular-nums text-[#E58D8D]">
                          {w.newWounds}/3 рани
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fallen Permanently */}
              {report.fallen.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#E06C6C]">
                    Загинули назавжди (3/3 поранення)
                  </div>
                  <div className="space-y-1">
                    {report.fallen.map((f, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded border border-[#542828] bg-[#231414] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#F4D6D6]">
                          {f.name} ({PIECE_DEFS[f.type].name})
                        </span>
                        <span className="text-[#C89494]">Занесено до Меморіалу</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-[#2D251E] bg-[#1A1511] px-6 py-4">
              <button
                type="button"
                onClick={onCloseReport}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded bg-[#C99D4B] px-5 py-2.5 text-sm font-semibold text-[#14100B] transition-colors hover:bg-[#D8AF61] whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" />
                Повернутися на карту світу
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
