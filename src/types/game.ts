export type Side = 'player' | 'enemy';

export type PieceCategory = 'frontline' | 'officer';

export type PieceType =
  // Frontline
  | 'recruit'
  | 'militia'
  | 'pawn'
  | 'swordsman'
  | 'spearman'
  | 'lance'
  | 'shogi_knight'
  | 'xiangqi_soldier'
  | 'light_infantry'
  | 'skirmisher'
  | 'grenadier'
  | 'soldier'
  | 'shieldbearer'
  | 'legionary'
  | 'pikeman'
  | 'doppelsoeldner'
  | 'berserker'
  | 'halberdier'
  | 'stormtrooper'
  | 'medic'
  | 'slinger'
  | 'archer'
  | 'crossbowman'
  | 'heavy_crossbowman'
  | 'arquebusier'
  | 'cossack_plastun'
  | 'fire_thrower'
  | 'ranger'
  | 'arcane_archer'
  | 'trapper'
  | 'builder'
  | 'caravaneer'
  | 'merchant'
  | 'thief'
  | 'digger'
  | 'skeleton'
  | 'elemental_pawn'
  | 'stone_pawn'
  | 'iron_pawn'
  // Officers & Elite
  | 'adventurer'
  | 'alfil'
  | 'xiangqi_elephant'
  | 'general'
  | 'advisor'
  | 'vizier'
  | 'jester'
  | 'mann'
  | 'philosopher'
  | 'archmage'
  | 'alchemist'
  | 'silver_general'
  | 'gold_general'
  | 'xiangqi_horse'
  | 'cannon'
  | 'dragon_horse'
  | 'dragon_king'
  | 'guard'
  | 'cleric'
  | 'knight'
  | 'bishop'
  | 'prince'
  | 'rook'
  | 'paladin'
  | 'queen'
  | 'king'
  | 'necromancer'
  | 'elementalist'
  | 'illusionist'
  | 'mage'
  | 'warlock'
  | 'ward_mage'
  | 'sculptor'
  | 'telepath'
  | 'pyromancer'
  | 'storm_mage'
  | 'druid'
  | 'spellbreaker'
  | 'rift_mage'
  | 'chronomancer'
  | 'geomancer'
  | 'blood_mage'
  | 'inquisitor'
  | 'dragoon'
  | 'camel_rider'
  | 'jaeger_rider'
  | 'nightrider'
  | 'mameluke'
  | 'foot_guard'
  | 'marshal'
  | 'archbishop'
  | 'chancellor'
  | 'amazon'
  | 'engineer'
  | 'chariot'
  | 'griffon'
  | 'mortar'
  | 'battering_ram'
  | 'banner_bearer'
  | 'hornblower'
  | 'siege_golem'
  | 'executioner'
  | 'shadow_assassin'
  | 'illusory_queen';

export type SpecialAbilityKind =
  | 'raise_skeleton'
  | 'summon_elemental'
  | 'summon_illusion'
  | 'magic_storm'
  | 'magic_bolts'
  | 'place_trap'
  | 'build_barricade'
  | 'magic_arrow'
  | 'cast_ward'
  | 'sculpt_pawn'
  | 'telepath_arts'
  | 'sanctuary'
  | 'command_retreat'
  | 'fireball'
  | 'thunderwave'
  | 'web_spell'
  | 'dispel_magic'
  | 'misty_step'
  | 'transposition'
  | 'rift_arts'
  | 'haste'
  | 'slow'
  | 'chrono_arts'
  | 'chain_lightning'
  | 'acid_arrow'
  | 'wall_of_stone'
  | 'vampiric_touch'
  | 'mirror_image'
  | 'banishment'
  | 'engineer_ops'
  | 'mortar_shell'
  | 'banner_aura'
  | 'horn_rhythm'
  | 'entrench'
  | 'fear_aura'
  | 'silence_zone'
  | 'darkness_zone'
  | 'ice_sheet'
  | 'soul_link'
  | 'earthquake'
  | 'frailty_curse'
  | 'holy_purge';

export interface PieceDefinition {
  type: PieceType;
  name: string;
  shortName: string;
  category: PieceCategory;
  hireCost: number | null;
  acquisitionNote: string;
  value: number;
  moveSummary: string;
  captureSummary: string;
  specialSummary?: string;
  maxRevives: number;
  maxRetreats: number;
  maxRangedAttacks?: number;
  rangedRange?: number;
  maxSpecialCharges?: number;
  specialKind?: SpecialAbilityKind;
  maxHits?: number;
  isSummon?: boolean;
  isBoss?: boolean;
  canCapture?: boolean;
  promotionOptions?: PieceType[];
  squadUpgrades?: { target: PieceType; cost: number }[];
}

export interface RosterUnit {
  id: string;
  name: string;
  type: PieceType;
  wounds: number; // 0, 1, 2 (3 = permadeath)
  xp: number;
  level: number; // 1..16
  battlesSurvived: number;
  caravanRuns?: number;
  adventurerBonusSpell?: SpecialAbilityKind;
}

export interface TrainingCampOffer {
  type: PieceType;
  baseCost: number;
  priceIncrement: number;
}

export interface TrainingCampDefinition {
  id: string;
  name: string;
  subtitle: string;
  specialtyLabel: string;
  offers: TrainingCampOffer[];
}

export interface TavernDefinition {
  id: string;
  name: string;
  kingdomName: string;
  subtitle: string;
  baseCost: number;
  priceIncrement: number;
}

export interface Squad {
  id: string;
  name: string;
  leaderId: string;
  units: RosterUnit[];
}

export interface FallenHero {
  id: string;
  name: string;
  type: PieceType;
  level: number;
  squadName: string;
  provinceName: string;
  kingdomName: string;
  battlesSurvived: number;
  fallenAt: number;
}

export type KingdomId =
  | 'aurelia'
  | 'zarhad'
  | 'nordmark'
  | 'valdar'
  | 'velmora'
  | 'karak'
  | 'mournia'
  | 'celestia';

export interface KingdomPalette {
  seaTop: string;
  seaBottom: string;
  seaAccent: string;
  landLocked: string;
  landUnlocked: string;
  landUnlockedHover: string;
  landConquered: string;
  landConqueredHover: string;
  landSelected: string;
  borderInternal: string;
  borderCoast: string;
  roadLocked: string;
  roadOpen: string;
  accentText: string;
  fallbackGradient: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface KingdomDefinition {
  id: KingdomId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  difficultyLabel: string;
  melodyName: string;
  bannerImage: string;
  startProvinceId: string;
  finalProvinceId: string;
  palette: KingdomPalette;
  coastline: Point[];
  innerHole?: Point[];
  centerIsland?: {
    provinceId: string;
    polygon: Point[];
  };
  islets?: Point[][];
}

export interface GarrisonEntry {
  type: PieceType;
  count: number;
}

export interface ProvinceDefinition {
  id: string;
  kingdomId: KingdomId;
  name: string;
  subtitle?: string;
  lore: string;
  difficulty: 1 | 2 | 3 | 4;
  baseGold: number;
  prerequisites: string[];
  garrison: GarrisonEntry[];
  seed: Point;
  labelOffset?: Point;
  isCapital?: boolean;
}

export interface DistrictDefinition {
  id: string;
  provinceId: string;
  kingdomId: KingdomId;
  index: number;
  name: string;
  lore: string;
  difficulty: 1 | 2 | 3 | 4;
  baseGold: number;
  garrison: GarrisonEntry[];
  isStronghold?: boolean;
}

export interface CampaignStats {
  victories: number;
  defeats: number;
  retreats: number;
  draws: number;
  raids: number;
  totalGoldEarned: number;
  totalEnemyCaptured: number;
  totalRevives: number;
  totalRetreatsTriggered: number;
}

export interface CampaignState {
  version: number;
  gold: number;
  squads: Squad[];
  conqueredProvinceIds: string[];
  conqueredDistrictIds: string[];
  fallenHeroes: FallenHero[];
  stats: CampaignStats;
  campaignLost: boolean;
  victoryAcknowledged: boolean;
  nextUnitSeq: number;
  globalHireCounts?: Record<string, number>;
  campHireCounts?: Record<string, Record<string, number>>;
  tavernHireCounts?: Record<string, number>;
}

export interface Coord {
  r: number;
  c: number;
}

export interface BattlePiece {
  uid: string;
  rosterId?: string;
  name: string;
  side: Side;
  type: PieceType;
  originalType: PieceType;
  battlePromotedTo?: PieceType;
  isLeader: boolean;
  isSummon?: boolean;
  level: number;
  wounds: number;
  r: number;
  c: number;
  initialRow: number;
  hasMoved: boolean;
  revivesLeft: number;
  retreatsLeft: number;
  rangedAttacksLeft: number;
  specialChargesLeft: number;
  reversed?: boolean;
  hitsLeft?: number;
  wardsLeft?: number;
  stoneSummonsLeft?: number;
  ironSummonsLeft?: number;
  mindControlChargesLeft?: number;
  stunChargesLeft?: number;
  invisChargesLeft?: number;
  mistyStepChargesLeft?: number;
  transpositionChargesLeft?: number;
  hasteChargesLeft?: number;
  slowChargesLeft?: number;
  chainLightningChargesLeft?: number;
  wallChargesLeft?: number;
  vampiricChargesLeft?: number;
  mirrorImageChargesLeft?: number;
  banishmentChargesLeft?: number;
  stunnedTurns?: number;
  invisibleTurns?: number;
  sanctuaryTurns?: number;
  hastedReady?: boolean;
  acidTurns?: number;
  mirrorImages?: number;
  mirrorTurns?: number;
  mortarMovedLastTurn?: boolean;
  entrenched?: boolean;
  reloadingTurns?: number;
  shieldBroken?: boolean;
  panicTurns?: number;
  frailtyTurns?: number;
  soulLinkUid?: string;
  soulLinkTurns?: number;
  hasBanner?: boolean;
  hornMode?: 'attack' | 'defense';
  fatiguedTurns?: number;
  bonusSpell?: SpecialAbilityKind;
  bonusSpellChargesLeft?: number;
  archmageSpellsLeft?: Partial<Record<SpecialAbilityKind, number>>;
  packSpellsLeft?: Partial<Record<SpecialAbilityKind, number>>;
}

export interface BattleTrap {
  id: string;
  r: number;
  c: number;
  side: Side;
}

export interface BattleBarricade {
  id: string;
  r: number;
  c: number;
  side: Side;
}

export interface BattleWebZone {
  id: string;
  r: number;
  c: number;
  side: Side;
  turnsLeft: number;
}

export interface BattleSlowZone {
  id: string;
  r: number;
  c: number;
  side: Side;
  turnsLeft: number;
}

export interface BattleFireZone {
  id: string;
  r: number;
  c: number;
  side: Side;
  turnsLeft: number;
}

export interface BattleSilenceZone {
  id: string;
  r: number;
  c: number;
  side: Side;
  turnsLeft: number;
}

export interface BattleDarknessZone {
  id: string;
  r: number;
  c: number;
  side: Side;
  turnsLeft: number;
}

export interface BattleIceZone {
  id: string;
  r: number;
  c: number;
  side: Side;
  turnsLeft: number;
}

export interface BattleBanishedPiece {
  piece: BattlePiece;
  turnsLeft: number;
}

export interface BattleMine {
  id: string;
  r: number;
  c: number;
}

export interface BattleFortification {
  id: string;
  r: number;
  c: number;
  side: Side;
}

export interface BattleBanner {
  id: string;
  r: number;
  c: number;
  side: Side;
}

export interface EnPassantState {
  target: Coord;
  victimUid: string;
  victimPos: Coord;
  vulnerableSide: Side;
}

export interface ChessMove {
  from: Coord;
  to: Coord;
  pieceUid: string;
  capturedUid?: string;
  destroyBarricadeId?: string;
  isEnPassant?: boolean;
  isHornDash?: boolean;
  castleSide?: 'kingside' | 'queenside';
  promotion?: PieceType;
}

export interface BattleLogEntry {
  id: number;
  turn: number;
  side: Side | 'system';
  text: string;
  tone: 'neutral' | 'capture' | 'special' | 'check' | 'promotion';
}

export type BattleOutcome = 'victory' | 'defeat_checkmate' | 'stalemate' | 'retreat';

export interface BattleFallenSoul {
  id: string;
  name: string;
  type: PieceType;
  level: number;
}

export interface BattleState {
  boardRows?: number;
  districtId: string;
  provinceId: string;
  kingdomId: KingdomId;
  squadId: string;
  isRaid: boolean;
  difficulty: 1 | 2 | 3 | 4;
  turn: Side;
  turnNumber: number;
  pieces: BattlePiece[];
  captured: BattlePiece[];
  fallenSouls: BattleFallenSoul[];
  usedFallenSoulIds: string[];
  nextSummonSeq: number;
  enPassant: EnPassantState | null;
  lastMove: {
    from: Coord;
    to: Coord;
    kind:
      | 'move'
      | 'capture'
      | 'revive'
      | 'retreat'
      | 'summon'
      | 'spell'
      | 'ranged'
      | 'trap'
      | 'barricade'
      | 'fort'
      | 'bridge'
      | 'siege'
      | 'banner'
      | 'horn'
      | 'entrench'
      | 'fire';
  } | null;
  traps?: BattleTrap[];
  barricades?: BattleBarricade[];
  fortifications?: BattleFortification[];
  droppedBanners?: BattleBanner[];
  rivers?: Coord[];
  bridges?: Coord[];
  hills?: Coord[];
  webZones?: BattleWebZone[];
  slowZones?: BattleSlowZone[];
  fireZones?: BattleFireZone[];
  silenceZones?: BattleSilenceZone[];
  darknessZones?: BattleDarknessZone[];
  iceZones?: BattleIceZone[];
  banishedPieces?: BattleBanishedPiece[];
  mines?: BattleMine[];
  activeHastedUid?: string;
  inCheck: Side | null;
  log: BattleLogEntry[];
  nextLogId: number;
  revivesUsed: number;
  retreatsTriggered: number;
  enemyCapturedCount: number;
  battleGoldEarned?: number;
  departedUnits?: { rosterId?: string; name: string; type: PieceType; goldEarned: number }[];
  outcome: BattleOutcome | null;
  halfMoveClock: number;
}

export interface BattleReport {
  districtId: string;
  districtName: string;
  provinceId: string;
  provinceName: string;
  kingdomName: string;
  squadName: string;
  outcome: BattleOutcome;
  isRaid: boolean;
  provinceNewlyConquered: boolean;
  conqueredDistrictsInProvince: number;
  totalDistrictsInProvince: number;
  baseGoldAwarded: number;
  tributeGoldAwarded: number;
  battleGoldAwarded: number;
  totalGoldAwarded: number;
  xpPerOfficer: number;
  unlockedProvinces: string[];
  departed: { rosterId?: string; name: string; type: PieceType; goldEarned: number }[];
  promotions: { name: string; fromType: PieceType; toType: PieceType; wasMilitia: boolean }[];
  levelUps: {
    name: string;
    newLevel: number;
    evolvedFrom?: PieceType;
    evolvedTo?: PieceType;
    unlockedSpell?: SpecialAbilityKind;
  }[];
  wounded: { name: string; type: PieceType; newWounds: number; isLeader: boolean }[];
  fallen: { name: string; type: PieceType; level: number; isLeader: boolean }[];
  successionNote: string | null;
  campaignLost: boolean;
  allConqueredNow: boolean;
}

export type ActiveTab = 'map' | 'battle' | 'squads' | 'chronicle' | 'reference';
