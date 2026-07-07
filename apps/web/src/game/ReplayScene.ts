import Phaser from "phaser";
import type { ReplayData } from "../replay/loadReplay.ts";
import {
  CHARACTER_ATLAS_JSON,
  FOREGROUND_LAYERS,
  MAP_LAYERS,
  SPEECH_BUBBLE,
  TILE_WIDTH,
  TILEMAP_JSON,
  TILESET_IMAGES,
  TILESET_NAME_TO_KEY,
  characterSheet,
} from "./assets.ts";

/** Live per-persona status surfaced to the React side panel each step. */
export interface PersonaStatus {
  name: string;
  pronunciatio: string;
  action: string;
  address: string;
  chat: Array<[string, string]> | null;
  tile: [number, number];
}

export interface ReplayTick {
  step: number;
  currTime: string;
  personas: PersonaStatus[];
}

export interface ReplaySceneData {
  replay: ReplayData;
  startStep: number;
  /** Frames spent interpolating between two tiles (higher = smoother/slower). */
  framesPerStep: number;
  onTick: (tick: ReplayTick) => void;
}

type Dir = "l" | "r" | "u" | "d" | "";

export class ReplayScene extends Phaser.Scene {
  static readonly KEY = "ReplayScene";

  private replay!: ReplayData;
  private step = 0;
  private framesPerStep = 4;
  private executeCount = 0;
  private onTick!: (tick: ReplayTick) => void;

  private personas: Record<string, Phaser.GameObjects.Sprite> = {};
  private bubbles: Record<string, Phaser.GameObjects.Image> = {};
  private labels: Record<string, Phaser.GameObjects.Text> = {};
  private target: Record<string, [number, number]> = {};
  private lastDir: Record<string, Dir> = {};
  /**
   * Last known status per persona. The compressed movement format only lists a
   * persona on the steps where its state *changes* (delta encoding), so we
   * carry the previous value forward for everyone else.
   */
  private lastStatus: Record<string, PersonaStatus> = {};
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor() {
    super(ReplayScene.KEY);
  }

  init(data: ReplaySceneData) {
    this.replay = data.replay;
    this.step = data.startStep;
    this.framesPerStep = Math.max(1, data.framesPerStep);
    this.executeCount = this.framesPerStep;
    this.onTick = data.onTick;
  }

  preload() {
    for (const [key, path] of Object.entries(TILESET_IMAGES)) {
      this.load.image(key, path);
    }
    this.load.tilemapTiledJSON("map", TILEMAP_JSON);
    this.load.image("speech_bubble", SPEECH_BUBBLE);
    for (const name of this.replay.personaNames) {
      this.load.atlas(name, characterSheet(name), CHARACTER_ATLAS_JSON);
    }
  }

  create() {
    const map = this.make.tilemap({ key: "map" });
    const tilesets = TILESET_NAME_TO_KEY.map(([tiledName, imageKey]) =>
      map.addTilesetImage(tiledName, imageKey),
    ).filter((t): t is Phaser.Tilemaps.Tileset => t !== null);

    for (const layerName of MAP_LAYERS) {
      const layer = map.createLayer(layerName, tilesets, 0, 0);
      if (layer && FOREGROUND_LAYERS.has(layerName)) layer.setDepth(2);
    }

    // Personas + speech balloons + walk animations, one atlas per persona.
    for (const name of this.replay.personaNames) {
      const pos = this.replay.initPos[name] ?? [0, 0];
      const px = pos[0] * TILE_WIDTH + TILE_WIDTH / 2;
      const py = pos[1] * TILE_WIDTH + TILE_WIDTH;

      const sprite = this.add.sprite(px, py, name, "down").setDepth(1);
      sprite.displayWidth = 40;
      sprite.scaleY = sprite.scaleX;
      this.personas[name] = sprite;
      this.target[name] = [px, py];
      this.lastDir[name] = "d";

      const bubble = this.add
        .image(px + 80, py - 39, "speech_bubble")
        .setDepth(3);
      bubble.displayWidth = 130;
      bubble.displayHeight = 58;
      bubble.setVisible(false);
      this.bubbles[name] = bubble;

      this.labels[name] = this.add
        .text(px + 18, py - 67, "", {
          font: "20px monospace",
          color: "#000000",
          padding: { x: 6, y: 6 },
          backgroundColor: "#ffffff",
        })
        .setDepth(3);

      for (const [suffix, key] of [
        ["left-walk.", "left-walk"],
        ["right-walk.", "right-walk"],
        ["down-walk.", "down-walk"],
        ["up-walk.", "up-walk"],
      ] as const) {
        this.anims.create({
          key: `${name}-${key}`,
          frames: this.anims.generateFrameNames(name, {
            prefix: suffix,
            start: 0,
            end: 3,
            zeroPad: 3,
          }),
          frameRate: 4,
          repeat: -1,
        });
      }
    }

    // Camera: bounded to the map, keyboard-pannable, centered on the first
    // persona, zoomed out so most of Smallville is visible at once.
    const camera = this.cameras.main;
    camera.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    camera.setZoom(0.4);
    const first = this.replay.personaNames[0];
    if (first) {
      const s = this.personas[first];
      if (s) camera.centerOn(s.x, s.y);
    }
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.input.on(
      "wheel",
      (_p: unknown, _o: unknown, _dx: number, dy: number) => {
        const z = Phaser.Math.Clamp(camera.zoom - Math.sign(dy) * 0.05, 0.2, 1.2);
        camera.setZoom(z);
      },
    );
  }

  private frameHasStep(step: number): boolean {
    return this.replay.allMovement[String(step)] !== undefined;
  }

  update() {
    // Camera panning.
    const camSpeed = 12 / this.cameras.main.zoom;
    if (this.cursors.left.isDown) this.cameras.main.scrollX -= camSpeed;
    if (this.cursors.right.isDown) this.cameras.main.scrollX += camSpeed;
    if (this.cursors.up.isDown) this.cameras.main.scrollY -= camSpeed;
    if (this.cursors.down.isDown) this.cameras.main.scrollY += camSpeed;

    if (!this.frameHasStep(this.step)) return; // replay finished
    const frame = this.replay.allMovement[String(this.step)]!;

    // At the start of a step, latch targets for any persona that changed this
    // step and publish the full (carried-forward) status set to React.
    if (this.executeCount === this.framesPerStep) {
      for (const name of this.replay.personaNames) {
        const mv = frame[name];
        if (!mv) continue; // unchanged this step — keep previous target/status
        this.target[name] = [
          mv.movement[0] * TILE_WIDTH + TILE_WIDTH / 2,
          mv.movement[1] * TILE_WIDTH + TILE_WIDTH,
        ];
        const [action, address = ""] = mv.description.split("@");
        this.labels[name]?.setText(`${initials(name)}: ${mv.pronunciatio}`);
        this.bubbles[name]?.setVisible(Boolean(mv.chat));
        this.lastStatus[name] = {
          name,
          pronunciatio: mv.pronunciatio,
          action: (action ?? "").trim(),
          address: address.trim(),
          chat: mv.chat,
          tile: mv.movement,
        };
      }
      const statuses = this.replay.personaNames
        .map((n) => this.lastStatus[n])
        .filter((s): s is PersonaStatus => s !== undefined);
      this.onTick({ step: this.step, currTime: this.currTime(), personas: statuses });
    }

    // Interpolate personas one movement-unit per frame toward their target.
    const speed = TILE_WIDTH / this.framesPerStep;
    for (const name of this.replay.personaNames) {
      const sprite = this.personas[name];
      const target = this.target[name];
      if (!sprite || !target) continue;

      let dir: Dir = "";
      if (sprite.x < target[0]) (sprite.x += speed), (dir = "r");
      else if (sprite.x > target[0]) (sprite.x -= speed), (dir = "l");
      else if (sprite.y < target[1]) (sprite.y += speed), (dir = "d");
      else if (sprite.y > target[1]) (sprite.y -= speed), (dir = "u");

      this.syncOverlay(name, sprite);
      if (dir) {
        this.lastDir[name] = dir;
        sprite.anims.play(`${name}-${DIR_ANIM[dir]}`, true);
      } else {
        sprite.anims.stop();
        sprite.setTexture(name, IDLE_FRAME[this.lastDir[name] || "d"]);
      }
    }

    this.executeCount -= 1;
    if (this.executeCount <= 0) {
      for (const name of this.replay.personaNames) {
        const sprite = this.personas[name];
        const target = this.target[name];
        if (sprite && target) (sprite.x = target[0]), (sprite.y = target[1]);
      }
      this.executeCount = this.framesPerStep;
      this.step += 1;
    }
  }

  private syncOverlay(name: string, sprite: Phaser.GameObjects.Sprite) {
    const label = this.labels[name];
    const bubble = this.bubbles[name];
    if (label) (label.x = sprite.x + 18), (label.y = sprite.y - 67);
    if (bubble) (bubble.x = sprite.x + 80), (bubble.y = sprite.y - 39);
  }

  private currTime(): string {
    const start = new Date(`${this.replay.meta.start_date} 00:00:00`);
    if (Number.isNaN(start.getTime())) return `step ${this.step}`;
    const t = new Date(
      start.getTime() + this.step * this.replay.meta.sec_per_step * 1000,
    );
    return t.toLocaleString("en-US");
  }
}

const DIR_ANIM: Record<Exclude<Dir, "">, string> = {
  l: "left-walk",
  r: "right-walk",
  u: "up-walk",
  d: "down-walk",
};

const IDLE_FRAME: Record<Exclude<Dir, "">, string> = {
  l: "left",
  r: "right",
  u: "up",
  d: "down",
};

/** "Isabella Rodriguez" -> "IR". */
function initials(name: string): string {
  const rgx = /(\p{L})\p{L}+/gu;
  const matches = [...name.matchAll(rgx)];
  const first = matches.shift()?.[1] ?? "";
  const last = matches.pop()?.[1] ?? "";
  return (first + last).toUpperCase();
}
