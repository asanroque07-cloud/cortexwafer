import { getDef } from '../data/catalog';
import { findOverlaps } from './layout';
import { detectFamily } from './rules';
import type { BoardConfig, PlacedComponent } from '../types';

export type PlayResult = 'success' | 'error' | 'short' | 'destroyed';
export type StepStatus = 'ok' | 'warn' | 'fail' | 'info';

export interface PlayStep {
  label: string;
  detail: string;
  status: StepStatus;
}

export interface PlayOutcome {
  result: PlayResult;
  title: string;
  message: string;
  fix: string;
  steps: PlayStep[];
}

const LOADS = ['relay', 'motor_driver', 'servo', 'amp_speaker'];

export function simulateDesign(placed: PlacedComponent[], board: BoardConfig): PlayOutcome {
  const types = placed.map((p) => p.type).filter((t) => Boolean(getDef(t)));
  const has = (id: string) => types.includes(id);

  if (types.length === 0) {
    return {
      result: 'error',
      title: 'Error: the board is empty',
      message: 'The test started, but there are no parts to run.',
      fix: 'Drag parts onto the board, or ask the AI builder to make a build for you.',
      steps: [{ label: 'Power on', detail: 'No parts found on the board.', status: 'fail' }],
    };
  }

  const family = detectFamily(types);
  const overlaps = findOverlaps(placed, board);
  const loads = LOADS.filter(has);
  const hasCpu = has('cpu');
  const hasBrain = has('esp32') || has('sbc');
  const hasPower = has('atx24') || has('charger') || has('battery') || has('regulator');
  const steps: PlayStep[] = [];
  const push = (label: string, detail: string, status: StepStatus) => steps.push({ label, detail, status });

  // 1. Short circuit check
  if (overlaps.length > 0) {
    const first = overlaps[0];
    const nameA = getDef(first.a)?.shortName ?? getDef(first.a)?.name ?? first.a;
    const nameB = getDef(first.b)?.shortName ?? getDef(first.b)?.name ?? first.b;
    push(
      'Short circuit check',
      `${nameA} and ${nameB} overlap on the board. Current jumps between them.`,
      'fail',
    );
  } else {
    push('Short circuit check', 'No parts overlap. No short circuit found.', 'ok');
  }

  // 2. Power check
  if (hasCpu) {
    if (has('atx24')) {
      push(
        'Power check',
        has('vrm') || has('eps8')
          ? 'The 24-pin ATX header feeds every rail on the board.'
          : 'The 24-pin ATX header feeds the board. Add a VRM and an 8-pin EPS feed for clean CPU power.',
        has('vrm') && has('eps8') ? 'ok' : 'warn',
      );
    } else {
      push('Power check', 'No main power. The 24-pin ATX header is missing.', 'fail');
    }
  } else if (!hasPower) {
    push('Power check', 'No power source. Add USB-C power, a battery or a regulator.', 'fail');
  } else if (has('battery') && !has('regulator')) {
    push('Power check', 'The battery sends raw voltage with no 5 V regulator in the path.', 'fail');
  } else {
    push(
      'Power check',
      has('charger')
        ? 'USB-C power feeds the build. The regulator makes a steady 5 V rail.'
        : has('regulator')
          ? 'The regulator gives every part a steady 5 V.'
          : 'The battery feeds the build.',
      'ok',
    );
  }

  // 3. Start-up
  if (hasCpu) {
    if (!has('bios')) {
      push('Start-up (POST)', 'No BIOS chip. The board cannot start the boot process.', 'fail');
    } else if (!has('ram')) {
      push('Start-up (POST)', 'The BIOS runs, but the memory test fails. No RAM slots found.', 'fail');
    } else {
      push('Start-up (POST)', 'The BIOS checks the CPU and memory, then starts the operating system.', 'ok');
    }
  } else if (hasBrain) {
    push(
      'Start-up',
      has('esp32')
        ? 'The ESP32 starts its firmware and sets up the pins.'
        : 'The single-board computer starts its operating system.',
      'ok',
    );
  } else {
    push('Start-up', 'No CPU, ESP32 or single-board computer. Nothing can run the parts.', 'fail');
  }

  // 4. Run
  if (hasCpu) {
    push(
      'Run',
      has('cooler')
        ? 'The CPU runs the program and the cooler carries the heat away.'
        : 'The CPU runs with no cooler and overheats in seconds.',
      has('cooler') ? 'ok' : 'fail',
    );
  } else if (hasBrain) {
    if (has('battery') && !has('regulator')) {
      push('Run', 'Raw battery voltage is too high. The controller and sensors are damaged.', 'fail');
    } else if (!hasPower) {
      push('Run', 'The controller cannot start because it has no power.', 'fail');
    } else {
      push('Run', 'The program runs and reads the inputs.', 'ok');
    }
  }

  // 5. High-power load
  if (loads.length > 0) {
    if (has('battery') && !has('regulator')) {
      push('High-power load', 'The load gets raw battery voltage and burns out.', 'fail');
    } else if (!hasPower) {
      push('High-power load', 'The load has no power supply.', 'fail');
    } else {
      push('High-power load', 'The load parts switch their own power path safely.', 'ok');
    }
  }

  const shortCircuit = overlaps.length > 0;
  const batteryBurn = has('battery') && !has('regulator') && types.length > 1;
  const cpuBurn = hasCpu && !has('cooler') && (has('atx24') || has('eps8'));

  const missing: string[] = [];
  if (family !== 'controller' && family !== 'none') {
    if (!hasCpu) missing.push('a CPU socket');
    if (hasCpu && !has('atx24')) missing.push('the 24-pin ATX power header');
    if (hasCpu && !has('bios')) missing.push('a BIOS chip');
    if (hasCpu && !has('ram')) missing.push('DDR5 memory slots');
  }
  if (family === 'controller' || family === 'mixed' || family === 'none') {
    if (!hasBrain && !hasCpu) missing.push('a controller (ESP32 or single-board computer)');
    if (!hasCpu && !hasPower) missing.push('a power source (USB-C power, battery or regulator)');
  }

  if (shortCircuit) {
    const a = getDef(overlaps[0].a)?.name ?? overlaps[0].a;
    const b = getDef(overlaps[0].b)?.name ?? overlaps[0].b;
    return {
      result: 'short',
      title: 'Short circuit!',
      message: `${a} and ${b} touch on the board. Current takes a wrong path and the power cuts out.`,
      fix: 'Drag the parts apart so they do not overlap, then run the test again.',
      steps,
    };
  }

  if (batteryBurn) {
    return {
      result: 'destroyed',
      title: 'Destroyed! A part burned out',
      message: loads.length
        ? `The battery sends raw voltage to the ${getDef(loads[0])?.name ?? 'load'}. The part is destroyed.`
        : 'The battery sends raw voltage to the controller. The chip is destroyed.',
      fix: 'Add a 5 V regulator between the battery and the other parts, then run the test again.',
      steps,
    };
  }

  if (missing.length > 0) {
    return {
      result: 'error',
      title: 'Error: the build cannot start',
      message: `The test stopped. The build is missing ${missing.slice(0, 2).join(' and ')}${missing.length > 2 ? ` and ${missing.length - 2} more part${missing.length - 2 > 1 ? 's' : ''}` : ''}.`,
      fix: 'Add the missing parts, then run the test again.',
      steps,
    };
  }

  if (cpuBurn) {
    return {
      result: 'destroyed',
      title: 'Destroyed! The CPU burned out',
      message: 'Power reached the CPU, but there is no cooler. The processor overheated in seconds.',
      fix: 'Add a CPU cooler and a fan header, then run the test again.',
      steps,
    };
  }

  const isComputer = hasCpu && !hasBrain;
  return {
    result: 'success',
    title: 'Success! The build works',
    message: isComputer
      ? 'The board passes POST, starts the operating system and runs every part.'
      : 'The controller starts, reads its inputs and drives its outputs. Every part works.',
    fix: '',
    steps,
  };
}
