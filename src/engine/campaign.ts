import {
  ADVENTURER_BONUS_SPELLS,
  countSquadRoles,
  createRosterUnit,
  getCampOfferCost,
  getGlobalHireCost,
  getLevelForXp,
  getTavernHireCost,
  isFrontline,
  MAX_FRONTLINE,
  MAX_OFFICERS,
  MAX_SQUAD_TOTAL,
  MAX_WOUNDS,
  pickWarriorName,
  PIECE_DEFS,
  RAID_GOLD_MULTIPLIER,
  TRIBUTE_PER_CONQUERED,
  XP_BY_DIFFICULTY,
} from '../data/pieces';
import {
  DISTRICT_MAP,
  getProvinceDistrictProgress,
  getProvinceDistricts,
  isProvinceConquered,
  isProvinceUnlocked,
  KINGDOM_MAP,
  PROVINCE_MAP,
  PROVINCES,
} from '../data/world';
import type {
  BattleReport,
  BattleState,
  CampaignState,
  FallenHero,
  PieceType,
  RosterUnit,
  SpecialAbilityKind,
  Squad,
} from '../types/game';

export function calculateRewardPreview(
  target: { baseGold: number },
  conqueredCount: number,
  isRaid: boolean
): { base: number; tribute: number; total: number } {
  const tribute = conqueredCount * TRIBUTE_PER_CONQUERED;
  if (isRaid) {
    const base = Math.round(target.baseGold * RAID_GOLD_MULTIPLIER);
    return { base, tribute, total: base + tribute };
  }
  return { base: target.baseGold, tribute, total: target.baseGold + tribute };
}

function evolveOfficerType(currentType: PieceType, newLevel: number): PieceType {
  if (
    isFrontline(currentType) ||
    currentType === 'king' ||
    currentType === 'adventurer' ||
    currentType === 'archmage' ||
    currentType === 'alchemist'
  ) {
    return currentType;
  }
  if (currentType === 'philosopher') {
    if (newLevel >= 16) return Math.random() < 0.5 ? 'archmage' : 'alchemist';
    return 'philosopher';
  }
  if (currentType === 'mann') {
    if (newLevel >= 16) return Math.random() < 0.5 ? 'archmage' : 'alchemist';
    if (newLevel >= 12) return 'philosopher';
    return 'mann';
  }
  if (currentType === 'prince') {
    if (newLevel >= 12) return 'king';
    return 'prince';
  }
  if (newLevel >= 16) {
    return Math.random() < 0.5 ? 'king' : Math.random() < 0.5 ? 'archmage' : 'alchemist';
  }
  if (newLevel >= 12) {
    return Math.random() < 0.5 ? 'king' : 'philosopher';
  }
  if (newLevel >= 8) {
    return Math.random() < 0.5 ? 'prince' : 'mann';
  }
  if (newLevel >= 4) return 'advisor';
  return currentType;
}

export function resolveBattle(
  campaign: CampaignState,
  battle: BattleState
): { nextCampaign: CampaignState; report: BattleReport } {
  const district =
    DISTRICT_MAP[battle.districtId] ?? getProvinceDistricts(battle.provinceId)[0];
  const province = PROVINCE_MAP[district?.provinceId ?? battle.provinceId];
  const kingdom = KINGDOM_MAP[battle.kingdomId];
  const squad = campaign.squads.find((s) => s.id === battle.squadId);

  const outcome = battle.outcome ?? 'retreat';
  const isVictory = outcome === 'victory';
  const prevDistrictSet = new Set(campaign.conqueredDistrictIds);
  const wasDistrictConquered = district ? prevDistrictSet.has(district.id) : false;
  const prevProvinceSet = new Set(campaign.conqueredProvinceIds);
  const wasProvinceConquered = prevProvinceSet.has(province.id);

  let baseGoldAwarded = 0;
  let tributeGoldAwarded = 0;
  if (isVictory && district) {
    const preview = calculateRewardPreview(district, prevProvinceSet.size, wasDistrictConquered);
    baseGoldAwarded = preview.base;
    tributeGoldAwarded = preview.tribute;
  }
  const battleGoldAwarded = battle.battleGoldEarned ?? 0;
  const totalGoldAwarded = baseGoldAwarded + tributeGoldAwarded + battleGoldAwarded;
  const difficulty = district?.difficulty ?? province.difficulty;
  const baseXp = XP_BY_DIFFICULTY[difficulty];
  const xpPerOfficer = isVictory
    ? wasDistrictConquered
      ? Math.round(baseXp * RAID_GOLD_MULTIPLIER)
      : baseXp
    : 0;

  const survivingByRoster = new Map<string, (typeof battle.pieces)[number]>();
  for (const bp of battle.pieces) {
    if (bp.side === 'player' && bp.rosterId) survivingByRoster.set(bp.rosterId, bp);
  }
  for (const ban of battle.banishedPieces ?? []) {
    if (ban.piece.side === 'player' && ban.piece.rosterId) {
      survivingByRoster.set(ban.piece.rosterId, ban.piece);
    }
  }
  const capturedRosterIds = new Set<string>();
  for (const cp of battle.captured) {
    if (cp.side === 'player' && cp.rosterId) capturedRosterIds.add(cp.rosterId);
  }
  const departedRosterIds = new Set<string>();
  for (const dep of battle.departedUnits ?? []) {
    if (dep.rosterId) departedRosterIds.add(dep.rosterId);
  }

  const promotions: BattleReport['promotions'] = [];
  const levelUps: BattleReport['levelUps'] = [];
  const wounded: BattleReport['wounded'] = [];
  const fallen: BattleReport['fallen'] = [];
  const newFallenHeroes: FallenHero[] = [];
  let successionNote: string | null = null;

  let nextSquads: Squad[] = campaign.squads.map((s) => ({
    ...s,
    units: s.units.map((u) => ({ ...u })),
  }));

  const targetSquadIdx = nextSquads.findIndex((s) => s.id === battle.squadId);
  if (targetSquadIdx !== -1) {
    const tSquad = nextSquads[targetSquadIdx];
    const remainingUnits: RosterUnit[] = [];
    let leaderDied = false;

    for (const unit of tSquad.units) {
      const isLeader = unit.id === tSquad.leaderId;
      const wasCaptured = capturedRosterIds.has(unit.id);
      const leaderCheckmateWound = isLeader && outcome === 'defeat_checkmate';
      const bp = survivingByRoster.get(unit.id);

      let newWounds = unit.wounds;
      if (wasCaptured || leaderCheckmateWound) newWounds += 1;

      if (newWounds >= MAX_WOUNDS) {
        if (isLeader) leaderDied = true;
        fallen.push({ name: unit.name, type: unit.type, level: unit.level, isLeader });
        newFallenHeroes.push({
          id: `f-${unit.id}-${Date.now()}`,
          name: unit.name,
          type: unit.type,
          level: unit.level,
          squadName: tSquad.name,
          provinceName: district ? `${province.name} · ${district.name}` : province.name,
          kingdomName: kingdom.shortName,
          battlesSurvived: unit.battlesSurvived,
          fallenAt: Date.now(),
        });
        continue;
      }

      if (newWounds > unit.wounds) {
        wounded.push({ name: unit.name, type: unit.type, newWounds, isLeader });
      }

      const updated: RosterUnit = {
        ...unit,
        wounds: newWounds,
        battlesSurvived: wasCaptured ? unit.battlesSurvived : unit.battlesSurvived + 1,
      };

      if (!wasCaptured && departedRosterIds.has(unit.id)) {
        if (unit.type === 'caravaneer') {
          const runs = (unit.caravanRuns ?? 0) + 1;
          if (runs >= 4) {
            updated.type = 'merchant';
            updated.caravanRuns = 0;
            promotions.push({
              name: unit.name,
              fromType: 'caravaneer',
              toType: 'merchant',
              wasMilitia: false,
            });
          } else {
            updated.caravanRuns = runs;
          }
        } else if (unit.type === 'merchant') {
          const runs = (unit.caravanRuns ?? 0) + 1;
          if (runs >= 4) {
            updated.type = 'vizier';
            updated.caravanRuns = 0;
            updated.xp = 0;
            updated.level = 1;
            promotions.push({
              name: unit.name,
              fromType: 'merchant',
              toType: 'vizier',
              wasMilitia: false,
            });
          } else {
            updated.caravanRuns = runs;
          }
        }
      }

      if (isVictory && !wasCaptured && bp) {
        if (isFrontline(unit.type)) {
          if (bp.battlePromotedTo) {
            if (unit.type === 'militia') {
              updated.type = 'pawn';
              promotions.push({ name: unit.name, fromType: 'militia', toType: 'pawn', wasMilitia: true });
            } else {
              updated.type = bp.battlePromotedTo;
              updated.xp = 0;
              updated.level = 1;
              updated.caravanRuns = 0;
              promotions.push({ name: unit.name, fromType: unit.type, toType: bp.battlePromotedTo, wasMilitia: false });
            }
          }
        } else {
          const prevLevel = updated.level;
          const prevType = updated.type;
          updated.xp = unit.xp + xpPerOfficer;
          updated.level = getLevelForXp(updated.xp);
          const evolved = evolveOfficerType(updated.type, updated.level);
          updated.type = evolved;

          let unlockedSpell: SpecialAbilityKind | undefined;
          if (updated.type === 'adventurer' && updated.level >= 8 && !updated.adventurerBonusSpell) {
            const pick =
              ADVENTURER_BONUS_SPELLS[
                Math.floor(Math.random() * ADVENTURER_BONUS_SPELLS.length)
              ];
            updated.adventurerBonusSpell = pick;
            unlockedSpell = pick;
          }

          if (updated.level > prevLevel || evolved !== prevType || unlockedSpell) {
            levelUps.push({
              name: unit.name,
              newLevel: updated.level,
              evolvedFrom: evolved !== prevType ? prevType : undefined,
              evolvedTo: evolved !== prevType ? evolved : undefined,
              unlockedSpell,
            });
          }
        }
      }

      remainingUnits.push(updated);
    }

    tSquad.units = remainingUnits;

    if (leaderDied) {
      const successor = tSquad.units.find((u) => u.type === 'king');
      if (successor) {
        tSquad.leaderId = successor.id;
        successionNote = `Король ${successor.name} перебирає трон і очолює загін «${tSquad.name}».`;
      } else {
        const orphans = [...tSquad.units];
        nextSquads = nextSquads.filter((s) => s.id !== tSquad.id);
        if (nextSquads.length > 0 && orphans.length > 0) {
          let movedCount = 0;
          for (const orphan of orphans) {
            const front = isFrontline(orphan.type);
            const dest =
              nextSquads.find((sq) => {
                const c = countSquadRoles(sq);
                return (
                  c.total < MAX_SQUAD_TOTAL &&
                  (front ? c.frontline < MAX_FRONTLINE : c.officers < MAX_OFFICERS)
                );
              }) ?? nextSquads.find((sq) => sq.units.length < MAX_SQUAD_TOTAL);
            if (dest) {
              dest.units.push(orphan);
              movedCount++;
            }
          }
          successionNote = `Лідер загону «${tSquad.name}» поліг. Уцілілих воїнів (${movedCount}) переведено до інших загонів.`;
        } else {
          successionNote = `Останній Король династії поліг. Загін «${tSquad.name}» розсіяно.`;
        }
      }
    }
  }

  const nextDistrictSet = new Set(campaign.conqueredDistrictIds);
  if (isVictory && district) nextDistrictSet.add(district.id);

  const nextConqueredProvinces = PROVINCES.filter((p) =>
    isProvinceConquered(p.id, nextDistrictSet)
  ).map((p) => p.id);
  const nextProvinceSet = new Set(nextConqueredProvinces);
  const provinceNewlyConquered =
    isVictory && !wasProvinceConquered && nextProvinceSet.has(province.id);

  const unlockedProvinces: string[] = [];
  if (provinceNewlyConquered) {
    for (const p of PROVINCES) {
      if (p.kingdomId !== province.kingdomId || nextProvinceSet.has(p.id)) continue;
      if (!isProvinceUnlocked(p, prevProvinceSet) && isProvinceUnlocked(p, nextProvinceSet)) {
        unlockedProvinces.push(p.name);
      }
    }
  }

  const progressAfter = getProvinceDistrictProgress(province.id, nextDistrictSet);

  const campaignLost = nextSquads.length === 0;
  const allConqueredNow =
    !campaign.victoryAcknowledged && nextProvinceSet.size === PROVINCES.length;

  const nextCampaign: CampaignState = {
    ...campaign,
    gold: campaign.gold + totalGoldAwarded,
    squads: nextSquads,
    conqueredDistrictIds: Array.from(nextDistrictSet),
    conqueredProvinceIds: nextConqueredProvinces,
    fallenHeroes: [...newFallenHeroes, ...campaign.fallenHeroes],
    campaignLost,
    stats: {
      victories: campaign.stats.victories + (isVictory ? 1 : 0),
      defeats: campaign.stats.defeats + (outcome === 'defeat_checkmate' ? 1 : 0),
      retreats: campaign.stats.retreats + (outcome === 'retreat' ? 1 : 0),
      draws: campaign.stats.draws + (outcome === 'stalemate' ? 1 : 0),
      raids: campaign.stats.raids + (isVictory && wasDistrictConquered ? 1 : 0),
      totalGoldEarned: campaign.stats.totalGoldEarned + totalGoldAwarded,
      totalEnemyCaptured: campaign.stats.totalEnemyCaptured + battle.enemyCapturedCount,
      totalRevives: campaign.stats.totalRevives + battle.revivesUsed,
      totalRetreatsTriggered: campaign.stats.totalRetreatsTriggered + battle.retreatsTriggered,
    },
  };

  const report: BattleReport = {
    districtId: district?.id ?? `${province.id}-d1`,
    districtName: district?.name ?? province.name,
    provinceId: province.id,
    provinceName: province.name,
    kingdomName: kingdom.shortName,
    squadName: squad?.name ?? 'Загін',
    outcome,
    isRaid: wasDistrictConquered,
    provinceNewlyConquered,
    conqueredDistrictsInProvince: progressAfter.conquered,
    totalDistrictsInProvince: progressAfter.total,
    baseGoldAwarded,
    tributeGoldAwarded,
    battleGoldAwarded,
    totalGoldAwarded,
    xpPerOfficer,
    unlockedProvinces,
    departed: battle.departedUnits ?? [],
    promotions,
    levelUps,
    wounded,
    fallen,
    successionNote,
    campaignLost,
    allConqueredNow,
  };

  return { nextCampaign, report };
}

export function canHireIntoSquad(
  campaign: CampaignState,
  squad: Squad,
  type: PieceType
): { ok: boolean; reason?: string; cost?: number } {
  const cost = getGlobalHireCost(campaign, type);
  if (cost === null) return { ok: false, reason: 'Не продається' };
  if (campaign.gold < cost) return { ok: false, reason: 'Бракує золота', cost };
  const counts = countSquadRoles(squad);
  if (counts.total >= MAX_SQUAD_TOTAL) {
    return { ok: false, reason: `Загін заповнений (${MAX_SQUAD_TOTAL}/${MAX_SQUAD_TOTAL})`, cost };
  }
  if (isFrontline(type) && counts.frontline >= MAX_FRONTLINE) {
    return { ok: false, reason: `Ліміт передової (${MAX_FRONTLINE}/${MAX_FRONTLINE})`, cost };
  }
  if (!isFrontline(type) && counts.officers >= MAX_OFFICERS) {
    return { ok: false, reason: `Ліміт офіцерів (${MAX_OFFICERS}/${MAX_OFFICERS})`, cost };
  }
  return { ok: true, cost };
}

export function hireUnit(campaign: CampaignState, squadId: string, type: PieceType): CampaignState {
  const squad = campaign.squads.find((s) => s.id === squadId);
  if (!squad) return campaign;
  const check = canHireIntoSquad(campaign, squad, type);
  if (!check.ok || check.cost === undefined) return campaign;
  const cost = check.cost;
  const seq = campaign.nextUnitSeq;
  const newUnit = createRosterUnit(`u-${seq}`, pickWarriorName(seq + 12), type);
  const prevCounts = campaign.globalHireCounts ?? {};

  return {
    ...campaign,
    gold: campaign.gold - cost,
    nextUnitSeq: seq + 1,
    globalHireCounts: {
      ...prevCounts,
      [type]: (prevCounts[type] ?? 0) + 1,
    },
    squads: campaign.squads.map((s) =>
      s.id === squadId ? { ...s, units: [...s.units, newUnit] } : s
    ),
  };
}

export function canHireFromCamp(
  campaign: CampaignState,
  squad: Squad,
  campId: string,
  type: PieceType
): { ok: boolean; reason?: string; cost?: number } {
  const offer = getCampOfferCost(campaign, campId, type);
  if (!offer) return { ok: false, reason: 'Недоступно в таборі' };
  if (campaign.gold < offer.cost) return { ok: false, reason: 'Бракує золота', cost: offer.cost };
  const counts = countSquadRoles(squad);
  if (counts.total >= MAX_SQUAD_TOTAL) {
    return { ok: false, reason: `Загін заповнений (${MAX_SQUAD_TOTAL}/${MAX_SQUAD_TOTAL})`, cost: offer.cost };
  }
  if (isFrontline(type) && counts.frontline >= MAX_FRONTLINE) {
    return { ok: false, reason: `Ліміт передової (${MAX_FRONTLINE}/${MAX_FRONTLINE})`, cost: offer.cost };
  }
  if (!isFrontline(type) && counts.officers >= MAX_OFFICERS) {
    return { ok: false, reason: `Ліміт офіцерів (${MAX_OFFICERS}/${MAX_OFFICERS})`, cost: offer.cost };
  }
  return { ok: true, cost: offer.cost };
}

export function hireFromCamp(
  campaign: CampaignState,
  squadId: string,
  campId: string,
  type: PieceType
): CampaignState {
  const squad = campaign.squads.find((s) => s.id === squadId);
  if (!squad) return campaign;
  const check = canHireFromCamp(campaign, squad, campId, type);
  if (!check.ok || check.cost === undefined) return campaign;
  const seq = campaign.nextUnitSeq;
  const newUnit = createRosterUnit(`u-${seq}`, pickWarriorName(seq + 24), type);
  const prevCamps = campaign.campHireCounts ?? {};
  const prevCampMap = prevCamps[campId] ?? {};

  return {
    ...campaign,
    gold: campaign.gold - check.cost,
    nextUnitSeq: seq + 1,
    campHireCounts: {
      ...prevCamps,
      [campId]: {
        ...prevCampMap,
        [type]: (prevCampMap[type] ?? 0) + 1,
      },
    },
    squads: campaign.squads.map((s) =>
      s.id === squadId ? { ...s, units: [...s.units, newUnit] } : s
    ),
  };
}

export function canHireFromTavern(
  campaign: CampaignState,
  squad: Squad,
  tavernId: string
): { ok: boolean; reason?: string; cost?: number } {
  const offer = getTavernHireCost(campaign, tavernId);
  if (!offer) return { ok: false, reason: 'Таверну не знайдено' };
  if (campaign.gold < offer.cost) return { ok: false, reason: 'Бракує золота', cost: offer.cost };
  const counts = countSquadRoles(squad);
  if (counts.total >= MAX_SQUAD_TOTAL) {
    return { ok: false, reason: `Загін заповнений (${MAX_SQUAD_TOTAL}/${MAX_SQUAD_TOTAL})`, cost: offer.cost };
  }
  if (counts.officers >= MAX_OFFICERS) {
    return { ok: false, reason: `Ліміт офіцерів (${MAX_OFFICERS}/${MAX_OFFICERS})`, cost: offer.cost };
  }
  return { ok: true, cost: offer.cost };
}

export function hireFromTavern(
  campaign: CampaignState,
  squadId: string,
  tavernId: string
): CampaignState {
  const squad = campaign.squads.find((s) => s.id === squadId);
  if (!squad) return campaign;
  const check = canHireFromTavern(campaign, squad, tavernId);
  if (!check.ok || check.cost === undefined) return campaign;
  const seq = campaign.nextUnitSeq;
  const newUnit = createRosterUnit(`u-${seq}`, pickWarriorName(seq + 37), 'adventurer');
  const prevTaverns = campaign.tavernHireCounts ?? {};

  return {
    ...campaign,
    gold: campaign.gold - check.cost,
    nextUnitSeq: seq + 1,
    tavernHireCounts: {
      ...prevTaverns,
      [tavernId]: (prevTaverns[tavernId] ?? 0) + 1,
    },
    squads: campaign.squads.map((s) =>
      s.id === squadId ? { ...s, units: [...s.units, newUnit] } : s
    ),
  };
}

export function canUpgradeUnit(
  campaign: CampaignState,
  squad: Squad,
  unit: RosterUnit,
  targetType: PieceType
): { ok: boolean; cost: number; reason?: string } {
  const def = PIECE_DEFS[unit.type];
  const option = def.squadUpgrades?.find((u) => u.target === targetType);
  if (!option) return { ok: false, cost: 0, reason: 'Недоступне покращення' };
  if (campaign.gold < option.cost) return { ok: false, cost: option.cost, reason: 'Бракує золота' };
  const counts = countSquadRoles(squad);
  if (isFrontline(unit.type) && !isFrontline(targetType) && counts.officers >= MAX_OFFICERS) {
    return { ok: false, cost: option.cost, reason: `Ліміт офіцерів (${MAX_OFFICERS}/${MAX_OFFICERS})` };
  }
  return { ok: true, cost: option.cost };
}

export function upgradeUnit(
  campaign: CampaignState,
  squadId: string,
  unitId: string,
  targetType: PieceType
): CampaignState {
  const squad = campaign.squads.find((s) => s.id === squadId);
  if (!squad) return campaign;
  const unit = squad.units.find((u) => u.id === unitId);
  if (!unit) return campaign;
  const check = canUpgradeUnit(campaign, squad, unit, targetType);
  if (!check.ok) return campaign;

  return {
    ...campaign,
    gold: campaign.gold - check.cost,
    squads: campaign.squads.map((s) =>
      s.id === squadId
        ? {
            ...s,
            units: s.units.map((u) =>
              u.id === unitId ? { ...u, type: targetType, xp: 0, level: 1 } : u
            ),
          }
        : s
    ),
  };
}

export function canTransferUnit(
  fromSquad: Squad,
  toSquad: Squad,
  unit: RosterUnit
): { ok: boolean; reason?: string } {
  if (fromSquad.id === toSquad.id) return { ok: false, reason: 'Той самий загін' };
  if (unit.id === fromSquad.leaderId) return { ok: false, reason: 'Лідера не можна перемістити' };
  const counts = countSquadRoles(toSquad);
  if (counts.total >= MAX_SQUAD_TOTAL) return { ok: false, reason: 'Загін заповнений' };
  if (isFrontline(unit.type) && counts.frontline >= MAX_FRONTLINE) {
    return { ok: false, reason: 'Ліміт передової у цільовому загоні' };
  }
  if (!isFrontline(unit.type) && counts.officers >= MAX_OFFICERS) {
    return { ok: false, reason: 'Ліміт офіцерів у цільовому загоні' };
  }
  return { ok: true };
}

export function transferUnit(
  campaign: CampaignState,
  fromSquadId: string,
  toSquadId: string,
  unitId: string
): CampaignState {
  const fromSq = campaign.squads.find((s) => s.id === fromSquadId);
  const toSq = campaign.squads.find((s) => s.id === toSquadId);
  if (!fromSq || !toSq) return campaign;
  const unit = fromSq.units.find((u) => u.id === unitId);
  if (!unit || !canTransferUnit(fromSq, toSq, unit).ok) return campaign;

  return {
    ...campaign,
    squads: campaign.squads.map((s) => {
      if (s.id === fromSquadId) return { ...s, units: s.units.filter((u) => u.id !== unitId) };
      if (s.id === toSquadId) return { ...s, units: [...s.units, unit] };
      return s;
    }),
  };
}

export function renameSquad(campaign: CampaignState, squadId: string, newName: string): CampaignState {
  const trimmed = newName.trim().slice(0, 32);
  if (!trimmed) return campaign;
  return {
    ...campaign,
    squads: campaign.squads.map((s) => (s.id === squadId ? { ...s, name: trimmed } : s)),
  };
}

export function getSpareKings(campaign: CampaignState): { squad: Squad; unit: RosterUnit }[] {
  const list: { squad: Squad; unit: RosterUnit }[] = [];
  for (const squad of campaign.squads) {
    for (const unit of squad.units) {
      if (unit.type === 'king' && unit.id !== squad.leaderId) list.push({ squad, unit });
    }
  }
  return list;
}

export function foundNewSquad(
  campaign: CampaignState,
  sourceSquadId: string,
  kingUnitId: string,
  squadName: string
): { nextCampaign: CampaignState; newSquadId: string | null } {
  const src = campaign.squads.find((s) => s.id === sourceSquadId);
  if (!src) return { nextCampaign: campaign, newSquadId: null };
  const king = src.units.find((u) => u.id === kingUnitId && u.type === 'king' && u.id !== src.leaderId);
  if (!king) return { nextCampaign: campaign, newSquadId: null };

  const newSquadId = `sq-${Date.now()}-${campaign.nextUnitSeq}`;
  const cleanName = squadName.trim().slice(0, 32) || `Гвардія ${king.name}`;
  const newSquad: Squad = { id: newSquadId, name: cleanName, leaderId: king.id, units: [king] };

  return {
    newSquadId,
    nextCampaign: {
      ...campaign,
      nextUnitSeq: campaign.nextUnitSeq + 1,
      squads: [
        ...campaign.squads.map((s) =>
          s.id === sourceSquadId ? { ...s, units: s.units.filter((u) => u.id !== kingUnitId) } : s
        ),
        newSquad,
      ],
    },
  };
}
