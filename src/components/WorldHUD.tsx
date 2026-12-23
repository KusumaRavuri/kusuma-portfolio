import {
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  Github,
  Linkedin,
  Mail,
  Menu,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CORE_ZONE_ORDER, CoreZoneId, PROFILE, ZONES, ZoneId } from '../data/portfolioData';
import { HoverPayload } from '../world/SceneEngine';

interface WorldHUDProps {
  activeZone: ZoneId;
  discoveredZones: Set<CoreZoneId>;
  hasInteracted: boolean;
  dockOpen: boolean;
  indexOpen: boolean;
  soundEnabled: boolean;
  hover: HoverPayload | null;
  onSelectZone: (zone: ZoneId) => void;
  onResetView: () => void;
  onToggleDock: () => void;
  onToggleIndex: () => void;
  onToggleSound: () => void;
}

const DOCK_ITEMS: { id: ZoneId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'about', label: 'About' },
  { id: 'education', label: 'Education' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'workshop', label: 'Workshop' },
  { id: 'achievements', label: 'Sky' },
];

export function WorldHUD({
  activeZone,
  discoveredZones,
  hasInteracted,
  dockOpen,
  indexOpen,
  soundEnabled,
  hover,
  onSelectZone,
  onResetView,
  onToggleDock,
  onToggleIndex,
  onToggleSound,
}: WorldHUDProps) {
  const showPanel = activeZone !== 'overview';
  const showArrival = !hasInteracted && activeZone === 'overview' && !indexOpen;

  return (
    <>
      {/* Minimal single-row top bar */}
      <header className="pointer-events-none fixed left-0 right-0 top-0 z-30 flex items-center justify-between gap-4 px-5 py-4 md:px-7">
        <button
          type="button"
          onClick={onResetView}
          className="pointer-events-auto whitespace-nowrap shrink-0 font-display text-sm font-semibold tracking-wide text-[#F5F7FF] transition-opacity hover:opacity-80 md:text-base"
        >
          Kusuma's Portfolio
        </button>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            title={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#070d1d]/85 text-[#F5F7FF]/80 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {showPanel && (
            <button
              type="button"
              onClick={onResetView}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#070d1d]/85 px-3 text-xs font-medium text-[#F5F7FF]/85 whitespace-nowrap transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Overview</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleIndex}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[#287BFF]/40 bg-[#070d1d]/85 px-3.5 text-xs font-medium text-[#F5F7FF] whitespace-nowrap transition-colors hover:border-[#65C7FF]"
          >
            <Menu className="h-3.5 w-3.5" />
            <span>Index</span>
          </button>
        </div>
      </header>

      {/* Subtle hover label projected from 3D anchor */}
      {hover && !indexOpen && (
        <div
          className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-full rounded-md border border-[#65C7FF]/35 bg-[#070d1d]/90 px-2.5 py-1 text-xs font-medium text-[#F5F7FF] whitespace-nowrap"
          style={{ left: hover.x, top: Math.max(64, hover.y - 12) }}
        >
          {hover.label}
        </div>
      )}

      {/* Subtle poetic arrival introduction (no modal wall) */}
      {showArrival && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-10 flex flex-col items-center px-6 text-center md:bottom-28">
          <p
            className="animate-fade-up font-display text-xl font-medium tracking-tight text-[#F5F7FF] md:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            {PROFILE.greeting}
          </p>
          <p className="animate-fade-up mt-2 text-sm text-[#65C7FF]/90 md:text-base">
            {PROFILE.invitation}
          </p>
        </div>
      )}

      {/* Collapsible bottom navigation dock */}
      <div className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleDock}
          aria-expanded={dockOpen}
          className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#070d1d]/88 px-3 py-1 text-[11px] font-medium text-[#F5F7FF]/70 whitespace-nowrap transition-colors hover:border-[#65C7FF]/40 hover:text-[#F5F7FF]"
        >
          {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
          <span>{dockOpen ? 'Hide navigation' : 'Explore'}</span>
        </button>

        {dockOpen && (
          <nav
            aria-label="Island zones"
            className="flex max-w-[94vw] items-center gap-1 overflow-x-auto rounded-xl border border-[#287BFF]/28 bg-[#070d1d]/92 p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.55)]"
          >
            {DOCK_ITEMS.map((item) => {
              const isActive = activeZone === item.id;
              const isCore =
                item.id !== 'overview' && item.id !== 'secret' && item.id !== 'workshop';
              const visited = isCore && discoveredZones.has(item.id as CoreZoneId);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectZone(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#287BFF] text-[#F5F7FF]'
                      : visited
                        ? 'text-[#65C7FF] hover:bg-white/8'
                        : 'text-[#F5F7FF]/75 hover:bg-white/8 hover:text-[#F5F7FF]'
                  }`}
                >
                  {item.id === 'overview' && <Compass className="h-3.5 w-3.5" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Discreet recruiter-friendly Quick Index overlay */}
      {indexOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio directory"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#050811]/82 p-4"
          onClick={onToggleIndex}
        >
          <div
            className="animate-fade-up w-full max-w-2xl rounded-xl border border-[#287BFF]/35 bg-[#070d1d] p-6 text-[#F5F7FF] shadow-[0_24px_80px_rgba(0,0,0,0.75)] md:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  {PROFILE.name}
                </h2>
                <p className="mt-1 text-sm text-[#F5F7FF]/65">
                  {PROFILE.role} · {PROFILE.location}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleIndex}
                aria-label="Close directory"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 text-[#F5F7FF]/75 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CORE_ZONE_ORDER.filter((zId) => zId !== 'achievements').map((zId) => {
                const z = ZONES[zId];
                const visited = discoveredZones.has(zId);
                return (
                  <button
                    key={zId}
                    type="button"
                    onClick={() => {
                      onSelectZone(zId);
                      onToggleIndex();
                    }}
                    className="flex flex-col items-start rounded-lg border border-white/10 bg-[#0B1224]/70 px-4 py-3 text-left transition-colors hover:border-[#65C7FF]/50"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5F7FF]">{z.label}</span>
                      <span className="text-[11px] text-[#65C7FF]/85">
                        {visited ? 'Visited' : 'Explore'}
                      </span>
                    </div>
                    <span className="mt-1 text-xs text-[#F5F7FF]/60">{z.landmark}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  onSelectZone('workshop');
                  onToggleIndex();
                }}
                className="flex flex-col items-start rounded-lg border border-[#287BFF]/30 bg-[#0B1224]/70 px-4 py-3 text-left transition-colors hover:border-[#65C7FF]/60"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F5F7FF]">
                    {ZONES.workshop.label}
                  </span>
                  <span className="text-[11px] text-[#65C7FF]/85">October 2026</span>
                </div>
                <span className="mt-1 text-xs text-[#F5F7FF]/60">{ZONES.workshop.landmark}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectZone('achievements');
                  onToggleIndex();
                }}
                className="flex flex-col items-start rounded-lg border border-white/10 bg-[#0B1224]/70 px-4 py-3 text-left transition-colors hover:border-[#65C7FF]/50 sm:col-span-2"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F5F7FF]">
                    {ZONES.achievements.label}
                  </span>
                  <span className="text-[11px] text-[#65C7FF]/85">
                    {discoveredZones.has('achievements') ? 'Visited' : 'Explore'}
                  </span>
                </div>
                <span className="mt-1 text-xs text-[#F5F7FF]/60">{ZONES.achievements.landmark}</span>
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-[#F5F7FF]/70">
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={PROFILE.links.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 transition-colors hover:text-[#65C7FF]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>GitHub</span>
                </a>
                <a
                  href={PROFILE.links.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 transition-colors hover:text-[#65C7FF]"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  <span>LinkedIn</span>
                </a>
                <a
                  href={PROFILE.links.resume}
                  className="flex items-center gap-1.5 transition-colors hover:text-[#65C7FF]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Resume</span>
                </a>
                <a
                  href={PROFILE.links.email}
                  className="flex items-center gap-1.5 transition-colors hover:text-[#65C7FF]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{PROFILE.links.emailLabel}</span>
                </a>
              </div>
              <p className="text-[11px] text-[#F5F7FF]/50">
                Drag to orbit · Scroll to zoom · WASD to drift · H toggles bar
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
