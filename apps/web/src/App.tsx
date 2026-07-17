import { useEffect, useState } from "react";
import { loadReplay, type ReplayData } from "./replay/loadReplay.ts";
import { buildPathReplay } from "./replay/buildPathReplay.ts";
import { loadMazeBrowser } from "./game/loadMazeBrowser.ts";
import { PhaserGame } from "./game/PhaserGame.tsx";
import type { ReplayTick } from "./game/ReplayScene.ts";
import { SidePanel } from "./ui/SidePanel.tsx";

// Default fixture: the compressed 3-agent demo that ships with the repo.
const DEFAULT_SIM = "July1_the_ville_isabella_maria_klaus-step-3-20";
const START_STEP = 0;
const FRAMES_PER_STEP = 4;

// The 3 base personas' starting tiles (environment/0.json of the base sim).
const BASE_STARTS = [
  { name: "Isabella Rodriguez", start: [72, 14] as [number, number] },
  { name: "Klaus Mueller", start: [126, 46] as [number, number] },
  { name: "Maria Lopez", start: [123, 57] as [number, number] },
];

/** `?mode=path` drives sprites via the ported sim-core path finder (M1). */
function isPathMode(): boolean {
  return new URLSearchParams(window.location.search).get("mode") === "path";
}

export function App() {
  const [replay, setReplay] = useState<ReplayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState<ReplayTick | null>(null);
  const pathMode = isPathMode();

  useEffect(() => {
    const load = pathMode
      ? loadMazeBrowser().then((maze) => buildPathReplay(maze, BASE_STARTS))
      : loadReplay(DEFAULT_SIM, START_STEP);
    load.then(setReplay).catch((e: unknown) =>
      setError(e instanceof Error ? e.message : String(e)),
    );
  }, [pathMode]);

  return (
    <div style={{ display: "flex", height: "100%" }}>
      <div style={{ flex: 1, position: "relative", minWidth: 0 }}>
        {replay ? (
          <PhaserGame
            replay={replay}
            startStep={START_STEP}
            framesPerStep={FRAMES_PER_STEP}
            onTick={setTick}
          />
        ) : (
          <Centered>
            {error ? `Failed to load replay: ${error}` : "Loading Smallville…"}
          </Centered>
        )}
        <div style={overlayStyle}>
          {tick ? `${tick.currTime} · step ${tick.step}` : replay?.simCode ?? DEFAULT_SIM}
        </div>
      </div>
      <SidePanel simCode={replay?.simCode ?? DEFAULT_SIM} tick={tick} />
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        height: "100%",
        display: "grid",
        placeItems: "center",
        color: "#8b90a0",
      }}
    >
      {children}
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: "absolute",
  top: 12,
  left: 12,
  padding: "6px 10px",
  borderRadius: 8,
  background: "rgba(13,15,20,0.72)",
  color: "#e7e9ee",
  fontVariantNumeric: "tabular-nums",
  fontSize: 13,
  pointerEvents: "none",
};
