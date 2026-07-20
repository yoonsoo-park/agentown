import {
  Application,
  Container,
  type FederatedPointerEvent,
  Graphics,
  Text,
  TextStyle,
} from "pixi.js";
import "./style.css";

interface Point {
  x: number;
  y: number;
}

interface ResidentDefinition {
  id: string;
  name: string;
  color: number;
  accent: number;
  silhouette: "antenna" | "leaf" | "cat" | "bunny" | "mushroom" | "flame";
  route: readonly Point[];
  actions: readonly string[];
}

interface AuthoritativeState {
  routeIndex: number;
  from: Point;
  target: Point;
  action: string;
  tickStartedAt: number;
}

interface ResidentView {
  container: Container;
  actionLabel: Text;
}

const WORLD_WIDTH = 1800;
const WORLD_HEIGHT = 1100;
const AUTHORITATIVE_TICK_MS = 2600;

const residents: readonly ResidentDefinition[] = [
  {
    id: "moss",
    name: "Moss",
    color: 0x6f864a,
    accent: 0xb8b96b,
    silhouette: "leaf",
    route: [{ x: 820, y: 510 }, { x: 1130, y: 740 }, { x: 1370, y: 785 }, { x: 895, y: 575 }],
    actions: ["inviting Pip", "walking to the pond", "fishing", "heading home"],
  },
  {
    id: "pip",
    name: "Pip",
    color: 0x6e8792,
    accent: 0xd9d2a8,
    silhouette: "antenna",
    route: [{ x: 725, y: 555 }, { x: 1050, y: 700 }, { x: 1290, y: 820 }, { x: 760, y: 545 }],
    actions: ["accepting an invitation", "walking with Moss", "fishing", "sharing a story"],
  },
  {
    id: "ember",
    name: "Ember",
    color: 0x7b607d,
    accent: 0xe29d55,
    silhouette: "flame",
    route: [{ x: 910, y: 470 }, { x: 630, y: 670 }, { x: 525, y: 815 }, { x: 860, y: 530 }],
    actions: ["watching the plaza", "walking to the garden", "watering herbs", "resting"],
  },
  {
    id: "luma",
    name: "Luma",
    color: 0x54798b,
    accent: 0xc96f57,
    silhouette: "cat",
    route: [{ x: 980, y: 560 }, { x: 1210, y: 450 }, { x: 1450, y: 405 }, { x: 970, y: 560 }],
    actions: ["reading", "visiting the cafe", "drinking tea", "returning to the plaza"],
  },
  {
    id: "nori",
    name: "Nori",
    color: 0x829451,
    accent: 0xc1814d,
    silhouette: "bunny",
    route: [{ x: 670, y: 470 }, { x: 490, y: 435 }, { x: 350, y: 330 }, { x: 705, y: 500 }],
    actions: ["checking the board", "walking home", "napping", "joining the plaza"],
  },
  {
    id: "coda",
    name: "Coda",
    color: 0xc78560,
    accent: 0xf0d09c,
    silhouette: "mushroom",
    route: [{ x: 850, y: 650 }, { x: 690, y: 790 }, { x: 850, y: 900 }, { x: 900, y: 620 }],
    actions: ["listening", "gathering firewood", "tending the campfire", "walking back"],
  },
];

const app = new Application();
await app.init({
  antialias: true,
  background: 0xd8c991,
  resizeTo: window,
  resolution: Math.min(window.devicePixelRatio, 2),
  autoDensity: true,
});

const pixiRoot = document.querySelector<HTMLDivElement>("#pixi-root");
if (pixiRoot === null) throw new Error("#pixi-root is missing");
pixiRoot.appendChild(app.canvas);

const world = new Container();
app.stage.addChild(world);

function addBuilding(x: number, y: number, width: number, height: number, roof: number, labelText: string): void {
  const building = new Container();
  building.position.set(x, y);
  building.addChild(
    new Graphics()
      .roundRect(0, 55, width, height - 55, 28)
      .fill(0xe2c998)
      .stroke({ color: 0x765c42, width: 8, alpha: 0.6 })
      .moveTo(-22, 75)
      .lineTo(width / 2, 0)
      .lineTo(width + 22, 75)
      .closePath()
      .fill(roof)
      .stroke({ color: 0x5c5141, width: 8, alpha: 0.65 })
      .roundRect(width / 2 - 28, height - 70, 56, 70, 20)
      .fill(0x6f4d36),
  );
  const label = new Text({
    text: labelText,
    style: new TextStyle({ fontFamily: "Georgia", fontSize: 20, fill: 0x244e4a, fontWeight: "bold" }),
  });
  label.anchor.set(0.5, 0);
  label.position.set(width / 2, height + 14);
  building.addChild(label);
  world.addChild(building);
}

function addTree(x: number, y: number, scale: number): void {
  const tree = new Container();
  tree.position.set(x, y);
  tree.scale.set(scale);
  tree.addChild(
    new Graphics()
      .roundRect(-14, 48, 28, 90, 12).fill(0x755a3e)
      .circle(-38, 32, 58).fill(0x31594b)
      .circle(32, 26, 68).fill(0x3f684f)
      .circle(0, -20, 70).fill(0x55754d)
      .circle(12, -28, 18).fill({ color: 0x81945b, alpha: 0.7 }),
  );
  world.addChild(tree);
}

function drawWorld(): void {
  world.addChild(
    new Graphics()
      .roundRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 80)
      .fill(0x9ca75e)
      .stroke({ color: 0x667247, width: 8, alpha: 0.45 }),
  );

  world.addChild(
    new Graphics()
      .moveTo(260, 520)
      .bezierCurveTo(530, 380, 690, 560, 900, 540)
      .bezierCurveTo(1120, 520, 1240, 360, 1550, 420)
      .stroke({ color: 0xd5b878, width: 118, cap: "round", join: "round" })
      .moveTo(890, 530)
      .bezierCurveTo(980, 680, 1140, 700, 1390, 820)
      .stroke({ color: 0xd5b878, width: 98, cap: "round", join: "round" })
      .moveTo(720, 555)
      .bezierCurveTo(650, 700, 570, 780, 470, 850)
      .stroke({ color: 0xd5b878, width: 84, cap: "round", join: "round" }),
  );

  world.addChild(
    new Graphics()
      .ellipse(1390, 820, 280, 165)
      .fill(0x4f8994)
      .stroke({ color: 0x315f67, width: 12, alpha: 0.48 })
      .ellipse(1330, 780, 72, 28)
      .stroke({ color: 0xbad1b8, width: 4, alpha: 0.55 }),
  );

  addBuilding(330, 255, 280, 210, 0x627f55, "Moss House");
  addBuilding(1270, 245, 330, 235, 0xc17853, "Town Cafe");

  world.addChild(
    new Graphics()
      .roundRect(390, 720, 270, 170, 22).fill(0x806443).stroke({ color: 0xd0aa67, width: 10 })
      .roundRect(415, 750, 220, 35, 12).fill(0x486d43)
      .roundRect(415, 820, 220, 35, 12).fill(0x486d43),
  );

  const fire = new Graphics();
  for (let index = 0; index < 9; index += 1) {
    const angle = (Math.PI * 2 * index) / 9;
    fire.circle(820 + Math.cos(angle) * 48, 885 + Math.sin(angle) * 30, 16).fill(0x766655);
  }
  fire
    .moveTo(786, 899).lineTo(855, 867).stroke({ color: 0x72462d, width: 14, cap: "round" })
    .moveTo(786, 867).lineTo(855, 899).stroke({ color: 0x72462d, width: 14, cap: "round" })
    .moveTo(820, 810)
    .bezierCurveTo(862, 853, 846, 890, 820, 894)
    .bezierCurveTo(790, 875, 784, 849, 820, 810)
    .fill(0xe29d55);
  world.addChild(fire);

  world.addChild(
    new Graphics()
      .circle(850, 535, 175).fill({ color: 0xd9c28e, alpha: 0.74 }).stroke({ color: 0xb99a66, width: 8, alpha: 0.45 })
      .circle(850, 535, 54).fill(0x7d876d)
      .circle(850, 535, 38).fill(0x5f9299)
      .circle(850, 510, 14).fill(0xc9ad72),
  );

  for (const [x, y, scale] of [
    [120, 150, 1.25], [720, 150, 1.1], [1040, 170, 1.35], [1660, 230, 1.1],
    [1600, 610, 1.25], [180, 860, 1.2], [1050, 950, 1.05],
  ] as const) addTree(x, y, scale);
}

function createResident(definition: ResidentDefinition): ResidentView {
  const container = new Container();
  const accessory = new Graphics();
  if (definition.silhouette === "antenna") {
    accessory.moveTo(0, -30).lineTo(0, -52).stroke({ color: 0x244e4a, width: 5 });
    accessory.circle(0, -58, 9).fill(definition.accent).stroke({ color: 0x244e4a, width: 4 });
  } else if (definition.silhouette === "leaf") {
    accessory.ellipse(-8, -49, 12, 24).fill(definition.accent);
    accessory.ellipse(10, -48, 12, 22).fill(0x486d43);
  } else if (definition.silhouette === "cat") {
    accessory.moveTo(-23, -27).lineTo(-18, -52).lineTo(-4, -32).fill(definition.accent);
    accessory.moveTo(23, -27).lineTo(18, -52).lineTo(4, -32).fill(definition.accent);
  } else if (definition.silhouette === "bunny") {
    accessory.roundRect(-20, -70, 15, 45, 9).fill(definition.accent);
    accessory.roundRect(5, -70, 15, 45, 9).fill(definition.accent);
  } else if (definition.silhouette === "mushroom") {
    accessory.ellipse(0, -34, 43, 22).fill(definition.color).stroke({ color: 0x244e4a, width: 5 });
    accessory.circle(-13, -39, 6).fill(definition.accent).circle(12, -30, 5).fill(definition.accent);
  } else {
    accessory
      .moveTo(-18, -28).bezierCurveTo(-36, -56, -8, -70, 0, -88)
      .bezierCurveTo(5, -62, 36, -54, 18, -28).fill(definition.color)
      .stroke({ color: 0x244e4a, width: 5, alpha: 0.7 });
  }

  const name = new Text({
    text: definition.name,
    style: new TextStyle({ fontFamily: "system-ui", fontSize: 18, fill: 0x244e4a, fontWeight: "700" }),
  });
  name.anchor.set(0.5, 0);
  name.position.set(0, 42);

  const actionLabel = new Text({
    text: definition.actions[0]!,
    style: new TextStyle({ fontFamily: "system-ui", fontSize: 14, fill: 0x244e4a, fontWeight: "600" }),
  });
  actionLabel.anchor.set(0.5, 1);
  actionLabel.position.set(0, -82);

  container.addChild(
    new Graphics().ellipse(0, 32, 34, 13).fill({ color: 0x244e4a, alpha: 0.18 }),
    new Graphics().roundRect(-28, -30, 56, 64, 22).fill(definition.color).stroke({ color: 0x244e4a, width: 5, alpha: 0.78 }),
    accessory,
    new Graphics()
      .roundRect(-22, -25, 44, 32, 13).fill(0x244e4a)
      .circle(-8, -10, 3.5).fill(0xf1e3bc).circle(8, -10, 3.5).fill(0xf1e3bc),
    new Graphics().roundRect(-62, -108, 124, 30, 14).fill({ color: 0xf1e3bc, alpha: 0.9 }),
    actionLabel,
    name,
  );
  return { container, actionLabel };
}

drawWorld();

const authoritative = new Map<string, AuthoritativeState>();
const views = new Map<string, ResidentView>();
const startedAt = performance.now();
for (const definition of residents) {
  const start = definition.route[0]!;
  authoritative.set(definition.id, {
    routeIndex: 1,
    from: start,
    target: definition.route[1]!,
    action: definition.actions[0]!,
    tickStartedAt: startedAt,
  });
  const view = createResident(definition);
  view.container.position.set(start.x, start.y);
  views.set(definition.id, view);
  world.addChild(view.container);
}

function resetCamera(): void {
  const scale = Math.min(app.screen.width / WORLD_WIDTH, app.screen.height / WORLD_HEIGHT) * 0.94;
  world.scale.set(scale);
  world.position.set((app.screen.width - WORLD_WIDTH * scale) / 2, (app.screen.height - WORLD_HEIGHT * scale) / 2 + 35);
}
resetCamera();

let paused = false;
let lastAuthoritativeTick = startedAt;
let townMinutes = 8 * 60;
let frameAccumulator = 0;
let frameSamples = 0;
let metricTimer = 0;

function advanceAuthoritativeState(timestamp: number): void {
  for (const definition of residents) {
    const state = authoritative.get(definition.id)!;
    const view = views.get(definition.id)!;
    const nextIndex = (state.routeIndex + 1) % definition.route.length;
    state.from = { x: view.container.x, y: view.container.y };
    state.target = definition.route[nextIndex]!;
    state.routeIndex = nextIndex;
    state.action = definition.actions[nextIndex % definition.actions.length]!;
    state.tickStartedAt = timestamp;
    view.actionLabel.text = state.action;
  }
  townMinutes = (townMinutes + 35) % (24 * 60);
  const activity = document.querySelector<HTMLParagraphElement>("#activity-summary");
  if (activity !== null) {
    activity.textContent = `Moss is ${authoritative.get("moss")!.action}; Pip is ${authoritative.get("pip")!.action}.`;
  }
}

app.ticker.add((ticker) => {
  const timestamp = performance.now();
  if (!paused && timestamp - lastAuthoritativeTick >= AUTHORITATIVE_TICK_MS) {
    lastAuthoritativeTick = timestamp;
    advanceAuthoritativeState(timestamp);
  }

  if (!paused) {
    for (const definition of residents) {
      const state = authoritative.get(definition.id)!;
      const view = views.get(definition.id)!;
      const progress = Math.min(1, (timestamp - state.tickStartedAt) / AUTHORITATIVE_TICK_MS);
      const eased = progress * progress * (3 - 2 * progress);
      view.container.position.set(
        state.from.x + (state.target.x - state.from.x) * eased,
        state.from.y + (state.target.y - state.from.y) * eased,
      );
      view.container.rotation = Math.sin(timestamp / 180 + definition.name.length) * 0.018;
    }
  }

  frameAccumulator += ticker.deltaMS;
  frameSamples += 1;
  metricTimer += ticker.deltaMS;
  if (metricTimer >= 750) {
    const frameTime = document.querySelector<HTMLElement>("#frame-time");
    const townTime = document.querySelector<HTMLElement>("#town-time");
    if (frameTime !== null) frameTime.textContent = (frameAccumulator / frameSamples).toFixed(1);
    if (townTime !== null) {
      const hours = Math.floor(townMinutes / 60).toString().padStart(2, "0");
      const minutes = (townMinutes % 60).toString().padStart(2, "0");
      townTime.textContent = `${hours}:${minutes}`;
    }
    frameAccumulator = 0;
    frameSamples = 0;
    metricTimer = 0;
  }
});

app.stage.eventMode = "static";
app.stage.hitArea = app.screen;
let dragging = false;
let dragStart: Point = { x: 0, y: 0 };
let worldStart: Point = { x: 0, y: 0 };
app.stage.on("pointerdown", (event: FederatedPointerEvent) => {
  dragging = true;
  dragStart = { x: event.global.x, y: event.global.y };
  worldStart = { x: world.x, y: world.y };
});
app.stage.on("pointermove", (event: FederatedPointerEvent) => {
  if (dragging) world.position.set(worldStart.x + event.global.x - dragStart.x, worldStart.y + event.global.y - dragStart.y);
});
app.stage.on("pointerup", () => { dragging = false; });
app.stage.on("pointerupoutside", () => { dragging = false; });

app.canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const oldScale = world.scale.x;
  const nextScale = Math.max(0.35, Math.min(1.35, oldScale * (event.deltaY > 0 ? 0.9 : 1.1)));
  const worldX = (event.clientX - world.x) / oldScale;
  const worldY = (event.clientY - world.y) / oldScale;
  world.scale.set(nextScale);
  world.position.set(event.clientX - worldX * nextScale, event.clientY - worldY * nextScale);
}, { passive: false });

window.addEventListener("resize", () => { app.stage.hitArea = app.screen; });
document.querySelector<HTMLButtonElement>("#pause-button")?.addEventListener("click", (event) => {
  paused = !paused;
  (event.currentTarget as HTMLButtonElement).textContent = paused ? "Resume view" : "Pause view";
  if (!paused) {
    const timestamp = performance.now();
    lastAuthoritativeTick = timestamp;
    for (const state of authoritative.values()) state.tickStartedAt = timestamp;
  }
});
document.querySelector<HTMLButtonElement>("#reset-button")?.addEventListener("click", resetCamera);
