import { BOARD_COLS, BOARD_ROWS, isFrontline, PIECE_DEFS } from '../data/pieces';
import type { BattleState, ChessMove, Coord, PieceType } from '../types/game';
import {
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
  canCastNewPackSpell,
  canToggleEntrench,
  canToggleHornRhythm,
  findLeader,
  generateAllLegalMoves,
  getAcidArrowTargets,
  getAuraRadius,
  getBanishmentTargets,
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
  homeRow,
  isLegionaryTestudoProtected,
  needsPromotion,
  PIKE_WALL_CAVALRY_TYPES,
  promotionRow,
} from './chess';

export type AIAction =
  | { kind: 'move'; move: ChessMove }
  | { kind: 'revive'; healerUid: string; capturedUid: string; target: Coord }
  | { kind: 'ranged'; shooterUid: string; target: Coord }
  | { kind: 'magic_arrow'; archerUid: string; target: Coord }
  | {
      kind: 'summon';
      casterUid: string;
      spawnType: PieceType;
      target: Coord;
      source?: { kind: 'soul' | 'corpse'; id: string; label?: string };
    }
  | { kind: 'storm'; mageUid: string; center: Coord }
  | { kind: 'bolts'; warlockUid: string; target: Coord }
  | { kind: 'trap'; trapperUid: string; target: Coord }
  | { kind: 'barricade'; builderUid: string; target: Coord }
  | { kind: 'engineer_fort'; engineerUid: string }
  | { kind: 'engineer_bridge'; engineerUid: string; target: Coord }
  | { kind: 'engineer_demolish'; engineerUid: string; target: Coord }
  | { kind: 'ward'; mageUid: string; target: Coord }
  | { kind: 'telepath_mind_control'; telepathUid: string; target: Coord }
  | { kind: 'telepath_stun'; telepathUid: string; target: Coord }
  | { kind: 'telepath_invis'; telepathUid: string; target: Coord }
  | { kind: 'sanctuary'; casterUid: string; target: Coord }
  | { kind: 'command_retreat'; casterUid: string; target: Coord }
  | { kind: 'fireball'; casterUid: string; center: Coord }
  | { kind: 'thunderwave'; casterUid: string }
  | { kind: 'web_spell'; casterUid: string; center: Coord }
  | { kind: 'dispel_magic'; casterUid: string; target: Coord }
  | { kind: 'misty_step'; casterUid: string; target: Coord }
  | { kind: 'transposition'; casterUid: string; first: Coord; second: Coord }
  | { kind: 'haste'; casterUid: string; target: Coord }
  | { kind: 'slow'; casterUid: string; center: Coord }
  | { kind: 'chain_lightning'; casterUid: string; target: Coord }
  | { kind: 'acid_arrow'; casterUid: string; target: Coord }
  | { kind: 'wall_of_stone'; casterUid: string; center: Coord; orientation: 'h' | 'v' }
  | { kind: 'vampiric_touch'; casterUid: string; target: Coord }
  | { kind: 'mirror_image'; casterUid: string; target: Coord }
  | { kind: 'banishment'; casterUid: string; target: Coord }
  | { kind: 'mortar_shell'; mortarUid: string; target: Coord }
  | { kind: 'engineer_reload'; engineerUid: string; target: Coord }
  | { kind: 'horn_rhythm'; hornUid: string }
  | { kind: 'entrench_toggle'; unitUid: string }
  | { kind: 'fire_throw'; unitUid: string; target: Coord }
  | { kind: 'fear_aura'; casterUid: string; center: Coord }
  | { kind: 'silence_zone'; casterUid: string; center: Coord }
  | { kind: 'darkness_zone'; casterUid: string; center: Coord }
  | { kind: 'ice_sheet'; casterUid: string; center: Coord; orientation: 'h' | 'v' }
  | { kind: 'soul_link'; casterUid: string; target: Coord }
  | { kind: 'earthquake'; casterUid: string; center: Coord; orientation: 'h' | 'v' }
  | { kind: 'frailty_curse'; casterUid: string; target: Coord }
  | { kind: 'holy_purge'; casterUid: string; center: Coord };

const INF = 1_000_000;

function pickBestPromotion(type: PieceType): PieceType {
  if (PIECE_DEFS[type].promotionOptions?.includes('queen')) return 'queen';
  return PIECE_DEFS[type].promotionOptions?.[0] ?? 'queen';
}

export function evaluateState(state: BattleState): number {
  let score = 0;
  let enemyHeavyCount = 0;
  let playerHeavyCount = 0;

  const shieldWallKeys = getShieldWallKeys(state.pieces);

  for (const p of state.pieces) {
    const def = PIECE_DEFS[p.type];
    let val = p.isLeader ? 20000 : p.type === 'king' ? 320 : def.value;
    val += p.revivesLeft * 95;
    val += p.retreatsLeft * 42;
    val += p.rangedAttacksLeft * 45;
    val += p.specialChargesLeft * 55;
    val += (p.bonusSpellChargesLeft ?? 0) * 60;
    val += (p.wardsLeft ?? 0) * 58;
    if ((p.hitsLeft ?? 1) > 1) val += ((p.hitsLeft ?? 1) - 1) * 55;
    val += (p.stoneSummonsLeft ?? 0) * 40 + (p.ironSummonsLeft ?? 0) * 55;
    if (p.archmageSpellsLeft) {
      for (const charges of Object.values(p.archmageSpellsLeft)) {
        val += (charges ?? 0) * 55;
      }
    }
    val +=
      (p.mindControlChargesLeft ?? 0) * 180 +
      (p.stunChargesLeft ?? 0) * 40 +
      (p.invisChargesLeft ?? 0) * 55 +
      (p.mistyStepChargesLeft ?? 0) * 52 +
      (p.transpositionChargesLeft ?? 0) * 58 +
      (p.hasteChargesLeft ?? 0) * 62 +
      (p.slowChargesLeft ?? 0) * 58 +
      (p.chainLightningChargesLeft ?? 0) * 75 +
      (p.wallChargesLeft ?? 0) * 52 +
      (p.vampiricChargesLeft ?? 0) * 68 +
      (p.mirrorImageChargesLeft ?? 0) * 60 +
      (p.banishmentChargesLeft ?? 0) * 72;
    if ((p.stunnedTurns ?? 0) > 0) {
      val -= Math.min(240, Math.round(def.value * 0.35)) + (p.stunnedTurns ?? 0) * 18;
    }
    if ((p.fatiguedTurns ?? 0) > 0) {
      val -= 18;
    }
    if (p.hasBanner) {
      val += 110;
    }
    if (p.type === 'mortar' && p.mortarMovedLastTurn) {
      val -= 18;
    }
    if ((p.reloadingTurns ?? 0) > 0) {
      val -= 22;
    }
    if (p.type === 'pikeman' && getPikemanDefenseDC(state.pieces, p) > 12) {
      val += 20;
    }
    if (p.type === 'legionary' && isLegionaryTestudoProtected(state.pieces, p)) {
      val += 24;
    }
    if (p.shieldBroken) {
      val -= 45;
    }
    if ((state.fireZones ?? []).some((fz) => fz.side !== p.side && fz.r === p.r && fz.c === p.c)) {
      val -= p.isLeader ? 0 : 70;
    }
    if (p.type === 'heavy_crossbowman' && p.entrenched) {
      const opp = p.side === 'enemy' ? 'player' : 'enemy';
      const maxRange = (def.rangedRange ?? 6) + (state.hills?.some((h) => h.r === p.r && h.c === p.c) ? 1 : 0);
      const hasTargetInRange =
        p.rangedAttacksLeft > 0 &&
        state.pieces.some(
          (e) =>
            e.side === opp &&
            !e.isLeader &&
            (e.invisibleTurns ?? 0) === 0 &&
            Math.max(Math.abs(e.r - p.r), Math.abs(e.c - p.c)) <= maxRange
        );
      val += hasTargetInRange ? 36 : -28;
    }
    if (shieldWallKeys.has(`${p.r},${p.c}`)) {
      val += 26;
    }
    if (
      (p.type === 'banner_bearer' || p.type === 'hornblower' || p.type === 'inquisitor' || p.hasBanner) &&
      getAuraRadius(p, state.hills, state.fortifications) > 2
    ) {
      val += 22;
    }
    if ((p.invisibleTurns ?? 0) > 0) {
      val += Math.min(180, Math.round(def.value * 0.25)) + (p.invisibleTurns ?? 0) * 14;
    }
    if ((p.sanctuaryTurns ?? 0) > 0) {
      val += Math.min(130, Math.round(def.value * 0.2)) + (p.sanctuaryTurns ?? 0) * 10;
    }
    if (p.hastedReady) {
      val += Math.min(220, Math.round(def.value * 0.35));
    }
    if (state.activeHastedUid === p.uid) {
      val += 140;
    }
    if ((p.mirrorImages ?? 0) > 0) {
      val += (p.mirrorImages ?? 0) * 48 + (p.mirrorTurns ?? 0) * 8;
    }
    if ((p.acidTurns ?? 0) > 0) {
      val -= Math.min(180, Math.round(def.value * 0.3)) + (p.acidTurns ?? 0) * 28;
    }
    if ((p.panicTurns ?? 0) > 0) {
      val -= 75 + (p.panicTurns ?? 0) * 12;
    }
    if ((p.frailtyTurns ?? 0) > 0) {
      val -= 65 + (p.frailtyTurns ?? 0) * 10;
    }
    if ((p.soulLinkTurns ?? 0) > 0) {
      val -= 35;
    }
    if (p.packSpellsLeft) {
      for (const charges of Object.values(p.packSpellsLeft)) {
        val += (charges ?? 0) * 42;
      }
    }

    const centerDist = Math.abs(p.r - (BOARD_ROWS - 1) / 2) + Math.abs(p.c - (BOARD_COLS - 1) / 2);
    val += Math.round((8 - centerDist) * (isFrontline(p.type) ? 4 : p.isLeader ? 0 : 7));

    if (isFrontline(p.type) && !p.isSummon) {
      if ((p.type === 'thief' || p.type === 'digger') && p.reversed) {
        const returnProgress = p.side === 'enemy' ? BOARD_ROWS - 2 - p.r : p.r - 1;
        val += 95 + Math.max(0, returnProgress) * 20;
      } else if (p.type === 'digger' && (state.mines?.length ?? 0) > 0) {
        let minDist = 99;
        for (const m of state.mines ?? []) {
          const d = Math.max(Math.abs(p.r - m.r), Math.abs(p.c - m.c));
          if (d < minDist) minDist = d;
        }
        val += Math.max(0, 12 - minDist) * 18;
      } else {
        const progress = p.side === 'enemy' ? p.r - 1 : BOARD_ROWS - 2 - p.r;
        val += Math.max(0, progress) * 14;
        if (progress >= BOARD_ROWS - 4) val += 55;
        if (progress >= BOARD_ROWS - 3) val += 140;
      }
    }

    if (
      p.type === 'queen' ||
      p.type === 'amazon' ||
      p.type === 'chancellor' ||
      p.type === 'archbishop' ||
      p.type === 'dragon_king' ||
      p.type === 'dragon_horse' ||
      p.type === 'nightrider' ||
      p.type === 'mameluke' ||
      p.type === 'griffon' ||
      p.type === 'chariot' ||
      p.type === 'siege_golem' ||
      p.type === 'battering_ram' ||
      p.type === 'executioner' ||
      p.type === 'rook' ||
      p.type === 'cannon' ||
      p.type === 'paladin'
    ) {
      if (p.side === 'enemy') enemyHeavyCount++;
      else playerHeavyCount++;
    }

    if (state.hills && state.hills.some((h) => h.r === p.r && h.c === p.c)) {
      const isCasterOrRanged =
        (def.rangedRange ?? 0) > 0 ||
        p.type === 'mortar' ||
        p.type === 'banner_bearer' ||
        p.type === 'hornblower' ||
        p.type === 'inquisitor' ||
        Boolean(
          def.specialKind &&
            def.specialKind !== 'engineer_ops' &&
            def.specialKind !== 'place_trap' &&
            def.specialKind !== 'build_barricade'
        );
      val += isCasterOrRanged ? 24 : 12;
    }

    if (p.side === 'enemy') score += val;
    else score -= val;
  }

  for (const b of state.barricades ?? []) {
    score += b.side === 'enemy' ? 14 : -14;
  }
  for (const f of state.fortifications ?? []) {
    const occ = state.pieces.find((p) => p.r === f.r && p.c === f.c && p.side === f.side);
    const fVal = occ ? 42 : 18;
    score += f.side === 'enemy' ? fVal : -fVal;
  }
  for (const w of state.webZones ?? []) {
    score += w.side === 'enemy' ? 24 : -24;
  }
  for (const sz of state.slowZones ?? []) {
    score += sz.side === 'enemy' ? 32 : -32;
  }
  for (const z of state.silenceZones ?? []) {
    score += z.side === 'enemy' ? 28 : -28;
  }
  for (const z of state.darknessZones ?? []) {
    score += z.side === 'enemy' ? 22 : -22;
  }
  for (const z of state.iceZones ?? []) {
    score += z.side === 'enemy' ? 10 : -10;
  }
  for (const db of state.droppedBanners ?? []) {
    score += db.side === 'enemy' ? -36 : 36;
  }
  for (const bp of state.banishedPieces ?? []) {
    const bVal = Math.round(PIECE_DEFS[bp.piece.type].value * 0.38);
    score += bp.piece.side === 'enemy' ? bVal : -bVal;
  }

  const enemyKing = findLeader(state.pieces, 'enemy');
  const playerKing = findLeader(state.pieces, 'player');
  if (enemyKing && playerHeavyCount > 0) {
    score -= enemyKing.r * 16;
    if (enemyKing.c >= 3 && enemyKing.c <= 6 && enemyKing.r === 0) score += 8;
  }
  if (playerKing && enemyHeavyCount > 0) {
    score += (BOARD_ROWS - 1 - playerKing.r) * 16;
  }

  if (state.inCheck === 'player') score += 65;
  if (state.inCheck === 'enemy') score -= 75;
  score -= (state.battleGoldEarned ?? 0) * 4;

  return score;
}

function scoreMoveForOrdering(state: BattleState, move: ChessMove): number {
  let s = 0;
  const mover = state.pieces.find((p) => p.uid === move.pieceUid);
  if (move.capturedUid) {
    const victim = state.pieces.find((p) => p.uid === move.capturedUid);
    if (victim && mover) {
      s += 10000 + PIECE_DEFS[victim.type].value * 10 - PIECE_DEFS[mover.type].value;
      const dist = Math.max(Math.abs(move.to.r - move.from.r), Math.abs(move.to.c - move.from.c));
      if (mover.type === 'battering_ram' && dist >= 2) {
        s += 3200;
      } else {
        if (victim.retreatsLeft > 0 || (victim.wardsLeft ?? 0) > 0) s -= 4000;
        if ((victim.hitsLeft ?? 1) > 1) s -= 3200;
      }
    }
  }
  if (move.destroyBarricadeId) s += 320;
  if (move.promotion) s += 8500 + PIECE_DEFS[move.promotion].value;
  if (mover) {
    const bannerAtTo = (state.droppedBanners ?? []).find((b) => b.r === move.to.r && b.c === move.to.c);
    if (bannerAtTo) {
      if (bannerAtTo.side === mover.side && !mover.isLeader && mover.type !== 'banner_bearer' && !mover.hasBanner) {
        s += 450;
      } else if (bannerAtTo.side !== mover.side) {
        s += 520;
      }
    }
    if (mover.type === 'mortar' && !mover.mortarMovedLastTurn) {
      s -= 120;
    }
    if ((mover.type === 'caravaneer' || mover.type === 'merchant') && move.to.r === promotionRow(mover.side)) {
      s += 2500;
    }
    if (mover.type === 'thief') {
      if (!mover.reversed && move.to.r === promotionRow(mover.side)) s += 2200;
      if (mover.reversed && move.to.r === homeRow(mover.side)) s += 2500;
    }
    if (mover.type === 'digger') {
      if (!mover.reversed && (state.mines ?? []).some((m) => m.r === move.to.r && m.c === move.to.c)) {
        s += 2400;
      }
      if (mover.reversed && move.to.r === homeRow(mover.side)) s += 2500;
    }
  }
  if (move.castleSide) s += 600;
  const toCenter = 8 - (Math.abs(move.to.r - (BOARD_ROWS - 1) / 2) + Math.abs(move.to.c - (BOARD_COLS - 1) / 2));
  s += toCenter * 12;
  if (mover) {
    const dirSign = (mover.type === 'thief' || mover.type === 'digger') && mover.reversed ? -1 : 1;
    s += (mover.side === 'enemy' ? move.to.r - move.from.r : move.from.r - move.to.r) * 8 * dirSign;
  }
  return s;
}

function generateCompactLegalMoves(state: BattleState, side: 'player' | 'enemy'): ChessMove[] {
  const raw = generateAllLegalMoves(state, side, false);
  for (let i = 0; i < raw.length; i++) {
    const m = raw[i];
    const p = state.pieces.find((x) => x.uid === m.pieceUid);
    if (p && needsPromotion(p, m.to.r)) {
      raw[i] = { ...m, promotion: pickBestPromotion(p.type) };
    }
  }
  return raw;
}

function generateCandidateActions(state: BattleState, side: 'player' | 'enemy', allowSpecials: boolean): AIAction[] {
  const moves = generateCompactLegalMoves(state, side);
  moves.sort((a, b) => scoreMoveForOrdering(state, b) - scoreMoveForOrdering(state, a));
  const actions: AIAction[] = moves.map((move) => ({ kind: 'move', move }));

  if (!allowSpecials || state.activeHastedUid) return actions;

  // Ranged attacks (Slinger, Archer, Crossbowman, Heavy Crossbowman, Arquebusier, Cossack Plastun, Ranger, Arcane Archer)
  for (const p of state.pieces) {
    if (p.side !== side || p.rangedAttacksLeft <= 0 || (p.stunnedTurns ?? 0) > 0) continue;
    const targets = getRangedTargets(state, p.uid);
    if (targets.length === 0) continue;
    const isArquebusier = p.type === 'arquebusier';
    const isSlinger = p.type === 'slinger';
    const isLegionary = p.type === 'legionary';
    const bestTarget = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        if (!occ) return { sq, val: 0 };
        const isEntrenchedXbow =
          occ.type === 'heavy_crossbowman' && Boolean(occ.entrenched) && !occ.shieldBroken;
        let val = PIECE_DEFS[occ.type].value;
        if (isLegionary) {
          if ((occ.type === 'shieldbearer' && !occ.shieldBroken) || isEntrenchedXbow) {
            val += 95;
          } else {
            val -= occ.retreatsLeft * 110;
          }
        } else if (isSlinger) {
          if (isEntrenchedXbow || occ.type === 'mortar') val += 85;
          else if ((occ.hitsLeft ?? 1) > 1 || occ.type === 'shieldbearer') val = Math.round(val * 0.65);
        } else if (isArquebusier) {
          if (isEntrenchedXbow || occ.type === 'shieldbearer' || (occ.hitsLeft ?? 1) > 1) val += 55;
        } else {
          const shieldMod = occ.type === 'shieldbearer' && !occ.shieldBroken ? 0.55 : 1;
          val = Math.round(val * shieldMod) - occ.retreatsLeft * 120;
        }
        val -= (occ.wardsLeft ?? 0) * 110;
        return { sq, val };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (bestTarget && bestTarget.val >= 95) {
      actions.unshift({ kind: 'ranged', shooterUid: p.uid, target: bestTarget.sq });
    }
  }

  // Arcane Archer / Adventurer / Archmage Magic Arrow
  for (const p of state.pieces) {
    if (p.side !== side) continue;
    const hasMagicArrow =
      ((p.type === 'arcane_archer' || p.type === 'adventurer') && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.magic_arrow ?? 0) > 0);
    if (!hasMagicArrow) continue;
    const targets = getMagicArrowTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        const shieldMod =
          occ?.type === 'shieldbearer' || (occ?.type === 'heavy_crossbowman' && occ.entrenched)
            ? 0.55
            : 1;
        const val = occ ? Math.round(PIECE_DEFS[occ.type].value * shieldMod) - (occ.wardsLeft ?? 0) * 110 : 0;
        return { sq, val };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 115) {
      actions.unshift({ kind: 'magic_arrow', archerUid: p.uid, target: best.sq });
    }
  }

  // Warlock Magic Bolts (native, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side) continue;
    const hasBolts =
      (p.type === 'warlock' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.magic_bolts ?? 0) > 0) ||
      (p.bonusSpell === 'magic_bolts' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasBolts) continue;
    const targets = getMagicBoltTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        return { sq, val: occ ? PIECE_DEFS[occ.type].value : 0 };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 140) {
      actions.unshift({ kind: 'bolts', warlockUid: p.uid, target: best.sq });
    }
  }

  // Mage Magic Storm (native, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side) continue;
    const hasStorm =
      (p.type === 'mage' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.magic_storm ?? 0) > 0) ||
      (p.bonusSpell === 'magic_storm' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasStorm) continue;
    const opts = getMagicStormOptions(state, p.uid);
    if (opts.length === 0) continue;
    opts.sort((a, b) => b.enemyCount - a.enemyCount);
    if (opts[0].enemyCount >= 1) {
      actions.unshift({ kind: 'storm', mageUid: p.uid, center: opts[0].center });
    }
  }

  // Ward Mage Cast Ward (native, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasWard =
      (p.type === 'ward_mage' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.cast_ward ?? 0) > 0) ||
      (p.bonusSpell === 'cast_ward' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasWard) continue;
    const targets = getWardTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const ally = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        const val = ally
          ? PIECE_DEFS[ally.type].value - (ally.wardsLeft ?? 0) * 280
          : -999;
        return { sq, val };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 150) {
      actions.push({ kind: 'ward', mageUid: p.uid, target: best.sq });
    }
  }

  // Telepath / Archmage Mind Control, Stun (4 turns), and Invisibility (4 turns)
  for (const p of state.pieces) {
    if (p.side !== side || (p.type !== 'telepath' && p.type !== 'archmage') || (p.stunnedTurns ?? 0) > 0) continue;

    if ((p.mindControlChargesLeft ?? 0) > 0) {
      const targets = getTelepathMindControlTargets(state, p.uid);
      if (targets.length > 0) {
        const best = targets
          .map((sq) => {
            const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
            return { sq, val: occ ? PIECE_DEFS[occ.type].value : 0 };
          })
          .sort((a, b) => b.val - a.val)[0];
        if (best && best.val >= 180) {
          actions.unshift({ kind: 'telepath_mind_control', telepathUid: p.uid, target: best.sq });
        }
      }
    }

    if ((p.stunChargesLeft ?? 0) > 0) {
      const targets = getTelepathStunTargets(state, p.uid);
      if (targets.length > 0) {
        const best = targets
          .map((sq) => {
            const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
            const alreadyStunned = (occ?.stunnedTurns ?? 0) > 0;
            return { sq, val: occ && !alreadyStunned ? PIECE_DEFS[occ.type].value : -999 };
          })
          .sort((a, b) => b.val - a.val)[0];
        if (best && best.val >= 130) {
          actions.unshift({ kind: 'telepath_stun', telepathUid: p.uid, target: best.sq });
        }
      }
    }

    if ((p.invisChargesLeft ?? 0) > 0) {
      const targets = getTelepathInvisTargets(state, p.uid);
      if (targets.length > 0) {
        const best = targets
          .map((sq) => {
            const ally = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
            const alreadyInvis = (ally?.invisibleTurns ?? 0) > 0;
            return { sq, val: ally && !alreadyInvis ? PIECE_DEFS[ally.type].value : -999 };
          })
          .sort((a, b) => b.val - a.val)[0];
        if (best && best.val >= 160) {
          actions.push({ kind: 'telepath_invis', telepathUid: p.uid, target: best.sq });
        }
      }
    }
  }

  // Trapper Place Trap (native, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side) continue;
    const hasTrap =
      (p.type === 'trapper' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.place_trap ?? 0) > 0) ||
      (p.bonusSpell === 'place_trap' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasTrap) continue;
    const squares = getTrapSquares(state, p.uid);
    if (squares.length === 0) continue;
    const idealRow = side === 'enemy' ? Math.min(BOARD_ROWS - 3, p.r + 2) : Math.max(2, p.r - 2);
    const bestSq = squares.reduce((best, sq) => {
      const bDist = Math.abs(best.r - idealRow) + Math.abs(best.c - (BOARD_COLS - 1) / 2);
      const sDist = Math.abs(sq.r - idealRow) + Math.abs(sq.c - (BOARD_COLS - 1) / 2);
      return sDist < bDist ? sq : best;
    }, squares[0]);
    actions.push({ kind: 'trap', trapperUid: p.uid, target: bestSq });
  }

  // Builder Build Barricade (native, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side) continue;
    const hasBarricade =
      (p.type === 'builder' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.build_barricade ?? 0) > 0) ||
      (p.bonusSpell === 'build_barricade' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasBarricade) continue;
    const squares = getBarricadeSquares(state, p.uid);
    if (squares.length === 0) continue;
    const idealRow = side === 'enemy' ? p.r + 1 : p.r - 1;
    const bestSq = squares.reduce((best, sq) => {
      const bDist = Math.abs(best.r - idealRow) + Math.abs(best.c - (BOARD_COLS - 1) / 2);
      const sDist = Math.abs(sq.r - idealRow) + Math.abs(sq.c - (BOARD_COLS - 1) / 2);
      return sDist < bDist ? sq : best;
    }, squares[0]);
    actions.push({ kind: 'barricade', builderUid: p.uid, target: bestSq });
  }

  // Summons (Necromancer, Elementalist, Illusionist, Sculptor, Archmage, or bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const kind = PIECE_DEFS[p.type].specialKind;
    let spawnType: PieceType | null = null;
    let source: { kind: 'soul' | 'corpse'; id: string; label?: string } | undefined;

    if (p.type === 'archmage') {
      if ((p.archmageSpellsLeft?.summon_illusion ?? 0) > 0) {
        spawnType = 'illusory_queen';
      } else if ((p.ironSummonsLeft ?? 0) > 0) {
        spawnType = 'iron_pawn';
      } else if ((p.archmageSpellsLeft?.summon_elemental ?? 0) > 0) {
        spawnType = 'elemental_pawn';
      } else if ((p.stoneSummonsLeft ?? 0) > 0) {
        spawnType = 'stone_pawn';
      } else if ((p.archmageSpellsLeft?.raise_skeleton ?? 0) > 0) {
        const sources = getNecromancerSkeletonSources(state, side);
        if (sources.length > 0) {
          spawnType = 'skeleton';
          source = { kind: sources[0].kind, id: sources[0].id, label: sources[0].label };
        }
      }
    } else if (kind === 'sculpt_pawn') {
      if ((p.ironSummonsLeft ?? 0) > 0) spawnType = 'iron_pawn';
      else if ((p.stoneSummonsLeft ?? 0) > 0) spawnType = 'stone_pawn';
    } else if (p.specialChargesLeft > 0 && p.type !== 'adventurer') {
      if (kind === 'raise_skeleton') {
        const sources = getNecromancerSkeletonSources(state, side);
        if (sources.length > 0) {
          spawnType = 'skeleton';
          source = { kind: sources[0].kind, id: sources[0].id, label: sources[0].label };
        }
      } else if (kind === 'summon_elemental') {
        spawnType = 'elemental_pawn';
      } else if (kind === 'summon_illusion') {
        spawnType = 'illusory_queen';
      }
    } else if (p.bonusSpell && (p.bonusSpellChargesLeft ?? 0) > 0) {
      if (p.bonusSpell === 'raise_skeleton') {
        const sources = getNecromancerSkeletonSources(state, side);
        if (sources.length > 0) {
          spawnType = 'skeleton';
          source = { kind: sources[0].kind, id: sources[0].id, label: sources[0].label };
        }
      } else if (p.bonusSpell === 'summon_elemental') {
        spawnType = 'elemental_pawn';
      } else if (p.bonusSpell === 'summon_illusion') {
        spawnType = 'illusory_queen';
      }
    }

    if (!spawnType) continue;
    const squares = getSummonSquares(state, p.uid, spawnType);
    if (squares.length > 0) {
      const targetRow = side === 'enemy' ? BOARD_ROWS / 2 - 1 : BOARD_ROWS / 2;
      const bestSq = squares.reduce((best, sq) => {
        const bDist = Math.abs(best.r - targetRow) + Math.abs(best.c - (BOARD_COLS - 1) / 2);
        const sDist = Math.abs(sq.r - targetRow) + Math.abs(sq.c - (BOARD_COLS - 1) / 2);
        return sDist < bDist ? sq : best;
      }, squares[0]);
      actions.push({ kind: 'summon', casterUid: p.uid, spawnType, target: bestSq, source });
    }
  }

  // Healer Revive
  const captured = getRevivableCaptured(state, side);
  if (captured.length > 0) {
    const topFallen = captured[0];
    if (PIECE_DEFS[topFallen.type].value >= 140 || captured.length >= 2) {
      const healers = state.pieces.filter((p) => p.side === side && p.revivesLeft > 0);
      for (const h of healers.slice(0, 2)) {
        const squares = getReviveSquares(state, h.uid, topFallen.uid);
        if (squares.length > 0) {
          const bestSq = squares.reduce((best, sq) => {
            const bDist = Math.abs(best.r - (side === 'enemy' ? 2 : BOARD_ROWS - 3)) + Math.abs(best.c - (BOARD_COLS - 1) / 2);
            const sDist = Math.abs(sq.r - (side === 'enemy' ? 2 : BOARD_ROWS - 3)) + Math.abs(sq.c - (BOARD_COLS - 1) / 2);
            return sDist < bDist ? sq : best;
          }, squares[0]);
          actions.unshift({ kind: 'revive', healerUid: h.uid, capturedUid: topFallen.uid, target: bestSq });
          break;
        }
      }
    }
  }

  // Sanctuary (Cleric, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasSanctuary =
      (p.type === 'cleric' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.sanctuary ?? 0) > 0) ||
      (p.bonusSpell === 'sanctuary' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasSanctuary) continue;
    const targets = getSanctuaryTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const ally = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        const val = ally
          ? PIECE_DEFS[ally.type].value - ((ally.sanctuaryTurns ?? 0) > 0 ? 500 : 0)
          : -999;
        return { sq, val };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 180) {
      actions.push({ kind: 'sanctuary', casterUid: p.uid, target: best.sq });
    }
  }

  // Command: Retreat (Paladin, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasCmd =
      (p.type === 'paladin' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.command_retreat ?? 0) > 0) ||
      (p.bonusSpell === 'command_retreat' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasCmd) continue;
    const targets = getCommandRetreatTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        return { sq, val: occ ? PIECE_DEFS[occ.type].value : 0 };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 160) {
      actions.push({ kind: 'command_retreat', casterUid: p.uid, target: best.sq });
    }
  }

  // Fireball (Pyromancer, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasFireball =
      (p.type === 'pyromancer' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.fireball ?? 0) > 0) ||
      (p.bonusSpell === 'fireball' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasFireball) continue;
    const opts = getFireballOptions(state, p.uid);
    if (opts.length === 0) continue;
    opts.sort((a, b) => b.enemyCount * 2 + b.obstacleCount - (a.enemyCount * 2 + a.obstacleCount));
    if (opts[0].enemyCount >= 1 || opts[0].obstacleCount >= 2) {
      actions.unshift({ kind: 'fireball', casterUid: p.uid, center: opts[0].center });
    }
  }

  // Thunderwave (Storm Mage, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasWave =
      (p.type === 'storm_mage' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.thunderwave ?? 0) > 0) ||
      (p.bonusSpell === 'thunderwave' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasWave) continue;
    const targets = getThunderwaveTargets(state, p.uid);
    if (targets.length >= 1) {
      actions.unshift({ kind: 'thunderwave', casterUid: p.uid });
    }
  }

  // Web (Druid, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasWeb =
      (p.type === 'druid' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.web_spell ?? 0) > 0) ||
      (p.bonusSpell === 'web_spell' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasWeb) continue;
    const centers = getWebCastTargets(state, p.uid);
    if (centers.length === 0) continue;
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    const best = centers
      .map((sq) => {
        let enemiesInside = 0;
        for (const t of state.pieces) {
          if (t.side === enemy && !t.isLeader && Math.abs(t.r - sq.r) <= 1 && Math.abs(t.c - sq.c) <= 1) {
            enemiesInside++;
          }
        }
        const centerBonus = 8 - (Math.abs(sq.r - (BOARD_ROWS - 1) / 2) + Math.abs(sq.c - (BOARD_COLS - 1) / 2));
        return { sq, score: enemiesInside * 100 + centerBonus };
      })
      .sort((a, b) => b.score - a.score)[0];
    if (best) {
      actions.push({ kind: 'web_spell', casterUid: p.uid, center: best.sq });
    }
  }

  // Dispel Magic (Spellbreaker, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasDispel =
      (p.type === 'spellbreaker' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.dispel_magic ?? 0) > 0) ||
      (p.bonusSpell === 'dispel_magic' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasDispel) continue;
    const targets = getDispelTargets(state, p.uid);
    if (targets.length === 0) continue;
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        let val = 0;
        if (occ) {
          if (occ.side === enemy && occ.isSummon) val += PIECE_DEFS[occ.type].value;
          else if (occ.side === enemy) {
            val += (occ.wardsLeft ?? 0) * 90 + ((occ.invisibleTurns ?? 0) > 0 ? 140 : 0) + ((occ.sanctuaryTurns ?? 0) > 0 ? 110 : 0);
          } else if (occ.side === side && (occ.stunnedTurns ?? 0) > 0) {
            val += Math.round(PIECE_DEFS[occ.type].value * 0.45);
          }
        }
        if ((state.barricades ?? []).some((b) => b.r === sq.r && b.c === sq.c && b.side === enemy)) val += 80;
        if ((state.webZones ?? []).some((w) => w.side === enemy && Math.abs(w.r - sq.r) <= 1 && Math.abs(w.c - sq.c) <= 1)) val += 95;
        return { sq, val };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 75) {
      actions.unshift({ kind: 'dispel_magic', casterUid: p.uid, target: best.sq });
    }
  }

  // Misty Step & Transposition (Rift Mage, bonusSpell, or Archmage)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasMisty =
      (p.type === 'rift_mage' && (p.mistyStepChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.misty_step ?? 0) > 0) ||
      (p.bonusSpell === 'misty_step' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (hasMisty) {
      const squares = getMistyStepSquares(state, p.uid);
      if (squares.length > 0) {
        const bestSq = squares
          .map((sq) => ({
            sq,
            distScore: 8 - (Math.abs(sq.r - (BOARD_ROWS - 1) / 2) + Math.abs(sq.c - (BOARD_COLS - 1) / 2)),
          }))
          .sort((a, b) => b.distScore - a.distScore)[0].sq;
        actions.push({ kind: 'misty_step', casterUid: p.uid, target: bestSq });
      }
    }

    const hasTransp =
      (p.type === 'rift_mage' && (p.transpositionChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.transposition ?? 0) > 0) ||
      (p.bonusSpell === 'transposition' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (hasTransp) {
      const firsts = getTranspositionFirstTargets(state, p.uid);
      if (firsts.length > 0) {
        const first = firsts[0];
        const seconds = getTranspositionSecondTargets(state, p.uid, first);
        if (seconds.length > 0) {
          actions.push({ kind: 'transposition', casterUid: p.uid, first, second: seconds[0] });
        }
      }
    }
  }

  // Haste (Chronomancer, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasHaste =
      (p.type === 'chronomancer' && (p.hasteChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.haste ?? 0) > 0) ||
      (p.bonusSpell === 'haste' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasHaste) continue;
    const targets = getHasteTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const ally = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        return { sq, val: ally ? PIECE_DEFS[ally.type].value : 0 };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 200) {
      actions.push({ kind: 'haste', casterUid: p.uid, target: best.sq });
    }
  }

  // Slow 3x3 (Chronomancer, Telepath, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasSlow =
      ((p.type === 'chronomancer' || p.type === 'telepath') && (p.slowChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.slow ?? 0) > 0) ||
      (p.bonusSpell === 'slow' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasSlow) continue;
    const centers = getSlowCastTargets(state, p.uid);
    if (centers.length === 0) continue;
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    const best = centers
      .map((sq) => {
        let enemyScore = 0;
        for (const t of state.pieces) {
          if (t.side === enemy && Math.abs(t.r - sq.r) <= 1 && Math.abs(t.c - sq.c) <= 1) {
            enemyScore += Math.min(240, Math.round(PIECE_DEFS[t.type].value * 0.4));
          }
        }
        return { sq, enemyScore };
      })
      .sort((a, b) => b.enemyScore - a.enemyScore)[0];
    if (best && best.enemyScore >= 80) {
      actions.push({ kind: 'slow', casterUid: p.uid, center: best.sq });
    }
  }

  // Chain Lightning (Storm Mage, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasChain =
      (p.type === 'storm_mage' && (p.chainLightningChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.chain_lightning ?? 0) > 0) ||
      (p.bonusSpell === 'chain_lightning' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasChain) continue;
    const targets = getChainLightningTargets(state, p.uid);
    if (targets.length === 0) continue;
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    const best = targets
      .map((sq) => {
        const first = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        let chainScore = first ? PIECE_DEFS[first.type].value : 0;
        for (const other of state.pieces) {
          if (
            other.side === enemy &&
            !other.isLeader &&
            (other.invisibleTurns ?? 0) === 0 &&
            other.uid !== first?.uid &&
            Math.max(Math.abs(other.r - sq.r), Math.abs(other.c - sq.c)) <= 2
          ) {
            chainScore += Math.round(PIECE_DEFS[other.type].value * 0.55);
          }
        }
        return { sq, val: chainScore };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 140) {
      actions.unshift({ kind: 'chain_lightning', casterUid: p.uid, target: best.sq });
    }
  }

  // Acid Arrow (Alchemist, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasAcid =
      (p.type === 'alchemist' && p.specialChargesLeft > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.acid_arrow ?? 0) > 0) ||
      (p.bonusSpell === 'acid_arrow' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasAcid) continue;
    const targets = getAcidArrowTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        const alreadyAcid = (occ?.acidTurns ?? 0) > 0 ? 120 : 0;
        return { sq, val: occ ? PIECE_DEFS[occ.type].value - alreadyAcid : 0 };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 140) {
      actions.unshift({ kind: 'acid_arrow', casterUid: p.uid, target: best.sq });
    }
  }

  // Wall of Stone (Geomancer, Sculptor, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasWall =
      (p.type === 'geomancer' && p.specialChargesLeft > 0) ||
      (p.type === 'sculptor' && (p.wallChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.wall_of_stone ?? 0) > 0) ||
      (p.bonusSpell === 'wall_of_stone' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasWall) continue;
    const hCenters = getWallOfStoneTargets(state, p.uid, 'h');
    const vCenters = getWallOfStoneTargets(state, p.uid, 'v');
    const idealRow = side === 'enemy' ? p.r + 1 : p.r - 1;
    let bestWall: { sq: Coord; orientation: 'h' | 'v'; score: number } | null = null;
    for (const [orientation, list] of [
      ['h', hCenters],
      ['v', vCenters],
    ] as const) {
      for (const sq of list) {
        const dist = Math.abs(sq.r - idealRow) + Math.abs(sq.c - (BOARD_COLS - 1) / 2);
        const s = (orientation === 'h' ? 8 : 0) - dist;
        if (!bestWall || s > bestWall.score) {
          bestWall = { sq, orientation, score: s };
        }
      }
    }
    if (bestWall) {
      actions.push({
        kind: 'wall_of_stone',
        casterUid: p.uid,
        center: bestWall.sq,
        orientation: bestWall.orientation,
      });
    }
  }

  // Vampiric Touch (Blood Mage, Necromancer, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasVamp =
      (p.type === 'blood_mage' && p.specialChargesLeft > 0) ||
      (p.type === 'necromancer' && (p.vampiricChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.vampiric_touch ?? 0) > 0) ||
      (p.bonusSpell === 'vampiric_touch' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasVamp) continue;
    const targets = getVampiricTouchTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        return { sq, val: occ ? PIECE_DEFS[occ.type].value : 0 };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 95) {
      actions.unshift({ kind: 'vampiric_touch', casterUid: p.uid, target: best.sq });
    }
  }

  // Mirror Image (Illusionist, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasMirror =
      (p.type === 'illusionist' && (p.mirrorImageChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.mirror_image ?? 0) > 0) ||
      (p.bonusSpell === 'mirror_image' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasMirror) continue;
    const targets = getMirrorImageTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const ally = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        const already = (ally?.mirrorImages ?? 0) > 0 ? 400 : 0;
        return { sq, val: ally ? PIECE_DEFS[ally.type].value - already : -999 };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 180) {
      actions.push({ kind: 'mirror_image', casterUid: p.uid, target: best.sq });
    }
  }

  // Banishment (Inquisitor, Rift Mage, Archmage, bonusSpell)
  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0) continue;
    const hasBanish =
      (p.type === 'inquisitor' && p.specialChargesLeft > 0) ||
      (p.type === 'rift_mage' && (p.banishmentChargesLeft ?? 0) > 0) ||
      (p.type === 'archmage' && (p.archmageSpellsLeft?.banishment ?? 0) > 0) ||
      (p.bonusSpell === 'banishment' && (p.bonusSpellChargesLeft ?? 0) > 0);
    if (!hasBanish) continue;
    const targets = getBanishmentTargets(state, p.uid);
    if (targets.length === 0) continue;
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        return { sq, val: occ ? PIECE_DEFS[occ.type].value : 0 };
      })
      .sort((a, b) => b.val - a.val)[0];
    if (best && best.val >= 180) {
      actions.unshift({ kind: 'banishment', casterUid: p.uid, target: best.sq });
    }
  }

  // Mortar Artillery Shell (Mortar)
  for (const p of state.pieces) {
    if (p.side !== side || p.type !== 'mortar' || (p.stunnedTurns ?? 0) > 0) continue;
    const targets = getMortarShellTargets(state, p.uid);
    if (targets.length === 0) continue;
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    let bestTarget: { sq: Coord; val: number } | null = null;
    for (const sq of targets) {
      let val = 0;
      for (const t of state.pieces) {
        if (t.isLeader || (t.invisibleTurns ?? 0) > 0) continue;
        const d = Math.max(Math.abs(t.r - sq.r), Math.abs(t.c - sq.c));
        if (d === 0) {
          val += t.side === enemy ? Math.round(PIECE_DEFS[t.type].value * 0.72) : -PIECE_DEFS[t.type].value;
        } else if (d === 1) {
          val += t.side === enemy ? Math.round(PIECE_DEFS[t.type].value * 0.3) : -Math.round(PIECE_DEFS[t.type].value * 0.45);
        }
      }
      if ((state.fortifications ?? []).some((f) => f.r === sq.r && f.c === sq.c && f.side === enemy)) val += 55;
      if ((state.barricades ?? []).some((b) => b.r === sq.r && b.c === sq.c && b.side === enemy)) val += 35;
      if (!bestTarget || val > bestTarget.val) bestTarget = { sq, val };
    }
    if (bestTarget && bestTarget.val >= 95) {
      actions.unshift({ kind: 'mortar_shell', mortarUid: p.uid, target: bestTarget.sq });
    }
  }

  // Hornblower Rhythm Toggle
  for (const p of state.pieces) {
    if (p.side !== side || p.type !== 'hornblower' || !canToggleHornRhythm(state, p.uid)) continue;
    const rad = getAuraRadius(p, state.hills, state.fortifications);
    const alliesInAura = state.pieces.filter(
      (a) => a.side === side && !a.isLeader && a.uid !== p.uid && Math.max(Math.abs(a.r - p.r), Math.abs(a.c - p.c)) <= rad
    );
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    const nearbyEnemies = state.pieces.filter(
      (e) => e.side === enemy && Math.max(Math.abs(e.r - p.r), Math.abs(e.c - p.c)) <= rad + 3
    );
    const curMode = p.hornMode ?? 'defense';
    if (curMode === 'defense' && alliesInAura.length >= 2 && nearbyEnemies.length >= 1) {
      actions.push({ kind: 'horn_rhythm', hornUid: p.uid });
    } else if (curMode === 'attack' && alliesInAura.length === 0) {
      actions.push({ kind: 'horn_rhythm', hornUid: p.uid });
    }
  }

  // Heavy Crossbowman Entrench / Un-entrench Toggle
  for (const p of state.pieces) {
    if (p.side !== side || p.type !== 'heavy_crossbowman' || !canToggleEntrench(state, p.uid)) continue;
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    const maxRange =
      (PIECE_DEFS.heavy_crossbowman.rangedRange ?? 6) +
      (state.hills?.some((h) => h.r === p.r && h.c === p.c) ? 1 : 0);
    const enemyInRange = state.pieces.some(
      (e) =>
        e.side === enemy &&
        !e.isLeader &&
        (e.invisibleTurns ?? 0) === 0 &&
        !(e.type === 'heavy_crossbowman' && e.entrenched) &&
        Math.max(Math.abs(e.r - p.r), Math.abs(e.c - p.c)) <= maxRange
    );
    if (!p.entrenched && p.rangedAttacksLeft > 0 && enemyInRange) {
      actions.unshift({ kind: 'entrench_toggle', unitUid: p.uid });
    } else if (p.entrenched && (p.rangedAttacksLeft <= 0 || !enemyInRange)) {
      actions.push({ kind: 'entrench_toggle', unitUid: p.uid });
    }
  }

  // Fire Thrower: burning pitch pot against enemy forts/barricades/entrenched/mortars/units
  for (const p of state.pieces) {
    if (p.side !== side || p.type !== 'fire_thrower' || p.rangedAttacksLeft <= 0 || (p.stunnedTurns ?? 0) > 0) {
      continue;
    }
    const targets = getFireThrowTargets(state, p.uid);
    if (targets.length === 0) continue;
    const enemy = side === 'enemy' ? 'player' : 'enemy';
    const best = targets
      .map((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c && x.side === enemy);
        const hasFort = (state.fortifications ?? []).some((f) => f.r === sq.r && f.c === sq.c && f.side === enemy);
        const hasBar = (state.barricades ?? []).some((b) => b.r === sq.r && b.c === sq.c && b.side === enemy);
        let score = 0;
        if (hasFort) score += 140;
        if (hasBar) score += 95;
        if (occ && !occ.isLeader) {
          score += Math.round(PIECE_DEFS[occ.type].value * 0.55);
          if (occ.type === 'heavy_crossbowman' && occ.entrenched) score += 100;
          if (occ.type === 'mortar') score += 95;
        }
        return { sq, score };
      })
      .sort((a, b) => b.score - a.score)[0];
    if (best && best.score >= 85) {
      actions.unshift({ kind: 'fire_throw', unitUid: p.uid, target: best.sq });
    }
  }

  // Engineer field ops: demolish adjacent enemy trap/barricade/fort, reload mortar/ranged, bridge river, or build fort
  for (const p of state.pieces) {
    if (p.side !== side || p.type !== 'engineer' || p.specialChargesLeft <= 0 || (p.stunnedTurns ?? 0) > 0) {
      continue;
    }
    const demolishTargets = getEngineerDemolishTargets(state, p.uid);
    if (demolishTargets.length > 0) {
      actions.unshift({ kind: 'engineer_demolish', engineerUid: p.uid, target: demolishTargets[0] });
    }
    const reloadTargets = getEngineerReloadTargets(state, p.uid);
    if (reloadTargets.length > 0) {
      const prioritySq = reloadTargets.find((sq) => {
        const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c);
        return (
          (occ?.type === 'mortar' && (occ.mortarMovedLastTurn || occ.specialChargesLeft <= 1)) ||
          (occ?.type === 'arquebusier' && ((occ.reloadingTurns ?? 0) > 0 || occ.rangedAttacksLeft <= 1))
        );
      });
      actions.push({ kind: 'engineer_reload', engineerUid: p.uid, target: prioritySq ?? reloadTargets[0] });
    }
    const bridgeSquares = getEngineerBridgeSquares(state, p.uid);
    if (bridgeSquares.length > 0) {
      actions.push({ kind: 'engineer_bridge', engineerUid: p.uid, target: bridgeSquares[0] });
    }
    const fortCoord = getEngineerBuildFortCoord(state, p.uid);
    if (fortCoord && ((side === 'enemy' && p.r >= 3) || (side === 'player' && p.r <= BOARD_ROWS - 4))) {
      actions.push({ kind: 'engineer_fort', engineerUid: p.uid });
    }
  }

  // 8 New Spells
  const opp = side === 'enemy' ? 'player' : 'enemy';
  const isRangedOrCaster = (u: BattleState['pieces'][number]): boolean =>
    u.type === 'arquebusier' ||
    u.type === 'cossack_plastun' ||
    u.type === 'mortar' ||
    u.type === 'arcane_archer' ||
    Boolean(PIECE_DEFS[u.type].specialKind && PIECE_DEFS[u.type].specialKind !== 'engineer_ops' && PIECE_DEFS[u.type].specialKind !== 'place_trap' && PIECE_DEFS[u.type].specialKind !== 'build_barricade');

  for (const p of state.pieces) {
    if (p.side !== side || (p.stunnedTurns ?? 0) > 0 || (p.panicTurns ?? 0) > 0) continue;

    if (canCastNewPackSpell(state, p, 'fear_aura')) {
      const targets = getFearAuraTargets(state, p.uid);
      const best = targets
        .map((sq) => {
          const cnt = state.pieces.filter(
            (e) => e.side === opp && !e.isLeader && e.type !== 'berserker' && (e.panicTurns ?? 0) === 0 && Math.abs(e.r - sq.r) <= 1 && Math.abs(e.c - sq.c) <= 1
          ).length;
          return { sq, cnt };
        })
        .sort((a, b) => b.cnt - a.cnt)[0];
      if (best && best.cnt >= 1) {
        actions.unshift({ kind: 'fear_aura', casterUid: p.uid, center: best.sq });
      }
    }

    if (canCastNewPackSpell(state, p, 'silence_zone')) {
      const targets = getSilenceZoneTargets(state, p.uid);
      const best = targets
        .map((sq) => {
          const cnt = state.pieces.filter(
            (e) => e.side === opp && !e.isLeader && isRangedOrCaster(e) && Math.abs(e.r - sq.r) <= 1 && Math.abs(e.c - sq.c) <= 1
          ).length;
          return { sq, cnt };
        })
        .sort((a, b) => b.cnt - a.cnt)[0];
      if (best && best.cnt >= 1) {
        actions.push({ kind: 'silence_zone', casterUid: p.uid, center: best.sq });
      }
    }

    if (canCastNewPackSpell(state, p, 'darkness_zone')) {
      const targets = getDarknessZoneTargets(state, p.uid);
      const best = targets
        .map((sq) => {
          const cnt = state.pieces.filter(
            (e) => e.side === opp && !e.isLeader && (PIECE_DEFS[e.type].rangedRange ?? 0) > 0 && Math.abs(e.r - sq.r) <= 1 && Math.abs(e.c - sq.c) <= 1
          ).length;
          return { sq, cnt };
        })
        .sort((a, b) => b.cnt - a.cnt)[0];
      if (best && best.cnt >= 1) {
        actions.push({ kind: 'darkness_zone', casterUid: p.uid, center: best.sq });
      }
    }

    if (canCastNewPackSpell(state, p, 'ice_sheet')) {
      let bestIce: { sq: Coord; orientation: 'h' | 'v'; val: number } | null = null;
      for (const orientation of ['h', 'v'] as const) {
        const centers = getIceSheetTargets(state, p.uid, orientation);
        for (const sq of centers) {
          const line = getWallLineCoords(sq, orientation);
          let val = 0;
          for (const q of line) {
            if ((state.fireZones ?? []).some((fz) => fz.r === q.r && fz.c === q.c)) val += 65;
            if (state.pieces.some((e) => e.side === opp && Math.abs(e.r - q.r) <= 1 && Math.abs(e.c - q.c) <= 1)) val += 22;
          }
          if (!bestIce || val > bestIce.val) bestIce = { sq, orientation, val };
        }
      }
      if (bestIce && bestIce.val >= 44) {
        actions.push({ kind: 'ice_sheet', casterUid: p.uid, center: bestIce.sq, orientation: bestIce.orientation });
      }
    }

    if (canCastNewPackSpell(state, p, 'soul_link')) {
      const targets = getSoulLinkTargets(state, p.uid);
      const best = targets
        .map((sq) => {
          const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c && x.side === opp);
          const adj = state.pieces
            .filter((x) => x.side === opp && !x.isLeader && x.uid !== occ?.uid && Math.max(Math.abs(x.r - sq.r), Math.abs(x.c - sq.c)) <= 1)
            .sort((a, b) => PIECE_DEFS[b.type].value - PIECE_DEFS[a.type].value)[0];
          const val = (occ ? PIECE_DEFS[occ.type].value : 0) + (adj ? PIECE_DEFS[adj.type].value : 0);
          return { sq, val };
        })
        .sort((a, b) => b.val - a.val)[0];
      if (best && best.val >= 280) {
        actions.unshift({ kind: 'soul_link', casterUid: p.uid, target: best.sq });
      }
    }

    if (canCastNewPackSpell(state, p, 'earthquake')) {
      let bestEq: { sq: Coord; orientation: 'h' | 'v'; val: number } | null = null;
      for (const orientation of ['h', 'v'] as const) {
        const centers = getEarthquakeTargets(state, p.uid, orientation);
        for (const sq of centers) {
          const line = getEarthquakeLineCoords(sq, orientation);
          let val = 0;
          for (const q of line) {
            if ((state.barricades ?? []).some((b) => b.r === q.r && b.c === q.c && b.side === opp)) val += 55;
            if ((state.fortifications ?? []).some((f) => f.r === q.r && f.c === q.c && f.side === opp)) val += 90;
            const occ = state.pieces.find((x) => x.r === q.r && x.c === q.c && x.side === opp && !x.isLeader && x.type !== 'griffon');
            if (occ) {
              val += 50;
              if (occ.type === 'heavy_crossbowman' && occ.entrenched) val += 75;
              if (occ.type === 'mortar') val += 80;
            }
          }
          if (!bestEq || val > bestEq.val) bestEq = { sq, orientation, val };
        }
      }
      if (bestEq && bestEq.val >= 90) {
        actions.unshift({ kind: 'earthquake', casterUid: p.uid, center: bestEq.sq, orientation: bestEq.orientation });
      }
    }

    if (canCastNewPackSpell(state, p, 'frailty_curse')) {
      const targets = getFrailtyCurseTargets(state, p.uid);
      const best = targets
        .map((sq) => {
          const occ = state.pieces.find((x) => x.r === sq.r && x.c === sq.c && x.side === opp);
          if (!occ || (occ.frailtyTurns ?? 0) > 0) return { sq, val: -1 };
          let val = PIECE_DEFS[occ.type].value;
          if (occ.type === 'shieldbearer' || (occ.type === 'heavy_crossbowman' && occ.entrenched) || occ.type === 'legionary') {
            val += 180;
          }
          if (occ.retreatsLeft > 0 || (occ.hitsLeft ?? 1) > 1) val += 100;
          return { sq, val };
        })
        .sort((a, b) => b.val - a.val)[0];
      if (best && best.val >= 150) {
        actions.unshift({ kind: 'frailty_curse', casterUid: p.uid, target: best.sq });
      }
    }

    if (canCastNewPackSpell(state, p, 'holy_purge')) {
      const targets = getHolyPurgeTargets(state, p.uid);
      const best = targets
        .map((sq) => {
          let val = 0;
          const inZ = (r: number, c: number) => Math.abs(r - sq.r) <= 1 && Math.abs(c - sq.c) <= 1;
          for (const a of state.pieces) {
            if (a.side === side && inZ(a.r, a.c) && (a.acidTurns || a.panicTurns || a.frailtyTurns || a.stunnedTurns || a.soulLinkTurns)) {
              val += 110;
            }
            if (a.side === opp && a.isSummon && inZ(a.r, a.c)) {
              val += Math.round(PIECE_DEFS[a.type].value * 0.65);
            }
          }
          val += (state.webZones ?? []).filter((z) => z.side === opp && inZ(z.r, z.c)).length * 70;
          val += (state.slowZones ?? []).filter((z) => z.side === opp && inZ(z.r, z.c)).length * 70;
          val += (state.fireZones ?? []).filter((z) => z.side === opp && inZ(z.r, z.c)).length * 55;
          return { sq, val };
        })
        .sort((a, b) => b.val - a.val)[0];
      if (best && best.val >= 85) {
        actions.unshift({ kind: 'holy_purge', casterUid: p.uid, center: best.sq });
      }
    }
  }

  return actions;
}

interface SearchContext {
  deadline: number;
  aborted: boolean;
  nodes: number;
}

function alphabeta(
  state: BattleState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ctx: SearchContext,
  beamWidth: number
): number {
  ctx.nodes++;
  if ((ctx.nodes & 31) === 0 && performance.now() > ctx.deadline) {
    ctx.aborted = true;
    return evaluateState(state);
  }
  if (depth === 0) return evaluateState(state);

  const side = maximizing ? 'enemy' : 'player';
  const moves = generateCompactLegalMoves(state, side);
  if (moves.length === 0) {
    if (state.inCheck === side) return maximizing ? -INF + (10 - depth) : INF - (10 - depth);
    return 0;
  }

  moves.sort((a, b) => scoreMoveForOrdering(state, b) - scoreMoveForOrdering(state, a));
  const limited = moves.length > beamWidth ? moves.slice(0, beamWidth) : moves;

  if (maximizing) {
    let best = -INF - 1;
    for (const m of limited) {
      const next = applyMove(state, m, false).state;
      const val = alphabeta(next, depth - 1, alpha, beta, next.turn === 'enemy', ctx, Math.max(10, beamWidth - 6));
      if (ctx.aborted) return best > -INF ? best : val;
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = INF + 1;
    for (const m of limited) {
      const next = applyMove(state, m, false).state;
      const val = alphabeta(next, depth - 1, alpha, beta, next.turn === 'enemy', ctx, Math.max(10, beamWidth - 6));
      if (ctx.aborted) return best < INF ? best : val;
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

function previewAIActionScore(state: BattleState, action: AIAction): { next: BattleState; bonus: number } {
  switch (action.kind) {
    case 'move': {
      const mover = state.pieces.find((p) => p.uid === action.move.pieceUid);
      const cap = action.move.capturedUid
        ? state.pieces.find((p) => p.uid === action.move.capturedUid)
        : undefined;
      const pikePenalty =
        mover && cap?.type === 'pikeman' && PIKE_WALL_CAVALRY_TYPES.has(mover.type)
          ? -Math.round(PIECE_DEFS[mover.type].value * 0.45)
          : 0;
      return { next: applyMove(state, action.move, false).state, bonus: pikePenalty };
    }
    case 'revive':
      return {
        next: applyRevive(state, action.healerUid, action.capturedUid, action.target, false),
        bonus: 20,
      };
    case 'ranged': {
      // Deterministic EV to avoid d20 jitter during tree search
      const shooter = state.pieces.find((p) => p.uid === action.shooterUid);
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      if (!occ) return { next: state, bonus: -100 };
      const isArq = shooter?.type === 'arquebusier';
      const isSling = shooter?.type === 'slinger';
      const isPilum = shooter?.type === 'legionary';
      const isEntrenchedXbow =
        occ.type === 'heavy_crossbowman' && Boolean(occ.entrenched) && !occ.shieldBroken;
      const wardPenalty = (occ.wardsLeft ?? 0) * 95;
      if (isPilum && ((occ.type === 'shieldbearer' && !occ.shieldBroken) || isEntrenchedXbow)) {
        return { next: state, bonus: 165 - wardPenalty };
      }
      if (
        isSling &&
        occ.type !== 'berserker' &&
        (isEntrenchedXbow || occ.type === 'mortar' || (occ.hitsLeft ?? 1) > 1 || occ.type === 'shieldbearer')
      ) {
        const disruptVal = isEntrenchedXbow || occ.type === 'mortar' ? 145 : 85;
        return { next: state, bonus: disruptVal - wardPenalty };
      }
      const shieldFactor =
        isArq
          ? 1.05
          : (occ.type === 'shieldbearer' && !occ.shieldBroken) || isEntrenchedXbow
            ? 0.45
            : 1;
      const armorPenalty = isArq ? 0 : (occ.hitsLeft ?? 1) > 1 ? 85 : 0;
      const reloadPenalty = isArq ? 18 : 0;
      const expectedGain =
        Math.round(PIECE_DEFS[occ.type].value * 0.7 * shieldFactor) -
        wardPenalty -
        armorPenalty -
        reloadPenalty -
        25;
      return { next: state, bonus: expectedGain };
    }
    case 'magic_arrow': {
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      const shieldFactor =
        occ?.type === 'shieldbearer' || (occ?.type === 'heavy_crossbowman' && occ.entrenched)
          ? 0.45
          : 0.95;
      const wardPenalty = (occ?.wardsLeft ?? 0) * 110;
      const armorPenalty = (occ?.hitsLeft ?? 1) > 1 ? 90 : 0;
      const expectedGain = occ
        ? Math.round(PIECE_DEFS[occ.type].value * shieldFactor) - wardPenalty - armorPenalty - 35
        : -100;
      return { next: state, bonus: expectedGain };
    }
    case 'summon':
      return {
        next: applySummon(state, action.casterUid, action.spawnType, action.target, action.source, false),
        bonus: 28,
      };
    case 'trap':
      return {
        next: applyPlaceTrap(state, action.trapperUid, action.target, false),
        bonus: 26,
      };
    case 'barricade':
      return {
        next: applyBuildBarricade(state, action.builderUid, action.target, false),
        bonus: 22,
      };
    case 'engineer_fort':
      return {
        next: applyEngineerBuildFort(state, action.engineerUid, false),
        bonus: 34,
      };
    case 'engineer_bridge':
      return {
        next: applyEngineerBuildBridge(state, action.engineerUid, action.target, false),
        bonus: 28,
      };
    case 'engineer_demolish':
      return {
        next: applyEngineerDemolish(state, action.engineerUid, action.target, false),
        bonus: 42,
      };
    case 'ward':
      return {
        next: applyCastWard(state, action.mageUid, action.target, false),
        bonus: 30,
      };
    case 'telepath_mind_control':
      return {
        next: applyTelepathMindControl(state, action.telepathUid, action.target, false),
        bonus: 45,
      };
    case 'telepath_stun':
      return {
        next: applyTelepathStun(state, action.telepathUid, action.target, false),
        bonus: 32,
      };
    case 'telepath_invis':
      return {
        next: applyTelepathInvis(state, action.telepathUid, action.target, false),
        bonus: 26,
      };
    case 'storm': {
      // Deterministic expectation bonus instead of random roll skewing search
      const opts = getMagicStormOptions(state, action.mageUid);
      const opt = opts.find((o) => o.center.r === action.center.r && o.center.c === action.center.c);
      return {
        next: state,
        bonus: opt ? opt.enemyCount * 115 : -100,
      };
    }
    case 'bolts': {
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      const expectedGain = occ ? Math.round(PIECE_DEFS[occ.type].value * 0.65) - 55 : -100;
      return { next: state, bonus: expectedGain };
    }
    case 'sanctuary':
      return {
        next: applySanctuary(state, action.casterUid, action.target, false),
        bonus: 28,
      };
    case 'command_retreat': {
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      return {
        next: state,
        bonus: occ ? Math.round(PIECE_DEFS[occ.type].value * 0.28) : -50,
      };
    }
    case 'fireball': {
      const opts = getFireballOptions(state, action.casterUid);
      const opt = opts.find((o) => o.center.r === action.center.r && o.center.c === action.center.c);
      return {
        next: state,
        bonus: opt ? opt.enemyCount * 110 + opt.obstacleCount * 24 : -100,
      };
    }
    case 'thunderwave': {
      const targets = getThunderwaveTargets(state, action.casterUid);
      return {
        next: state,
        bonus: targets.length * 85,
      };
    }
    case 'web_spell':
      return {
        next: applyWebSpell(state, action.casterUid, action.center, false),
        bonus: 35,
      };
    case 'dispel_magic':
      return {
        next: applyDispelMagic(state, action.casterUid, action.target, false),
        bonus: 42,
      };
    case 'misty_step':
      return {
        next: applyMistyStep(state, action.casterUid, action.target, false),
        bonus: 18,
      };
    case 'transposition':
      return {
        next: applyTransposition(state, action.casterUid, action.first, action.second, false),
        bonus: 16,
      };
    case 'haste':
      return {
        next: applyHaste(state, action.casterUid, action.target, false),
        bonus: 28,
      };
    case 'slow':
      return {
        next: applySlowSpell(state, action.casterUid, action.center, false),
        bonus: 30,
      };
    case 'wall_of_stone':
      return {
        next: applyWallOfStone(state, action.casterUid, action.center, action.orientation, false),
        bonus: 26,
      };
    case 'mirror_image':
      return {
        next: applyMirrorImage(state, action.casterUid, action.target, false),
        bonus: 24,
      };
    case 'chain_lightning': {
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      let nearby = 0;
      for (const other of state.pieces) {
        if (
          other.side === 'player' &&
          !other.isLeader &&
          (other.invisibleTurns ?? 0) === 0 &&
          other.uid !== occ?.uid &&
          Math.max(Math.abs(other.r - action.target.r), Math.abs(other.c - action.target.c)) <= 2
        ) {
          nearby++;
        }
      }
      const baseVal = occ ? Math.round(PIECE_DEFS[occ.type].value * 0.5) : 0;
      return { next: state, bonus: baseVal + Math.min(2, nearby) * 95 - 35 };
    }
    case 'acid_arrow': {
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      const val = occ ? Math.round(PIECE_DEFS[occ.type].value * 0.6) - 35 : -100;
      return { next: state, bonus: val };
    }
    case 'vampiric_touch': {
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      const val = occ ? Math.round(PIECE_DEFS[occ.type].value * 0.52) + 35 : -100;
      return { next: state, bonus: val };
    }
    case 'banishment': {
      const occ = state.pieces.find((p) => p.r === action.target.r && p.c === action.target.c);
      const val = occ ? Math.round(PIECE_DEFS[occ.type].value * 0.36) - 20 : -100;
      return { next: state, bonus: val };
    }
    case 'mortar_shell': {
      let val = 0;
      for (const t of state.pieces) {
        if (t.isLeader || (t.invisibleTurns ?? 0) > 0) continue;
        const d = Math.max(Math.abs(t.r - action.target.r), Math.abs(t.c - action.target.c));
        if (d === 0) {
          val += t.side === 'player' ? Math.round(PIECE_DEFS[t.type].value * 0.72) : -PIECE_DEFS[t.type].value;
        } else if (d === 1) {
          val += t.side === 'player' ? Math.round(PIECE_DEFS[t.type].value * 0.3) : -Math.round(PIECE_DEFS[t.type].value * 0.45);
        }
      }
      if ((state.fortifications ?? []).some((f) => f.r === action.target.r && f.c === action.target.c && f.side === 'player')) val += 55;
      if ((state.barricades ?? []).some((b) => b.r === action.target.r && b.c === action.target.c && b.side === 'player')) val += 35;
      return { next: state, bonus: val - 20 };
    }
    case 'engineer_reload':
      return {
        next: applyEngineerReload(state, action.engineerUid, action.target, false),
        bonus: 32,
      };
    case 'horn_rhythm':
      return {
        next: applyToggleHornRhythm(state, action.hornUid, false),
        bonus: 18,
      };
    case 'entrench_toggle': {
      const next = applyToggleEntrench(state, action.unitUid, false);
      const unit = next.pieces.find((p) => p.uid === action.unitUid);
      return {
        next,
        bonus: unit?.entrenched ? 32 : 8,
      };
    }
    case 'fire_throw': {
      const shooter = state.pieces.find((p) => p.uid === action.unitUid);
      const enemy = shooter?.side === 'enemy' ? 'player' : 'enemy';
      const occ = state.pieces.find(
        (p) => p.r === action.target.r && p.c === action.target.c && p.side === enemy
      );
      const hasFort = (state.fortifications ?? []).some(
        (f) => f.r === action.target.r && f.c === action.target.c && f.side === enemy
      );
      const hasBar = (state.barricades ?? []).some(
        (b) => b.r === action.target.r && b.c === action.target.c && b.side === enemy
      );
      let bonus = 0;
      if (hasFort) bonus += 130;
      if (hasBar) bonus += 85;
      if (occ && !occ.isLeader) {
        bonus += Math.round(PIECE_DEFS[occ.type].value * 0.55);
        if (occ.type === 'heavy_crossbowman' && occ.entrenched) bonus += 95;
        if (occ.type === 'mortar') bonus += 90;
      }
      return {
        next: applyFireThrow(state, action.unitUid, action.target, false),
        bonus: bonus - 15,
      };
    }
    case 'fear_aura': {
      const cnt = state.pieces.filter(
        (e) => e.side === 'player' && !e.isLeader && e.type !== 'berserker' && Math.abs(e.r - action.center.r) <= 1 && Math.abs(e.c - action.center.c) <= 1
      ).length;
      return { next: state, bonus: cnt * 85 - 20 };
    }
    case 'silence_zone':
      return {
        next: applySilenceZone(state, action.casterUid, action.center, false),
        bonus: 28,
      };
    case 'darkness_zone':
      return {
        next: applyDarknessZone(state, action.casterUid, action.center, false),
        bonus: 24,
      };
    case 'ice_sheet':
      return {
        next: applyIceSheet(state, action.casterUid, action.center, action.orientation, false),
        bonus: 22,
      };
    case 'soul_link':
      return {
        next: applySoulLink(state, action.casterUid, action.target, false),
        bonus: 42,
      };
    case 'earthquake': {
      const line = getEarthquakeLineCoords(action.center, action.orientation);
      let val = 0;
      for (const q of line) {
        if ((state.barricades ?? []).some((b) => b.r === q.r && b.c === q.c && b.side === 'player')) val += 55;
        if ((state.fortifications ?? []).some((f) => f.r === q.r && f.c === q.c && f.side === 'player')) val += 90;
        const occ = state.pieces.find((x) => x.r === q.r && x.c === q.c && x.side === 'player' && !x.isLeader && x.type !== 'griffon');
        if (occ) val += 55;
      }
      return { next: state, bonus: val - 20 };
    }
    case 'frailty_curse':
      return {
        next: applyFrailtyCurse(state, action.casterUid, action.target, false),
        bonus: 44,
      };
    case 'holy_purge': {
      let val = 0;
      const inZ = (r: number, c: number) => Math.abs(r - action.center.r) <= 1 && Math.abs(c - action.center.c) <= 1;
      for (const a of state.pieces) {
        if (a.side === 'enemy' && inZ(a.r, a.c) && (a.acidTurns || a.panicTurns || a.frailtyTurns || a.stunnedTurns || a.soulLinkTurns)) {
          val += 100;
        }
        if (a.side === 'player' && a.isSummon && inZ(a.r, a.c)) {
          val += Math.round(PIECE_DEFS[a.type].value * 0.65);
        }
      }
      val += (state.webZones ?? []).filter((z) => z.side === 'player' && inZ(z.r, z.c)).length * 65;
      val += (state.slowZones ?? []).filter((z) => z.side === 'player' && inZ(z.r, z.c)).length * 65;
      val += (state.fireZones ?? []).filter((z) => z.side === 'player' && inZ(z.r, z.c)).length * 50;
      return { next: state, bonus: val - 15 };
    }
  }
}

export function chooseAIMove(state: BattleState): AIAction | null {
  const diff = state.difficulty;
  const actions = generateCandidateActions(state, 'enemy', diff >= 2);
  if (actions.length === 0) return null;
  if (actions.length === 1) return actions[0];

  const config = {
    1: { maxDepth: 1, budgetMs: 120, rootBeam: 36, innerBeam: 16, jitter: 125 },
    2: { maxDepth: 2, budgetMs: 260, rootBeam: 28, innerBeam: 18, jitter: 45 },
    3: { maxDepth: 2, budgetMs: 440, rootBeam: 34, innerBeam: 22, jitter: 18 },
    4: { maxDepth: 3, budgetMs: 680, rootBeam: 28, innerBeam: 16, jitter: 0 },
  }[diff];

  const rootActions = actions.length > config.rootBeam ? actions.slice(0, config.rootBeam) : actions;
  const deadline = performance.now() + config.budgetMs;
  const baseEval = evaluateState(state);

  let scoredBest: { action: AIAction; score: number }[] = [];

  for (let depth = 1; depth <= config.maxDepth; depth++) {
    const ctx: SearchContext = { deadline, aborted: false, nodes: 0 };
    const currentScored: { action: AIAction; score: number }[] = [];
    let alpha = -INF - 1;
    const beta = INF + 1;

    for (const action of rootActions) {
      if (
        action.kind === 'storm' ||
        action.kind === 'bolts' ||
        action.kind === 'ranged' ||
        action.kind === 'magic_arrow' ||
        action.kind === 'command_retreat' ||
        action.kind === 'fireball' ||
        action.kind === 'thunderwave' ||
        action.kind === 'chain_lightning' ||
        action.kind === 'acid_arrow' ||
        action.kind === 'vampiric_touch' ||
        action.kind === 'banishment' ||
        action.kind === 'mortar_shell' ||
        action.kind === 'fire_throw' ||
        action.kind === 'fear_aura' ||
        action.kind === 'earthquake' ||
        action.kind === 'holy_purge'
      ) {
        const { bonus } = previewAIActionScore(state, action);
        currentScored.push({ action, score: baseEval + bonus });
        continue;
      }

      const { next, bonus } = previewAIActionScore(state, action);

      let val: number;
      if (depth === 1) {
        val = evaluateState(next) + bonus;
        if (
          next.outcome === 'defeat_checkmate' ||
          (next.turn === 'player' &&
            next.inCheck === 'player' &&
            generateAllLegalMoves(next, 'player', false).length === 0)
        ) {
          val = INF - 1;
        }
      } else {
        val = alphabeta(next, depth - 1, alpha, beta, next.turn === 'enemy', ctx, config.innerBeam) + bonus;
      }

      if (ctx.aborted && depth > 1) break;
      currentScored.push({ action, score: val });
      if (val > alpha) alpha = val;
    }

    if (!ctx.aborted || depth === 1) {
      currentScored.sort((a, b) => b.score - a.score);
      scoredBest = currentScored;
      for (let i = 0; i < currentScored.length; i++) rootActions[i] = currentScored[i].action;
      if (scoredBest[0]?.score >= INF - 10) break;
    }
    if (performance.now() > deadline) break;
  }

  if (scoredBest.length === 0) return actions[0];
  if (config.jitter > 0) {
    const topScore = scoredBest[0].score;
    const band = scoredBest.filter((x) => x.score >= topScore - config.jitter).slice(0, 4);
    return band[Math.floor(Math.random() * band.length)].action;
  }
  return scoredBest[0].action;
}

