import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Coins,
  Crown,
  MapPin,
  RotateCcw,
  Skull,
  Swords,
  Trophy,
} from 'lucide-react';
import { ALL_PIECE_TYPES, PIECE_DEFS } from '../data/pieces';
import {
  DISTRICTS,
  getKingdomDistricts,
  getKingdomProvinces,
  KINGDOMS,
  PROVINCES,
} from '../data/world';
import type { CampaignState, KingdomId } from '../types/game';
import { ConfirmModal } from './ConfirmModal';
import { PieceIcon } from './PieceIcon';
import { PieceReferenceView } from './PieceReferenceView';

interface ChronicleViewProps {
  campaign: CampaignState;
  onOpenKingdomOnMap: (kingdomId: KingdomId) => void;
  onResetCampaign: () => void;
}

type ChronicleTab = 'overview' | 'codex' | 'memorial';

export const ChronicleView: React.FC<ChronicleViewProps> = ({
  campaign,
  onOpenKingdomOnMap,
  onResetCampaign,
}) => {
  const [tab, setTab] = useState<ChronicleTab>('overview');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const conqueredSet = useMemo(
    () => new Set(campaign.conqueredProvinceIds),
    [campaign.conqueredProvinceIds]
  );

  const conqueredDistrictSet = useMemo(
    () => new Set(campaign.conqueredDistrictIds),
    [campaign.conqueredDistrictIds]
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-y-contain md:overflow-hidden">
      {/* Header & Sub-tabs */}
      <header className="shrink-0 border-b border-[#2E2720] bg-[#171310] px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F5ECD9] sm:text-3xl">
              Хроніка Корони
            </h1>
            <p className="mt-0.5 text-xs text-[#9E917B]">
              Літопис завоювань, кодекс {ALL_PIECE_TYPES.length} родів військ та меморіал полеглих героїв
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['overview', 'Огляд кампанії'],
                ['codex', `Кодекс фігур (${ALL_PIECE_TYPES.length})`],
                ['memorial', `Меморіал (${campaign.fallenHeroes.length})`],
              ] as [ChronicleTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`min-h-[42px] rounded border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap sm:text-sm ${
                  tab === key
                    ? 'border-[#8D713E] bg-[#251E16] text-[#F5ECD9]'
                    : 'border-[#2E2720] bg-[#191512] text-[#A89A83] hover:text-[#EAE0CC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="p-4 pb-12 sm:p-6 md:min-h-0 md:flex-1 md:overflow-y-auto lg:px-8 lg:py-7">
        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <div className="mx-auto max-w-5xl space-y-8">
            {/* Campaign Stats Grid */}
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
                Підсумки походу
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {[
                  {
                    label: 'Області підкорено',
                    value: `${conqueredSet.size} / ${PROVINCES.length}`,
                    icon: <MapPin className="h-4 w-4 text-[#DFC082]" />,
                  },
                  {
                    label: 'Районів підкорено',
                    value: `${conqueredDistrictSet.size} / ${DISTRICTS.length}`,
                    icon: <MapPin className="h-4 w-4 text-[#68C794]" />,
                  },
                  {
                    label: 'Перемог у боях',
                    value: String(campaign.stats.victories),
                    icon: <Trophy className="h-4 w-4 text-[#DFC082]" />,
                  },
                  {
                    label: 'Успішних рейдів',
                    value: String(campaign.stats.raids),
                    icon: <Swords className="h-4 w-4 text-[#C8B99D]" />,
                  },
                  {
                    label: 'Здобуто золота',
                    value: `${campaign.stats.totalGoldEarned} з.`,
                    icon: <Coins className="h-4 w-4 text-[#DFC082]" />,
                  },
                  {
                    label: 'Знищено ворогів',
                    value: String(campaign.stats.totalEnemyCaptured),
                    icon: <Swords className="h-4 w-4 text-[#D66B6B]" />,
                  },
                  {
                    label: 'Підйомів союзників',
                    value: String(campaign.stats.totalRevives),
                    icon: <BookOpen className="h-4 w-4 text-[#68C794]" />,
                  },
                  {
                    label: 'Відступів / Поразок',
                    value: `${campaign.stats.retreats} / ${campaign.stats.defeats}`,
                    icon: <Crown className="h-4 w-4 text-[#9E917B]" />,
                  },
                  {
                    label: 'Полеглих назавжди',
                    value: String(campaign.fallenHeroes.length),
                    icon: <Skull className="h-4 w-4 text-[#D66B6B]" />,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded border border-[#2C251E] bg-[#191512] p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs text-[#9E917B]">
                      <span>{stat.label}</span>
                      {stat.icon}
                    </div>
                    <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#F5ECD9]">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 4 Kingdoms Progress */}
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
                Королівства та провінції
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {KINGDOMS.map((k) => {
                  const kProvs = getKingdomProvinces(k.id);
                  const kConq = kProvs.filter((p) => conqueredSet.has(p.id)).length;
                  const kDists = getKingdomDistricts(k.id);
                  const kDistConq = kDists.filter((d) => conqueredDistrictSet.has(d.id)).length;
                  const pct = Math.round((kDistConq / kDists.length) * 100);
                  return (
                    <div
                      key={k.id}
                      className="overflow-hidden rounded border border-[#2E2720] bg-[#191512]"
                    >
                      <div
                        className="relative h-28 w-full overflow-hidden border-b border-[#2B241D]"
                        style={{ background: k.palette.fallbackGradient }}
                      >
                        <img
                          src={k.bannerImage}
                          alt={k.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover opacity-75"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#191512] via-[#191512]/45 to-transparent" />
                        <div className="absolute bottom-2.5 left-4 right-4 flex items-end justify-between gap-2">
                          <div>
                            <h3 className="font-display text-xl font-bold text-[#F5ECD9]">
                              {k.name}
                            </h3>
                            <p className="text-xs text-[#C8B99D]">{k.tagline}</p>
                          </div>
                          <div className="text-right font-mono text-xs tabular-nums">
                            <div className="font-semibold text-[#DFC082]">
                              {kConq}/{kProvs.length} обл.
                            </div>
                            <div className="text-[11px] text-[#9E917B]">
                              {kDistConq}/{kDists.length} рай.
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 p-4">
                        <p className="text-xs leading-relaxed text-[#B2A48E]">{k.description}</p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#27211B]">
                          <div
                            className="h-full bg-[#3AA36D] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-xs text-[#9E917B]">
                            Складність: {k.difficultyLabel} · {k.melodyName}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenKingdomOnMap(k.id)}
                            className="min-h-[40px] rounded border border-[#493D2D] bg-[#221C15] px-3.5 py-1.5 text-xs font-semibold text-[#DFC082] hover:border-[#8B713D] hover:bg-[#2C241B] whitespace-nowrap"
                          >
                            Відкрити на карті
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Campaign Reset Section */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded border border-[#3E2828] bg-[#1C1414] p-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F2DEDE]">
                  Почати кампанію заново
                </h3>
                <p className="text-xs text-[#C4A6A6]">
                  Усі захоплені області, загони, золото та меморіал буде скинуто до початкового стану.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[#6E3434] bg-[#2D1818] px-4 py-2 text-xs font-semibold text-[#F5D6D6] hover:bg-[#3B2020] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Скинути кампанію
              </button>
            </section>
          </div>
        )}

        {/* TAB 2: FULL PIECE REFERENCE */}
        {tab === 'codex' && <PieceReferenceView embedded />}

        {/* TAB 3: FALLEN HEROES MEMORIAL */}
        {tab === 'memorial' && (
          <div className="mx-auto max-w-4xl">
            {campaign.fallenHeroes.length === 0 ? (
              <div className="rounded border border-dashed border-[#342C24] bg-[#171310] p-8 text-center">
                <Skull className="mx-auto h-8 w-8 text-[#7B6F5E]" />
                <h2 className="mt-3 font-display text-2xl font-bold text-[#F5ECD9]">
                  Меморіал порожній
                </h2>
                <p className="mt-1.5 text-xs text-[#9E917B]">
                  Жоден воїн ще не зазнав 3 смертельних поранень. Бережіть ветеранів у бою та піднімайте поранених за допомогою Медиків, Кліриків і Паладинів.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {campaign.fallenHeroes.map((hero) => (
                  <div
                    key={hero.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#3B2828] bg-[#1A1414] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#473030] bg-[#130E0E]">
                        <PieceIcon type={hero.type} side="player" size={30} />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#F4DADA]">{hero.name}</div>
                        <div className="text-xs text-[#B89898]">
                          {PIECE_DEFS[hero.type].name} · Рів. {hero.level} · Загін «{hero.squadName}»
                        </div>
                      </div>
                    </div>
                    <div className="text-right text-xs text-[#9E8080]">
                      <div>
                        Поліг: {hero.provinceName} ({hero.kingdomName})
                      </div>
                      <div className="font-mono tabular-nums">
                        Пройдено боїв: {hero.battlesSurvived}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="Скинути прогрес кампанії?"
        description={`Усі ${PROVINCES.length} провінцій (${DISTRICTS.length} районів) знову стануть непідкореними, а ваші загони й скарбниця повернуться до початкового стану (300 золота та 20 воїнів).`}
        confirmLabel="Скинути кампанію"
        danger
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetCampaign();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
