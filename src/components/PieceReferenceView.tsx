import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  Coins,
  Crosshair,
  HeartPulse,
  Search,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALL_PIECE_TYPES,
  getNextEvolutionHint,
  isFrontline,
  PIECE_DEFS,
  SPECIAL_SPELL_LABELS,
  TAVERNS,
  TRAINING_CAMPS,
} from '../data/pieces';
import type { PieceType } from '../types/game';
import { PieceIcon } from './PieceIcon';
import { PieceMoveDiagram } from './PieceMoveDiagram';

type ReferenceFilter =
  | 'all'
  | 'frontline'
  | 'officers'
  | 'mages'
  | 'ranged'
  | 'economy_summon'
  | 'bosses';

const MAGE_TYPES = new Set<PieceType>([
  'cleric',
  'mage',
  'warlock',
  'ward_mage',
  'sculptor',
  'telepath',
  'pyromancer',
  'storm_mage',
  'druid',
  'spellbreaker',
  'rift_mage',
  'chronomancer',
  'geomancer',
  'blood_mage',
  'inquisitor',
  'necromancer',
  'elementalist',
  'illusionist',
  'archmage',
  'alchemist',
  'arcane_archer',
  'adventurer',
]);

const ECONOMY_TYPES = new Set<PieceType>([
  'trapper',
  'builder',
  'engineer',
  'caravaneer',
  'merchant',
  'thief',
  'digger',
  'alchemist',
]);

const NON_MAGE_SPECIAL_TYPES = new Set<PieceType>([
  'mortar',
  'banner_bearer',
  'hornblower',
  'heavy_crossbowman',
]);

function matchesFilter(type: PieceType, filter: ReferenceFilter): boolean {
  const def = PIECE_DEFS[type];
  switch (filter) {
    case 'all':
      return true;
    case 'frontline':
      return isFrontline(type) && !def.isSummon && !def.isBoss;
    case 'officers':
      return !isFrontline(type) && !def.isSummon && !def.isBoss;
    case 'mages':
      return (
        MAGE_TYPES.has(type) ||
        Boolean(def.specialKind && !ECONOMY_TYPES.has(type) && !NON_MAGE_SPECIAL_TYPES.has(type))
      );
    case 'ranged':
      return (def.maxRangedAttacks ?? 0) > 0;
    case 'economy_summon':
      return Boolean(def.isSummon) || ECONOMY_TYPES.has(type);
    case 'bosses':
      return Boolean(def.isBoss);
  }
}

function getRoleLabel(type: PieceType): string {
  const def = PIECE_DEFS[type];
  if (def.isBoss) return 'Міні-бос провінції';
  if (def.isSummon) return 'Прикликана істота';
  if (type === 'engineer') return 'Польова інженерія';
  if (type === 'mortar') return 'Облогова артилерія';
  if (type === 'battering_ram') return 'Облоговий таран';
  if (type === 'banner_bearer') return 'Аура прапора';
  if (type === 'hornblower') return 'Сигнальна аура';
  if (isFrontline(type)) return 'Передова лінія';
  if (type === 'king') return 'Монарший лідер';
  if (MAGE_TYPES.has(type)) return 'Магія / Підтримка';
  return 'Офіцер / Еліта';
}

interface PieceReferenceViewProps {
  /** Render inside an existing view without its own outer page header */
  embedded?: boolean;
  /** Optional close callback when rendered as a modal overlay during battle */
  onClose?: () => void;
}

export const PieceReferenceView: React.FC<PieceReferenceViewProps> = ({
  embedded = false,
  onClose,
}) => {
  const [filter, setFilter] = useState<ReferenceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<PieceType | null>(null);

  useEffect(() => {
    if (!onClose && !selectedType) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedType) {
        setSelectedType(null);
      } else if (onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, selectedType]);

  const filterCounts = useMemo(() => {
    const counts: Record<ReferenceFilter, number> = {
      all: ALL_PIECE_TYPES.length,
      frontline: 0,
      officers: 0,
      mages: 0,
      ranged: 0,
      economy_summon: 0,
      bosses: 0,
    };
    for (const t of ALL_PIECE_TYPES) {
      if (matchesFilter(t, 'frontline')) counts.frontline++;
      if (matchesFilter(t, 'officers')) counts.officers++;
      if (matchesFilter(t, 'mages')) counts.mages++;
      if (matchesFilter(t, 'ranged')) counts.ranged++;
      if (matchesFilter(t, 'economy_summon')) counts.economy_summon++;
      if (matchesFilter(t, 'bosses')) counts.bosses++;
    }
    return counts;
  }, []);

  const filteredPieces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_PIECE_TYPES.filter((type) => {
      if (!matchesFilter(type, filter)) return false;
      if (!q) return true;
      const def = PIECE_DEFS[type];
      const spellLabel = def.specialKind ? SPECIAL_SPELL_LABELS[def.specialKind] : '';
      return (
        def.name.toLowerCase().includes(q) ||
        def.shortName.toLowerCase().includes(q) ||
        def.moveSummary.toLowerCase().includes(q) ||
        def.captureSummary.toLowerCase().includes(q) ||
        def.acquisitionNote.toLowerCase().includes(q) ||
        (def.specialSummary?.toLowerCase().includes(q) ?? false) ||
        spellLabel.toLowerCase().includes(q)
      );
    });
  }, [filter, searchQuery]);

  const selectedDef = selectedType ? PIECE_DEFS[selectedType] : null;
  const selectedCamps = useMemo(() => {
    if (!selectedType) return [];
    return TRAINING_CAMPS.flatMap((camp) => {
      const offer = camp.offers.find((o) => o.type === selectedType);
      return offer ? [{ camp, offer }] : [];
    });
  }, [selectedType]);

  const filterButtons: [ReferenceFilter, string][] = [
    ['all', `Усі (${filterCounts.all})`],
    ['frontline', `Передова (${filterCounts.frontline})`],
    ['officers', `Офіцери й еліта (${filterCounts.officers})`],
    ['mages', `Маги й закляття (${filterCounts.mages})`],
    ['ranged', `Стрільці (${filterCounts.ranged})`],
    ['economy_summon', `Інженерія / Приклики (${filterCounts.economy_summon})`],
    ['bosses', `Міні-боси (${filterCounts.bosses})`],
  ];

  const content = (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Controls: Filters + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[38px] rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === key
                  ? 'border-[#8D713E] bg-[#251E16] text-[#DFC082]'
                  : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full shrink-0 lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8D816E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Пошук фігури, ходу чи закляття…"
            className="min-h-[38px] w-full rounded border border-[#322A22] bg-[#191512] py-1.5 pr-8 pl-9 text-xs text-[#F0E6D2] placeholder-[#7C705E] focus:border-[#C99D4B] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Очистити пошук"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-[#8D816E] hover:text-[#F0E6D2]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Results count note */}
      <div className="flex items-center justify-between text-xs text-[#9E917B]">
        <span>
          Показано:{' '}
          <strong className="font-mono font-semibold tabular-nums text-[#E5D9C3]">
            {filteredPieces.length}
          </strong>{' '}
          з{' '}
          <strong className="font-mono font-semibold tabular-nums text-[#E5D9C3]">
            {ALL_PIECE_TYPES.length}
          </strong>{' '}
          фігур. Натисніть на картку для повного досьє.
        </span>
      </div>

      {/* Piece Cards Grid */}
      {filteredPieces.length === 0 ? (
        <div className="rounded border border-dashed border-[#342C24] bg-[#171310] p-8 text-center">
          <p className="text-sm text-[#CFC1A7]">За запитом нічого не знайдено.</p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
            }}
            className="mt-3 rounded border border-[#493D2D] bg-[#221C15] px-3.5 py-1.5 text-xs font-medium text-[#DFC082] hover:border-[#8B713D]"
          >
            Скинути фільтри
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredPieces.map((type) => {
            const def = PIECE_DEFS[type];
            const spellLabel = def.specialKind ? SPECIAL_SPELL_LABELS[def.specialKind] : null;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className="group flex flex-col rounded border border-[#2C251E] bg-[#191512] p-4 text-left transition-colors hover:border-[#786036] hover:bg-[#1E1915] focus:border-[#C99D4B] focus:outline-none"
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#382F26] bg-[#14110E] transition-colors group-hover:border-[#6A5634]">
                      <PieceIcon type={type} side="player" size={38} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-xl font-bold leading-tight text-[#F5ECD9]">
                        {def.name}
                      </h3>
                      <p className="text-xs text-[#9E917B]">{getRoleLabel(type)}</p>
                      <p className="mt-0.5 truncate text-[11px] font-medium text-[#DFC082]">
                        {def.acquisitionNote}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <PieceMoveDiagram type={type} size={60} />
                  </div>
                </div>

                {/* Compact numeric stats strip */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#B8AA92] tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#DFC082]">
                    <Coins className="h-3 w-3" />
                    {def.hireCost !== null ? `${def.hireCost} з.` : def.isBoss ? 'бос' : 'спец.'}
                  </span>
                  <span title="Цінність фігури">Цін. {def.value}</span>
                  {(def.maxRangedAttacks ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#8ED3F0]">
                      <Crosshair className="h-3 w-3" />
                      {def.maxRangedAttacks}×{def.rangedRange ?? 0} кл.
                    </span>
                  )}
                  {(def.maxRevives ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#72D0A0]">
                      <HeartPulse className="h-3 w-3" />
                      {def.maxRevives} підйом.
                    </span>
                  )}
                  {(def.maxHits ?? 1) > 1 && (
                    <span className="inline-flex items-center gap-1 text-[#E5C989]">
                      <Shield className="h-3 w-3" />
                      {def.maxHits} уд.
                    </span>
                  )}
                  {(def.maxSpecialCharges ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#C5B2F2]">
                      <Sparkles className="h-3 w-3" />
                      {def.maxSpecialCharges} зар.
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex-1 space-y-1.5 border-t border-[#29221B] pt-2.5 text-xs leading-relaxed">
                  <p className="text-[#E5D9C3]">
                    <span className="font-semibold text-[#DFC082]">Хід: </span>
                    {def.moveSummary}
                  </p>
                  <p className="text-[#BEB098]">
                    <span className="font-semibold text-[#E07A7A]">Удар: </span>
                    {def.captureSummary}
                  </p>
                  {spellLabel && (
                    <p className="text-[#C5B2F2]">
                      <span className="font-semibold">Вміння: </span>
                      {spellLabel}
                    </p>
                  )}
                  {def.specialSummary && (
                    <p className="line-clamp-3 text-[#9E917B]">{def.specialSummary}</p>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-end gap-1 text-[11px] font-medium text-[#A89A83] transition-colors group-hover:text-[#DFC082]">
                  <span>Детальніше</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Piece Dossier Modal */}
      {selectedType && selectedDef && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="piece-dossier-title"
          onClick={() => setSelectedType(null)}
        >
          <div
            className="animate-modal-reveal max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-md border border-[#5D4B2F] bg-[#171310] p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#2E2720] pb-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-[#473A28] bg-[#120F0C]">
                  <PieceIcon type={selectedType} side="player" size={50} />
                </div>
                <div>
                  <h2
                    id="piece-dossier-title"
                    className="font-display text-2xl font-bold leading-tight text-[#F5ECD9] sm:text-3xl"
                  >
                    {selectedDef.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#A89A83]">
                    {getRoleLabel(selectedType)} · Скорочено: {selectedDef.shortName}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#DFC082]">
                    {selectedDef.acquisitionNote}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedType(null)}
                aria-label="Закрити досьє"
                className="rounded border border-[#342B22] bg-[#1E1915] p-1.5 text-[#A89A83] hover:border-[#635139] hover:text-[#F5ECD9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <div className="shrink-0 rounded border border-[#332B22] bg-[#120F0C] p-2">
                <PieceMoveDiagram type={selectedType} size={112} />
              </div>

              <div className="grid w-full grid-cols-2 gap-2 text-xs">
                <div className="rounded border border-[#2C251E] bg-[#14110E] p-2.5">
                  <div className="text-[11px] text-[#8E816D]">Базовий найм</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#DFC082]">
                    {selectedDef.hireCost !== null
                      ? `${selectedDef.hireCost} з.`
                      : selectedDef.isBoss
                        ? 'Бос провінції (не наймається)'
                        : 'Не наймається напряму'}
                  </div>
                </div>
                <div className="rounded border border-[#2C251E] bg-[#14110E] p-2.5">
                  <div className="text-[11px] text-[#8E816D]">Бойова цінність</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#F5ECD9]">
                    {selectedDef.value}
                  </div>
                </div>
                <div className="rounded border border-[#2C251E] bg-[#14110E] p-2.5">
                  <div className="text-[11px] text-[#8E816D]">Дальність / Підйоми</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#E5D9C3]">
                    {(selectedDef.maxRangedAttacks ?? 0) > 0
                      ? `${selectedDef.maxRangedAttacks} пост. (${selectedDef.rangedRange ?? 0} кл.)`
                      : selectedDef.maxRevives > 0
                        ? `${selectedDef.maxRevives} підйом.`
                        : 'Ближній бій'}
                  </div>
                </div>
                <div className="rounded border border-[#2C251E] bg-[#14110E] p-2.5">
                  <div className="text-[11px] text-[#8E816D]">Міцність / Заряди</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#E5D9C3]">
                    {(selectedDef.maxHits ?? 1) > 1 ? `${selectedDef.maxHits} уд.` : '1 уд.'}
                    {(selectedDef.maxSpecialCharges ?? 0) > 0
                      ? ` · ${selectedDef.maxSpecialCharges} зар.`
                      : ''}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-[#2B241D] pt-4 text-xs leading-relaxed">
              <p className="text-[#EAE0CC]">
                <span className="font-semibold text-[#DFC082]">Хід: </span>
                {selectedDef.moveSummary}
              </p>
              <p className="text-[#D4C6AF]">
                <span className="font-semibold text-[#E07A7A]">Удар: </span>
                {selectedDef.captureSummary}
              </p>
              {selectedDef.specialKind && (
                <p className="text-[#C5B2F2]">
                  <span className="font-semibold">Особливе вміння / закляття: </span>
                  {SPECIAL_SPELL_LABELS[selectedDef.specialKind]}
                </p>
              )}
              {selectedDef.specialSummary && (
                <p className="text-[#B8AA92]">
                  <span className="font-semibold text-[#DDD0B8]">Особливості: </span>
                  {selectedDef.specialSummary}
                </p>
              )}
              {selectedDef.maxRetreats > 0 && (
                <p className="text-[#B8AA92]">
                  <span className="font-semibold text-[#DFC082]">Відступів за бій: </span>
                  {selectedDef.maxRetreats}
                </p>
              )}
              {selectedDef.canCapture === false && (
                <p className="text-[#D8B98E]">Ця фігура не може бити ворогів і не ставить шах.</p>
              )}
            </div>

            {/* Evolution / Promotion */}
            <div className="mt-4 rounded border border-[#2C251E] bg-[#14110E] p-3 text-xs">
              <div className="font-semibold text-[#DFC082]">Розвиток та еволюція</div>
              <p className="mt-1 leading-relaxed text-[#CFC1A7]">
                {getNextEvolutionHint(selectedType, 1) ?? 'Немає додаткових переходів.'}
              </p>
              {selectedDef.squadUpgrades && selectedDef.squadUpgrades.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#E5D9C3]">
                  {selectedDef.squadUpgrades.map((up) => (
                    <span
                      key={up.target}
                      className="rounded border border-[#3B3226] bg-[#1D1813] px-2 py-0.5"
                    >
                      → {PIECE_DEFS[up.target].name} ({up.cost} з.)
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Recruitment Sources */}
            {(selectedCamps.length > 0 || selectedType === 'adventurer') && (
              <div className="mt-3 rounded border border-[#2C251E] bg-[#14110E] p-3 text-xs">
                <div className="font-semibold text-[#DFC082]">Де можна найняти</div>
                {selectedCamps.length > 0 && (
                  <ul className="mt-1.5 space-y-1 text-[#CFC1A7]">
                    {selectedCamps.map(({ camp, offer }) => (
                      <li key={camp.id} className="flex items-center justify-between gap-2">
                        <span>{camp.name}</span>
                        <span className="font-mono text-[11px] text-[#DFC082] tabular-nums">
                          від {offer.baseCost} з. (+{offer.priceIncrement} з.)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {selectedType === 'adventurer' && (
                  <ul className="mt-1.5 space-y-1 text-[#CFC1A7]">
                    {TAVERNS.map((tavern) => (
                      <li key={tavern.id} className="flex items-center justify-between gap-2">
                        <span>
                          {tavern.name} ({tavern.kingdomName})
                        </span>
                        <span className="font-mono text-[11px] text-[#DFC082] tabular-nums">
                          від {tavern.baseCost} з. (+{tavern.priceIncrement} з.)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-y-contain md:overflow-hidden">
      <header className="shrink-0 border-b border-[#2E2720] bg-[#171310] px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookMarked className="h-6 w-6 shrink-0 text-[#DFC082]" />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#F5ECD9] sm:text-3xl">
                Довідка фігур
              </h1>
              <p className="mt-0.5 text-xs text-[#9E917B]">
                Усі {ALL_PIECE_TYPES.length} родів військ гри: схеми ходів, закляття, еволюції та місця найму
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#3E352B] bg-[#1F1A15] px-3 py-1.5 text-xs font-medium text-[#E5D9C3] hover:border-[#6A5840] hover:bg-[#2A231C]"
            >
              <X className="h-4 w-4" />
              Закрити
            </button>
          )}
        </div>
      </header>
      <div className="p-4 pb-12 sm:p-6 md:min-h-0 md:flex-1 md:overflow-y-auto lg:px-8 lg:py-7">
        {content}
      </div>
    </div>
  );
};
