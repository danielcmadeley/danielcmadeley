import Phaser from "phaser";
import landmarks from "./landmarks.json";
import { lightingAt, villageNow } from "./daylight";
import { collect, collected, souvenirs, type SouvenirId } from "./souvenirs";
import {
  alongRoute,
  canStand,
  doorAt,
  exitAt,
  findPath,
  placeAt,
  readVillage,
  type Actor,
  type Place,
  type Vehicle,
  type TiledMap,
  type Village,
  type Villager,
} from "./tiled";

/** The world (every place, on one map of Britain) and the building interiors, in public/village/. */
const areas = ["world", "workshop", "library", "post-office"];
const mapUrl = (area: string) =>
  `${area === "world" ? "/village/world.tmj" : `/village/interiors/${area}.tmj`}?v=real-geography-1`;

/** Field Book colours and type, shared with src/styles/field-parts.css. */
const FB = {
  ink: "#12291f",
  paper: "#f5efde",
  card: "#fff8e8",
  orange: "#ff572c",
  mono: '"IBM Plex Mono", ui-monospace, monospace',
  sans: '"IBM Plex Sans", system-ui, sans-serif',
} as const;
/** In-world labels: ink on card, in the site's mono. Sized for 2×; sizeText keeps that on screen. */
const tagStyle: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: FB.mono, fontSize: "8px", fontStyle: "500", color: FB.ink, backgroundColor: FB.card,
};
/** Cache key for the art: bump when the sheets change (they are cached for a week). */
const ART = "?v=field-book-4";

/** A tile-per-pixel picture of the world for the minimap, plus where each place is. */
export interface Minimap {
  width: number;
  height: number;
  tile: number;
  pixels: Uint8ClampedArray;
  regions: { id: string; name: string; rect: [number, number, number, number] }[];
}
const CITY = 1489;
// Sampled from the graded tile sheets (scripts/art/field-book-grade.mjs); re-sample after a regrade.
const minimapColour = (ground: number, detail: number, above: number, blocked: boolean): number => {
  const g = ground & 0x1fffffff, d = detail & 0x1fffffff, a = above & 0x1fffffff;
  const ld = d - CITY, lg = g - CITY;
  if (d >= CITY && ld >= 1280 && ld < 1504) return 0xc75a3c; // roofs and front walls
  if ((d >= CITY && ld >= 1680) || (a >= CITY && a - CITY >= 1680)) return 0xc75a3c; // town buildings
  if (blocked && d >= CITY && (ld < 768 || (ld >= 896 && ld < 1088))) return 0xd9532d; // older city roofs
  if (a && a < CITY && blocked === false && a >= 129 && a <= 164) return 0x578850; // treetops
  if (blocked && d && d < CITY) return d >= 161 && d <= 164 ? 0x578850 : 0xddd0b0; // trunks / stone cottages
  if (ld === 1123 || (ld >= 1536 && ld < 1552)) return 0x346133; // hedgerows
  if (ld >= 1552 && ld < 1568) return 0xb5ab92; // dry-stone walls
  if (g >= 65 && g < 112) return 0x76acc2; // water
  if (lg === 1525 || lg === 1526 || ld === 1525 || ld === 1526) return 0x5d5650; // railway
  if ([768, 769, 772, 775, 1132].includes(lg) || (lg >= 1520 && lg < 1536) || (lg >= 1576 && lg < 1584) || (ld >= 1632 && ld < 1680)) return 0x798780; // roads, runways, lanes
  if (lg >= 1504 && lg < 1520) return 0xe4dac2; // pavements
  if (lg >= 1568 && lg < 1576) return [0xe2c45c, 0xd7c27a, 0x9a6d48, 0xe8d84a, 0x8fb05a, 0xa98bc9][lg - 1568]; // crops
  if (d === CITY + 803 || (g >= 17 && g < 64) || g === 737 || g === 738 || [770, 1120, 1121].includes(lg)) return 0xe4dac2;
  if (g === CITY + 1131) return 0xc9e06a; // lawns
  return blocked ? 0x4f8a50 : 0xd0e875;
};

const speed = 80;
const facings = { down: 0, up: 4, side: 8 } as const; // first frame of each cycle in engineer.png
type Facing = keyof typeof facings;
// Draw order: map layers, then everything on the ground sorted by feet y, then the
// "Above" layer (treetops, the tower's upper floors), then anything flying.
// Lighting sits over the world: a colour grade multiplied over everything, then glows added on top.
const depth = { ground: -3, detail: -2, shadow: -1, above: 5000, air: 6000, grade: 7000, glow: 7100, ui: 9000 };
const robotAnims = { rover: [0, 3, 8], welder: [4, 5, 5], drone: [6, 7, 20], cargo: [8, 9, 20] } as const;
/** First frame of each character in villagers.png (see scripts/art/villagers.lua). */
const villagerFrames: Record<string, number> = {
  gardener: 0, librarian: 12, postie: 24, kid: 36, architect: 48, mechanic: 60, vendor: 72, cat: 84, duck: 88,
};
/** First frame of each vehicle's side, front and back views in vehicles.png (see scripts/art/vehicles.lua). */
const vehicleFrames = { car: 0, blueCar: 3, taxi: 6, van: 9, bus: 12, lorry: 15, coach: 18, train: 21, carriage: 24, tram: 27,
  plane: 30, planeShadow: 31, helicopter: 32, helicopterShadow: 34, boat: 35, punt: 38 } as const;
/** Vehicles keep left, as in Britain: this far from the centre line of their route. */
const laneOffset = 4;
interface Traffic {
  vehicle: Vehicle;
  pieces: { sprite: Phaser.GameObjects.Sprite; frame: number; gap: number }[];
  shadow?: Phaser.GameObjects.Sprite;
  travelled: number;
  total: number;
  road: boolean;
}
const keyMap: Record<string, "up" | "down" | "left" | "right" | undefined> = {
  ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
};

/** Keys typed into links, buttons or fields belong to that control, not the game. */
const isControl = (target: EventTarget | null) =>
  target instanceof Element &&
  !!target.closest("a, button, input, textarea, select, [contenteditable]");

/** Where the visitor was, so coming back from a page puts them in the same spot. */
interface Position { area: string; x: number; y: number; facing: Facing }
const memoryKey = "village-position";
const remember = (position: Position) => {
  try {
    sessionStorage.setItem(memoryKey, JSON.stringify(position));
  } catch {
    // Storage can be unavailable (private mode); the village just starts fresh.
  }
};
const forget = () => {
  try {
    sessionStorage.removeItem(memoryKey);
  } catch {
    // Nothing to forget.
  }
};
const recall = (): Position | undefined => {
  try {
    const position = JSON.parse(sessionStorage.getItem(memoryKey) ?? "null");
    return position && areas.includes(position.area) ? position : undefined;
  } catch {
    return undefined;
  }
};

interface Npc {
  villager: Villager;
  sprite: Phaser.GameObjects.Sprite;
  travelled: number;
  pause: number;
  next: number;
  bubble?: Phaser.GameObjects.Text;
  bubbleUntil: number;
}

export function createVillage(
  host: HTMLElement,
  onPrompt: (message: string) => void = () => {},
  onArea: (area: string) => void = () => {},
  onMap: (map: Minimap | null) => void = () => {},
  onView: (x: number, y: number, view: [number, number, number, number]) => void = () => {},
  onCollect: (id: SouvenirId) => void = () => {},
): Promise<{ destroy: () => void; visit: (id: string) => void }> {
  return new Promise((resolve, reject) => {
    let game: Phaser.Game | undefined;
    let observer: ResizeObserver | undefined;
    let finished = false;
    const held = new Set<string>();
    let enterPressed = false;
    const coarse = () => matchMedia("(pointer: coarse)").matches;
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.documentElement.hasAttribute("data-search-open") || isControl(event.target) || event.metaKey || event.ctrlKey || event.altKey)
        return;
      if (keyMap[event.code]) {
        held.add(keyMap[event.code]!);
        event.preventDefault();
      } else if (event.key === "Enter" && !event.repeat) {
        enterPressed = true;
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (keyMap[event.code]) held.delete(keyMap[event.code]!);
    };
    const release = () => held.clear();
    const pause = () => {
      if (!game) return;
      release();
      if (document.hidden) game.loop.sleep();
      else game.loop.wake();
    };
    const destroy = () => {
      clearTimeout(timeout);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", release);
      window.removeEventListener("search:open", release);
      // Phaser finishes destruction on its next frame; wake a paused loop first.
      if (game) {
        game.loop.wake();
        game.destroy(true);
        game = undefined;
      }
    };
    const fail = (reason: unknown) => {
      if (finished) return;
      finished = true;
      destroy();
      reject(reason);
    };
    const timeout = window.setTimeout(
      () => fail(new Error("Village startup timed out")),
      12000,
    );
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    class VillageScene extends Phaser.Scene {
      // The scene instance is reused when moving between areas, so init() resets state.
      private area = "world";
      private region = "";
      private nextRegionCheck = 0;
      private arrival?: { at: [number, number]; facing: Facing };
      private village!: Village;
      private player!: Phaser.GameObjects.Sprite;
      private prompt!: Phaser.GameObjects.Text;
      private landmarkNote?: Phaser.GameObjects.Text;
      private nearPlace: Place | undefined;
      private nearNpc: Npc | undefined;
      private facing: Facing = "down";
      /** Tap/click route for pointer and touch visitors: the legs still to walk. */
      private route: [number, number][] = [];
      private stuckFor = 0;
      private trail?: Phaser.GameObjects.Graphics;
      private keepsakes: { id: SouvenirId; sprite: Phaser.GameObjects.Image; x: number; y: number }[] = [];
      private marker?: Phaser.GameObjects.Graphics;
      private workers: ((elapsed: number) => void)[] = [];
      private npcs: Npc[] = [];
      private traffic: Traffic[] = [];
      private critters: ((elapsed: number, delta: number) => void)[] = [];
      private elapsed = 0;
      private grade!: Phaser.GameObjects.Rectangle;
      private glows: Phaser.GameObjects.Image[] = [];
      private daytime: Phaser.GameObjects.Image[] = [];
      private nighttime: Phaser.GameObjects.Image[] = [];
      private nextLighting = 0;
      private leaving = false;

      init(data: { area?: string; at?: [number, number]; facing?: Facing }) {
        const remembered = !finished ? recall() : undefined;
        this.area = data.area ?? remembered?.area ?? "world";
        this.region = "";
        this.nextRegionCheck = 0;
        const at = data.at ?? (remembered ? ([remembered.x, remembered.y] as [number, number]) : undefined);
        this.arrival = at ? { at, facing: data.facing ?? remembered?.facing ?? "down" } : undefined;
        this.facing = this.arrival?.facing ?? (this.area === "world" ? "down" : "up");
        this.nearPlace = this.nearNpc = undefined;
        this.route = [];
        this.stuckFor = 0;
        this.trail = this.marker = undefined;
        this.keepsakes = [];
        this.landmarkNote = undefined;
        this.workers = [];
        this.npcs = [];
        this.traffic = [];
        this.critters = [];
        this.glows = [];
        this.daytime = [];
        this.nighttime = [];
        this.elapsed = this.nextLighting = 0;
        this.leaving = false;
      }

      preload() {
        this.load.once("loaderror", () =>
          fail(new Error("Village assets failed to load")),
        );
        for (const area of new Set(["world", this.area]))
          if (!this.cache.tilemap.exists(`map-${area}`)) this.load.tilemapTiledJSON(`map-${area}`, mapUrl(area));
        if (!this.textures.exists("village-tiles")) this.load.image("village-tiles", `/village/tiles.png${ART}`);
        if (!this.textures.exists("city-tiles")) this.load.image("city-tiles", `/village/city-tiles.png${ART}`);
        for (const place of landmarks)
          if (!this.textures.exists(`landmark-${place.id}`)) this.load.image(`landmark-${place.id}`, `/village/landmarks/${place.id}.png${ART}`);
        const sheets: [string, number, number][] = [["engineer", 16, 24], ["robots", 32, 32], ["villagers", 16, 24], ["souvenirs", 16, 16], ["vehicles", 32, 32]];
        for (const [key, frameWidth, frameHeight] of sheets)
          if (!this.textures.exists(key)) this.load.spritesheet(key, `/village/${key}.png${ART}`, { frameWidth, frameHeight });
      }

      create() {
        if (finished && !game) return;
        this.tags.clear();
        this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.drawTags, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.drawTags, this));
        // Labels use the site's IBM Plex. If it is still loading, redraw them once it arrives.
        if (document.fonts && !document.fonts.check(`500 8px ${FB.mono}`))
          Promise.all([document.fonts.load(`500 16px ${FB.mono}`), document.fonts.load(`400 16px ${FB.sans}`)])
            .then(() => this.sys.isActive() && this.children.list.forEach(child => child instanceof Phaser.GameObjects.Text && child.updateText()))
            .catch(() => {});
        this.village = readVillage(this.cache.tilemap.get(`map-${this.area}`).data as TiledMap);
        const map = this.add.tilemap(`map-${this.area}`);
        const tiles = map.addTilesetImage("village", "village-tiles");
        if (!tiles) throw new Error("Village tileset missing");
        const cityTiles = this.area === "world" ? map.addTilesetImage("city", "city-tiles") : null;
        const tilesets = cityTiles ? [tiles, cityTiles] : [tiles];
        map.createLayer("Ground", tilesets)?.setDepth(depth.ground);
        map.createLayer("Detail", tilesets)?.setDepth(depth.detail);
        map.createLayer("Above", tilesets)?.setDepth(depth.above);
        // World labels keep their size in the world; render them sharp enough for the closest zoom.
        const labelResolution = 4 * window.devicePixelRatio;
        for (const place of this.village.places.filter(p => p.landmark)) {
          const [x, y] = place.rect;
          this.add.image(x, y, `landmark-${place.landmark}`).setOrigin(0).setDepth(y + 144);
          this.tag(this.add.text(x + 80, y + 188, `${place.city}\n${place.name}`, {
            ...tagStyle, align: "center", padding: { x: 5, y: 3 },
          }).setOrigin(0.5, 0).setDepth(depth.ui - 1).setResolution(labelResolution));
        }
        for (const label of this.village.labels) this.add.text(label.x, label.y, label.name, {
          ...tagStyle, fontSize: "7px", backgroundColor: FB.paper, padding: { x: 4, y: 2 },
        }).setOrigin(0.5).setDepth(depth.ui - 2).setResolution(labelResolution);
        if (this.village.indoor) onArea(this.area);
        onMap(this.village.indoor ? null : this.minimap());
        this.createAnimations();
        this.createTextures();

        const candidate = this.arrival?.at ?? this.village.spawn;
        const [x, y] = canStand(this.village, ...candidate) ? candidate : this.village.spawn;
        this.player = this.add.sprite(x, y, "engineer", facings[this.facing]).setOrigin(0.5, 1);
        for (const actor of this.village.actors) this.addWorker(actor);
        for (const villager of this.village.villagers) this.addNpc(villager);
        for (const vehicle of this.village.vehicles) this.addVehicle(vehicle);
        this.addSouvenirs();
        if (!this.village.indoor) this.addAmbientLife();
        this.addLighting(map.widthInPixels, map.heightInPixels);
        this.prompt = this.add
          .text(0, 0, "", { ...tagStyle, color: FB.paper, backgroundColor: FB.ink, padding: { x: 4, y: 3 } })
          .setOrigin(0.5, 0)
          .setDepth(depth.ui)
          .setVisible(false);

        const camera = this.cameras.main;
        camera.setBackgroundColor(this.village.indoor ? FB.ink : "#fcf7e6");
        camera.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        camera.startFollow(this.player, true);
        const fit = () => {
          const { width, height } = this.scale.gameSize;
          // Integer zoom keeps pixels crisp. Outside: cover the screen, but stay roomy on
          // phones. Inside: show the whole room where it fits.
          let zoom = this.village.indoor
            ? Math.max(2, Math.floor(Math.min(width / map.widthInPixels, height / map.heightInPixels)))
            : Math.max(2, Math.ceil(Math.max(width / map.widthInPixels, height / map.heightInPixels)));
          if (!this.village.indoor && width < height) zoom = Math.min(zoom, Math.floor(width / 160));
          zoom = Math.max(1, zoom);
          camera.setZoom(zoom);
          for (const text of [this.prompt, ...this.npcs.map((npc) => npc.bubble)]) this.sizeText(text);
        };
        fit();
        this.scale.on("resize", fit);
        this.events.once("shutdown", () => this.scale.off("resize", fit));
        if (finished && !reducedMotion) camera.fadeIn(220, 18, 41, 31);

        // Tap a building or object to use it, a villager to talk, or the ground to walk.
        // Build the walking grid while the visitor looks around, not on their first tap.
        this.time.delayedCall(400, () => findPath(this.village, this.village.spawn, this.village.spawn));
        this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
          const { worldX, worldY } = pointer;
          // The prompt under the engineer's feet is a button on touch screens: it does what Enter does.
          if (this.prompt.visible && this.prompt.getBounds().contains(worldX, worldY)) {
            enterPressed = true;
            return;
          }
          const npc = this.npcs.find(({ sprite }) => sprite.getBounds().contains(worldX, worldY));
          if (npc && Phaser.Math.Distance.Between(npc.sprite.x, npc.sprite.y, this.player.x, this.player.y) < 48)
            return this.talk(npc);
          const keepsake = this.keepsakes.find(({ x, y }) => Math.abs(worldX - x) < 12 && worldY > y - 26 && worldY < y + 6);
          if (keepsake) return this.walkTo([keepsake.x, keepsake.y]);
          const place = placeAt(this.village, worldX, worldY);
          if (place && !place.exit) return this.use(place);
          this.walkTo([worldX, worldY]);
        });

        if (!finished) {
          // Scene creation precedes rendering. Keep the loading screen up until
          // the camera, map and timezone lighting have actually drawn a frame.
          game!.events.once(Phaser.Core.Events.POST_RENDER, () => {
            if (finished || !game) return;
            finished = true;
            clearTimeout(timeout);
            game!.canvas.setAttribute("aria-hidden", "true");
            // Equivalent keyboard navigation is provided by the overlay's HTML links.
            game!.canvas.setAttribute("tabindex", "-1");
            observer = new ResizeObserver(() => game?.scale.refresh());
            observer.observe(host);
            document.addEventListener("visibilitychange", pause);
            window.addEventListener("keydown", onKeyDown);
            window.addEventListener("keyup", onKeyUp);
            window.addEventListener("blur", release);
            window.addEventListener("search:open", release);
            pause();
            resolve({ destroy, visit: (id) => {
              const world = readVillage(this.cache.tilemap.get("map-world").data as TiledMap);
              this.go("world", world.arrivals[id] ?? world.spawn, "down");
            } });
          });
        }
        onPrompt(this.village.indoor ? `Inside the ${this.areaName()}. Walk onto the door mat to go back outside.` : "");
      }

      update(_time: number, delta: number) {
        if (!this.player || this.leaving) return;
        if (document.documentElement.hasAttribute("data-search-open")) {
          release();
          enterPressed = false;
          this.player.stop().setFrame(facings[this.facing]);
          return;
        }
        const seconds = Math.min(delta, 50) / 1000;
        this.elapsed += seconds;
        if (this.elapsed >= this.nextLighting) this.updateLighting();
        if (!reducedMotion) {
          for (const work of this.workers) work(this.elapsed);
          for (const critter of this.critters) critter(this.elapsed, seconds);
        }
        for (const npc of this.npcs) this.updateNpc(npc, seconds);
        for (const traffic of this.traffic) this.updateVehicle(traffic, reducedMotion ? 0 : seconds);
        if (!this.village.indoor && this.elapsed >= this.nextRegionCheck) {
          this.nextRegionCheck = this.elapsed + 0.1;
          const { x, y, width, height } = this.cameras.main.worldView;
          onView(this.player.x, this.player.y, [x, y, width, height]);
          const region = this.village.regions.find(({ rect: [rx, ry, rw, rh] }) =>
            this.player.x >= rx && this.player.x < rx + rw && this.player.y >= ry && this.player.y < ry + rh)?.id ?? "countryside";
          if (region !== this.region) onArea(this.region = region);
        }

        let dx = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
        let dy = (held.has("down") ? 1 : 0) - (held.has("up") ? 1 : 0);
        if (dx || dy) { if (this.route.length) this.endRoute(); }
        else if (this.route.length) {
          let [tx, ty] = [this.route[0][0] - this.player.x, this.route[0][1] - this.player.y];
          if (Math.hypot(tx, ty) < 1.5) {
            this.route.shift();
            if (this.route.length) [tx, ty] = [this.route[0][0] - this.player.x, this.route[0][1] - this.player.y];
            else this.endRoute();
          }
          const distance = Math.hypot(tx, ty);
          if (this.route.length && distance > 0) [dx, dy] = [tx / distance, ty / distance];
        }
        const length = Math.hypot(dx, dy);
        const moving = length > 0;
        // Clamp so a long frame (e.g. after a tab switch) can't tunnel through walls.
        const step = speed * seconds;
        if (moving) {
          const [x0, y0] = [this.player.x, this.player.y];
          this.tryMove((dx / length) * step, 0);
          this.tryMove(0, (dy / length) * step);
          // Someone in the way: wait a moment, then find a way round or give up.
          if (this.route.length && Math.hypot(this.player.x - x0, this.player.y - y0) < step * 0.25) {
            this.stuckFor += seconds;
            if (this.stuckFor > 0.8) {
              const goal = this.route[this.route.length - 1];
              this.stuckFor = 0;
              const again = findPath(this.village, [this.player.x, this.player.y], goal);
              if (again && again.length && Math.hypot(again[0][0] - this.route[0][0], again[0][1] - this.route[0][1]) > 1) this.route = again;
              else this.endRoute();
            }
          } else this.stuckFor = 0;
          this.facing = Math.abs(dx) > Math.abs(dy) ? "side" : dy < 0 ? "up" : "down";
          if (this.facing === "side") this.player.setFlipX(dx < 0);
        }
        this.player.setDepth(this.player.y);
        this.drawTrail();
        if (moving && !reducedMotion) this.player.play(this.facing, true);
        else this.player.stop().setFrame(facings[this.facing]);

        // Walking over a souvenir picks it up.
        const found = this.keepsakes.find(({ x, y }) => Math.hypot(x - this.player.x, (y - this.player.y) * 1.5) < 11);
        if (found) this.pickUp(found);

        // Stepping onto the door mat leads back outside.
        if (exitAt(this.village, this.player.x, this.player.y)) return this.goOutside();
        this.updatePrompt();
        if (enterPressed) {
          enterPressed = false;
          if (this.nearPlace) this.use(this.nearPlace);
          else if (this.nearNpc) this.talk(this.nearNpc);
        }
      }

      /** Keepsakes not yet found float gently above the ground, with a glint. */
      private addSouvenirs() {
        const found = collected();
        for (const { id, x, y } of this.village.souvenirs) {
          const index = souvenirs.findIndex((s) => s.id === id);
          if (index < 0 || found.includes(id as SouvenirId)) continue;
          const shadow = this.add.ellipse(x, y, 10, 3, 0x263b32, 0.25).setDepth(depth.shadow);
          const sprite = this.add.image(x, y - 6, "souvenirs", index).setOrigin(0.5, 1).setDepth(y);
          const glint = this.add.rectangle(x + 4, y - 18, 2, 2, 0xfff6d8).setDepth(y + 1).setAlpha(0);
          if (!reducedMotion) {
            this.tweens.add({ targets: sprite, y: y - 9, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
            this.tweens.add({ targets: shadow, scaleX: 0.75, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
            this.tweens.add({ targets: glint, alpha: 1, scale: 1.6, duration: 260, yoyo: true, repeat: -1, repeatDelay: 1900, delay: index * 230 });
          }
          sprite.setData("parts", [shadow, glint]);
          this.keepsakes.push({ id: id as SouvenirId, sprite, x, y });
        }
      }

      private pickUp(keepsake: (typeof this.keepsakes)[number]) {
        this.keepsakes = this.keepsakes.filter((k) => k !== keepsake);
        collect(keepsake.id);
        const { sprite } = keepsake;
        const parts = sprite.getData("parts") as Phaser.GameObjects.GameObject[];
        this.tweens.killTweensOf([sprite, ...parts]);
        parts.forEach((part) => part.destroy());
        if (reducedMotion) sprite.destroy();
        else this.tweens.add({
          targets: sprite, y: this.player.y - 30, scale: 1.6, alpha: 0, duration: 420, ease: "Cubic.easeOut",
          onComplete: () => sprite.destroy(),
        });
        const souvenir = souvenirs.find((s) => s.id === keepsake.id)!;
        const note = this.tag(this.add.text(Math.round(this.player.x), Math.round(this.player.y) - 34, `Found: ${souvenir.name}`, {
          ...tagStyle, backgroundColor: FB.orange, padding: { x: 5, y: 3 },
        }).setOrigin(0.5, 1).setDepth(depth.ui));
        this.sizeText(note);
        this.tweens.add({ targets: note, y: note.y - 10, alpha: 0, delay: 1400, duration: 600, onComplete: () => note.destroy() });
        onCollect(keepsake.id);
      }

      /** Plan a walk to a tapped spot, ring the destination and show the way. */
      private walkTo(point: [number, number]) {
        const route = findPath(this.village, [this.player.x, this.player.y], point);
        this.stuckFor = 0;
        this.marker?.destroy();
        this.marker = undefined;
        if (!route) {
          // Nowhere to go: a brief muted ring where they tapped.
          this.route = [];
          const miss = this.add.graphics({ x: point[0], y: point[1] }).setDepth(depth.shadow);
          miss.lineStyle(1, 0xff572c, 0.7).strokeEllipse(0, 0, 12, 6);
          this.tweens.add({ targets: miss, alpha: 0, duration: 500, onComplete: () => miss.destroy() });
          return;
        }
        this.route = route;
        const [gx, gy] = route[route.length - 1];
        const marker = this.marker = this.add.graphics({ x: gx, y: gy }).setDepth(depth.shadow);
        marker.fillStyle(0xf5efde, 0.3).fillEllipse(0, 0, 16, 8);
        marker.lineStyle(1, 0xff572c, 0.95).strokeEllipse(0, 0, 16, 8);
        marker.lineStyle(1, 0x12291f, 0.4).strokeEllipse(0, 0.5, 18, 9);
        if (!reducedMotion) {
          marker.setScale(1.6).setAlpha(0);
          this.tweens.add({ targets: marker, scale: 1, alpha: 1, duration: 160, ease: "Back.easeOut",
            onComplete: () => marker.active && this.tweens.add({
              targets: marker, scale: 0.85, duration: 650, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
            }) });
        }
      }

      private endRoute() {
        this.route = [];
        this.stuckFor = 0;
        const marker = this.marker;
        this.marker = undefined;
        if (!marker) return;
        this.tweens.killTweensOf(marker);
        if (reducedMotion) return void marker.destroy();
        this.tweens.add({ targets: marker, scale: 0.4, alpha: 0, duration: 180, onComplete: () => marker.destroy() });
      }

      /** Faint footstep dots along what is left of the route. */
      private drawTrail() {
        this.trail ??= this.add.graphics().setDepth(depth.shadow - 0.5);
        this.trail.clear();
        if (!this.route.length) return;
        let [px, py] = [this.player.x, this.player.y];
        let carry = 6; // leave a little room in front of the engineer
        const last = this.route.length - 1;
        this.route.forEach(([x, y], leg) => {
          const length = Math.hypot(x - px, y - py);
          // Stop short of the ring so the dots don't crowd it.
          const usable = leg === last ? length - 7 : length;
          for (let d = carry; d < usable; d += 7) {
            const t = d / length, dx = Math.round(px + (x - px) * t), dy = Math.round(py + (y - py) * t);
            this.trail!.fillStyle(0x12291f, 0.14).fillRect(dx - 1, dy, 3, 2);
            this.trail!.fillStyle(0xf5efde, 0.6).fillRect(dx - 1, dy - 1, 2, 2);
          }
          carry = length < carry ? carry - length : carry + 7 * Math.floor((length - carry) / 7) + 7 - length;
          [px, py] = [x, y];
        });
      }

      /** Field Book cards: an ink outline and offset ink shadow behind each tagged label. */
      private tags = new Map<Phaser.GameObjects.Text, Phaser.GameObjects.Graphics>();
      private tag(text: Phaser.GameObjects.Text) {
        const frame = this.add.graphics();
        this.tags.set(text, frame);
        text.once(Phaser.GameObjects.Events.DESTROY, () => {
          frame.destroy();
          this.tags.delete(text);
        });
        return text;
      }
      private drawTags() {
        const px = 1 / this.cameras.main.zoom; // one screen pixel, in world units
        for (const [text, frame] of this.tags) {
          frame.clear().setDepth(text.depth - 0.01).setVisible(text.visible).setAlpha(text.alpha);
          if (!text.visible) continue;
          const b = text.getBounds();
          frame.fillStyle(0x12291f, 1).fillRect(b.x + 3 * px, b.y + 3 * px, b.width, b.height);
          frame.lineStyle(3 * px, 0x12291f, 1).strokeRect(b.x - 0.75 * px, b.y - 0.75 * px, b.width + 1.5 * px, b.height + 1.5 * px);
        }
      }

      /** Keep text the same size on screen whatever the zoom (it is designed for 2×). */
      private sizeText(text?: Phaser.GameObjects.Text) {
        const zoom = this.cameras.main.zoom;
        text?.setScale(2 / zoom).setResolution(zoom * window.devicePixelRatio);
        return text;
      }

      private minimap(): Minimap {
        const map = this.cache.tilemap.get(`map-${this.area}`).data as TiledMap;
        const layer = (name: string) => map.layers.find((l) => l.name === name)?.data ?? [];
        const [ground, detail, above] = [layer("Ground"), layer("Detail"), layer("Above")];
        const pixels = new Uint8ClampedArray(map.width * map.height * 4);
        for (let i = 0; i < map.width * map.height; i++) {
          const colour = minimapColour(ground[i] ?? 0, detail[i] ?? 0, above[i] ?? 0, !!this.village.blocked[i]);
          pixels.set([colour >> 16, (colour >> 8) & 0xff, colour & 0xff, 255], i * 4);
        }
        // Landmarks are images over the map; mark their footprints.
        const t = map.tilewidth;
        for (const place of this.village.places.filter((p) => p.landmark)) {
          const [x, y, w, h] = place.rect;
          for (let ty = Math.floor(y / t); ty < Math.ceil((y + h) / t); ty++)
            for (let tx = Math.floor(x / t); tx < Math.ceil((x + w) / t); tx++)
              if ((tx + ty) % 2 || h - (ty * t - y) > 40) pixels.set([0xe0, 0xcf, 0x9d, 255], (ty * map.width + tx) * 4);
        }
        return { width: map.width, height: map.height, tile: t, pixels, regions: this.village.regions };
      }

      private areaName() {
        const outside = readVillage(this.cache.tilemap.get("map-world").data as TiledMap);
        return outside.places.find((place) => place.interior === this.area)?.name ?? "building";
      }

      private createAnimations() {
        const add = (key: string, sheet: string, start: number, end: number, frameRate: number) => {
          if (!this.anims.exists(key))
            this.anims.create({ key, frames: this.anims.generateFrameNumbers(sheet, { start, end }), frameRate, repeat: -1 });
        };
        const atlas = this.textures.get("village-tiles");
        for (const [name, x, y] of [
          ["sheep-idle", 16, 76*16], ["sheep-graze", 5*16, 90*16],
          ["sheep-step-1", 7*16, 90*16], ["sheep-step-2", 9*16, 90*16],
        ] as const) if (!atlas.has(name)) atlas.add(name, 0, x, y, 32, 16);
        for (const [key, frames, frameRate] of [
          ["sheep-walk", ["sheep-step-1", "sheep-idle", "sheep-step-2", "sheep-idle"], 4],
          ["sheep-grazing", ["sheep-idle", "sheep-graze", "sheep-graze", "sheep-graze"], 1],
        ] as const) if (!this.anims.exists(key)) this.anims.create({
          key, frames: frames.map(frame => ({ key: "village-tiles", frame })), frameRate, repeat: -1,
        });
        for (const [facing, first] of Object.entries(facings)) add(facing, "engineer", first, first + 3, 8);
        for (const [key, [start, end, frameRate]] of Object.entries(robotAnims)) add(key, "robots", start, end, frameRate);
        for (const [kind, first] of Object.entries(villagerFrames)) {
          if (kind === "cat") { add("cat-walk", "villagers", first, first + 1, 6); add("cat-sit", "villagers", first + 2, first + 3, 1.5); }
          else if (kind === "duck") add("duck-swim", "villagers", first, first + 1, 2);
          else for (const [facing, offset] of Object.entries(facings)) add(`${kind}-${facing}`, "villagers", first + offset, first + offset + 3, 7);
        }
      }

      private createTextures() {
        const canvas = (key: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void, smooth = false) => {
          if (this.textures.exists(key)) return;
          const texture = this.textures.createCanvas(key, width, height);
          if (!texture) return;
          draw(texture.getContext());
          texture.refresh();
          if (smooth) texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
        };
        canvas("glow", 64, 64, (c) => {
          const gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32);
          gradient.addColorStop(0, "rgba(255,255,255,1)");
          gradient.addColorStop(0.35, "rgba(255,255,255,0.45)");
          gradient.addColorStop(1, "rgba(255,255,255,0)");
          c.fillStyle = gradient;
          c.fillRect(0, 0, 64, 64);
        }, true);
        canvas("puff", 6, 6, (c) => {
          c.fillStyle = FB.paper;
          c.fillRect(1, 0, 4, 6);
          c.fillRect(0, 1, 6, 4);
        });
        canvas("butterfly", 5, 3, (c) => {
          c.fillStyle = "#ffea90";
          c.fillRect(0, 0, 2, 2); c.fillRect(3, 0, 2, 2);
          c.fillStyle = "#f59870";
          c.fillRect(0, 2, 1, 1); c.fillRect(4, 2, 1, 1);
          c.fillStyle = "#283b35";
          c.fillRect(2, 0, 1, 3);
        });
      }

      /** Chimney smoke, garden butterflies, dusk moths and quiet stream ripples. */
      private addAmbientLife() {
        if (reducedMotion) return;
        let nextPuff = 0;
        this.critters.push((elapsed) => {
          if (elapsed < nextPuff) return;
          nextPuff = elapsed + 0.9;
          const view = this.cameras.main.worldView;
          for (const [x, y] of this.village.smoke) {
            if (!view.contains(x, y) && !view.contains(x, y - 28)) continue;
            const puff = this.add.image(x + Phaser.Math.Between(-1, 1), y, "puff").setDepth(depth.above + 1).setAlpha(0.55);
            this.tweens.add({
              targets: puff, y: y - 28, x: x + Phaser.Math.Between(4, 10), scale: 2.4, alpha: 0,
              duration: 2600, ease: "Sine.easeOut", onComplete: () => puff.destroy(),
            });
          }
        });
        const wanderer = (sprite: Phaser.GameObjects.Image, area: [number, number, number, number], pace: number, flap: boolean) => {
          let goal: [number, number] = [sprite.x, sprite.y];
          return (elapsed: number, seconds: number) => {
            if (!sprite.visible) return;
            const dx = goal[0] - sprite.x, dy = goal[1] - sprite.y;
            const distance = Math.hypot(dx, dy);
            if (distance < 3) goal = [Phaser.Math.Between(area[0], area[2]), Phaser.Math.Between(area[1], area[3])];
            else sprite.setPosition(sprite.x + (dx / distance) * pace * seconds, sprite.y + (dy / distance) * pace * seconds + Math.sin(elapsed * 6 + pace) * 0.2);
            if (flap) sprite.setScale(1, Math.sin(elapsed * 18 + pace) > 0 ? 1 : 0.4);
            else sprite.setAlpha(0.35 + 0.35 * Math.sin(elapsed * 2.5 + pace));
          };
        };
        // Keep insects near gardens rather than flying through every building.
        const home = this.village.regions.find((region) => region.id === "cotswolds")?.rect ?? [0, 0];
        const gardens = ([
          [32, 290, 114, 350], [224, 66, 330, 130], [610, 160, 705, 190],
          [358, 406, 485, 540], [816, 438, 954, 530],
        ] as const).map(([x0, y0, x1, y1]): [number, number, number, number] =>
          [x0 + home[0], y0 + home[1], x1 + home[0], y1 + home[1]]);
        (this.area === "world" ? gardens : []).forEach((garden, i) => {
          const butterfly = this.add.image(garden[0]+12, garden[1]+12, "butterfly").setDepth(depth.above+2);
          this.daytime.push(butterfly);
          this.critters.push(wanderer(butterfly, garden, 9+i, true));
        });
        for (const light of this.village.lights.filter(light => light.radius >= 40).slice(0, 7)) {
          const moth = this.add.image(light.x+8, light.y, "butterfly")
            .setTint(0xbeb6a3).setScale(0.7).setDepth(depth.above+2);
          this.nighttime.push(moth);
          this.critters.push(wanderer(moth, [light.x-14, light.y-8, light.x+14, light.y+10], 5, true));
        }
        // Select only full water tiles. Shoreline tiles and the bridge stay still.
        const map = this.cache.tilemap.get(`map-${this.area}`).data as TiledMap;
        const ground = map.layers.find(layer => layer.name === "Ground")?.data ?? [];
        const detail = map.layers.find(layer => layer.name === "Detail")?.data ?? [];
        const ripples = this.add.graphics().setDepth(depth.ground+0.5);
        const water = ground.flatMap((gid, i) => gid === 111 && !detail[i] && i%3 === 0
          ? [[(i%map.width)*16, Math.floor(i/map.width)*16]] : []);
        let nextRipple = 0;
        this.critters.push(elapsed => {
          if (elapsed < nextRipple) return;
          nextRipple = elapsed+0.18;
          ripples.clear();
          const view = this.cameras.main.worldView;
          water.forEach(([x,y], i) => {
            if (!view.contains(x, y)) return;
            const phase = elapsed*0.65+i*1.7;
            const alpha = 0.1+0.15*(Math.sin(phase)+1)/2;
            ripples.fillStyle(0xe1f2de,alpha).fillRect(x+3+Math.round(Math.sin(phase)*2),y+5+(i%5),5,1);
          });
        });
      }

      /** Day/night lighting from the visitor's local time and approximate location. */
      private addLighting(width: number, height: number) {
        this.grade = this.add
          .rectangle(0, 0, width, height, 0xffffff)
          .setOrigin(0)
          .setBlendMode(Phaser.BlendModes.MULTIPLY)
          .setDepth(depth.grade);
        this.glows = this.village.lights.map((light) =>
          this.add
            .image(light.x, light.y, "glow")
            .setDisplaySize(light.radius * 2, light.radius * 2)
            .setTint(light.color)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(depth.glow)
            .setAlpha(0),
        );
        this.updateLighting();
      }

      private updateLighting() {
        // The sun moves slowly; once every few seconds is plenty.
        this.nextLighting = this.elapsed + 5;
        const lighting = lightingAt(villageNow());
        let tint = lighting.tint;
        let glow = lighting.lamps * 0.8;
        if (this.village.indoor) {
          // Indoors keeps its own warm light: only a hint of the evening outside.
          const mix = (shift: number) => Math.round(255 - (255 - ((lighting.tint >> shift) & 0xff)) * 0.25);
          tint = (mix(16) << 16) | (mix(8) << 8) | mix(0);
          glow = 0.25 + lighting.lamps * 0.45;
        }
        this.grade.setFillStyle(tint).setVisible(tint !== 0xffffff);
        for (const light of this.glows) light.setAlpha(glow).setVisible(glow > 0);
        for (const critter of this.daytime) critter.setVisible(lighting.lamps < 0.3);
        for (const critter of this.nighttime) critter.setVisible(lighting.lamps > 0.6);
      }

      /** Animated construction-site workers; with reduced motion they hold still. */
      private addWorker(actor: Actor) {
        const offset = Math.random() * 10;
        if (actor.kind === "crane") {
          const [[x0, jibY]] = actor.points;
          const cable = this.add.graphics().setDepth(depth.air);
          const hook = this.add.sprite(x0, jibY, "robots", 10).setOrigin(0.5, 0).setDepth(depth.air);
          const place = (elapsed: number) => {
            const { x } = alongRoute(actor.points, (elapsed + offset) * actor.speed, false);
            const lift = 0.5 - 0.5 * Math.cos((elapsed + offset) * 0.5);
            const hookY = Math.round(jibY + 16 + (actor.drop - 16) * lift);
            const cx = Math.round(x);
            hook.setPosition(cx, hookY);
            cable.clear().fillStyle(0x33433e).fillRect(cx - 4, jibY - 3, 8, 4);
            cable.lineStyle(1, 0x45574f).lineBetween(cx + 0.5, jibY + 1, cx + 0.5, hookY);
          };
          place(0);
          this.workers.push(place);
          return;
        }
        const flying = actor.kind === "drone" || actor.kind === "cargo";
        const sprite = this.add
          .sprite(...actor.points[0], "robots", robotAnims[actor.kind][0])
          .setOrigin(0.5, flying ? 0.5 : 1);
        // Flying robots cast a shadow on the ground below them.
        const shadow = flying
          ? this.add.ellipse(0, 0, 14, 4, 0x263b32, 0.22).setDepth(depth.shadow)
          : undefined;
        const scan = actor.kind === "drone" ? this.add.graphics().setDepth(depth.shadow) : undefined;
        const place = (elapsed: number) => {
          const at = alongRoute(actor.points, (elapsed + offset) * actor.speed, actor.loop);
          const bob = flying ? Math.round(Math.sin((elapsed + offset) * 3) * 2) : 0;
          sprite.setPosition(Math.round(at.x), Math.round(at.y) + bob);
          if (at.dx) sprite.setFlipX(at.dx < 0);
          sprite.setDepth(flying ? depth.air : at.y);
          shadow?.setPosition(Math.round(at.x), Math.round(at.y) + 40);
          if (scan) {
            // A quiet survey footprint ties the drone to the structure below it.
            const x = Math.round(at.x), y = Math.round(at.y)+40;
            scan.clear().fillStyle(0x80c9b7,0.06).fillTriangle(x,Math.round(at.y)+5,x-13,y,x+13,y);
            scan.lineStyle(1,0x80c9b7,0.35).strokeEllipse(x,y,26,9);
            scan.lineBetween(x-4,y,x+4,y).lineBetween(x,y-2,x,y+2);
          }
        };
        place(0);
        if (!reducedMotion) sprite.play({ key: actor.kind, startFrame: Math.floor(offset) % 2 });
        this.workers.push(place);
      }

      /** Cars, buses, trains, boats and aircraft on their routes. */
      private addVehicle(vehicle: Vehicle) {
        const lengths = vehicle.points.slice(1).map(([x, y], i) => Math.hypot(x - vehicle.points[i][0], y - vehicle.points[i][1]));
        const total = lengths.reduce((a, b) => a + b, 0) + (vehicle.loop ? Math.hypot(vehicle.points[0][0] - vehicle.points.at(-1)![0], vehicle.points[0][1] - vehicle.points.at(-1)![1]) : 0);
        const body = vehicle.kind === "car" ? (vehicle.name.length % 2 ? vehicleFrames.car : vehicleFrames.blueCar)
          : vehicle.kind === "helicopter" ? vehicleFrames.helicopter : vehicleFrames[vehicle.kind];
        const piece = (frame: number, gap: number) => ({ sprite: this.add.sprite(...vehicle.points[0], "vehicles", frame).setOrigin(0.5, 27 / 32), frame, gap });
        const pieces = vehicle.kind === "train" ? [piece(body, 0), piece(vehicleFrames.carriage, 30), piece(vehicleFrames.carriage, 60), piece(vehicleFrames.carriage, 90)]
          : vehicle.kind === "tram" ? [piece(body, 0), piece(body, 30)] : [piece(body, 0)];
        const flying = vehicle.kind === "plane" || vehicle.kind === "helicopter";
        const shadow = flying ? this.add.sprite(0, 0, "vehicles", vehicle.kind === "plane" ? vehicleFrames.planeShadow : vehicleFrames.helicopterShadow).setDepth(depth.shadow) : undefined;
        if (flying) for (const p of pieces) p.sprite.setOrigin(0.5).setDepth(depth.air + 1);
        const road = !flying && vehicle.kind !== "train" && vehicle.kind !== "tram" && vehicle.kind !== "boat" && vehicle.kind !== "punt";
        const traffic = { vehicle, pieces, shadow, total, travelled: vehicle.start * total * (vehicle.loop ? 1 : 2), road };
        this.traffic.push(traffic);
        this.updateVehicle(traffic, 0);
      }

      private updateVehicle(traffic: Traffic, seconds: number) {
        const { vehicle, pieces, shadow, total } = traffic;
        const view = this.cameras.main.worldView;
        const lead = alongRoute(vehicle.points, traffic.travelled, vehicle.loop);
        const near = Math.abs(lead.x - view.centerX) < view.width && Math.abs(lead.y - view.centerY) < view.height;
        // Road traffic waits for the engineer to cross in front of it.
        if (seconds && traffic.road && near) {
          const ahead = (this.player.x - lead.x) * lead.dx + (this.player.y - lead.y) * lead.dy;
          const across = Math.abs((this.player.x - lead.x) * lead.dy - (this.player.y - lead.y) * lead.dx);
          if (ahead > 0 && ahead < 30 && across < 12) seconds = 0;
        }
        traffic.travelled += vehicle.speed * seconds;
        for (const piece of pieces) piece.sprite.setVisible(near);
        shadow?.setVisible(near);
        if (!near) return;
        const flying = vehicle.kind === "plane" || vehicle.kind === "helicopter";
        for (const { sprite, frame, gap } of pieces) {
          const d = traffic.travelled - gap;
          const at = alongRoute(vehicle.points, d, vehicle.loop);
          // Keep left of the direction of travel; fade in and out at the ends of a there-and-back route.
          const lane = flying ? 0 : traffic.road ? (vehicle.lane ?? laneOffset) : 0;
          const x = at.x + at.dy * lane, y = at.y - at.dx * lane;
          const s = vehicle.loop ? total : ((d % (total * 2)) + total * 2) % (total * 2);
          const fromEnd = vehicle.loop ? 99 : Math.min(s, Math.abs(total - s), total * 2 - s);
          sprite.setAlpha(Phaser.Math.Clamp(fromEnd / 28, 0, 1));
          if (flying) {
            let altitude = 44;
            if (vehicle.kind === "plane") {
              const leg = s > total ? total * 2 - s : s;
              altitude = 70 * Phaser.Math.Clamp((leg - 180) / 360, 0, 1) * Phaser.Math.Clamp((total - leg - 180) / 360, 0, 1);
              sprite.setFrame(frame).setScale(1 + altitude / 140);
            } else sprite.setFrame(frame + (Math.floor(this.elapsed * 16) % 2));
            const heading = Math.atan2(at.dy, at.dx);
            sprite.setPosition(Math.round(x), Math.round(y - altitude)).setRotation(heading).setAlpha(1);
            sprite.setDepth(altitude > 6 ? depth.air + 1 : y + 2);
            shadow?.setPosition(Math.round(x + altitude * 0.25), Math.round(y)).setRotation(heading).setAlpha(altitude > 2 ? 0.8 : 0);
            continue;
          }
          const side = Math.abs(at.dx) >= Math.abs(at.dy);
          sprite.setFrame(frame + (side ? 0 : at.dy > 0 ? 1 : 2)).setFlipX(side && at.dx < 0);
          sprite.setPosition(Math.round(x), Math.round(y)).setDepth(y);
        }
      }

      private addNpc(villager: Villager) {
        const first = villagerFrames[villager.kind] ?? 0;
        const sprite = this.add.sprite(...villager.points[0],
          villager.kind === "sheep" ? "village-tiles" : "villagers",
          villager.kind === "sheep" ? "sheep-idle" : first).setOrigin(0.5, 1);
        sprite.setDepth(sprite.y);
        this.npcs.push({ villager, sprite, travelled: Math.random() * 40, pause: Math.random() * 2, next: 0, bubbleUntil: 0 });
      }

      /** Villagers stroll their route, pausing at each end, and stop to face the engineer. */
      private updateNpc(npc: Npc, seconds: number) {
        const { villager, sprite } = npc;
        const first = villagerFrames[villager.kind] ?? 0;
        const animal = villager.kind === "cat" || villager.kind === "duck" || villager.kind === "sheep";
        const toPlayer = [this.player.x - sprite.x, this.player.y - sprite.y];
        const near = Math.hypot(toPlayer[0], toPlayer[1]) < 26;
        const mobile = villager.speed > 0 && villager.points.length > 1 && !reducedMotion;
        let moving = false;
        let direction: [number, number] = [0, 0];
        if (mobile && !(near && !animal) && this.elapsed > npc.bubbleUntil) {
          if (npc.pause > 0) npc.pause -= seconds;
          else {
            const lengths = villager.points.slice(1).reduce((sum, [x, y], i) =>
              sum + Math.hypot(x - villager.points[i][0], y - villager.points[i][1]), 0);
            const before = Math.floor(npc.travelled / lengths);
            npc.travelled += villager.speed * seconds;
            if (Math.floor(npc.travelled / lengths) !== before) npc.pause = villager.kind === "sheep" ? 5 + Math.random() * 5 : 1.5 + Math.random() * 2.5;
            const at = alongRoute(villager.points, npc.travelled, false);
            sprite.setPosition(at.x, at.y);
            direction = [at.dx, at.dy];
            moving = true;
          }
        }
        if (villager.kind === "sheep") {
          if (direction[0]) sprite.setFlipX(direction[0] < 0);
          if (reducedMotion) sprite.stop().setFrame("sheep-idle");
          else sprite.play(moving ? "sheep-walk" : "sheep-grazing", true);
        } else if (villager.kind === "duck") {
          if (direction[0]) sprite.setFlipX(direction[0] < 0);
          if (!reducedMotion) sprite.play("duck-swim", true);
        } else if (villager.kind === "cat") {
          if (direction[0]) sprite.setFlipX(direction[0] < 0);
          if (reducedMotion) sprite.setFrame(first + 2);
          else sprite.play(moving ? "cat-walk" : "cat-sit", true);
        } else {
          // People face where they walk, or turn to the engineer when nearby.
          const [fx, fy] = moving ? direction : near ? toPlayer : [0, 1];
          const facing: Facing = Math.abs(fx) > Math.abs(fy) ? "side" : fy < 0 ? "up" : "down";
          if (facing === "side") sprite.setFlipX(fx < 0);
          if (moving) sprite.play(`${villager.kind}-${facing}`, true);
          else sprite.stop().setFrame(first + facings[facing]);
        }
        sprite.setDepth(sprite.y);
        if (npc.bubble) {
          npc.bubble.setPosition(Math.round(sprite.x), Math.round(sprite.y) - 26);
          if (this.elapsed > npc.bubbleUntil) {
            npc.bubble.destroy();
            npc.bubble = undefined;
          }
        }
      }

      private talk(npc: Npc) {
        const { lines, name } = npc.villager;
        if (!lines.length) return;
        const line = lines[npc.next % lines.length];
        npc.next++;
        npc.bubble?.destroy();
        npc.bubble = this.tag(this.add
          .text(Math.round(npc.sprite.x), Math.round(npc.sprite.y) - 26, line, {
            ...tagStyle, fontFamily: FB.sans, fontStyle: "400", padding: { x: 5, y: 4 }, wordWrap: { width: 120 },
          })
          .setOrigin(0.5, 1)
          .setDepth(depth.ui));
        this.sizeText(npc.bubble);
        npc.bubbleUntil = this.elapsed + 2 + line.length / 18;
        onPrompt(`${name}: ${line}`);
      }

      private tryMove(dx: number, dy: number) {
        if (!dx && !dy) return;
        const x = this.player.x + dx;
        const y = this.player.y + dy;
        if (!canStand(this.village, x, y)) return;
        // Villagers are solid, but never trap the engineer if they wander into them.
        for (const { sprite, villager } of this.npcs) {
          if (villager.kind === "duck") continue;
          const now = Math.hypot(sprite.x - this.player.x, sprite.y - this.player.y);
          if (Math.hypot(sprite.x - x, (sprite.y - y) * 1.6) < 9 && Math.hypot(sprite.x - x, sprite.y - y) < now) return;
        }
        this.player.setPosition(x, y);
      }

      private updatePrompt() {
        const place = doorAt(this.village, this.player.x, this.player.y);
        const npc = place ? undefined : this.npcs.find(({ sprite, villager }) =>
          villager.lines.length && Phaser.Math.Distance.Between(sprite.x, sprite.y, this.player.x, this.player.y) < 24);
        // Under the engineer's feet, so it never covers the thing it names.
        this.prompt.setPosition(Math.round(this.player.x), Math.round(this.player.y) + 3);
        if (place === this.nearPlace && npc === this.nearNpc) return;
        this.nearPlace = place;
        this.nearNpc = npc;
        if (place) {
          // Touch screens have no Enter key: there the prompt reads as a tap target instead.
          const verb = place.landmark ? "READ" : "ENTER";
          this.prompt.setText(coarse() ? `TAP ▸ ${verb} ${place.name.toUpperCase()}` : `${verb} ↵ ${place.name.toUpperCase()}`).setVisible(true);
          onPrompt(place.story ? `${place.city} — ${place.name}. ${place.story}` : place.interior
            ? `You're at the ${place.name}. Press Enter to go inside.`
            : `${place.name}. Press Enter to open it.`);
        } else if (npc) {
          this.prompt.setText(coarse() ? "TAP ▸ TALK" : "ENTER ↵ TALK").setVisible(!npc.bubble);
          onPrompt(`The ${npc.villager.name.toLowerCase()} is next to you. Press Enter to talk.`);
        } else {
          this.prompt.setVisible(false);
          onPrompt("");
        }
      }

      /** Go into a building, or open the page an object stands for. */
      private use(place: Place) {
        if (place.story) {
          onPrompt(`${place.city} — ${place.name}. ${place.story}`);
          this.landmarkNote?.destroy();
          const note = this.landmarkNote = this.tag(this.add.text(place.rect[0] + 80, place.rect[1] + 70, `${place.city}\n${place.story}`, {
            ...tagStyle, fontFamily: FB.sans, fontStyle: "400", padding: { x: 8, y: 6 }, wordWrap: { width: 160 }, align: "center",
          }).setOrigin(0.5).setDepth(depth.ui + 1));
          this.sizeText(note);
          this.time.delayedCall(7000, () => note.destroy());
          return;
        }
        if (place.interior) return this.go(place.interior);
        if (place.link) {
          held.clear();
          remember({ area: this.area, x: this.player.x, y: this.player.y, facing: this.facing });
          window.location.assign(place.link);
        }
      }

      /** Back out through the door of the building we're in. */
      private goOutside() {
        const outside = readVillage(this.cache.tilemap.get("map-world").data as TiledMap);
        const door = outside.places.find((place) => place.interior === this.area);
        const [rx, ry, rw, rh] = door?.rect ?? [...outside.spawn, 0, 0];
        this.go("world", door ? [rx + rw / 2, ry + rh - 2] : outside.spawn, "down");
      }

      private go(area: string, at?: [number, number], facing: Facing = area === "world" ? "down" : "up") {
        if (this.leaving) return;
        this.leaving = true;
        held.clear();
        this.prompt.setVisible(false);
        // Only a page visit is worth returning to; moving between areas starts fresh.
        forget();
        const restart = () => this.scene.restart({ area, at, facing });
        if (reducedMotion) return restart();
        this.cameras.main.fadeOut(220, 18, 41, 31);
        this.cameras.main.once("camerafadeoutcomplete", restart);
      }
    }

    try {
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host,
        backgroundColor: "#fcf7e6",
        pixelArt: true,
        antialias: false,
        audio: { noAudio: true },
        // Keys are handled above so focused HTML controls keep their own keys.
        input: { keyboard: false },
        scale: { mode: Phaser.Scale.RESIZE },
        scene: VillageScene,
        banner: false,
      });
    } catch (error) {
      fail(error);
    }
  });
}
