import { getDef } from '../data/catalog';
import { detectFamily } from './rules';

export interface LearnStep {
  id: string;
  name: string;
  role: string;
  icon: string;
  accent: string;
  count: number;
  text: string;
}

export interface LearnSection {
  id: string;
  title: string;
  lead: string;
  steps: LearnStep[];
}

export interface Walkthrough {
  total: number;
  summary: string;
  sections: LearnSection[];
}

const SECTIONS: { id: string; title: string; lead: string; ids: string[] }[] = [
  {
    id: 'power',
    title: '1. Power comes in',
    lead: 'Power must reach each part at the correct voltage before anything can run.',
    ids: ['atx24', 'eps8', 'charger', 'battery', 'regulator', 'vrm'],
  },
  {
    id: 'brain',
    title: '2. The brain starts',
    lead: 'The processor or controller runs the software and sends signals to the other parts.',
    ids: ['cpu', 'bios', 'chipset', 'esp32', 'sbc', 'gpio', 'breadboard', 'cmos'],
  },
  {
    id: 'memory',
    title: '3. Memory and storage',
    lead: 'Code and data are kept in memory while they are in use, and on storage when they are saved.',
    ids: ['ram', 'nvme', 'sata', 'sd'],
  },
  {
    id: 'input',
    title: '4. Inputs sense and listen',
    lead: 'Sensors and input parts turn the real world into signals for the brain.',
    ids: ['camera', 'gps', 'rfid', 'temp', 'ultrasonic', 'imu', 'pir', 'soil', 'keypad', 'joystick', 'touchscreen'],
  },
  {
    id: 'output',
    title: '5. Outputs act and show',
    lead: 'The build shows results on a screen or light, makes sound, or does work in the real world.',
    ids: ['gpu', 'hdmi', 'oled', 'lcd', 'led', 'buzzer', 'amp_speaker', 'audio', 'relay', 'motor_driver', 'servo'],
  },
  {
    id: 'support',
    title: '6. Cooling, links and support',
    lead: 'These parts keep the build cool, connected and easy to check.',
    ids: ['cooler', 'fan_header', 'ethernet', 'wifi', 'hc05', 'usbc', 'usb3', 'debug', 'rgb', 'pcie_x1'],
  },
];

export function buildWalkthrough(placedTypes: string[]): Walkthrough {
  const counts = new Map<string, number>();
  for (const t of placedTypes) {
    if (getDef(t)) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const total = placedTypes.filter((t) => Boolean(getDef(t))).length;

  const sections: LearnSection[] = [];
  for (const section of SECTIONS) {
    const steps: LearnStep[] = [];
    for (const id of section.ids) {
      const count = counts.get(id);
      const def = getDef(id);
      if (!def || !count) continue;
      steps.push({
        id: def.id,
        name: def.name,
        role: def.role,
        icon: def.icon,
        accent: def.accent,
        count,
        text: def.function,
      });
    }
    if (steps.length > 0) {
      sections.push({ id: section.id, title: section.title, lead: section.lead, steps });
    }
  }

  const family = detectFamily(placedTypes);
  let summary = '';
  if (total === 0) {
    summary = '';
  } else if (family === 'motherboard') {
    summary =
      'This is a custom computer motherboard. Power comes from the power supply, the CPU runs the software, memory and storage hold data, and the ports connect it to other devices.';
  } else if (family === 'controller') {
    summary =
      'This is a custom controller or device. A small computer reads its inputs, runs your logic and drives its outputs. The steps below show the order in which the parts work.';
  } else if (family === 'mixed') {
    summary =
      'This build mixes computer and controller parts. The steps below show how power, control, inputs and outputs work together.';
  } else {
    summary =
      'These parts need a brain to work. Add a CPU, an ESP32 or a single-board computer, then read the steps below again.';
  }

  return { total, summary, sections };
}
