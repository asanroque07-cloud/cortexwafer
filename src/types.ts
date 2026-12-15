export type BoardType = 'motherboard' | 'controller' | 'gadget';

export type BoardShape = 'rect' | 'rounded' | 'chamfer';

export interface BoardConfig {
  /** Preset id: 'atx' | 'matx' | 'itx' | 'custom'. */
  preset: string;
  /** Board width in millimetres. */
  width: number;
  /** Board height in millimetres. */
  height: number;
  shape: BoardShape;
  /** Corner radius or corner cut in millimetres. */
  corner: number;
}

export type Category =
  | 'compute'
  | 'memory'
  | 'power'
  | 'storage'
  | 'expansion'
  | 'io'
  | 'cooling'
  | 'control'
  | 'sensing'
  | 'output'
  | 'wireless'
  | 'support';

export interface ComponentDef {
  id: string;
  name: string;
  shortName?: string;
  category: Category;
  boards: BoardType[];
  icon: string;
  accent: string;
  w: number;
  h: number;
  role: string;
  summary: string;
  function: string;
  specs: [string, string][];
  connects: string;
  tip?: string;
  aliases?: string[];
}

export interface PlacedComponent {
  uid: string;
  type: string;
  x: number;
  y: number;
}

export interface AiPlan {
  title: string;
  summary: string;
  boardType: BoardType;
  components: string[];
  notes: string[];
}

export interface AiResponse {
  reply: string;
  engine: 'openai' | 'local';
  plan: AiPlan | null;
  focus: string | null;
}

export interface AiRequest {
  message: string;
  boardType: BoardType;
  title?: string;
  placed: { type: string; x: number; y: number }[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  notes?: string[];
  error?: boolean;
}

export const BOARD_TYPES: { id: BoardType; label: string; noun: string; blurb: string }[] = [
  {
    id: 'motherboard',
    label: 'Motherboard',
    noun: 'Motherboard',
    blurb: 'Sockets, slots, power, cooling and ports that make a computer run.',
  },
  {
    id: 'controller',
    label: 'Controller',
    noun: 'Controller',
    blurb: 'A microcontroller with sensors, drivers and outputs for a smart device.',
  },
  {
    id: 'gadget',
    label: 'Gadget',
    noun: 'Gadget',
    blurb: 'A small standalone device with a screen, a battery and a purpose.',
  },
];

export function boardNoun(boardType: BoardType): string {
  return BOARD_TYPES.find((b) => b.id === boardType)?.noun ?? 'Board';
}
