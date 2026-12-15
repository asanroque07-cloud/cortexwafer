export type CheckStatus = 'ok' | 'warn' | 'missing';

export interface CheckItem {
  status: CheckStatus;
  label: string;
  detail: string;
}

export type BuildFamily = 'motherboard' | 'controller' | 'mixed' | 'none';

const MOBO_PARTS = [
  'cpu',
  'ram',
  'vrm',
  'atx24',
  'eps8',
  'bios',
  'chipset',
  'cmos',
  'cooler',
  'gpu',
  'nvme',
  'sata',
  'pcie_x1',
  'debug',
  'rgb',
  'fan_header',
];

const CTRL_PARTS = [
  'esp32',
  'sbc',
  'gpio',
  'breadboard',
  'temp',
  'ultrasonic',
  'imu',
  'pir',
  'soil',
  'gps',
  'rfid',
  'camera',
  'keypad',
  'joystick',
  'oled',
  'lcd',
  'touchscreen',
  'led',
  'buzzer',
  'relay',
  'motor_driver',
  'servo',
  'amp_speaker',
  'sd',
  'battery',
  'regulator',
  'charger',
  'hc05',
];

/** Tell which kind of hardware the placed parts belong to. */
export function detectFamily(placedTypes: string[]): BuildFamily {
  const has = (id: string) => placedTypes.includes(id);
  const mobo = MOBO_PARTS.some(has);
  const ctrl = CTRL_PARTS.some(has);
  if (mobo && ctrl) return 'mixed';
  if (mobo) return 'motherboard';
  if (ctrl) return 'controller';
  return 'none';
}

export function checkDesign(placedTypes: string[], overlapCount = 0): CheckItem[] {
  if (placedTypes.length === 0) return [];
  const has = (id: string) => placedTypes.includes(id);
  const items: CheckItem[] = [];
  const add = (status: CheckStatus, label: string, detail: string) => {
    if (!items.some((i) => i.label === label)) items.push({ status, label, detail });
  };

  if (overlapCount > 0) {
    add(
      'missing',
      overlapCount === 1 ? 'Parts overlap' : `${overlapCount} overlaps`,
      'Parts that overlap can touch each other and make a short circuit.',
    );
  }

  const family = detectFamily(placedTypes);
  const runMobo = family === 'motherboard' || family === 'mixed';
  const runCtrl = family === 'controller' || family === 'mixed';

  if (runMobo) {
    if (!has('cpu')) {
      add('missing', 'No CPU installed', 'Add a CPU socket to hold the processor.');
    } else {
      if (has('vrm') && has('eps8')) {
        add('ok', 'CPU power path', 'The 8-pin EPS feed and VRM give the CPU clean power.');
      } else if (!has('vrm')) {
        add('warn', 'CPU has no VRM', 'Add a VRM to turn 12 V into the low CPU core voltage.');
      } else {
        add('warn', 'VRM has no 8-pin feed', 'Add the 8-pin EPS header so the VRM gets 12 V.');
      }
      if (has('cooler')) add('ok', 'CPU cooling', 'The cooler and fan carry heat away from the CPU.');
      else add('warn', 'CPU has no cooler', 'Add a CPU cooler. The processor overheats without one.');
    }

    if (has('ram')) add('ok', 'Memory ready', 'DDR5 slots hold the working memory for the CPU.');
    else add('missing', 'No memory slots', 'Add DDR5 DIMM slots to install RAM.');

    if (has('gpu')) {
      add(
        has('atx24') ? 'ok' : 'warn',
        'Graphics slot',
        has('atx24') ? 'The PCIe x16 slot is ready for a graphics card.' : 'A graphics card also needs the 24-pin ATX power feed.',
      );
    }

    if (has('atx24')) add('ok', 'Main power', 'The 24-pin ATX header feeds every rail on the board.');
    else add('missing', 'No main power', 'Add the 24-pin ATX power header.');

    if (has('bios')) add('ok', 'Firmware ready', 'The BIOS chip starts the board and runs POST.');
    else add('warn', 'No BIOS chip', 'Without a BIOS chip the board cannot boot.');

    if (has('nvme')) add('ok', 'Fast storage', 'The M.2 slot is ready for an NVMe SSD.');
  }

  if (runCtrl) {
    const brain = has('esp32') || has('sbc');
    if (brain) {
      add(
        'ok',
        has('esp32') ? 'Microcontroller installed' : 'Single-board computer installed',
        has('esp32')
          ? 'The ESP32 runs the control program and reads the pins.'
          : 'The board runs Linux and drives screens, cameras and GPIO.',
      );
    } else {
      add('missing', 'No controller', 'Add a microcontroller such as the ESP32.');
    }

    const power = has('battery') || has('charger') || has('regulator');
    if (has('battery') && !has('regulator')) {
      add('warn', 'Battery needs a regulator', 'Add a 5 V regulator between the battery and the board.');
    } else if (power) {
      add('ok', 'Power supply ready', 'The power parts give the controller a steady voltage.');
    } else {
      add('missing', 'No power source', 'Add a USB-C power input, a battery or a regulator.');
    }

    const loads = ['relay', 'motor_driver', 'servo', 'amp_speaker'].filter(has);
    if (loads.length) {
      add(
        power ? 'ok' : 'warn',
        'Output load',
        'High-current outputs need their own power rail and a shared ground.',
      );
    }

    const sensorIds = ['temp', 'ultrasonic', 'imu', 'pir', 'soil', 'gps', 'rfid', 'camera'];
    const sensors = sensorIds.filter(has);
    if (sensors.length) {
      add(
        brain ? 'ok' : 'warn',
        'Sensors',
        brain ? 'The sensors send their readings to the controller.' : 'Sensors need a controller to read them.',
      );
    }

    const uiIds = ['oled', 'lcd', 'touchscreen', 'led', 'buzzer', 'keypad', 'joystick'];
    const ui = uiIds.filter(has);
    if (ui.length) {
      add(
        brain ? 'ok' : 'warn',
        'Input and display',
        brain ? 'The display and input parts are wired to the controller.' : 'Displays and inputs need a controller to drive them.',
      );
    }
  }

  if (family === 'none') {
    add(
      'warn',
      'No brain yet',
      'Add a CPU, an ESP32 or a single-board computer to control these parts.',
    );
  }

  const order: Record<CheckStatus, number> = { missing: 0, warn: 1, ok: 2 };
  items.sort((a, b) => order[a.status] - order[b.status]);
  return items.slice(0, 6);
}
