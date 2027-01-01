import React, { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Crown,
  Lock,
  Map as MapIcon,
  ShieldAlert,
  Swords,
  Users,
} from 'lucide-react';
import { countSquadRoles, MAX_SQUAD_TOTAL, PIECE_DEFS } from '../data/pieces';
import {
  getKingdomProvinces,
  getProvinceDistrictProgress,
  getProvinceDistricts,
  isProvinceUnlocked,
  KINGDOM_MAP,
  KINGDOMS,
  PROVINCE_MAP,
} from '../data/world';
import { calculateRewardPreview } from '../engine/campaign';
import type {
  CampaignState,
  DistrictDefinition,
  KingdomId,
  ProvinceDefinition,
} from '../types/game';
import {
  buildKingdomGeometry,
  buildProvinceGeometry,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../utils/mapGeometry';
import { PieceIcon, WoundPips } from './PieceIcon';

interface WorldMapViewProps {
  campaign: CampaignState;
  mapMode: 'kingdom' | 'province';
  selectedKingdomId: KingdomId;
  selectedProvinceId: string;
  selectedDistrictId: string;
  selectedSquadId: string;
  onSelectKingdom: (id: KingdomId) => void;
  onSelectProvince: (id: string) => void;
  onSelectDistrict: (id: string) => void;
  onBackToKingdomMap: () => void;
  onOpenProvinceMap: () => void;
  onSelectSquad: (id: string) => void;
  onStartBattle: (districtId: string, squadId: string) => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  campaign,
  mapMode,
  selectedKingdomId,
  selectedProvinceId,
  selectedDistrictId,
  selectedSquadId,
  onSelectKingdom,
  onSelectProvince,
  onSelectDistrict,
  onBackToKingdomMap,
  onOpenProvinceMap,
  onSelectSquad,
  onStartBattle,
}) => {
  const conqueredSet = useMemo(
    () => new Set(campaign.conqueredProvinceIds),
    [campaign.conqueredProvinceIds]
  );

  const conqueredDistrictSet = useMemo(
    () => new Set(campaign.conqueredDistrictIds),
    [campaign.conqueredDistrictIds]
  );

  const kingdom = KINGDOM_MAP[selectedKingdomId];
  const kingdomProvinces = useMemo(
    () => getKingdomProvinces(selectedKingdomId),
    [selectedKingdomId]
  );

  const geometry = useMemo(
    () => buildKingdomGeometry(kingdom, kingdomProvinces),
    [kingdom, kingdomProvinces]
  );

  const selectedProvince: ProvinceDefinition =
    PROVINCE_MAP[selectedProvinceId]?.kingdomId === selectedKingdomId
      ? PROVINCE_MAP[selectedProvinceId]
      : PROVINCE_MAP[kingdom.startProvinceId];

  const provinceDistricts = useMemo(
    () => getProvinceDistricts(selectedProvince.id),
    [selectedProvince.id]
  );

  const provinceGeometry = useMemo(
    () => buildProvinceGeometry(selectedProvince, provinceDistricts, geometry),
    [selectedProvince, provinceDistricts, geometry]
  );

  useEffect(() => {
    if (mapMode !== 'province') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBackToKingdomMap();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mapMode, onBackToKingdomMap]);

  const selectedDistrict: DistrictDefinition =
    provinceDistricts.find((d) => d.id === selectedDistrictId) ??
    provinceDistricts.find((d) => !conqueredDistrictSet.has(d.id)) ??
    provinceDistricts[0];

  const selectedProvinceProgress = getProvinceDistrictProgress(
    selectedProvince.id,
    conqueredDistrictSet
  );

  const activeSquad =
    campaign.squads.find((s) => s.id === selectedSquadId) ?? campaign.squads[0];

  const isSelectedConquered = conqueredSet.has(selectedProvince.id);
  const isSelectedUnlocked = isProvinceUnlocked(selectedProvince, conqueredSet);
  const isSelectedDistrictConquered = selectedDistrict
    ? conqueredDistrictSet.has(selectedDistrict.id)
    : false;

  const rewardPreview = calculateRewardPreview(
    selectedDistrict ?? selectedProvince,
    conqueredSet.size,
    isSelectedDistrictConquered
  );

  const roads = useMemo(() => {
    const pairs: { from: ProvinceDefinition; to: ProvinceDefinition; open: boolean }[] = [];
    for (const prov of kingdomProvinces) {
      for (const preId of prov.prerequisites) {
        const pre = PROVINCE_MAP[preId];
        if (!pre) continue;
        pairs.push({
          from: pre,
          to: prov,
          open: conqueredSet.has(pre.id) || conqueredSet.has(prov.id),
        });
      }
    }
    return pairs;
  }, [kingdomProvinces, conqueredSet]);

  const activeLeader = activeSquad?.units.find((u) => u.id === activeSquad.leaderId);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-y-contain lg:overflow-hidden">
      {/* Top 8-Kingdom Switcher Grid */}
      <div className="shrink-0 border-b border-[#2B241D] bg-[#15120F] px-3 py-2.5 sm:px-5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
          {KINGDOMS.map((k) => {
            const kProvs = getKingdomProvinces(k.id);
            const kConquered = kProvs.filter((p) => conqueredSet.has(p.id)).length;
            const active = k.id === selectedKingdomId;
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => onSelectKingdom(k.id)}
                className={`flex min-h-[44px] min-w-0 items-center justify-between gap-2 rounded border px-3 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-[#8D713E] bg-[#231D16] text-[#F5ECD9]'
                    : 'border-[#2A231C] bg-[#181411] text-[#A89A83] hover:border-[#42372C] hover:text-[#EAE0CC]'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold leading-tight">{k.shortName}</div>
                  <div className="truncate text-[11px] text-[#9E917B]">{k.difficultyLabel}</div>
                </div>
                <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-[#DFC082]">
                  {kConquered}/{kProvs.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Map + Right Dossier Split */}
      <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:flex-row">
        {/* Interactive Voronoi Coastline / Province Map */}
        <div className="relative flex h-[340px] shrink-0 flex-col overflow-hidden bg-[#0E1112] sm:h-[420px] lg:h-auto lg:min-h-0 lg:flex-1">
          {/* Top-Left Map Level Navigation */}
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            {mapMode === 'province' ? (
              <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded border border-[#3B3126] bg-[#14110E]/92 px-2.5 py-1.5 backdrop-blur-[2px]">
                <button
                  type="button"
                  onClick={onBackToKingdomMap}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[#4D3F2D] bg-[#211B14] px-3 py-1.5 text-xs font-semibold text-[#DFC082] transition-colors hover:border-[#8D713E] hover:bg-[#2A2219] whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Карта королівства
                </button>
                <div className="flex items-center gap-1.5 pr-1 text-xs text-[#D5C9B4]">
                  <span className="text-[#9E917B]">{kingdom.shortName}</span>
                  <span aria-hidden="true" className="text-[#6F6353]">
                    /
                  </span>
                  <span className="font-semibold text-[#F5ECD9]">{selectedProvince.name}</span>
                  <span aria-hidden="true" className="text-[#6F6353]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#DFC082]">
                    {selectedProvinceProgress.conquered}/{selectedProvinceProgress.total} районів
                  </span>
                </div>
              </div>
            ) : (
              <div className="pointer-events-auto flex items-center gap-2 rounded border border-[#2C251E] bg-[#13100E]/88 px-3 py-1.5 text-xs text-[#C8B99D]">
                <span>{kingdom.name}</span>
                <span aria-hidden="true" className="text-[#6F6353]">
                  ·
                </span>
                <span className="text-[#9E917B]">Оберіть область, щоб відкрити її карту</span>
              </div>
            )}
          </div>

          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="h-full w-full select-none"
            role="img"
            aria-label={
              mapMode === 'province'
                ? `Карта області: ${selectedProvince.name}`
                : `Карта: ${kingdom.name}`
            }
          >
            <defs>
              <linearGradient id={`sea-${kingdom.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={kingdom.palette.seaTop} />
                <stop offset="100%" stopColor={kingdom.palette.seaBottom} />
              </linearGradient>
              <clipPath id={`clip-${kingdom.id}`} clipRule="evenodd">
                <path d={geometry.clipPath} />
              </clipPath>
              <clipPath id={`clip-prov-${selectedProvince.id}`}>
                <path d={provinceGeometry.clipPath} />
              </clipPath>
              <filter id="land-shadow" x="-5%" y="-5%" width="110%" height="110%">
                <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#000000" floodOpacity="0.65" />
              </filter>
            </defs>

            {/* Sea / Backdrop Canvas */}
            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill={`url(#sea-${kingdom.id})`} />

            {/* Subtle Cartographic Rhumb Lines */}
            <g stroke={kingdom.palette.seaAccent} strokeWidth={1} opacity={0.45}>
              <line x1="0" y1="170" x2={MAP_WIDTH} y2="170" strokeDasharray="4 10" />
              <line x1="0" y1="340" x2={MAP_WIDTH} y2="340" strokeDasharray="4 10" />
              <line x1="0" y1="510" x2={MAP_WIDTH} y2="510" strokeDasharray="4 10" />
              <line x1="250" y1="0" x2="250" y2={MAP_HEIGHT} strokeDasharray="4 10" />
              <line x1="500" y1="0" x2="500" y2={MAP_HEIGHT} strokeDasharray="4 10" />
              <line x1="750" y1="0" x2="750" y2={MAP_HEIGHT} strokeDasharray="4 10" />
            </g>

            {mapMode === 'kingdom' ? (
              <>
                {/* Off-coast Islets */}
                {geometry.isletPaths.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    fill={kingdom.palette.landLocked}
                    stroke={kingdom.palette.borderCoast}
                    strokeWidth={1.5}
                  />
                ))}

                {/* Mainland Drop Shadow */}
                <path d={geometry.clipPath} fillRule="evenodd" fill="#090B0C" filter="url(#land-shadow)" />

                {/* Clipped Province Voronoi Polygons */}
                <g clipPath={`url(#clip-${kingdom.id})`}>
                  {kingdomProvinces.map((prov) => {
                    const geom = geometry.provinces[prov.id];
                    if (!geom || geom.isStandaloneIsland) return null;
                    const conquered = conqueredSet.has(prov.id);
                    const unlocked = isProvinceUnlocked(prov, conqueredSet);
                    const isSel = prov.id === selectedProvince.id;
                    const fill = isSel
                      ? kingdom.palette.landSelected
                      : conquered
                        ? kingdom.palette.landConquered
                        : unlocked
                          ? kingdom.palette.landUnlocked
                          : kingdom.palette.landLocked;

                    return (
                      <path
                        key={prov.id}
                        d={geom.path}
                        fill={fill}
                        stroke={kingdom.palette.borderInternal}
                        strokeWidth={2}
                        onClick={() => onSelectProvince(prov.id)}
                        className="cursor-pointer transition-opacity hover:opacity-90"
                      />
                    );
                  })}
                </g>

                {/* Outer Coastline & Caldera Inner Shoreline */}
                <path
                  d={geometry.coastPath}
                  fill="none"
                  stroke={kingdom.palette.borderCoast}
                  strokeWidth={2.5}
                  pointerEvents="none"
                />
                {geometry.holePath && (
                  <path
                    d={geometry.holePath}
                    fill="none"
                    stroke={kingdom.palette.borderCoast}
                    strokeWidth={2.2}
                    pointerEvents="none"
                  />
                )}

                {/* Standalone Center Island (Valdar Obsidian Citadel) */}
                {kingdom.centerIsland && geometry.centerIslandPath && (() => {
                  const prov = PROVINCE_MAP[kingdom.centerIsland.provinceId];
                  if (!prov) return null;
                  const conquered = conqueredSet.has(prov.id);
                  const unlocked = isProvinceUnlocked(prov, conqueredSet);
                  const isSel = prov.id === selectedProvince.id;
                  const fill = isSel
                    ? kingdom.palette.landSelected
                    : conquered
                      ? kingdom.palette.landConquered
                      : unlocked
                        ? kingdom.palette.landUnlocked
                        : kingdom.palette.landLocked;
                  return (
                    <path
                      d={geometry.centerIslandPath}
                      fill={fill}
                      stroke={kingdom.palette.borderCoast}
                      strokeWidth={2.5}
                      filter="url(#land-shadow)"
                      onClick={() => onSelectProvince(prov.id)}
                      className="cursor-pointer transition-opacity hover:opacity-90"
                    />
                  );
                })()}

                {/* Campaign Roads */}
                <g pointerEvents="none">
                  {roads.map((r, i) => (
                    <line
                      key={i}
                      x1={r.from.seed.x}
                      y1={r.from.seed.y}
                      x2={r.to.seed.x}
                      y2={r.to.seed.y}
                      stroke={r.open ? kingdom.palette.roadOpen : kingdom.palette.roadLocked}
                      strokeWidth={r.open ? 2.2 : 1.4}
                      strokeDasharray={r.open ? '6 4' : '3 6'}
                    />
                  ))}
                </g>

                {/* Province Markers, District Progress Pips & Labels */}
                {kingdomProvinces.map((prov) => {
                  const geom = geometry.provinces[prov.id];
                  const pt = geom?.labelPoint ?? prov.seed;
                  const conquered = conqueredSet.has(prov.id);
                  const unlocked = isProvinceUnlocked(prov, conqueredSet);
                  const isSel = prov.id === selectedProvince.id;
                  const dists = getProvinceDistricts(prov.id);
                  const markerRadius = prov.isCapital ? 8 : 6.2;

                  return (
                    <g
                      key={`lbl-${prov.id}`}
                      onClick={() => onSelectProvince(prov.id)}
                      className="cursor-pointer"
                    >
                      {isSel && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={14}
                          fill="none"
                          stroke="#DFC082"
                          strokeWidth={2}
                          opacity={0.95}
                        />
                      )}
                      {(unlocked || conquered) && dists.length > 0 && (() => {
                        const distDone = dists.filter((d) => conqueredDistrictSet.has(d.id)).length;
                        const barW = 24;
                        const barX = pt.x - barW / 2;
                        const barY = pt.y - (prov.isCapital ? 15 : 13);
                        const fillW = (distDone / dists.length) * barW;
                        return (
                          <g>
                            <rect
                              x={barX}
                              y={barY}
                              width={barW}
                              height={4}
                              rx={1.5}
                              fill="#1B1612"
                              stroke="#0D0E10"
                              strokeWidth={1}
                            />
                            {fillW > 0 && (
                              <rect
                                x={barX}
                                y={barY}
                                width={fillW}
                                height={4}
                                rx={1.5}
                                fill={distDone === dists.length ? '#3AA36D' : '#DFC082'}
                              />
                            )}
                          </g>
                        );
                      })()}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={markerRadius}
                        fill={
                          conquered
                            ? '#3AA36D'
                            : unlocked
                              ? '#DFC082'
                              : '#4C4741'
                        }
                        stroke="#120F0D"
                        strokeWidth={2}
                      />
                      {prov.isCapital && (
                        <circle cx={pt.x} cy={pt.y} r={2.5} fill="#120F0D" />
                      )}
                      <text
                        x={pt.x}
                        y={pt.y + 18}
                        textAnchor="middle"
                        fill={isSel ? '#FFF4DC' : unlocked || conquered ? '#EFE4CE' : '#9B9182'}
                        fontSize={prov.isCapital ? 12.5 : 11}
                        fontWeight={isSel || prov.isCapital ? 700 : 500}
                        style={{
                          paintOrder: 'stroke',
                          stroke: '#0D0E10',
                          strokeWidth: '3.5px',
                          strokeLinejoin: 'round',
                        }}
                      >
                        {prov.name}
                      </text>
                    </g>
                  );
                })}
              </>
            ) : (
              <>
                {/* Detailed Province Map (Districts & Internal Terrain) */}
                <path
                  d={provinceGeometry.borderPath}
                  fill="#090B0C"
                  filter="url(#land-shadow)"
                />

                <g clipPath={`url(#clip-prov-${selectedProvince.id})`}>
                  {provinceDistricts.map((dist) => {
                    const dGeom = provinceGeometry.districts[dist.id];
                    if (!dGeom) return null;
                    const dConquered = conqueredDistrictSet.has(dist.id);
                    const isSel = dist.id === selectedDistrict?.id;
                    const fill = isSel
                      ? kingdom.palette.landSelected
                      : dConquered
                        ? kingdom.palette.landConquered
                        : isSelectedUnlocked
                          ? kingdom.palette.landUnlocked
                          : kingdom.palette.landLocked;

                    return (
                      <path
                        key={dist.id}
                        d={dGeom.path}
                        fill={fill}
                        stroke={kingdom.palette.borderInternal}
                        strokeWidth={2.5}
                        onClick={() => onSelectDistrict(dist.id)}
                        className="cursor-pointer transition-opacity hover:opacity-90"
                      />
                    );
                  })}

                  {/* Decorative Province River */}
                  <path
                    d={provinceGeometry.riverPath}
                    fill="none"
                    stroke={kingdom.palette.seaAccent}
                    strokeWidth={4}
                    strokeLinecap="round"
                    opacity={0.65}
                    pointerEvents="none"
                  />
                </g>

                {/* Province Outer Border */}
                <path
                  d={provinceGeometry.borderPath}
                  fill="none"
                  stroke={kingdom.palette.borderCoast}
                  strokeWidth={3}
                  pointerEvents="none"
                />

                {/* Roads Connecting Province Districts */}
                <g pointerEvents="none">
                  {provinceGeometry.roads.map((r, i) => (
                    <line
                      key={i}
                      x1={r.from.x}
                      y1={r.from.y}
                      x2={r.to.x}
                      y2={r.to.y}
                      stroke={isSelectedUnlocked ? kingdom.palette.roadOpen : kingdom.palette.roadLocked}
                      strokeWidth={isSelectedUnlocked ? 2.6 : 1.8}
                      strokeDasharray={isSelectedUnlocked ? '7 5' : '4 6'}
                    />
                  ))}
                </g>

                {/* District Markers & Labels */}
                {provinceDistricts.map((dist) => {
                  const dGeom = provinceGeometry.districts[dist.id];
                  if (!dGeom) return null;
                  const pt = dGeom.center;
                  const dConquered = conqueredDistrictSet.has(dist.id);
                  const isSel = dist.id === selectedDistrict?.id;
                  const markerR = dist.isStronghold ? 12 : 9.5;

                  return (
                    <g
                      key={`dist-lbl-${dist.id}`}
                      onClick={() => onSelectDistrict(dist.id)}
                      className="cursor-pointer"
                    >
                      {isSel && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={markerR + 5.5}
                          fill="none"
                          stroke="#DFC082"
                          strokeWidth={2}
                          opacity={0.95}
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={markerR}
                        fill={
                          dConquered
                            ? '#3AA36D'
                            : isSelectedUnlocked
                              ? '#DFC082'
                              : '#4C4741'
                        }
                        stroke="#120F0D"
                        strokeWidth={2}
                      />
                      <text
                        x={pt.x}
                        y={pt.y + 3.5}
                        textAnchor="middle"
                        fill="#120F0D"
                        fontSize={dist.isStronghold ? 10.5 : 9.5}
                        fontWeight={800}
                        pointerEvents="none"
                      >
                        {dist.isStronghold ? '★' : dist.index}
                      </text>
                      <text
                        x={pt.x}
                        y={pt.y + markerR + 14}
                        textAnchor="middle"
                        fill={isSel ? '#FFF4DC' : isSelectedUnlocked || dConquered ? '#F0E4CE' : '#9B9182'}
                        fontSize={10.5}
                        fontWeight={isSel || dist.isStronghold ? 700 : 600}
                        style={{
                          paintOrder: 'stroke',
                          stroke: '#0D0E10',
                          strokeWidth: '3.5px',
                          strokeLinejoin: 'round',
                        }}
                      >
                        {dist.name}
                      </text>
                      {isSel && (
                        <text
                          x={pt.x}
                          y={pt.y + markerR + 27}
                          textAnchor="middle"
                          fill={dConquered ? '#7FE0AC' : '#DFC082'}
                          fontSize={9.5}
                          fontWeight={600}
                          style={{
                            paintOrder: 'stroke',
                            stroke: '#0D0E10',
                            strokeWidth: '3px',
                            strokeLinejoin: 'round',
                          }}
                        >
                          {`${'★'.repeat(dist.difficulty)} · +${dist.baseGold} з. · ${
                            dConquered
                              ? 'Підкорено (рейд)'
                              : isSelectedUnlocked
                                ? 'Штурм'
                                : 'Заблоковано'
                          }`}
                        </text>
                      )}
                    </g>
                  );
                })}
              </>
            )}
          </svg>

          {/* Compact Legend Bottom-Left */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded border border-[#2C251E] bg-[#13100E]/90 px-3 py-1.5 text-[11px] text-[#C8B99D]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#3AA36D]" /> Підкорено
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DFC082]" /> Доступно
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4C4741]" /> Заблоковано
            </span>
          </div>
        </div>

        {/* Right Province Dossier & Launch Panel */}
        <aside className="w-full shrink-0 border-t border-[#2E2720] bg-[#16120F] lg:w-[370px] lg:overflow-y-auto lg:border-l lg:border-t-0">
          {/* Kingdom Visual Banner */}
          <div
            className="relative h-30 w-full overflow-hidden border-b border-[#2C241D]"
            style={{ background: kingdom.palette.fallbackGradient }}
          >
            <img
              src={kingdom.bannerImage}
              alt={kingdom.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#16120F] via-[#16120F]/55 to-transparent" />
            <div className="absolute bottom-2.5 left-4 right-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#DFC082]">
                {kingdom.name}
              </div>
              <div className="truncate text-xs text-[#D5C9B4]">{kingdom.tagline}</div>
              <div className="truncate text-[11px] text-[#B8A98E]">
                Тема: {kingdom.melodyName}
              </div>
            </div>
          </div>

          <div className="space-y-5 p-4 pb-12 sm:p-5">
            {/* Selected Province Title & Status */}
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold leading-tight text-[#F5ECD9]">
                    {selectedProvince.name}
                  </h2>
                  {selectedProvince.subtitle && (
                    <p className="text-xs font-medium text-[#DFC082]">
                      {selectedProvince.subtitle}
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right font-mono text-xs text-[#DFC082]">
                  {'★'.repeat(selectedProvince.difficulty)}
                  <span className="text-[#4B4135]">
                    {'★'.repeat(4 - selectedProvince.difficulty)}
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2 text-xs">
                {isSelectedConquered ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#5BB887]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Область підкорено ({selectedProvinceProgress.conquered}/{selectedProvinceProgress.total} районів) · Доступний рейд
                  </span>
                ) : isSelectedUnlocked ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#DFC082]">
                    <Swords className="h-3.5 w-3.5 shrink-0" />
                    Районів захоплено: {selectedProvinceProgress.conquered}/{selectedProvinceProgress.total} · Штурмуйте всі райони
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#9E917B]">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    Спочатку підкоріть сусідню область:{' '}
                    {selectedProvince.prerequisites
                      .map((id) => PROVINCE_MAP[id]?.name)
                      .filter(Boolean)
                      .join(' або ')}
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#BEB098]">
                {selectedProvince.lore}
              </p>

              {mapMode === 'kingdom' && (
                <button
                  type="button"
                  onClick={onOpenProvinceMap}
                  className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#493D2D] bg-[#211B14] px-3 py-1.5 text-xs font-semibold text-[#DFC082] transition-colors hover:border-[#8D713E] hover:bg-[#2A2219] whitespace-nowrap"
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  Відкрити карту області
                </button>
              )}
            </div>

            {/* Districts Selector inside Province */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#C2B59E]">
                  Райони області
                </span>
                <span className="font-mono tabular-nums text-[#DFC082]">
                  {selectedProvinceProgress.conquered} / {selectedProvinceProgress.total}
                </span>
              </div>
              <div className="max-h-[264px] space-y-1.5 overflow-y-auto pr-1">
                {provinceDistricts.map((dist) => {
                  const dConquered = conqueredDistrictSet.has(dist.id);
                  const dSelected = selectedDistrict?.id === dist.id;
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => onSelectDistrict(dist.id)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded border px-3 py-2 text-left transition-colors ${
                        dSelected
                          ? 'border-[#C99D4B] bg-[#241E16] text-[#F5ECD9]'
                          : dConquered
                            ? 'border-[#2B4938] bg-[#142019] text-[#CBEAD9] hover:border-[#3A684E]'
                            : isSelectedUnlocked
                              ? 'border-[#2E2720] bg-[#1A1612] text-[#E0D4BE] hover:border-[#493D30]'
                              : 'border-[#25201A] bg-[#15120F] text-[#8A7F6E]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs font-semibold ${
                            dConquered
                              ? 'bg-[#224632] text-[#68C794]'
                              : dSelected
                                ? 'bg-[#46361D] text-[#DFC082]'
                                : 'bg-[#251F19] text-[#A89A83]'
                          }`}
                        >
                          {dConquered ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : isSelectedUnlocked ? (
                            dist.index
                          ) : (
                            <Lock className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold leading-tight">
                            {dist.name}
                          </div>
                          <div className="truncate text-[11px] text-[#9E917B]">
                            {dist.isStronghold ? 'Цитадель області' : `Район ${dist.index}`}
                            {' · '}
                            {dConquered ? 'Підкорено (рейд)' : 'Готовий до бою'}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono text-[11px]">
                        <div className="text-[#DFC082]">
                          {'★'.repeat(dist.difficulty)}
                          <span className="text-[#4B4135]">{'★'.repeat(4 - dist.difficulty)}</span>
                        </div>
                        <div className="tabular-nums text-[#A89A83]">+{dist.baseGold} з.</div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedDistrict && (
                <p className="text-xs leading-relaxed text-[#A89A83]">{selectedDistrict.lore}</p>
              )}
            </div>

            {/* Victory Reward Breakdown */}
            <div className="rounded border border-[#2D251E] bg-[#1B1713] p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
                {isSelectedDistrictConquered
                  ? `Рейд на район «${selectedDistrict?.name ?? ''}»`
                  : `Штурм району «${selectedDistrict?.name ?? ''}»`}
              </div>
              <div className="mt-2 space-y-1 text-xs">
                <div className="flex items-center justify-between text-[#D5C9B4]">
                  <span>
                    {isSelectedDistrictConquered ? 'Трофеї рейду (60%)' : 'Базова здобич'}
                  </span>
                  <span className="font-mono tabular-nums text-[#EAE0CC]">
                    +{rewardPreview.base} з.
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#A89A83]">
                  <span>Данина провінцій ({conqueredSet.size} × 25 з.)</span>
                  <span className="font-mono tabular-nums">+{rewardPreview.tribute} з.</span>
                </div>
                <div className="flex items-center justify-between border-t border-[#2A231C] pt-1.5 font-semibold text-[#DFC082]">
                  <span>Разом за перемогу</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Coins className="h-3.5 w-3.5" />+{rewardPreview.total} з.
                  </span>
                </div>
              </div>
            </div>

            {/* Enemy Garrison Preview */}
            {selectedDistrict && (
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[#C2B59E]">
                    Гарнізон району
                  </span>
                  <span className="font-mono tabular-nums text-[#9E917B]">
                    {selectedDistrict.garrison.reduce((sum, e) => sum + e.count, 0)} фігур
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {selectedDistrict.garrison.map((entry) => (
                    <div
                      key={entry.type}
                      className="flex items-center gap-2 rounded border border-[#29221B] bg-[#191512] px-2.5 py-1.5 text-xs"
                    >
                      <PieceIcon type={entry.type} side="enemy" size={20} />
                      <span className="truncate text-[#D9CCB5]">
                        {PIECE_DEFS[entry.type].name}
                      </span>
                      <span className="ml-auto font-mono font-semibold tabular-nums text-[#DFC082]">
                        ×{entry.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active Squad Selector */}
            {activeSquad && (
              <div className="space-y-2 border-t border-[#2B241D] pt-4">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#C2B59E]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#DFC082]" />
                    Загін для походу
                  </span>
                  <span className="font-mono tabular-nums text-[#9E917B]">
                    {activeSquad.units.length}/{MAX_SQUAD_TOTAL}
                  </span>
                </div>

                {campaign.squads.length > 1 ? (
                  <select
                    value={activeSquad.id}
                    onChange={(e) => onSelectSquad(e.target.value)}
                    aria-label="Оберіть загін"
                    className="min-h-[44px] w-full rounded border border-[#3B3127] bg-[#1A1612] px-3 py-2 text-sm text-[#F0E6D2] focus:border-[#C99D4B] focus:outline-none"
                  >
                    {campaign.squads.map((sq) => {
                      const c = countSquadRoles(sq);
                      return (
                        <option key={sq.id} value={sq.id}>
                          {sq.name} ({c.total} воїнів)
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <div className="flex items-center justify-between rounded border border-[#2C251E] bg-[#191512] px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F0E6D2]">
                      <Crown className="h-3.5 w-3.5 text-[#C99D4B]" />
                      {activeSquad.name}
                    </span>
                    <span className="text-[#9E917B]">Лідер: {activeLeader?.name}</span>
                  </div>
                )}

                {activeLeader && activeLeader.wounds >= 2 && (
                  <div className="flex items-start gap-2 rounded border border-[#613131] bg-[#221414] px-3 py-2 text-xs text-[#E8B7B7]">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D65A5A]" />
                    <span>
                      Увага: Король {activeLeader.name} має {activeLeader.wounds}/3 поранень. Поразка матом буде смертельною!
                    </span>
                  </div>
                )}

                {activeLeader && activeLeader.wounds < 2 && (
                  <div className="flex items-center justify-between text-xs text-[#9E917B]">
                    <span>Стан лідера ({activeLeader.name})</span>
                    <WoundPips wounds={activeLeader.wounds} />
                  </div>
                )}
              </div>
            )}

            {/* Launch Battle Button */}
            <button
              type="button"
              disabled={!isSelectedUnlocked || !activeSquad || !selectedDistrict || campaign.campaignLost}
              onClick={() =>
                activeSquad && selectedDistrict && onStartBattle(selectedDistrict.id, activeSquad.id)
              }
              className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                isSelectedUnlocked && activeSquad && selectedDistrict && !campaign.campaignLost
                  ? 'bg-[#C99D4B] text-[#14100B] hover:bg-[#D8AF61]'
                  : 'cursor-not-allowed border border-[#2F2720] bg-[#1A1613] text-[#786D5C]'
              }`}
            >
              <Swords className="h-4 w-4" />
              {isSelectedDistrictConquered
                ? 'Почати рейд на район'
                : isSelectedUnlocked
                  ? 'Штурмувати район'
                  : 'Область заблокована'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
