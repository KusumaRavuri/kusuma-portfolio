import { useEffect, useRef, useState } from 'react';
import { WorldAudio } from '../world/audio';
import { EngineCallbacks, SceneEngine, WorldSyncState } from '../world/SceneEngine';

interface PortfolioCanvasProps {
  syncState: WorldSyncState;
  callbacks: EngineCallbacks;
  audio: WorldAudio;
  flyRequestKey: number;
}

export function PortfolioCanvas({ syncState, callbacks, audio, flyRequestKey }: PortfolioCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const callbacksRef = useRef<EngineCallbacks>(callbacks);
  const initialSyncRef = useRef<WorldSyncState>(syncState);
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);

  callbacksRef.current = callbacks;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let engine: SceneEngine | null = null;
    try {
      engine = new SceneEngine(
        el,
        initialSyncRef.current,
        {
          onSelectZone: (z) => callbacksRef.current.onSelectZone(z),
          onSelectEdu: (id) => callbacksRef.current.onSelectEdu(id),
          onSelectExp: (id) => callbacksRef.current.onSelectExp(id),
          onSelectProject: (id) => callbacksRef.current.onSelectProject(id),
          onSelectSkill: (id) => callbacksRef.current.onSelectSkill(id),
          onSelectAch: (id) => callbacksRef.current.onSelectAch(id),
          onSelectWorkshop: () => callbacksRef.current.onSelectWorkshop(),
          onSecretInteract: () => callbacksRef.current.onSecretInteract(),
          onFirstInteraction: () => callbacksRef.current.onFirstInteraction(),
          onHoverChange: (h) => callbacksRef.current.onHoverChange(h),
          onContextLost: (lost) => {
            setFallbackMessage(lost ? 'Graphics context paused. Restoring the world...' : null);
            callbacksRef.current.onContextLost(lost);
          },
        },
        audio,
      );
      engineRef.current = engine;
    } catch {
      setFallbackMessage(
        '3D graphics are unavailable in this browser. Use the navigation dock below or the Index menu to explore the portfolio.',
      );
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [audio]);

  useEffect(() => {
    engineRef.current?.syncState(syncState, false);
  }, [syncState]);

  useEffect(() => {
    if (flyRequestKey > 0) {
      engineRef.current?.flyToZone(syncState.activeZone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyRequestKey]);

  return (
    <div className="fixed inset-0 z-0 bg-[#050811]">
      <div ref={mountRef} className="w-full h-full" />
      {fallbackMessage && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center p-6">
          <div className="max-w-md rounded-xl border border-[#287BFF]/30 bg-[#0B1224] px-6 py-5 text-center text-sm text-[#F5F7FF]/85">
            {fallbackMessage}
          </div>
        </div>
      )}
    </div>
  );
}
