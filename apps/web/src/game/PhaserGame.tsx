import { useEffect, useRef } from "react";
import Phaser from "phaser";
import type { ReplayData } from "../replay/loadReplay.ts";
import { ReplayScene, type ReplaySceneData, type ReplayTick } from "./ReplayScene.ts";

interface Props {
  replay: ReplayData;
  startStep: number;
  framesPerStep: number;
  onTick: (tick: ReplayTick) => void;
}

export function PhaserGame({ replay, startStep, framesPerStep, onTick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const sceneData: ReplaySceneData = { replay, startStep, framesPerStep, onTick };
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: "#0d0f14",
      pixelArt: true,
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: "100%",
        height: "100%",
      },
      scene: ReplayScene,
    });
    game.scene.start(ReplayScene.KEY, sceneData);
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
    // Re-create the game only when the underlying replay changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay, startStep, framesPerStep]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}
