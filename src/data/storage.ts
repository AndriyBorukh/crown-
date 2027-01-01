import type { BattleState, CampaignState } from '../types/game';
import { BOARD_ROWS, createInitialCampaign } from './pieces';
import { DISTRICT_MAP, getProvinceDistricts, isProvinceConquered, PROVINCES } from './world';

const CAMPAIGN_KEY = 'chronicles_of_the_crown_campaign_v1';
const BATTLE_KEY = 'chronicles_of_the_crown_battle_v1';
const MUSIC_KEY = 'chronicles_of_the_crown_music_v1';

export function loadCampaign(): CampaignState {
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_KEY);
    if (!raw) return createInitialCampaign();
    const parsed = JSON.parse(raw) as Partial<CampaignState>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.squads)) {
      return createInitialCampaign();
    }
    const base = createInitialCampaign();
    const rawProvinces = Array.isArray(parsed.conqueredProvinceIds)
      ? parsed.conqueredProvinceIds
      : [];

    const districtSet = new Set<string>();
    if (Array.isArray(parsed.conqueredDistrictIds)) {
      for (const dId of parsed.conqueredDistrictIds) {
        if (typeof dId === 'string' && DISTRICT_MAP[dId]) {
          districtSet.add(dId);
        }
      }
    } else {
      // Legacy save migration: expand conquered provinces into all their districts
      for (const pId of rawProvinces) {
        for (const d of getProvinceDistricts(pId)) {
          districtSet.add(d.id);
        }
      }
    }

    const syncedProvinceIds = PROVINCES.filter((p) =>
      isProvinceConquered(p.id, districtSet)
    ).map((p) => p.id);

    return {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      conqueredDistrictIds: Array.from(districtSet),
      conqueredProvinceIds: syncedProvinceIds,
      fallenHeroes: Array.isArray(parsed.fallenHeroes) ? parsed.fallenHeroes : [],
      globalHireCounts: parsed.globalHireCounts && typeof parsed.globalHireCounts === 'object' ? parsed.globalHireCounts : {},
      campHireCounts: parsed.campHireCounts && typeof parsed.campHireCounts === 'object' ? parsed.campHireCounts : {},
      tavernHireCounts: parsed.tavernHireCounts && typeof parsed.tavernHireCounts === 'object' ? parsed.tavernHireCounts : {},
    };
  } catch {
    return createInitialCampaign();
  }
}

export function saveCampaign(state: CampaignState): void {
  try {
    window.localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveBattle(): BattleState | null {
  try {
    const raw = window.localStorage.getItem(BATTLE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BattleState>;
    if (!parsed || !parsed.provinceId || !Array.isArray(parsed.pieces)) return null;
    if (parsed.boardRows !== BOARD_ROWS) return null;

    const resolvedDistrictId =
      typeof parsed.districtId === 'string' && DISTRICT_MAP[parsed.districtId]
        ? parsed.districtId
        : getProvinceDistricts(parsed.provinceId)[0]?.id;
    if (!resolvedDistrictId) return null;

    return {
      ...(parsed as BattleState),
      districtId: resolvedDistrictId,
      fallenSouls: Array.isArray(parsed.fallenSouls) ? parsed.fallenSouls : [],
      usedFallenSoulIds: Array.isArray(parsed.usedFallenSoulIds) ? parsed.usedFallenSoulIds : [],
      nextSummonSeq: typeof parsed.nextSummonSeq === 'number' ? parsed.nextSummonSeq : 1,
      traps: Array.isArray(parsed.traps) ? parsed.traps : [],
      barricades: Array.isArray(parsed.barricades) ? parsed.barricades : [],
      mines: Array.isArray(parsed.mines) ? parsed.mines : [],
      pieces: parsed.pieces.map((p) => ({
        ...p,
        rangedAttacksLeft: typeof p.rangedAttacksLeft === 'number' ? p.rangedAttacksLeft : 0,
        specialChargesLeft: typeof p.specialChargesLeft === 'number' ? p.specialChargesLeft : 0,
      })),
    };
  } catch {
    return null;
  }
}

export function saveActiveBattle(battle: BattleState | null): void {
  try {
    if (!battle) window.localStorage.removeItem(BATTLE_KEY);
    else window.localStorage.setItem(BATTLE_KEY, JSON.stringify(battle));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadMusicEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(MUSIC_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveMusicEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(MUSIC_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors gracefully
  }
}
