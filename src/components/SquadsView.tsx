import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  ArrowUpCircle,
  Beer,
  Building2,
  Check,
  ChevronRight,
  Coins,
  Compass,
  Crown,
  Edit3,
  Plus,
  Shield,
  Sparkles,
  Tent,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  countSquadRoles,
  getAdventurerLevelStats,
  getCampOfferCost,
  getGlobalHireCost,
  getGlobalHireIncrement,
  getNextEvolutionHint,
  getTavernHireCost,
  HIREABLE_PIECE_TYPES,
  isFrontline,
  MAX_FRONTLINE,
  MAX_OFFICERS,
  MAX_SQUAD_TOTAL,
  PIECE_DEFS,
  SPECIAL_SPELL_LABELS,
  TAVERNS,
  TRAINING_CAMPS,
  XP_THRESHOLDS,
} from '../data/pieces';
import {
  canHireFromCamp,
  canHireFromTavern,
  canHireIntoSquad,
  canTransferUnit,
  canUpgradeUnit,
  getSpareKings,
} from '../engine/campaign';
import type { CampaignState, PieceType, RosterUnit, Squad } from '../types/game';
import { PieceIcon, WoundPips } from './PieceIcon';
import { PieceMoveDiagram } from './PieceMoveDiagram';

interface SquadsViewProps {
  campaign: CampaignState;
  selectedSquadId: string;
  onSelectSquad: (id: string) => void;
  onRenameSquad: (squadId: string, name: string) => void;
  onHireUnit: (squadId: string, type: PieceType) => void;
  onHireFromCamp: (squadId: string, campId: string, type: PieceType) => void;
  onHireFromTavern: (squadId: string, tavernId: string) => void;
  onUpgradeUnit: (squadId: string, unitId: string, target: PieceType) => void;
  onTransferUnit: (fromSquadId: string, toSquadId: string, unitId: string) => void;
  onFoundSquad: (sourceSquadId: string, kingUnitId: string, name: string) => void;
}

type SquadSubTab = 'roster' | 'hire';
type HireChannel = 'general' | 'camps' | 'taverns';
type HireFilter = 'all' | 'frontline' | 'officer';

export const SquadsView: React.FC<SquadsViewProps> = ({
  campaign,
  selectedSquadId,
  onSelectSquad,
  onRenameSquad,
  onHireUnit,
  onHireFromCamp,
  onHireFromTavern,
  onUpgradeUnit,
  onTransferUnit,
  onFoundSquad,
}) => {
  const [subTab, setSubTab] = useState<SquadSubTab>('roster');
  const [hireChannel, setHireChannel] = useState<HireChannel>('general');
  const [selectedCampId, setSelectedCampId] = useState<string>(TRAINING_CAMPS[0].id);
  const [hireFilter, setHireFilter] = useState<HireFilter>('all');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');

  const [transferTargetId, setTransferTargetId] = useState<string>('');
  const [newSquadName, setNewSquadName] = useState('');
  const [selectedSpareKingKey, setSelectedSpareKingKey] = useState<string>('');

  const activeSquad: Squad | undefined =
    campaign.squads.find((s) => s.id === selectedSquadId) ?? campaign.squads[0];

  const spareKings = useMemo(() => getSpareKings(campaign), [campaign]);

  const roleCounts = useMemo(
    () =>
      activeSquad
        ? countSquadRoles(activeSquad)
        : { total: 0, frontline: 0, officers: 0, hasLeader: false },
    [activeSquad]
  );

  const { leader, officers, frontline } = useMemo(() => {
    if (!activeSquad) return { leader: undefined, officers: [], frontline: [] };
    const ldr = activeSquad.units.find((u) => u.id === activeSquad.leaderId);
    const offs = activeSquad.units
      .filter((u) => u.id !== activeSquad.leaderId && !isFrontline(u.type))
      .sort((a, b) => PIECE_DEFS[b.type].value - PIECE_DEFS[a.type].value);
    const front = activeSquad.units
      .filter((u) => u.id !== activeSquad.leaderId && isFrontline(u.type))
      .sort((a, b) => PIECE_DEFS[b.type].value - PIECE_DEFS[a.type].value);
    return { leader: ldr, officers: offs, frontline: front };
  }, [activeSquad]);

  const selectedUnit: RosterUnit | undefined = useMemo(() => {
    if (!activeSquad) return undefined;
    return (
      activeSquad.units.find((u) => u.id === selectedUnitId) ??
      leader ??
      activeSquad.units[0]
    );
  }, [activeSquad, selectedUnitId, leader]);

  const otherSquads = useMemo(
    () => (activeSquad ? campaign.squads.filter((s) => s.id !== activeSquad.id) : []),
    [campaign.squads, activeSquad]
  );

  const resolvedTransferDestId = useMemo(() => {
    if (otherSquads.length === 0) return '';
    if (otherSquads.some((s) => s.id === transferTargetId)) return transferTargetId;
    return otherSquads[0].id;
  }, [otherSquads, transferTargetId]);

  const hireableList = useMemo(() => {
    return HIREABLE_PIECE_TYPES.filter((type) => {
      if (hireFilter === 'all') return true;
      return PIECE_DEFS[type].category === hireFilter;
    });
  }, [hireFilter]);

  if (!activeSquad) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-[#9E917B]">
        У кампанії немає активних загонів.
      </div>
    );
  }

  const handleSelectUnit = (unitId: string) => {
    setSelectedUnitId(unitId);
    setMobileInspectorOpen(true);
  };

  const startRename = () => {
    setDraftName(activeSquad.name);
    setEditingName(true);
  };

  const commitRename = () => {
    if (draftName.trim()) {
      onRenameSquad(activeSquad.id, draftName.trim());
    }
    setEditingName(false);
  };

  const activeSpareKey =
    spareKings.find((k) => `${k.squad.id}:${k.unit.id}` === selectedSpareKingKey)
      ? selectedSpareKingKey
      : spareKings[0]
        ? `${spareKings[0].squad.id}:${spareKings[0].unit.id}`
        : '';

  const handleCreateSquadFromSpare = () => {
    const match = spareKings.find((k) => `${k.squad.id}:${k.unit.id}` === activeSpareKey);
    if (!match) return;
    onFoundSquad(match.squad.id, match.unit.id, newSquadName);
    setNewSquadName('');
  };

  const renderUnitInspectorBody = (unit: RosterUnit) => {
    const def = PIECE_DEFS[unit.type];
    const isLeader = unit.id === activeSquad.leaderId;
    const isFront = isFrontline(unit.type);
    const evolutionHint = getNextEvolutionHint(unit.type, unit.level);

    const curThreshold = XP_THRESHOLDS[unit.level - 1] ?? 0;
    const nextThreshold = unit.level < XP_THRESHOLDS.length ? XP_THRESHOLDS[unit.level] : null;
    const xpPct =
      nextThreshold !== null
        ? Math.min(
            100,
            Math.max(
              0,
              Math.round(((unit.xp - curThreshold) / Math.max(1, nextThreshold - curThreshold)) * 100)
            )
          )
        : 100;

    const upgrades = def.squadUpgrades ?? [];
    const transferDest = otherSquads.find((s) => s.id === resolvedTransferDestId);
    const transferCheck = transferDest
      ? canTransferUnit(activeSquad, transferDest, unit)
      : { ok: false, reason: 'Немає іншого загону' };

    return (
      <div className="space-y-5">
        {/* Identity Header */}
        <div className="flex items-start gap-3.5 border-b border-[#2B241D] pb-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#3B3127] bg-[#1F1A15]">
            <PieceIcon type={unit.type} side="player" size={44} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-display text-2xl font-bold leading-tight text-[#F5ECD9]">
                {unit.name}
              </h3>
              {isLeader && <Crown className="h-4 w-4 shrink-0 text-[#DFC082]" />}
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#DFC082]">
              {def.name} · {isFront ? 'Передова лінія' : isLeader ? 'Лідер загону' : 'Офіцер'}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#B5A892]">
              <span className="inline-flex items-center gap-1.5">
                Поранення: <WoundPips wounds={unit.wounds} />
                <span className="font-mono tabular-nums text-[#E5D7BF]">{unit.wounds}/3</span>
              </span>
              <span className="font-mono tabular-nums text-[#9E917B]">
                Боїв: {unit.battlesSurvived}
              </span>
              {(unit.type === 'caravaneer' || unit.type === 'merchant') && (
                <span className="font-mono tabular-nums text-[#DFC082]">
                  Проходів: {unit.caravanRuns ?? 0}/4
                </span>
              )}
            </div>
          </div>
        </div>

        {/* XP / Progression */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#D2C5AF]">
              {isFront ? 'Розвиток бійця' : `Рівень ${unit.level} / ${XP_THRESHOLDS.length}`}
            </span>
            {!isFront && (
              <span className="font-mono tabular-nums text-[#9E917B]">
                {nextThreshold !== null ? `${unit.xp} / ${nextThreshold} XP` : `${unit.xp} XP (Макс.)`}
              </span>
            )}
          </div>
          {!isFront && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#26201A]">
              <div
                className="h-full bg-[#C99D4B] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          )}
          {evolutionHint && <p className="text-xs text-[#A69984]">{evolutionHint}</p>}
        </div>

        {/* Movement Diagram & Summary */}
        <div className="rounded border border-[#2C251E] bg-[#1B1713] p-3.5">
          <div className="flex items-start gap-3.5">
            <PieceMoveDiagram type={unit.type} size={84} />
            <div className="min-w-0 flex-1 space-y-1.5 text-xs leading-relaxed">
              <p className="text-[#EAE0CC]">
                <span className="font-semibold text-[#DFC082]">Хід: </span>
                {def.moveSummary}
              </p>
              <p className="text-[#C7BA9E]">
                <span className="font-semibold text-[#E07A7A]">Удар: </span>
                {def.captureSummary}
              </p>
            </div>
          </div>
          {def.specialSummary && (
            <p className="mt-2.5 border-t border-[#2A231C] pt-2 text-xs leading-relaxed text-[#A89A83]">
              {def.specialSummary}
            </p>
          )}
        </div>

        {/* Adventurer Level Progression Breakdown */}
        {unit.type === 'adventurer' && (() => {
          const adv = getAdventurerLevelStats(unit.level, unit.adventurerBonusSpell);
          return (
            <div className="space-y-2 rounded border border-[#3B3022] bg-[#1A1510] p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#DFC082]">
                <Compass className="h-3.5 w-3.5" />
                <span>Навички Шукача пригод</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[#D6C9B2]">
                <span>Стріл у бою:</span>
                <span className="text-right font-mono tabular-nums text-[#F2E8D4]">{adv.arrows}</span>
                <span>Магічних стріл:</span>
                <span className="text-right font-mono tabular-nums text-[#F2E8D4]">{adv.magicArrows}</span>
                <span>Лікування:</span>
                <span className="text-right font-mono tabular-nums text-[#F2E8D4]">{adv.revives}</span>
                <span>Здоров’я в бою:</span>
                <span className="text-right font-mono tabular-nums text-[#F2E8D4]">{adv.hits} уд.</span>
              </div>
              <div className="border-t border-[#2C241B] pt-2 text-[11px] text-[#B8A98E]">
                <span className="font-semibold text-[#DFC082]">Закляття 8-го рівня: </span>
                {unit.level >= 8 && unit.adventurerBonusSpell
                  ? SPECIAL_SPELL_LABELS[unit.adventurerBonusSpell]
                  : 'Відкриється випадково при досягненні 8-го рівня'}
              </div>
            </div>
          );
        })()}

        {/* Direct Gold Upgrades (Pawn -> Vizier, Soldier -> Vizier / General) */}
        {upgrades.length > 0 && (
          <div className="space-y-2 border-t border-[#2B241D] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#DFC082]">
              <ArrowUpCircle className="h-3.5 w-3.5" />
              <span>Підвищення в загоні</span>
            </div>
            <div className="space-y-2">
              {upgrades.map((upg) => {
                const targetDef = PIECE_DEFS[upg.target];
                const check = canUpgradeUnit(campaign, activeSquad, unit, upg.target);
                return (
                  <button
                    key={upg.target}
                    type="button"
                    disabled={!check.ok}
                    onClick={() => onUpgradeUnit(activeSquad.id, unit.id, upg.target)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded border px-3.5 py-2.5 text-left transition-colors ${
                      check.ok
                        ? 'border-[#524329] bg-[#221D15] text-[#F0E6D2] hover:border-[#8B713D] hover:bg-[#2B2419]'
                        : 'cursor-not-allowed border-[#2B241D] bg-[#181411] text-[#786D5C]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <PieceIcon type={upg.target} side="player" size={28} />
                      <div>
                        <div className="text-sm font-semibold">{targetDef.name}</div>
                        {!check.ok && check.reason && (
                          <div className="text-[11px] text-[#B86A6A]">{check.reason}</div>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#DFC082] whitespace-nowrap">
                      <Coins className="h-3.5 w-3.5" />
                      {upg.cost} з.
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Found New Squad if spare King */}
        {unit.type === 'king' && !isLeader && (
          <div className="space-y-2 border-t border-[#2B241D] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#DFC082]">
              <Crown className="h-3.5 w-3.5" />
              <span>Заснування нового загону</span>
            </div>
            <p className="text-xs leading-relaxed text-[#B2A48E]">
              Цей воїн досяг рангу Короля і готовий очолити окремий загін.
            </p>
            <button
              type="button"
              onClick={() => {
                onFoundSquad(activeSquad.id, unit.id, `Гвардія ${unit.name}`);
                setMobileInspectorOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded bg-[#C99D4B] px-4 py-2.5 text-sm font-semibold text-[#14100B] transition-colors hover:bg-[#D8AF61] whitespace-nowrap"
            >
              <Crown className="h-4 w-4" />
              Заснувати загін із {unit.name}
            </button>
          </div>
        )}

        {/* Transfer Between Squads */}
        {!isLeader && (
          <div className="space-y-2 border-t border-[#2B241D] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
              <ArrowRightLeft className="h-3.5 w-3.5" />
              <span>Переведення до іншого загону</span>
            </div>
            {otherSquads.length === 0 ? (
              <p className="text-xs text-[#8D816E]">
                Коли другий офіцер стане Королем на 12-му рівні, ви зможете заснувати новий загін та переводити туди воїнів.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <select
                  value={resolvedTransferDestId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  aria-label="Оберіть цільовий загін"
                  className="min-h-[44px] w-full rounded border border-[#3A3127] bg-[#1D1814] px-3 py-2 text-sm text-[#F0E6D2] focus:border-[#C99D4B] focus:outline-none"
                >
                  {otherSquads.map((sq) => {
                    const c = countSquadRoles(sq);
                    return (
                      <option key={sq.id} value={sq.id}>
                        {sq.name} ({c.total}/{MAX_SQUAD_TOTAL})
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  disabled={!transferCheck.ok}
                  onClick={() => {
                    if (transferDest) {
                      onTransferUnit(activeSquad.id, transferDest.id, unit.id);
                      setMobileInspectorOpen(false);
                    }
                  }}
                  className={`min-h-[44px] w-full rounded border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                    transferCheck.ok
                      ? 'border-[#544632] bg-[#241E17] text-[#EAE0CC] hover:border-[#8B713D] hover:bg-[#2F271E]'
                      : 'cursor-not-allowed border-[#2B241D] bg-[#181411] text-[#786D5C]'
                  }`}
                >
                  {transferCheck.ok ? 'Перевести воїна' : transferCheck.reason}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderUnitRow = (unit: RosterUnit) => {
    const def = PIECE_DEFS[unit.type];
    const isLeader = unit.id === activeSquad.leaderId;
    const isSelected = selectedUnit?.id === unit.id;
    const isFront = isFrontline(unit.type);
    const hasUpgrades = (def.squadUpgrades?.length ?? 0) > 0;
    const canFound = unit.type === 'king' && !isLeader;

    return (
      <button
        key={unit.id}
        type="button"
        onClick={() => handleSelectUnit(unit.id)}
        className={`flex min-h-[56px] w-full items-center gap-3 rounded border px-3.5 py-2.5 text-left transition-colors ${
          isSelected
            ? 'border-[#8D713E] bg-[#221C15]'
            : 'border-[#2A231C] bg-[#191512] hover:border-[#41362B] hover:bg-[#1F1A16]'
        }`}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#342B22] bg-[#14110E]">
          <PieceIcon type={unit.type} side="player" size={32} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-[#F2E8D4]">{unit.name}</span>
            {isLeader && <Crown className="h-3.5 w-3.5 shrink-0 text-[#DFC082]" />}
            {canFound && <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#DFC082]" />}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#9E917B]">
            <span className="text-[#C8B99D]">{def.name}</span>
            {!isFront && (
              <span className="font-mono tabular-nums">Рів. {unit.level}</span>
            )}
            {(unit.type === 'caravaneer' || unit.type === 'merchant') && (
              <span className="font-mono tabular-nums text-[#DFC082]">
                Проходів {unit.caravanRuns ?? 0}/4
              </span>
            )}
            {hasUpgrades && (
              <span className="text-[#DFC082]">Є підвищення</span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <WoundPips wounds={unit.wounds} compact />
          <ChevronRight className="h-4 w-4 text-[#7E7260] xl:hidden" />
        </div>
      </button>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-y-contain lg:flex-row lg:overflow-hidden">
      {/* Left Rail: Squads Selector & Founding New Squads */}
      <aside className="w-full shrink-0 border-b border-[#2E2720] bg-[#15120F] lg:w-[272px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#F3E9D4]">Ваші загони</h2>
            <span className="font-mono text-xs tabular-nums text-[#9E917B]">
              {campaign.squads.length}
            </span>
          </div>

          {/* Squad List: horizontal strip on mobile/tablet, stacked list on desktop */}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-2 lg:overflow-visible lg:pb-0">
            {campaign.squads.map((sq) => {
              const isCurrent = sq.id === activeSquad.id;
              const counts = countSquadRoles(sq);
              const sqLeader = sq.units.find((u) => u.id === sq.leaderId);
              return (
                <button
                  key={sq.id}
                  type="button"
                  onClick={() => {
                    onSelectSquad(sq.id);
                    setSelectedUnitId(null);
                    setEditingName(false);
                  }}
                  className={`min-w-[200px] shrink-0 rounded border px-3.5 py-2.5 text-left transition-colors lg:w-full lg:min-w-0 ${
                    isCurrent
                      ? 'border-[#8D713E] bg-[#221C15] text-[#F4EBD6]'
                      : 'border-[#2B241D] bg-[#191512] text-[#C2B59E] hover:border-[#42372C] hover:bg-[#1E1915]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{sq.name}</span>
                    <span className="font-mono text-xs tabular-nums text-[#DFC082]">
                      {counts.total}/{MAX_SQUAD_TOTAL}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#9E917B]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Crown className="h-3 w-3 shrink-0 text-[#C99D4B]" />
                      {sqLeader?.name ?? 'Без лідера'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {counts.frontline}п · {counts.officers}о
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Found New Squad Card (if spare King available) */}
          {spareKings.length > 0 && (
            <div className="mt-4 rounded border border-[#5B492A] bg-[#1D1812] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#DFC082]">
                <Crown className="h-3.5 w-3.5" />
                <span>Новий загін</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#C2B59E]">
                У вас є вільний Король ({spareKings.length}), готовий очолити власний загін.
              </p>
              <div className="mt-2.5 space-y-2">
                {spareKings.length > 1 && (
                  <select
                    value={activeSpareKey}
                    onChange={(e) => setSelectedSpareKingKey(e.target.value)}
                    aria-label="Оберіть вільного Короля"
                    className="min-h-[40px] w-full rounded border border-[#3E3429] bg-[#14110E] px-2.5 py-1.5 text-xs text-[#F0E6D2] focus:border-[#C99D4B] focus:outline-none"
                  >
                    {spareKings.map((k) => (
                      <option key={k.unit.id} value={`${k.squad.id}:${k.unit.id}`}>
                        {k.unit.name} ({k.squad.name})
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={newSquadName}
                  onChange={(e) => setNewSquadName(e.target.value)}
                  maxLength={32}
                  placeholder="Назва нового загону"
                  className="min-h-[40px] w-full rounded border border-[#3E3429] bg-[#14110E] px-2.5 py-1.5 text-xs text-[#F0E6D2] placeholder-[#7B6F5E] focus:border-[#C99D4B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCreateSquadFromSpare}
                  className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded bg-[#C99D4B] px-3 py-2 text-xs font-semibold text-[#14100B] hover:bg-[#D8AF61] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Заснувати загін
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Active Squad Area */}
      <section className="flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-hidden">
        {/* Active Squad Header */}
        <header className="shrink-0 border-b border-[#2E2720] bg-[#171310] px-4 py-4 sm:px-5 lg:px-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              {editingName ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                    maxLength={32}
                    autoFocus
                    className="min-h-[40px] rounded border border-[#7B643A] bg-[#120F0D] px-3 py-1.5 font-display text-xl font-bold text-[#F5ECD9] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={commitRename}
                    aria-label="Зберегти назву"
                    className="flex h-10 w-10 items-center justify-center rounded bg-[#C99D4B] text-[#14100B] hover:bg-[#D8AF61]"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold text-[#F5ECD9] sm:text-3xl">
                    {activeSquad.name}
                  </h1>
                  <button
                    type="button"
                    onClick={startRename}
                    aria-label="Перейменувати загін"
                    className="flex h-9 w-9 items-center justify-center rounded text-[#9E917B] transition-colors hover:bg-[#241E18] hover:text-[#DFC082]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A89A83]">
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#E5D7BF]">
                  <Users className="h-3.5 w-3.5 text-[#C99D4B]" />
                  Склад: {roleCounts.total}/{MAX_SQUAD_TOTAL}
                </span>
                <span className="font-mono tabular-nums">
                  Передова: {roleCounts.frontline}/{MAX_FRONTLINE}
                </span>
                <span className="font-mono tabular-nums">
                  Офіцери: {roleCounts.officers}/{MAX_OFFICERS}
                </span>
                <span className="inline-flex items-center gap-1 text-[#DFC082]">
                  <Shield className="h-3.5 w-3.5" />
                  Лідер: {leader?.name ?? '—'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSubTab('roster')}
                className={`min-h-[44px] rounded border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  subTab === 'roster'
                    ? 'border-[#8D713E] bg-[#251E16] text-[#F5ECD9]'
                    : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
                }`}
              >
                Склад загону
              </button>
              <button
                type="button"
                onClick={() => setSubTab('hire')}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  subTab === 'hire'
                    ? 'border-[#8D713E] bg-[#251E16] text-[#F5ECD9]'
                    : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Найм воїнів
              </button>
            </div>
          </div>
        </header>

        {/* Sub-tab 1: Squad Roster + Responsive Inspector */}
        {subTab === 'roster' && (
          <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-y-auto xl:flex-row xl:overflow-hidden">
            {/* Roster List */}
            <div className="space-y-6 p-4 pb-12 sm:p-5 lg:p-7 xl:flex-1 xl:overflow-y-auto">
              {/* Leader */}
              {leader && (
                <div>
                  <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#DFC082]">
                    Командувач загону (1/1)
                  </h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    {renderUnitRow(leader)}
                  </div>
                </div>
              )}

              {/* Officers & Elite */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
                    Офіцери та еліта
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[#9E917B]">
                    {officers.length}/{MAX_OFFICERS}
                  </span>
                </div>
                {officers.length === 0 ? (
                  <p className="rounded border border-dashed border-[#312A22] px-4 py-3 text-xs text-[#8D816E]">
                    Немає офіцерів. Найміть Алфілів, Гвардійців, Кліриків або Паладинів у вкладці найму, чи підвищуйте піхоту в боях.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    {officers.map(renderUnitRow)}
                  </div>
                )}
              </div>

              {/* Frontline */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
                    Передова лінія
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[#9E917B]">
                    {frontline.length}/{MAX_FRONTLINE}
                  </span>
                </div>
                {frontline.length === 0 ? (
                  <p className="rounded border border-dashed border-[#312A22] px-4 py-3 text-xs text-[#8D816E]">
                    Передова лінія порожня. Найміть піхоту для захисту офіцерів.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    {frontline.map(renderUnitRow)}
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Inspector (xl+) */}
            <aside className="hidden xl:block xl:w-[360px] xl:shrink-0 xl:overflow-y-auto xl:border-l xl:border-[#2E2720] xl:bg-[#16120F] xl:p-6">
              {selectedUnit ? (
                renderUnitInspectorBody(selectedUnit)
              ) : (
                <div className="text-sm text-[#9E917B]">Оберіть воїна зі списку для перегляду деталей.</div>
              )}
            </aside>
          </div>
        )}

        {/* Sub-tab 2: Hire Recruits, Training Camps & Taverns */}
        {subTab === 'hire' && (
          <div className="p-4 pb-14 sm:p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:p-7">
            {/* Top Recruitment Channel Switcher & Gold */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#2A231C] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHireChannel('general')}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    hireChannel === 'general'
                      ? 'border-[#8D713E] bg-[#251E16] text-[#DFC082]'
                      : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Загальний найм
                </button>
                <button
                  type="button"
                  onClick={() => setHireChannel('camps')}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    hireChannel === 'camps'
                      ? 'border-[#8D713E] bg-[#251E16] text-[#DFC082]'
                      : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
                  }`}
                >
                  <Tent className="h-3.5 w-3.5" />
                  Табори підготовки ({TRAINING_CAMPS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHireChannel('taverns')}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    hireChannel === 'taverns'
                      ? 'border-[#8D713E] bg-[#251E16] text-[#DFC082]'
                      : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
                  }`}
                >
                  <Beer className="h-3.5 w-3.5" />
                  Таверни ({TAVERNS.length})
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums text-[#DFC082]">
                <Coins className="h-4 w-4" />
                <span>Скарбниця: {campaign.gold} з.</span>
              </div>
            </div>

            {/* Channel 1: General Hire with Dynamic Rising Prices */}
            {hireChannel === 'general' && (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        ['all', `Усі (${HIREABLE_PIECE_TYPES.length})`],
                        [
                          'frontline',
                          `Передова (${HIREABLE_PIECE_TYPES.filter((t) => PIECE_DEFS[t].category === 'frontline').length})`,
                        ],
                        [
                          'officer',
                          `Офіцери (${HIREABLE_PIECE_TYPES.filter((t) => PIECE_DEFS[t].category === 'officer').length})`,
                        ],
                      ] as [HireFilter, string][]
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setHireFilter(key)}
                        className={`min-h-[40px] shrink-0 rounded border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          hireFilter === key
                            ? 'border-[#8D713E] bg-[#251E16] text-[#DFC082]'
                            : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-[#9E917B]">
                    Ціна кожного роду військ зростає після кожного найму.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 2xl:grid-cols-3">
                  {hireableList.map((type) => {
                    const def = PIECE_DEFS[type];
                    const check = canHireIntoSquad(campaign, activeSquad, type);
                    const currentCost = getGlobalHireCost(campaign, type) ?? def.hireCost ?? 0;
                    const inc = getGlobalHireIncrement(type);
                    const hiredCount = campaign.globalHireCounts?.[type] ?? 0;
                    const isFront = isFrontline(type);
                    return (
                      <div
                        key={type}
                        className="flex flex-col justify-between rounded border border-[#2D261F] bg-[#191512] p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#382F26] bg-[#14110E]">
                                <PieceIcon type={type} side="player" size={38} />
                              </div>
                              <div>
                                <h4 className="font-display text-xl font-bold leading-tight text-[#F5ECD9]">
                                  {def.name}
                                </h4>
                                <p className="text-xs text-[#9E917B]">
                                  {isFront ? 'Передова лінія' : 'Офіцер'}
                                </p>
                              </div>
                            </div>

                            <PieceMoveDiagram type={type} size={56} />
                          </div>

                          <div className="mt-3 space-y-1.5 text-xs leading-relaxed">
                            <p className="text-[#E2D6C1]">
                              <span className="font-semibold text-[#DFC082]">Хід: </span>
                              {def.moveSummary}
                            </p>
                            <p className="text-[#BEB098]">
                              <span className="font-semibold text-[#E07A7A]">Удар: </span>
                              {def.captureSummary}
                            </p>
                            {def.specialSummary && (
                              <p className="text-[#9E917B]">{def.specialSummary}</p>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#29221B] pt-3">
                          <div>
                            <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums text-[#DFC082]">
                              <Coins className="h-4 w-4" />
                              {currentCost} з.
                            </span>
                            <div className="font-mono text-[11px] tabular-nums text-[#8F826E]">
                              +{inc} з./найм · Найнято: {hiredCount}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!check.ok}
                            onClick={() => onHireUnit(activeSquad.id, type)}
                            className={`min-h-[44px] shrink-0 rounded px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              check.ok
                                ? 'bg-[#C99D4B] text-[#14100B] hover:bg-[#D8AF61]'
                                : 'cursor-not-allowed border border-[#2F2720] bg-[#15120F] text-[#786D5C]'
                            }`}
                          >
                            {check.ok ? 'Найняти' : check.reason}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Channel 2: Training Camps (distinct prices and distinct increments per camp) */}
            {hireChannel === 'camps' && (() => {
              const activeCamp =
                TRAINING_CAMPS.find((c) => c.id === selectedCampId) ?? TRAINING_CAMPS[0];
              return (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
                    {TRAINING_CAMPS.map((camp) => {
                      const active = camp.id === activeCamp.id;
                      const campTotalHires = Object.values(
                        campaign.campHireCounts?.[camp.id] ?? {}
                      ).reduce((acc, n) => acc + n, 0);
                      return (
                        <button
                          key={camp.id}
                          type="button"
                          onClick={() => setSelectedCampId(camp.id)}
                          className={`rounded border p-3 text-left transition-colors ${
                            active
                              ? 'border-[#8D713E] bg-[#251E16] text-[#F5ECD9]'
                              : 'border-[#2D261F] bg-[#181410] text-[#B8AA93] hover:border-[#4A3E30] hover:bg-[#1E1914]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#DFC082]">
                            <span>{camp.specialtyLabel}</span>
                            <span className="font-mono tabular-nums text-[#9E917B]">
                              Наймів: {campTotalHires}
                            </span>
                          </div>
                          <div className="mt-1 font-display text-base font-bold leading-snug">
                            {camp.name}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-[#8E816D]">
                            {camp.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded border border-[#32291F] bg-[#181410] px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#F5ECD9]">
                          {activeCamp.name}
                        </h3>
                        <p className="text-xs text-[#A89A83]">{activeCamp.subtitle}</p>
                      </div>
                      <span className="text-xs text-[#DFC082]">
                        Власні ціни та власний приріст вартості у цьому таборі
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 2xl:grid-cols-3">
                    {activeCamp.offers.map((offer) => {
                      const def = PIECE_DEFS[offer.type];
                      const pricing = getCampOfferCost(campaign, activeCamp.id, offer.type);
                      const check = canHireFromCamp(campaign, activeSquad, activeCamp.id, offer.type);
                      const isFront = isFrontline(offer.type);
                      const currentCost = pricing?.cost ?? offer.baseCost;
                      const hiresCount = pricing?.hiresCount ?? 0;
                      return (
                        <div
                          key={`${activeCamp.id}-${offer.type}`}
                          className="flex flex-col justify-between rounded border border-[#2D261F] bg-[#191512] p-4"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#382F26] bg-[#14110E]">
                                  <PieceIcon type={offer.type} side="player" size={38} />
                                </div>
                                <div>
                                  <h4 className="font-display text-xl font-bold leading-tight text-[#F5ECD9]">
                                    {def.name}
                                  </h4>
                                  <p className="text-xs text-[#9E917B]">
                                    {isFront ? 'Передова лінія' : 'Офіцер'} · Базова ціна {offer.baseCost} з.
                                  </p>
                                </div>
                              </div>
                              <PieceMoveDiagram type={offer.type} size={56} />
                            </div>

                            <div className="mt-3 space-y-1.5 text-xs leading-relaxed">
                              <p className="text-[#E2D6C1]">
                                <span className="font-semibold text-[#DFC082]">Хід: </span>
                                {def.moveSummary}
                              </p>
                              <p className="text-[#BEB098]">
                                <span className="font-semibold text-[#E07A7A]">Удар: </span>
                                {def.captureSummary}
                              </p>
                              {def.specialSummary && (
                                <p className="text-[#9E917B]">{def.specialSummary}</p>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#29221B] pt-3">
                            <div>
                              <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums text-[#DFC082]">
                                <Coins className="h-4 w-4" />
                                {currentCost} з.
                              </span>
                              <div className="font-mono text-[11px] tabular-nums text-[#8F826E]">
                                Приріст +{offer.priceIncrement} з./найм · У таборі: {hiresCount}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!check.ok}
                              onClick={() => onHireFromCamp(activeSquad.id, activeCamp.id, offer.type)}
                              className={`min-h-[44px] shrink-0 rounded px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                                check.ok
                                  ? 'bg-[#C99D4B] text-[#14100B] hover:bg-[#D8AF61]'
                                  : 'cursor-not-allowed border border-[#2F2720] bg-[#15120F] text-[#786D5C]'
                              }`}
                            >
                              {check.ok ? 'Підготувати' : check.reason}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Channel 3: Taverns (Hire Adventurers) */}
            {hireChannel === 'taverns' && (
              <div className="space-y-5">
                {/* Adventurer Overview Card */}
                <div className="rounded border border-[#423524] bg-[#1A1510] p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#4A3B27] bg-[#13100C]">
                        <PieceIcon type="adventurer" side="player" size={44} />
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-bold text-[#F5ECD9]">
                          Шукач пригод
                        </h3>
                        <p className="mt-0.5 text-xs text-[#DFC082]">
                          Офіцер таверн · Хід і удар як у Короля · Дальність стріли та Магічної стріли: 4 клітинки
                        </p>
                        <div className="mt-2.5 grid grid-cols-1 gap-x-6 gap-y-1 text-xs text-[#C7BA9E] sm:grid-cols-2">
                          <span>· Рівень 1: 1 стріла, 1 Магічна стріла, 1 HP у бою</span>
                          <span>· Рівень 2: +1 стріла (разом 2)</span>
                          <span>· Рівень 3: +1 закляття «Магічна стріла» (разом 2)</span>
                          <span>· Рівень 4: 1 лікування (підйом союзника)</span>
                          <span>· Рівні 5–7: +1 HP у бою за рівень (до 4 ударів)</span>
                          <span>· Рівень 8: +1 випадкове закляття з існуючих у грі</span>
                        </div>
                      </div>
                    </div>
                    <PieceMoveDiagram type="adventurer" size={86} />
                  </div>
                </div>

                {/* Tavern Cards */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {TAVERNS.map((tavern) => {
                    const pricing = getTavernHireCost(campaign, tavern.id);
                    const check = canHireFromTavern(campaign, activeSquad, tavern.id);
                    const currentCost = pricing?.cost ?? tavern.baseCost;
                    const hiresCount = pricing?.hiresCount ?? 0;
                    return (
                      <div
                        key={tavern.id}
                        className="flex flex-col justify-between rounded border border-[#2F261D] bg-[#191512] p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DFC082]">
                                <Building2 className="h-3.5 w-3.5" />
                                <span>{tavern.kingdomName}</span>
                              </div>
                              <h4 className="mt-1 font-display text-xl font-bold text-[#F5ECD9]">
                                {tavern.name}
                              </h4>
                            </div>
                            <span className="font-mono text-xs tabular-nums text-[#9E917B]">
                              Базова: {tavern.baseCost} з.
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[#B2A48E]">
                            {tavern.subtitle}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#29221B] pt-3">
                          <div>
                            <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums text-[#DFC082]">
                              <Coins className="h-4 w-4" />
                              {currentCost} з.
                            </span>
                            <div className="font-mono text-[11px] tabular-nums text-[#8F826E]">
                              Приріст +{tavern.priceIncrement} з./найм · Найнято: {hiresCount}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!check.ok}
                            onClick={() => onHireFromTavern(activeSquad.id, tavern.id)}
                            className={`min-h-[44px] shrink-0 rounded px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              check.ok
                                ? 'bg-[#C99D4B] text-[#14100B] hover:bg-[#D8AF61]'
                                : 'cursor-not-allowed border border-[#2F2720] bg-[#15120F] text-[#786D5C]'
                            }`}
                          >
                            {check.ok ? 'Найняти Шукача' : check.reason}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Mobile & Tablet Unit Inspector Modal/Bottom Sheet (< xl) */}
      {mobileInspectorOpen && selectedUnit && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Деталі воїна"
          onClick={() => setMobileInspectorOpen(false)}
        >
          <div
            className="animate-modal-reveal flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-lg border border-[#3E3429] bg-[#16120F] shadow-2xl sm:max-w-lg sm:rounded-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#2B241D] bg-[#1A1511] px-4 py-3">
              <span className="font-display text-lg font-bold text-[#F5ECD9]">Картка воїна</span>
              <button
                type="button"
                onClick={() => setMobileInspectorOpen(false)}
                aria-label="Закрити деталі воїна"
                className="flex h-10 w-10 items-center justify-center rounded text-[#9E917B] hover:bg-[#26201A] hover:text-[#F0E6D2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 pb-8 sm:p-5">
              {renderUnitInspectorBody(selectedUnit)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
