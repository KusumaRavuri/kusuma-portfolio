import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CertificateModal, CertificatePreview } from './components/CertificateModal';
import { PortfolioCanvas } from './components/PortfolioCanvas';
import { SpatialPanel } from './components/SpatialPanel';
import { WorldHUD } from './components/WorldHUD';
import {
  ACHIEVEMENT_STARS,
  CORE_ZONE_ORDER,
  CoreZoneId,
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  PROJECT_ITEMS,
  SKILL_NODES,
  ZoneId,
} from './data/portfolioData';
import { WorldAudio } from './world/audio';
import { HoverPayload, WorldSyncState } from './world/SceneEngine';

function isCoreZone(id: ZoneId): id is CoreZoneId {
  return (CORE_ZONE_ORDER as string[]).includes(id);
}

export default function App() {
  const audioRef = useRef<WorldAudio | null>(null);
  if (!audioRef.current) {
    audioRef.current = new WorldAudio();
  }

  const [activeZone, setActiveZone] = useState<ZoneId>('overview');
  const [discoveredZones, setDiscoveredZones] = useState<Set<CoreZoneId>>(() => new Set());
  const [selectedEduId, setSelectedEduId] = useState<string>(EDUCATION_ITEMS[0]?.id ?? '');
  const [selectedExpId, setSelectedExpId] = useState<string>(EXPERIENCE_ITEMS[0]?.id ?? '');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(PROJECT_ITEMS[0]?.id ?? '');
  const [selectedSkillId, setSelectedSkillId] = useState<string>(SKILL_NODES[0]?.id ?? '');
  const [selectedAchId, setSelectedAchId] = useState<string>(ACHIEVEMENT_STARS[0]?.id ?? '');
  const [discoveredAchIds, setDiscoveredAchIds] = useState<Set<string>>(() => new Set());
  const [secretClicks, setSecretClicks] = useState<number>(0);
  const [secretRevealed, setSecretRevealed] = useState<boolean>(false);

  const [hasInteracted, setHasInteracted] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [indexOpen, setIndexOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [hover, setHover] = useState<HoverPayload | null>(null);
  const [flyRequestKey, setFlyRequestKey] = useState(0);
  const [activeCert, setActiveCert] = useState<CertificatePreview | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  const markZoneDiscovered = useCallback((zoneId: ZoneId) => {
    if (!isCoreZone(zoneId)) return;
    setDiscoveredZones((prev) => {
      if (prev.has(zoneId)) return prev;
      const next = new Set(prev);
      next.add(zoneId);
      return next;
    });
  }, []);

  const selectZone = useCallback(
    (zoneId: ZoneId) => {
      setHasInteracted(true);
      setActiveZone(zoneId);
      markZoneDiscovered(zoneId);
      setFlyRequestKey((k) => k + 1);
      if (zoneId === 'achievements') {
        setDiscoveredAchIds((prev) => {
          if (prev.has(selectedAchId)) return prev;
          const next = new Set(prev);
          next.add(selectedAchId);
          return next;
        });
      }
    },
    [markZoneDiscovered, selectedAchId],
  );

  const handleResetView = useCallback(() => {
    setActiveZone('overview');
    setFlyRequestKey((k) => k + 1);
  }, []);

  const handleSelectEdu = useCallback(
    (id: string) => {
      setHasInteracted(true);
      setSelectedEduId(id);
      setActiveZone('education');
      markZoneDiscovered('education');
      setFlyRequestKey((k) => k + 1);
    },
    [markZoneDiscovered],
  );

  const handleSelectExp = useCallback(
    (id: string) => {
      setHasInteracted(true);
      setSelectedExpId(id);
      setActiveZone('experience');
      markZoneDiscovered('experience');
      setFlyRequestKey((k) => k + 1);
    },
    [markZoneDiscovered],
  );

  const handleSelectProject = useCallback(
    (id: string) => {
      setHasInteracted(true);
      setSelectedProjectId(id);
      setActiveZone('projects');
      markZoneDiscovered('projects');
      setFlyRequestKey((k) => k + 1);
    },
    [markZoneDiscovered],
  );

  const handleSelectSkill = useCallback(
    (id: string) => {
      setHasInteracted(true);
      setSelectedSkillId(id);
      setActiveZone('skills');
      markZoneDiscovered('skills');
      setFlyRequestKey((k) => k + 1);
    },
    [markZoneDiscovered],
  );

  const handleSelectAch = useCallback(
    (id: string) => {
      setHasInteracted(true);
      setSelectedAchId(id);
      setActiveZone('achievements');
      markZoneDiscovered('achievements');
      setDiscoveredAchIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      setFlyRequestKey((k) => k + 1);
    },
    [markZoneDiscovered],
  );

  const handleSelectWorkshop = useCallback(() => {
    setHasInteracted(true);
    setActiveZone('workshop');
    setFlyRequestKey((k) => k + 1);
  }, []);

  const handleSecretInteract = useCallback(() => {
    setHasInteracted(true);
    setActiveZone('secret');
    setFlyRequestKey((k) => k + 1);
    setSecretClicks((prev) => {
      const next = prev + 1;
      if (next >= 3 && !secretRevealed) {
        setSecretRevealed(true);
        audioRef.current?.playSecretChord();
      }
      return next;
    });
  }, [secretRevealed]);

  const handleToggleSound = useCallback(() => {
    const on = audioRef.current?.toggle() ?? false;
    setSoundEnabled(on);
  }, []);

  // Keyboard shortcuts: Escape returns/closes, H toggles bottom bar, I opens Index
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        if (activeCert) {
          setActiveCert(null);
        } else if (indexOpen) {
          setIndexOpen(false);
        } else if (activeZone !== 'overview') {
          handleResetView();
        }
      } else if (e.key === 'h' || e.key === 'H') {
        setDockOpen((o) => !o);
      } else if (e.key === 'i' || e.key === 'I') {
        setIndexOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCert, activeZone, handleResetView, indexOpen]);

  const syncState = useMemo<WorldSyncState>(
    () => ({
      activeZone,
      discoveredZones,
      selectedEduId,
      selectedExpId,
      selectedProjectId,
      selectedSkillId,
      selectedAchId,
      discoveredAchIds,
      secretClicks,
      secretRevealed,
    }),
    [
      activeZone,
      discoveredZones,
      selectedEduId,
      selectedExpId,
      selectedProjectId,
      selectedSkillId,
      selectedAchId,
      discoveredAchIds,
      secretClicks,
      secretRevealed,
    ],
  );

  const callbacks = useMemo(
    () => ({
      onSelectZone: selectZone,
      onSelectEdu: handleSelectEdu,
      onSelectExp: handleSelectExp,
      onSelectProject: handleSelectProject,
      onSelectSkill: handleSelectSkill,
      onSelectAch: handleSelectAch,
      onSelectWorkshop: handleSelectWorkshop,
      onSecretInteract: handleSecretInteract,
      onFirstInteraction: () => setHasInteracted(true),
      onHoverChange: (h: HoverPayload | null) => setHover(h),
      onContextLost: () => undefined,
    }),
    [
      selectZone,
      handleSelectEdu,
      handleSelectExp,
      handleSelectProject,
      handleSelectSkill,
      handleSelectAch,
      handleSelectWorkshop,
      handleSecretInteract,
    ],
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#050811] text-[#F5F7FF]">
      <PortfolioCanvas
        syncState={syncState}
        callbacks={callbacks}
        audio={audioRef.current}
        flyRequestKey={flyRequestKey}
      />

      <WorldHUD
        activeZone={activeZone}
        discoveredZones={discoveredZones}
        hasInteracted={hasInteracted}
        dockOpen={dockOpen}
        indexOpen={indexOpen}
        soundEnabled={soundEnabled}
        hover={hover}
        onSelectZone={selectZone}
        onResetView={handleResetView}
        onToggleDock={() => setDockOpen((o) => !o)}
        onToggleIndex={() => setIndexOpen((o) => !o)}
        onToggleSound={handleToggleSound}
      />

      <SpatialPanel
        activeZone={activeZone}
        selectedEduId={selectedEduId}
        selectedExpId={selectedExpId}
        selectedProjectId={selectedProjectId}
        selectedSkillId={selectedSkillId}
        selectedAchId={selectedAchId}
        discoveredAchIds={discoveredAchIds}
        secretRevealed={secretRevealed}
        onClose={handleResetView}
        onSelectEdu={handleSelectEdu}
        onSelectExp={handleSelectExp}
        onSelectProject={handleSelectProject}
        onSelectSkill={handleSelectSkill}
        onSelectAch={handleSelectAch}
        onViewCertificate={setActiveCert}
      />

      <CertificateModal cert={activeCert} onClose={() => setActiveCert(null)} />
    </main>
  );
}
