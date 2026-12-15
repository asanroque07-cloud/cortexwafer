import type { AiPlan, AiRequest, AiResponse, BoardType, ComponentDef } from '../src/types';
import { boardNoun } from '../src/types';
import { CATALOG, getDef } from '../src/data/catalog';

/* -------------------------------------------------------------------------- */
/*  Shared helpers                                                            */
/* -------------------------------------------------------------------------- */

const BOARD_IDS: BoardType[] = ['motherboard', 'controller', 'gadget'];
const DEFAULT_TITLES: Record<BoardType, string> = {
  motherboard: 'Custom Motherboard',
  controller: 'Custom Controller',
  gadget: 'Custom Gadget',
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWord(text: string, phrase: string): boolean {
  const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(phrase)}(?![a-z0-9])`, 'i');
  return re.test(text);
}

function countWord(text: string, phrase: string): number {
  const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(phrase)}(?![a-z0-9])`, 'gi');
  return (text.match(re) ?? []).length;
}

function unique<T>(list: T[]): T[] {
  return Array.from(new Set(list));
}

function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/* -------------------------------------------------------------------------- */
/*  Local (built-in) builder                                                  */
/* -------------------------------------------------------------------------- */

interface Template {
  id: string;
  board: BoardType;
  keywords: string[];
  title: string;
  parts: string[];
  blurb: string;
  notes: string[];
}

const TEMPLATES: Template[] = [
  /* ------------------------------- Motherboards ------------------------------ */
  {
    id: 'mobo-gaming',
    board: 'motherboard',
    keywords: ['gaming', 'gamer', 'game', 'games', 'fps', 'esports', 'overclock', 'rgb', 'streaming', 'stream'],
    title: 'Gaming Motherboard',
    parts: [
      'cpu', 'cooler', 'vrm', 'eps8', 'atx24', 'ram', 'gpu', 'nvme', 'chipset', 'bios',
      'wifi', 'ethernet', 'audio', 'usbc', 'hdmi', 'fan_header', 'cmos', 'rgb', 'debug',
    ],
    blurb:
      'It pairs a strong VRM and tower cooler with a PCIe 5.0 graphics slot, fast NVMe storage and low-lag 2.5G Ethernet for gaming.',
    notes: [
      'Dual-channel DDR5 slots keep the CPU fed with data.',
      'The 8-pin EPS header gives the VRM its own clean 12 V feed.',
      'Wi-Fi 6E and 2.5G Ethernet cover both wireless and wired play.',
    ],
  },
  {
    id: 'mobo-workstation',
    board: 'motherboard',
    keywords: ['workstation', 'creator', 'video editing', 'editing', 'video', 'render', 'rendering', '3d', 'design', 'developer', 'programming', 'machine learning', 'video editing pc', 'editing pc'],
    title: 'Creator Workstation Motherboard',
    parts: [
      'cpu', 'cooler', 'vrm', 'eps8', 'atx24', 'ram', 'gpu', 'nvme', 'sata', 'chipset', 'bios',
      'ethernet', 'usbc', 'usb3', 'audio', 'hdmi', 'fan_header', 'cmos', 'debug',
    ],
    blurb:
      'It centers on a many-core CPU, fast dual-channel memory and both NVMe and SATA storage for editing, 3D work and AI tasks.',
    notes: [
      'Two DDR5 channels handle large timelines, scenes and data sets.',
      'SATA ports add cheap bulk storage beside the NVMe system drive.',
      'USB 3.2 and USB-C headers move large files quickly.',
    ],
  },
  {
    id: 'mobo-office',
    board: 'motherboard',
    keywords: ['office', 'home office', 'basic', 'budget', 'student', 'cheap', 'everyday', 'family', 'school', 'browsing', 'home pc'],
    title: 'Everyday Desktop Motherboard',
    parts: [
      'cpu', 'cooler', 'vrm', 'atx24', 'ram', 'nvme', 'chipset', 'bios', 'ethernet',
      'usbc', 'hdmi', 'audio', 'fan_header', 'cmos', 'debug',
    ],
    blurb:
      'It keeps the essentials: a CPU, memory, fast SSD storage, wired network and display output, with no extra cost.',
    notes: [
      'The integrated graphics in the CPU drive the HDMI output.',
      'A single NVMe SSD is enough for everyday speed.',
      'The 24-pin ATX header powers the board from a standard PSU.',
    ],
  },
  {
    id: 'mobo-standard',
    board: 'motherboard',
    keywords: [],
    title: 'Desktop Motherboard',
    parts: [
      'cpu', 'cooler', 'vrm', 'eps8', 'atx24', 'ram', 'gpu', 'nvme', 'chipset', 'bios',
      'ethernet', 'wifi', 'audio', 'usbc', 'hdmi', 'fan_header', 'cmos',
    ],
    blurb:
      'It is a balanced layout with a CPU, dual-channel memory, a graphics slot, NVMe storage and the ports most people need.',
    notes: [
      'The VRM and tower cooler keep the CPU stable under load.',
      'PCIe 5.0 x16 and M.2 NVMe cover graphics and fast storage.',
      'USB-C, HDMI, Ethernet and Wi-Fi cover common devices.',
    ],
  },

  /* -------------------------------- Controllers ------------------------------ */
  {
    id: 'ctrl-robot',
    board: 'controller',
    keywords: ['robot', 'rover', 'robot car', 'arm', 'obstacle', 'line follower', 'drone', 'boat', 'servo arm', 'motorized'],
    title: 'Robot Controller',
    parts: [
      'esp32', 'gpio', 'regulator', 'charger', 'battery', 'motor_driver', 'servo',
      'ultrasonic', 'imu', 'joystick', 'led', 'buzzer',
    ],
    blurb:
      'The ESP32 reads the distance and motion sensors, then steers two DC motors and a servo through the driver and joystick.',
    notes: [
      'The L298N motor driver keeps motor current away from the ESP32 pins.',
      'The regulator makes a clean 5 V rail from the battery for the servo and sensors.',
      'The ultrasonic and motion sensors let the robot spot obstacles and tilt.',
    ],
  },
  {
    id: 'ctrl-smarthome',
    board: 'controller',
    keywords: ['smart home', 'home automation', 'relay', 'lamp', 'lighting', 'heating', 'heater', 'plug', 'garage', 'blind', 'curtain', 'appliance', 'switch'],
    title: 'Smart Home Controller',
    parts: ['esp32', 'gpio', 'charger', 'regulator', 'relay', 'temp', 'pir', 'led', 'buzzer', 'oled'],
    blurb:
      'It combines a temperature sensor, a motion sensor and a relay so the ESP32 can switch lights or appliances and show status on a small screen.',
    notes: [
      'The relay isolates the ESP32 from the high-power load circuit.',
      'The PIR sensor detects people before the light turns on.',
      'The OLED shows the current temperature and relay state.',
    ],
  },
  {
    id: 'ctrl-plant',
    board: 'controller',
    keywords: ['plant', 'garden', 'soil', 'irrigation', 'irrigate', 'farm', 'greenhouse', 'watering'],
    title: 'Plant Care Controller',
    parts: ['esp32', 'gpio', 'charger', 'battery', 'regulator', 'soil', 'temp', 'relay', 'led'],
    blurb:
      'A soil sensor and a temperature sensor tell the ESP32 when the plant is dry, and a relay starts a small water pump.',
    notes: [
      'The relay switches the pump only when the soil reading is low.',
      'The regulator gives the ESP32 and sensors a steady 5 V from the battery.',
      'The LED shows when the pump is running.',
    ],
  },
  {
    id: 'ctrl-security',
    board: 'controller',
    keywords: ['security', 'alarm', 'door', 'access', 'lock', 'intruder', 'rfid', 'gate', 'safe', 'door lock'],
    title: 'Access & Alarm Controller',
    parts: ['esp32', 'gpio', 'charger', 'regulator', 'rfid', 'keypad', 'pir', 'relay', 'buzzer', 'led'],
    blurb:
      'A card reader and keypad check who is at the door, while a motion sensor and buzzer guard the area and a relay opens the lock.',
    notes: [
      'The relay drives the electric lock and keeps it separate from the logic pins.',
      'The keypad adds a PIN option beside the RFID card reader.',
      'The buzzer and LED give clear feedback for granted and denied access.',
    ],
  },
  {
    id: 'ctrl-tracker',
    board: 'controller',
    keywords: ['gps', 'tracker', 'tracking', 'weather station', 'weather', 'climate', 'location', 'asset'],
    title: 'GPS Tracker & Weather Node',
    parts: ['esp32', 'gpio', 'charger', 'battery', 'regulator', 'gps', 'temp', 'imu', 'oled', 'led'],
    blurb:
      'The GPS module reports position, the temperature sensor logs the air, and the screen shows both while the battery keeps it portable.',
    notes: [
      'The GPS antenna needs a clear view of the sky for a quick position fix.',
      'The motion sensor detects movement so the tracker can sleep when still.',
      'The OLED shows position and temperature without a phone.',
    ],
  },
  {
    id: 'ctrl-default',
    board: 'controller',
    keywords: [],
    title: 'Custom Controller',
    parts: ['esp32', 'gpio', 'charger', 'regulator', 'temp', 'oled', 'led', 'buzzer'],
    blurb:
      'It gives the ESP32 a clean power supply, a temperature sensor, a small screen, and light and sound feedback.',
    notes: [
      'The USB-C input and regulator give the ESP32 and screen a steady supply.',
      'The OLED shows readings on the I2C bus with only two signal wires.',
      'Add sensors or drivers at any time and I will place them for you.',
    ],
  },

  /* ---------------------------------- Gadgets -------------------------------- */
  {
    id: 'gadget-camera',
    board: 'gadget',
    keywords: ['camera', 'security camera', 'doorbell', 'video doorbell', 'surveillance', 'photo', 'cam', 'video feed'],
    title: 'Camera Gadget',
    parts: ['sbc', 'camera', 'touchscreen', 'sd', 'charger', 'regulator', 'led', 'buzzer'],
    blurb:
      'A single-board computer captures video from the camera, shows it on the touchscreen and logs clips to a microSD card.',
    notes: [
      'The single-board computer encodes the camera stream in hardware.',
      'The touchscreen gives a simple live view and control panel.',
      'The microSD card stores recordings when the network is down.',
    ],
  },
  {
    id: 'gadget-pocket',
    board: 'gadget',
    keywords: ['gadget', 'gizmo', 'wearable', 'watch', 'pocket', 'handheld', 'portable', 'device', 'mini device'],
    title: 'Pocket Gadget',
    parts: ['esp32', 'gpio', 'oled', 'temp', 'imu', 'battery', 'charger', 'regulator', 'led', 'buzzer'],
    blurb:
      'The ESP32 drives a small OLED screen, reads temperature and motion, and runs from a rechargeable battery.',
    notes: [
      'The battery and regulator make the gadget usable anywhere.',
      'The OLED and buzzer give clear feedback without a phone.',
      'The motion sensor adds tilt sensing and tap detection.',
    ],
  },
];

const EXTRA_HINTS: [RegExp, string][] = [
  [/\bgpu\b|graphics card|video card/, 'gpu'],
  [/\bwifi\b|wi-fi|wireless (card|network)/, 'wifi'],
  [/\bethernet\b|\blan\b|rj45/, 'ethernet'],
  [/\busb-c\b|usb c\b|type-c/, 'usbc'],
  [/\busb 3\b|usb3/, 'usb3'],
  [/\bhdmi\b|displayport/, 'hdmi'],
  [/\bpcie x1\b|x1 slot|expansion slot/, 'pcie_x1'],
  [/\bfan header\b|pwm fan/, 'fan_header'],
  [/\bargb\b|\brgb\b/, 'rgb'],
  [/\bnvme\b|m\.2/, 'nvme'],
  [/\bsata\b/, 'sata'],
  [/\bsound card\b|\baudio\b/, 'audio'],
  [/extra cooler|liquid cooler|\baio\b|another fan/, 'cooler'],
  [/\bdebug\b|post led/, 'debug'],
  [/temperature|humidity|\bdht/, 'temp'],
  [/distance|ultrasonic|obstacle|sonar/, 'ultrasonic'],
  [/gyro|accelerometer|\bimu\b|tilt sensor/, 'imu'],
  [/motion sensor|\bpir\b|presence/, 'pir'],
  [/soil|moisture/, 'soil'],
  [/\bgps\b|location|tracker/, 'gps'],
  [/rfid|\bnfc\b|card reader/, 'rfid'],
  [/camera|\bcam\b|video feed/, 'camera'],
  [/keypad|\bbuttons?\b|pin pad/, 'keypad'],
  [/joystick|thumbstick/, 'joystick'],
  [/\boled\b/, 'oled'],
  [/\blcd\b|16x2/, 'lcd'],
  [/touch ?screen|touch panel/, 'touchscreen'],
  [/microsd|\bsd card\b|data log/, 'sd'],
  [/\bservo\b/, 'servo'],
  [/motor driver|l298|dc motor|geared motor/, 'motor_driver'],
  [/\brelay\b/, 'relay'],
  [/\bbuzzer\b|beep/, 'buzzer'],
  [/\brgb led\b|\bled\b|status light|indicator/, 'led'],
  [/bluetooth|hc-05/, 'hc05'],
  [/speaker|voice|audio amp|sound output/, 'amp_speaker'],
  [/\bbattery\b|battery pack|18650|lipo/, 'battery'],
  [/\bregulator\b|buck converter/, 'regulator'],
  [/charger|usb-c? power|power input/, 'charger'],
  [/\bbreadboard\b|prototyping/, 'breadboard'],
  [/\bdisplay\b|\bscreen\b/, 'oled'],
];

function isQuestion(text: string): boolean {
  return /\b(what|explain|function|functions|role|purpose|how does|how do|tell me about|describe|meaning|why)\b/i.test(text);
}

function isExplainAll(text: string): boolean {
  return (
    (/\b(every|all|each)\b/i.test(text) && /\b(component|components|part|parts|function|functions|board)\b/i.test(text)) ||
    /\bexplain (the|this|my) (board|design|setup)\b/i.test(text) ||
    /\blist (the )?(parts|components)\b/i.test(text)
  );
}

function isGreeting(text: string): boolean {
  return /^(hi|hello|hey|yo|hiya|good (morning|afternoon|evening)|thanks|thank you|ok|okay)[\s!.,]*$/i.test(text);
}

function isModifyIntent(text: string): boolean {
  return /\b(add|include|also|attach|upgrade|plus|put)\b/i.test(text);
}

function buildVerb(text: string): boolean {
  return /\b(build|make|create|design|assemble|generate|construct|setup|set up|give me|i want|i need|plan|start|new)\b/i.test(text);
}

function detectBoard(text: string): BoardType | null {
  if (/\bmotherboard\b|\bmainboard\b|\bmobo\b|\bdesktop pc\b|\bgaming pc\b|\bpc build\b|\bcomputer\b|\bworkstation\b/i.test(text)) {
    return 'motherboard';
  }
  if (/\bcontroller\b/i.test(text)) return 'controller';
  if (/\bgadget\b|\bdevice\b|\bgizmo\b/i.test(text)) return 'gadget';
  return null;
}

function chooseTemplate(text: string, current: BoardType): { template: Template; score: number } {
  let best: Template | null = null;
  let bestScore = 0;
  for (const tpl of TEMPLATES) {
    let score = 0;
    for (const kw of tpl.keywords) {
      const n = countWord(text, kw);
      if (n) score += n * (kw.includes(' ') ? 2 : 1);
    }
    if (score === 0) continue;
    if (score > bestScore || (score === bestScore && best && tpl.board === current && best.board !== current)) {
      best = tpl;
      bestScore = score;
    }
  }
  if (best) return { template: best, score: bestScore };
  const fallback =
    TEMPLATES.find((t) => t.board === current && t.keywords.length === 0) ??
    TEMPLATES.find((t) => t.board === 'motherboard' && t.keywords.length === 0)!;
  return { template: fallback, score: 0 };
}

function findExtraParts(text: string, boardType: BoardType): string[] {
  const ids: string[] = [];
  for (const [re, id] of EXTRA_HINTS) {
    const def = getDef(id);
    if (!def || !def.boards.includes(boardType)) continue;
    if (re.test(text) && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

function findMentioned(
  text: string,
  boardType: BoardType,
  placedTypes: string[],
): { def: ComponentDef; token: string } | null {
  let best: { def: ComponentDef; token: string; rank: number } | null = null;
  for (const def of CATALOG) {
    const tokens = unique(
      [def.name, def.shortName ?? '', ...(def.aliases ?? [])]
        .map((t) => t.toLowerCase().trim())
        .filter((t) => t.length >= 2),
    );
    for (const token of tokens) {
      if (!hasWord(text, token)) continue;
      let rank = token.length;
      if (def.boards.includes(boardType)) rank += 8;
      if (placedTypes.includes(def.id)) rank += 4;
      if (!best || rank > best.rank) best = { def, token, rank };
    }
  }
  return best ? { def: best.def, token: best.token } : null;
}

function explainSingle(def: ComponentDef): string {
  const lines: string[] = [];
  lines.push(`**${def.name}** — ${def.role}`);
  lines.push('');
  lines.push(def.function);
  lines.push('');
  lines.push('**Key specs**');
  for (const [k, v] of def.specs) lines.push(`• ${k}: ${v}`);
  lines.push('');
  lines.push(`**Connects to:** ${def.connects}`);
  if (def.tip) {
    lines.push('');
    lines.push(`**Tip:** ${def.tip}`);
  }
  return lines.join('\n');
}

function explainAll(placed: { type: string }[], boardType: BoardType): AiResponse {
  const seen: string[] = [];
  const lines: string[] = [];
  for (const p of placed) {
    if (seen.includes(p.type)) continue;
    seen.push(p.type);
    const def = getDef(p.type);
    if (!def) continue;
    lines.push(`• **${def.name}** — ${def.role}. ${def.summary}`);
  }
  const noun = boardNoun(boardType);
  if (!seen.length) {
    return {
      reply:
        'Your board is empty right now. Drag parts in from the library, or tell me what to build and I will place them and explain each one.',
      engine: 'local',
      plan: null,
      focus: null,
    };
  }
  return {
    reply: `Here is what each part on your ${noun.toLowerCase()} does. Click any part on the board or ask me about it for the full function and specs.\n\n${lines.join('\n')}`,
    engine: 'local',
    plan: null,
    focus: null,
  };
}

function guidanceReply(boardType: BoardType): AiResponse {
  const examples: Record<BoardType, string> = {
    motherboard: '“Build a gaming motherboard”, “Build a budget office PC” or “What does the VRM do?”',
    controller: '“Build a robot controller”, “Build a smart home relay controller” or “What does a relay do?”',
    gadget: '“Build a camera gadget”, “Build a pocket gadget with GPS” or “What does an OLED display do?”',
  };
  return {
    reply: `Tell me what you want to build, and I will place the parts on the board and explain what each one does. Try ${examples[boardType]} You can also drag parts in from the library yourself.`,
    engine: 'local',
    plan: null,
    focus: null,
  };
}

function buildPlanResponse(
  title: string,
  boardType: BoardType,
  parts: string[],
  blurb: string,
  notes: string[],
): AiResponse {
  const cleanParts: string[] = [];
  for (const id of parts) {
    const def = getDef(id);
    if (def && def.boards.includes(boardType) && !cleanParts.includes(id)) cleanParts.push(id);
  }
  const reply = `I built **${title}** with ${cleanParts.length} parts. ${blurb}\n\nClick any part on the board to read its full function, or ask me to explain every component.`;
  return {
    reply,
    engine: 'local',
    plan: { title, summary: blurb, boardType, components: cleanParts, notes },
    focus: null,
  };
}

function localAnswer(req: AiRequest): AiResponse {
  const text = req.message.toLowerCase();
  const placedTypes = req.placed.map((p) => p.type).filter((t) => Boolean(getDef(t)));
  const boardType = BOARD_IDS.includes(req.boardType) ? req.boardType : 'motherboard';

  if (isGreeting(text)) {
    return {
      reply:
        'Hi! Tell me what you want to make — a gaming motherboard, a robot controller or a camera gadget — and I will place the parts and explain each one. You can also ask me what any part does.',
      engine: 'local',
      plan: null,
      focus: null,
    };
  }

  if (isExplainAll(text) && placedTypes.length > 0) {
    return explainAll(req.placed, boardType);
  }

  const mention = findMentioned(text, boardType, placedTypes);
  if (mention && isQuestion(text)) {
    return { reply: explainSingle(mention.def), engine: 'local', plan: null, focus: mention.def.id };
  }

  const { template, score } = chooseTemplate(text, boardType);
  const modifying = isModifyIntent(text) && placedTypes.length > 0;
  const targetBoard: BoardType = modifying
    ? boardType
    : score > 0
      ? template.board
      : detectBoard(text) ?? boardType;
  const extras = findExtraParts(text, targetBoard);

  // Modify the board that is already on the canvas.
  if (modifying) {
    const base = unique(placedTypes.filter((t) => getDef(t)?.boards.includes(boardType)));
    const added = extras.filter((e) => !base.includes(e));
    if (added.length > 0) {
      const names = added.map((id) => getDef(id)!.name);
      const notes = added.map((id) => {
        const def = getDef(id)!;
        return `**${def.name}** — ${def.role}. ${def.summary}`;
      });
      const title = cleanText(req.title, 80) || DEFAULT_TITLES[boardType];
      return {
        reply: `I added **${names.join('**, **')}** to your **${title}**. Click the new part to read its full function.`,
        engine: 'local',
        plan: {
          title,
          summary: `Added ${names.length} part${names.length > 1 ? 's' : ''} to the board.`,
          boardType,
          components: [...base, ...added],
          notes,
        },
        focus: added[0],
      };
    }
    if (extras.length > 0) {
      const def = getDef(extras[0])!;
      return {
        reply: `**${def.name}** is already on your board. ${def.summary} Click it to read the full function, or tell me what else to add.`,
        engine: 'local',
        plan: null,
        focus: def.id,
      };
    }
    return {
      reply:
        'I could not find a part to add in that request. Name the part you want, for example “add a GPS module”, “add a Wi-Fi card” or “add a camera”.',
      engine: 'local',
      plan: null,
      focus: null,
    };
  }

  if (score === 0 && (isQuestion(text) || (!buildVerb(text) && extras.length === 0))) {
    return guidanceReply(boardType);
  }

  const fallback =
    TEMPLATES.find((t) => t.board === targetBoard && t.keywords.length === 0) ?? template;
  const chosen = score > 0 ? template : fallback;
  const parts = [...chosen.parts, ...extras.filter((e) => !chosen.parts.includes(e))];

  return buildPlanResponse(chosen.title, chosen.board, parts, chosen.blurb, chosen.notes);
}

/* -------------------------------------------------------------------------- */
/*  OpenAI (or any OpenAI-compatible endpoint)                                */
/* -------------------------------------------------------------------------- */

interface AiConfig {
  key: string;
  base: string;
  model: string;
}

function openAiConfig(): AiConfig | null {
  const key = process.env.OPENAI_API_KEY || process.env.AI_API_KEY;
  if (!key) return null;
  return {
    key,
    base: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  };
}

export function getAiStatus(): { engine: 'openai' | 'local'; model: string; localModel: string } {
  const cfg = openAiConfig();
  return cfg
    ? { engine: 'openai', model: cfg.model, localModel: 'Built-in builder' }
    : { engine: 'local', model: 'Built-in builder', localModel: 'Built-in builder' };
}

function buildSystemPrompt(req: AiRequest): string {
  const catalogLines = CATALOG.map((c) => `${c.id} | ${c.name} | ${c.boards.join(',')} | ${c.role} | ${c.summary}`).join('\n');
  const placed = req.placed.map((p) => p.type).filter((t) => Boolean(getDef(t)));
  return [
    'You are CircuitForge AI, an expert electronics and computer hardware engineer inside a drag-and-drop hardware builder.',
    'The app places parts on the board for you from a fixed catalog. You only choose component ids.',
    'Board types:',
    '- motherboard: the main circuit board of a desktop computer (CPU socket, memory slots, VRM, chipset, slots, power, cooling, ports).',
    '- controller: a microcontroller board with sensors, drivers and outputs for smart devices and robots.',
    '- gadget: a small standalone device with a screen, battery and purpose.',
    '',
    `Active board type: ${req.boardType}`,
    `Parts currently on the board: ${placed.length ? placed.join(', ') : 'none'}`,
    '',
    'Catalog (id | name | valid boards | role | description):',
    catalogLines,
    '',
    'Reply with ONLY a JSON object of this exact shape:',
    '{"reply": string, "focus": string | null, "plan": null | {"title": string, "summary": string, "boardType": "motherboard" | "controller" | "gadget", "components": string[], "notes": string[]}}',
    '',
    'Rules:',
    '- If the user asks to build, create, design, add or change parts: return a plan. "components" must contain 6 to 22 valid ids for plan.boardType, ordered from core parts to small parts. Use only ids from the catalog that are valid for plan.boardType. Never include duplicates.',
    '- When the user asks to add or change parts and the current board already has parts of the same board type, include the existing parts you want to keep and add the new ones.',
    '- If the user asks what a component does or to explain a component: set plan to null, set focus to the catalog id, and explain in "reply" what it does, its key specs and what it connects to.',
    '- If the user asks to explain every component or the whole board: set plan to null and list each part on the board with its function in "reply".',
    '- If the message is a greeting or unclear: set plan to null, focus to null, and give short guidance with one or two example requests.',
    '- "reply" must be short and clear, in simple English. Use "**Name**" for bold and start list lines with "• ". Do not use markdown headings.',
    '- "notes" are 2 to 4 short design notes shown under the plan. Use [] when there is no plan.',
    '- "focus" must be a catalog id or null.',
  ].join('\n');
}

function normalizeAiJson(raw: unknown, req: AiRequest): AiResponse | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const reply = cleanText(obj.reply, 6000);
  if (!reply) return null;

  const focusId = typeof obj.focus === 'string' && getDef(obj.focus) ? obj.focus : null;
  let plan: AiPlan | null = null;
  const rawPlan = obj.plan;
  if (rawPlan && typeof rawPlan === 'object') {
    const p = rawPlan as Record<string, unknown>;
    const bt: BoardType = BOARD_IDS.includes(p.boardType as BoardType)
      ? (p.boardType as BoardType)
      : req.boardType;
    const rawComps = Array.isArray(p.components) ? p.components : [];
    const comps: string[] = [];
    for (const c of rawComps) {
      if (typeof c !== 'string') continue;
      const def = getDef(c);
      if (def && def.boards.includes(bt) && !comps.includes(c)) comps.push(c);
    }
    if (comps.length > 0) {
      plan = {
        title: cleanText(p.title, 80) || DEFAULT_TITLES[bt],
        summary: cleanText(p.summary, 400),
        boardType: bt,
        components: comps.slice(0, 24),
        notes: Array.isArray(p.notes)
          ? p.notes.filter((n): n is string => typeof n === 'string').map((n) => n.trim().slice(0, 240)).filter(Boolean).slice(0, 5)
          : [],
      };
    }
  }

  return { reply, engine: 'openai', plan, focus: focusId };
}

async function callOpenAi(cfg: AiConfig, req: AiRequest): Promise<AiResponse | null> {
  const placed = req.placed.map((p) => p.type).filter((t) => Boolean(getDef(t)));
  const userContent = [
    `Active board type: ${req.boardType}`,
    `Parts on the board: ${placed.length ? placed.join(', ') : 'none'}`,
    `User message: ${req.message}`,
  ].join('\n');

  const res = await fetch(`${cfg.base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.key}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt(req) },
        { role: 'user', content: userContent },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`OpenAI request failed with status ${res.status}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return null;
  const cleaned = content.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }
  return normalizeAiJson(parsed, req);
}

export async function handleAi(req: AiRequest): Promise<AiResponse> {
  const cfg = openAiConfig();
  if (cfg) {
    try {
      const result = await callOpenAi(cfg, req);
      if (result) return result;
    } catch (err) {
      console.error('[ai] hosted model failed, using the built-in builder:', err instanceof Error ? err.message : err);
    }
  }
  return localAnswer(req);
}

/** Exposed for a quick local check of the offline builder. */
export const __testing = { localAnswer, TEMPLATES };
