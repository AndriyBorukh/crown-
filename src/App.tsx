import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Coins,
  Crown,
  Map as MapIcon,
  Music,
  Swords,
  Trophy,
  Users,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { BattleView } from './components/BattleView';
import { ChronicleView } from './components/ChronicleView';
import { PieceReferenceView } from './components/PieceReferenceView';
import { SquadsView } from './components/SquadsView';
import { WorldMapView } from './components/WorldMapView';
import { createInitialCampaign, PIECE_DEFS } from './data/pieces';
import {
  loadActiveBattle,
  loadCampaign,
  loadMusicEnabled,
  saveActiveBattle,
  saveCampaign,
  saveMusicEnabled,
} from './data/storage';
import {
  DISTRICT_MAP,
  DISTRICTS,
  getProvinceDistricts,
  KINGDOM_MAP,
  KINGDOMS,
  PROVINCE_MAP,
  PROVINCES,
} from './data/world';
import {
  foundNewSquad,
  hireFromCamp,
  hireFromTavern,
  hireUnit,
  renameSquad,
  resolveBattle,
  transferUnit,
  upgradeUnit,
} from './engine/campaign';
import { createBattleState } from './engine/chess';
import type {
  ActiveTab,
  BattleReport,
  BattleState,
  CampaignState,
  KingdomId,
  PieceType,
} from './types/game';

function pickPreferredDistrictId(provinceId: string, conqueredDistrictIds: string[]): string {
  const conquered = new Set(conqueredDistrictIds);
  const dists = getProvinceDistricts(provinceId);
  return dists.find((d) => !conquered.has(d.id))?.id ?? dists[0]?.id ?? `${provinceId}-d1`;
}

export function App() {
  const [campaign, setCampaign] = useState<CampaignState>(() => loadCampaign());
  const [activeBattle, setActiveBattle] = useState<BattleState | null>(() => loadActiveBattle());
  const [activeTab, setActiveTab] = useState<ActiveTab>(activeBattle ? 'battle' : 'map');
  const [selectedKingdomId, setSelectedKingdomId] = useState<KingdomId>('aurelia');
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('au-1');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(() =>
    pickPreferredDistrictId('au-1', loadCampaign().conqueredDistrictIds)
  );
  const [mapMode, setMapMode] = useState<'kingdom' | 'province'>('kingdom');
  const [selectedSquadId, setSelectedSquadId] = useState<string>(
    campaign.squads[0]?.id ?? 'sq-1'
  );
  const [pendingReport, setPendingReport] = useState<BattleReport | null>(null);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => loadMusicEnabled());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist campaign changes
  useEffect(() => {
    saveCampaign(campaign);
  }, [campaign]);

  // Persist active battle (only while unresolved)
  useEffect(() => {
    if (activeBattle && !pendingReport) {
      saveActiveBattle(activeBattle);
    } else {
      saveActiveBattle(null);
    }
  }, [activeBattle, pendingReport]);

  // Sync procedural Dorian soundtrack with Map screen & user toggle
  useEffect(() => {
    soundEngine.initLifecycle();
  }, []);

  useEffect(() => {
    soundEngine.setMusicEnabled(musicEnabled);
    saveMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  const activeMusicKingdomId = activeBattle ? activeBattle.kingdomId : selectedKingdomId;

  useEffect(() => {
    soundEngine.setKingdom(activeMusicKingdomId);
  }, [activeMusicKingdomId]);

  useEffect(() => {
    if (campaign.campaignLost) {
      soundEngine.setPlaybackMode('silent');
    } else if (activeTab === 'map' && !activeBattle) {
      soundEngine.setPlaybackMode('map');
    } else {
      soundEngine.setPlaybackMode('ambient');
    }
  }, [activeTab, activeBattle, campaign.campaignLost]);

  // Keep selectedSquadId pointing at an existing squad
  useEffect(() => {
    if (campaign.squads.length > 0 && !campaign.squads.some((s) => s.id === selectedSquadId)) {
      setSelectedSquadId(campaign.squads[0].id);
    }
  }, [campaign.squads, selectedSquadId]);

  const handleSelectKingdom = useCallback(
    (id: KingdomId) => {
      const startProv = KINGDOM_MAP[id].startProvinceId;
      setSelectedKingdomId(id);
      setSelectedProvinceId(startProv);
      setSelectedDistrictId(pickPreferredDistrictId(startProv, campaign.conqueredDistrictIds));
      setMapMode('kingdom');
    },
    [campaign.conqueredDistrictIds]
  );

  const handleSelectProvince = useCallback(
    (provinceId: string) => {
      setSelectedProvinceId(provinceId);
      setSelectedDistrictId(pickPreferredDistrictId(provinceId, campaign.conqueredDistrictIds));
      setMapMode('province');
    },
    [campaign.conqueredDistrictIds]
  );

  const resolvingRef = useRef(false);

  const handleStartBattle = useCallback(
    (districtId: string, squadId: string) => {
      const district = DISTRICT_MAP[districtId];
      const province = district ? PROVINCE_MAP[district.provinceId] : undefined;
      const squad = campaign.squads.find((s) => s.id === squadId);
      if (!district || !province || !squad) return;
      const isRaid = campaign.conqueredDistrictIds.includes(districtId);
      const battle = createBattleState(
        district,
        province,
        squad,
        isRaid,
        campaign.fallenHeroes
      );
      resolvingRef.current = false;
      setPendingReport(null);
      setActiveBattle(battle);
      setActiveTab('battle');
    },
    [campaign.squads, campaign.conqueredDistrictIds, campaign.fallenHeroes]
  );

  const handleBattleResolved = useCallback(
    (finishedBattle: BattleState) => {
      if (resolvingRef.current || pendingReport) return;
      resolvingRef.current = true;
      const { nextCampaign, report } = resolveBattle(campaign, finishedBattle);
      setCampaign(nextCampaign);
      setSelectedDistrictId(
        pickPreferredDistrictId(finishedBattle.provinceId, nextCampaign.conqueredDistrictIds)
      );
      setPendingReport(report);
      saveActiveBattle(null);
    },
    [campaign, pendingReport]
  );

  const handleCloseReport = useCallback(() => {
    resolvingRef.current = false;
    setPendingReport(null);
    setActiveBattle(null);
    setActiveTab('map');
  }, []);

  const handleHireUnit = useCallback(
    (squadId: string, type: PieceType) => {
      setCampaign((prev) => {
        const next = hireUnit(prev, squadId, type);
        if (next !== prev) {
          soundEngine.playCoin();
          showToast(`Найнято: ${PIECE_DEFS[type].name}`);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleHireFromCamp = useCallback(
    (squadId: string, campId: string, type: PieceType) => {
      setCampaign((prev) => {
        const next = hireFromCamp(prev, squadId, campId, type);
        if (next !== prev) {
          soundEngine.playCoin();
          showToast(`Найнято з табору: ${PIECE_DEFS[type].name}`);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleHireFromTavern = useCallback(
    (squadId: string, tavernId: string) => {
      setCampaign((prev) => {
        const next = hireFromTavern(prev, squadId, tavernId);
        if (next !== prev) {
          soundEngine.playCoin();
          showToast('У таверні найнято Шукача пригод');
        }
        return next;
      });
    },
    [showToast]
  );

  const handleUpgradeUnit = useCallback(
    (squadId: string, unitId: string, target: PieceType) => {
      setCampaign((prev) => {
        const next = upgradeUnit(prev, squadId, unitId, target);
        if (next !== prev) {
          soundEngine.playPromote();
          showToast(`Підвищено до рангу «${PIECE_DEFS[target].name}»`);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleTransferUnit = useCallback(
    (fromId: string, toId: string, unitId: string) => {
      setCampaign((prev) => {
        const next = transferUnit(prev, fromId, toId, unitId);
        if (next !== prev) {
          const toName = next.squads.find((s) => s.id === toId)?.name ?? '';
          showToast(`Воїна переведено до загону «${toName}»`);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleRenameSquad = useCallback(
    (squadId: string, name: string) => {
      setCampaign((prev) => renameSquad(prev, squadId, name));
      showToast('Назву загону оновлено');
    },
    [showToast]
  );

  const handleFoundSquad = useCallback(
    (sourceSquadId: string, kingUnitId: string, name: string) => {
      setCampaign((prev) => {
        const { nextCampaign, newSquadId } = foundNewSquad(prev, sourceSquadId, kingUnitId, name);
        if (newSquadId) {
          soundEngine.playPromote();
          setSelectedSquadId(newSquadId);
          showToast(`Засновано загін «${name.trim() || 'Новий загін'}»`);
        }
        return nextCampaign;
      });
    },
    [showToast]
  );

  const handleResetCampaign = useCallback(() => {
    const fresh = createInitialCampaign();
    setCampaign(fresh);
    setActiveBattle(null);
    setPendingReport(null);
    saveActiveBattle(null);
    setSelectedKingdomId('aurelia');
    setSelectedProvinceId('au-1');
    setSelectedDistrictId('au-1-d1');
    setMapMode('kingdom');
    setSelectedSquadId(fresh.squads[0].id);
    setActiveTab('map');
    showToast('Кампанію розпочато заново');
  }, [showToast]);

  const handleOpenKingdomOnMap = useCallback(
    (kingdomId: KingdomId) => {
      const startProv = KINGDOM_MAP[kingdomId].startProvinceId;
      setSelectedKingdomId(kingdomId);
      setSelectedProvinceId(startProv);
      setSelectedDistrictId(pickPreferredDistrictId(startProv, campaign.conqueredDistrictIds));
      setMapMode('kingdom');
      setActiveTab('map');
    },
    [campaign.conqueredDistrictIds]
  );

  const isInBattleView = activeTab === 'battle' && activeBattle !== null;
  const conqueredCount = campaign.conqueredProvinceIds.length;
  const showVictoryModal =
    conqueredCount === PROVINCES.length &&
    !campaign.victoryAcknowledged &&
    !pendingReport &&
    !activeBattle;
  const showDefeatModal = campaign.campaignLost && !pendingReport && !activeBattle;

  const navItems: { id: ActiveTab; label: string; shortLabel: string; icon: React.ReactNode; show: boolean }[] = [
    { id: 'map', label: 'Карта світу', shortLabel: 'Карта', icon: <MapIcon className="h-[18px] w-[18px]" />, show: true },
    { id: 'battle', label: 'Поточний бій', shortLabel: 'Бій', icon: <Swords className="h-[18px] w-[18px]" />, show: activeBattle !== null },
    { id: 'squads', label: 'Загони', shortLabel: 'Загони', icon: <Users className="h-[18px] w-[18px]" />, show: true },
    { id: 'reference', label: 'Довідка фігур', shortLabel: 'Довідка', icon: <BookMarked className="h-[18px] w-[18px]" />, show: true },
    { id: 'chronicle', label: 'Хроніка', shortLabel: 'Хроніка', icon: <BookOpen className="h-[18px] w-[18px]" />, show: true },
  ];

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#110F0D] text-[#F0E6D2] md:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-[#2B241D] bg-[#14110E] transition-[width] duration-150 md:flex ${
          isInBattleView ? 'w-[70px]' : 'w-[224px]'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center gap-2.5 border-b border-[#26201A] px-4">
          <Crown className="h-5 w-5 shrink-0 text-[#C99D4B]" />
          {!isInBattleView && (
            <span className="font-display text-xl font-bold tracking-tight text-[#F3E9D4] whitespace-nowrap shrink-0">
              Хроніки Корони
            </span>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 p-3" aria-label="Основна навігація">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isInBattleView ? item.label : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isInBattleView ? 'justify-center px-0' : ''
                  } ${
                    active
                      ? 'bg-[#241E18] text-[#DFC082]'
                      : 'text-[#A69984] hover:bg-[#1C1814] hover:text-[#EAE0CC]'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!isInBattleView && <span>{item.label}</span>}
                </button>
              );
            })}
        </nav>

        {/* Bottom Treasury & Music Toggle */}
        <div className="space-y-3 border-t border-[#26201A] p-4">
          {!isInBattleView ? (
            <>
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between text-[#C2B59E]">
                  <span>Скарбниця</span>
                  <span className="inline-flex items-center gap-1 font-mono font-medium tabular-nums text-[#DFC082]">
                    <Coins className="h-3.5 w-3.5" />
                    {campaign.gold} з.
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#9E917B]">
                  <span>Області</span>
                  <span className="font-mono tabular-nums">
                    {conqueredCount} / {PROVINCES.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#9E917B]">
                  <span>Райони</span>
                  <span className="font-mono tabular-nums">
                    {campaign.conqueredDistrictIds.length} / {DISTRICTS.length}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMusicEnabled((v) => !v)}
                aria-pressed={musicEnabled}
                className="flex w-full items-center justify-center gap-2 rounded border border-[#322A22] bg-[#1B1713] px-3 py-2 text-xs font-medium text-[#D0C3AC] transition-colors hover:border-[#4B3F31] hover:text-[#F0E6D2] whitespace-nowrap"
              >
                {musicEnabled ? (
                  <Music className="h-3.5 w-3.5 text-[#DFC082]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#8E826F]" />
                )}
                {musicEnabled ? 'Музика увімкнена' : 'Музика вимкнена'}
              </button>
              <p className="truncate text-center text-[11px] text-[#8E826F]">
                {KINGDOM_MAP[activeMusicKingdomId].shortName} · {KINGDOM_MAP[activeMusicKingdomId].melodyName}
              </p>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setMusicEnabled((v) => !v)}
              aria-pressed={musicEnabled}
              title={musicEnabled ? 'Вимкнути музику' : 'Увімкнути музику'}
              aria-label={musicEnabled ? 'Вимкнути музику' : 'Увімкнути музику'}
              className="mx-auto flex h-10 w-10 items-center justify-center rounded border border-[#322A22] bg-[#1B1713] text-[#D0C3AC] hover:border-[#4B3F31]"
            >
              {musicEnabled ? (
                <Music className="h-4 w-4 text-[#DFC082]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#8E826F]" />
              )}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Top Bar */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-4 border-b border-[#2B241D] bg-[#14110E] px-4 md:hidden">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 shrink-0 text-[#C99D4B]" />
          <span className="font-display text-lg font-bold text-[#F3E9D4] whitespace-nowrap shrink-0">
            Хроніки Корони
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums text-[#DFC082] whitespace-nowrap">
            <Coins className="h-3.5 w-3.5" />
            {campaign.gold} з.
          </span>
          <button
            type="button"
            onClick={() => setMusicEnabled((v) => !v)}
            aria-pressed={musicEnabled}
            aria-label={musicEnabled ? 'Вимкнути музику' : 'Увімкнути музику'}
            className="flex h-8 w-8 items-center justify-center rounded border border-[#322A22] bg-[#1B1713]"
          >
            {musicEnabled ? (
              <Music className="h-4 w-4 text-[#DFC082]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#8E826F]" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="min-h-0 flex-1 overflow-hidden">
        {activeTab === 'map' && (
          <WorldMapView
            campaign={campaign}
            mapMode={mapMode}
            selectedKingdomId={selectedKingdomId}
            selectedProvinceId={selectedProvinceId}
            selectedDistrictId={selectedDistrictId}
            selectedSquadId={selectedSquadId}
            onSelectKingdom={handleSelectKingdom}
            onSelectProvince={handleSelectProvince}
            onSelectDistrict={setSelectedDistrictId}
            onBackToKingdomMap={() => setMapMode('kingdom')}
            onOpenProvinceMap={() => setMapMode('province')}
            onSelectSquad={setSelectedSquadId}
            onStartBattle={handleStartBattle}
          />
        )}

        {activeTab === 'battle' && activeBattle && (
          <BattleView
            battle={activeBattle}
            report={pendingReport}
            onUpdateBattle={setActiveBattle}
            onBattleResolved={handleBattleResolved}
            onCloseReport={handleCloseReport}
          />
        )}

        {activeTab === 'squads' && (
          <SquadsView
            campaign={campaign}
            selectedSquadId={selectedSquadId}
            onSelectSquad={setSelectedSquadId}
            onRenameSquad={handleRenameSquad}
            onHireUnit={handleHireUnit}
            onHireFromCamp={handleHireFromCamp}
            onHireFromTavern={handleHireFromTavern}
            onUpgradeUnit={handleUpgradeUnit}
            onTransferUnit={handleTransferUnit}
            onFoundSquad={handleFoundSquad}
          />
        )}

        {activeTab === 'reference' && <PieceReferenceView />}

        {activeTab === 'chronicle' && (
          <ChronicleView
            campaign={campaign}
            onOpenKingdomOnMap={handleOpenKingdomOnMap}
            onResetCampaign={handleResetCampaign}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (hidden during full-focus battle) */}
      {!isInBattleView && (
        <nav
          className="flex h-[52px] shrink-0 items-center justify-around border-t border-[#2B241D] bg-[#14110E] px-2 md:hidden"
          aria-label="Мобільна навігація"
        >
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[#DFC082]' : 'text-[#9E917B]'
                  }`}
                >
                  {item.icon}
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
        </nav>
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-18 left-1/2 z-40 -translate-x-1/2 rounded border border-[#493D2F] bg-[#1E1915]/95 px-4 py-2 text-xs font-medium text-[#F0E6D2] shadow-xl md:bottom-5"
        >
          {toast}
        </div>
      )}

      {/* Campaign Defeat Modal */}
      {showDefeatModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="defeat-title"
        >
          <div className="animate-modal-reveal w-full max-w-md rounded-md border border-[#5B2E2E] bg-[#191212] p-7 text-center shadow-2xl">
            <Crown className="mx-auto h-10 w-10 text-[#C85A5A]" />
            <h2 id="defeat-title" className="mt-3 font-display text-3xl font-bold text-[#F5E0E0]">
              Династія впала
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#D2BABA]">
              Останній живий Король поліг у битві. Підкорено областей: {conqueredCount} із{' '}
              {PROVINCES.length}. Перемог у кампанії: {campaign.stats.victories}.
            </p>
            <button
              type="button"
              onClick={handleResetCampaign}
              className="mt-6 w-full rounded bg-[#C99D4B] px-5 py-3 text-sm font-semibold text-[#14100B] transition-colors hover:bg-[#D8AF61] whitespace-nowrap"
            >
              Почати нову кампанію
            </button>
          </div>
        </div>
      )}

      {/* Campaign Grand Victory Modal */}
      {showVictoryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="grand-victory-title"
        >
          <div className="animate-modal-reveal w-full max-w-md rounded-md border border-[#6E5629] bg-[#1B1610] p-7 text-center shadow-2xl">
            <Trophy className="mx-auto h-10 w-10 text-[#DFC082]" />
            <h2
              id="grand-victory-title"
              className="mt-3 font-display text-3xl font-bold text-[#F5ECD9]"
            >
              Усі королівства підкорено
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#C9BCA4]">
              Усі {PROVINCES.length} областей {KINGDOMS.length} королівств схилилися перед вашою
              короною. Ви здобули {campaign.stats.victories} перемог.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setCampaign((prev) => ({ ...prev, victoryAcknowledged: true }))
                }
                className="w-full rounded bg-[#C99D4B] px-5 py-2.5 text-sm font-semibold text-[#14100B] hover:bg-[#D8AF61] whitespace-nowrap"
              >
                Продовжити вільні рейди
              </button>
              <button
                type="button"
                onClick={handleResetCampaign}
                className="w-full rounded border border-[#3E352B] px-5 py-2.5 text-sm font-medium text-[#D5C9B4] hover:bg-[#26201A] whitespace-nowrap"
              >
                Почати нову кампанію
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
