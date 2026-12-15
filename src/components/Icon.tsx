import type { ReactNode, SVGProps } from 'react';

const PATHS: Record<string, ReactNode> = {
  cpu: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
      <path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3" />
    </>
  ),
  ram: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="1.5" />
      <path d="M10 6v3M14 6v3M10 15v3M14 15v3M9 21v-2M12 21v-2M15 21v-2" />
    </>
  ),
  gpu: (
    <>
      <rect x="2" y="6" width="20" height="10" rx="2" />
      <circle cx="8" cy="11" r="2.5" />
      <circle cx="16" cy="11" r="2.5" />
      <path d="M6 16v3h12v-3M9 19v2M15 19v2" />
    </>
  ),
  chip: (
    <>
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
      <path d="M10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3" />
    </>
  ),
  battery: (
    <>
      <rect x="2.5" y="8" width="17" height="8" rx="2" />
      <path d="M22 11v2M6 10.5v3M9.5 10.5v3M13 10.5v3" />
    </>
  ),
  power: <path d="M13 2 5 13h6l-1 9 9-12h-6z" />,
  fan: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10c0-3 1.5-5 4-5 1.5 2 .5 4-2 5M14 12c3 0 5 1.5 5 4-2 1.5-4 .5-5-2M12 14c0 3-1.5 5-4 5-1.5-2-.5-4 2-5M10 12c-3 0-5-1.5-5-4 2-1.5 4-.5 5 2" />
    </>
  ),
  storage: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <circle cx="12" cy="9" r="2.2" />
      <path d="M8 15h8M8 18h5" />
    </>
  ),
  usb: (
    <>
      <path d="M12 21V6M9 9l3-3 3 3" />
      <circle cx="12" cy="20" r="1.4" />
      <path d="M12 17l-4-2.5v-2M12 14l4-2.5V10" />
      <rect x="6.5" y="10.5" width="3" height="2.5" rx=".5" />
      <circle cx="16" cy="9" r="1.1" />
    </>
  ),
  display: (
    <>
      <rect x="2.5" y="4" width="19" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  network: (
    <>
      <rect x="4" y="3" width="16" height="14" rx="2" />
      <path d="M7 17v4M12 17v4M17 17v4" />
      <path d="M8 7h8v5h-2v2h-4v-2H8z" />
    </>
  ),
  wifi: (
    <>
      <path d="M3 9.5a13 13 0 0 1 18 0M6 13a8.5 8.5 0 0 1 12 0M9 16.5a4 4 0 0 1 6 0" />
      <circle cx="12" cy="20" r="1" />
    </>
  ),
  audio: (
    <>
      <path d="M4 9.5h3l4.5-3.5v12L7 14.5H4z" />
      <path d="M15 9a4.5 4.5 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  slot: (
    <>
      <rect x="2" y="8" width="20" height="8" rx="1.5" />
      <path d="M5 10.5h8M16 10.5h3M5 13.5h3M7 16v2M17 16v2" />
    </>
  ),
  debug: (
    <>
      <circle cx="5" cy="12" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="15" cy="12" r="2" />
      <circle cx="20" cy="12" r="2" />
    </>
  ),
  led: (
    <>
      <path d="M9 14.5V12a5 5 0 1 1 6 0v2.5z" />
      <path d="M9.5 17h5M10.5 20h3M12 2v1.5M4.5 5l1 1M19.5 5l-1 1M3 11h1.5M19.5 11H21" />
    </>
  ),
  pins: (
    <>
      <rect x="3" y="7" width="18" height="10" rx="1.5" />
      <path d="M7 7v10M11 7v10M15 7v10M5 4v3M9 4v3M13 4v3M17 4v3M5 17v3M9 17v3M13 17v3M17 17v3" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path
        d="M7 9h.01M11 9h.01M15 9h.01M7 12h.01M11 12h.01M15 12h.01M7 15h.01M11 15h.01M15 15h.01"
        strokeWidth="2.6"
      />
    </>
  ),
  sensor: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
    </>
  ),
  gps: (
    <>
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  rfid: (
    <>
      <rect x="2.5" y="7" width="12" height="10" rx="2" />
      <path d="M6 10h4M6 13h5M16.5 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  camera: (
    <>
      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  keypad: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path
        d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"
        strokeWidth="2.6"
      />
    </>
  ),
  joystick: (
    <>
      <circle cx="12" cy="17" r="5" />
      <path d="M12 12V7M8 17h8" />
      <circle cx="12" cy="5" r="2.2" />
    </>
  ),
  oled: (
    <>
      <rect x="2.5" y="4" width="19" height="16" rx="2" />
      <path d="M6 9h5M6 13h3M13 9h5M13 13h5M13 17h3" />
    </>
  ),
  relay: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 9v6M7 9h3a2 2 0 0 1 0 4H7M14 15l4-6M18 9v6" />
    </>
  ),
  motor: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M9 15V9l3 3 3-3v6" />
    </>
  ),
  spark: (
    <>
      <path d="M11 2l1.9 5.4L18 9.3l-5.1 1.9L11 16.6l-1.9-5.4L4 9.3l5.1-1.9z" />
      <path d="M19 15l.7 2.1 2.1.7-2.1.7L19 21l-.7-2.5-2.1-.7 2.1-.7z" />
    </>
  ),
  send: <path d="M12 19V5M6 11l6-6 6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M4 12.5l5 5L20 6.5" />,
  warn: (
    <>
      <path d="M12 3l10 18H2z" />
      <path d="M12 10v4M12 17.5v.01" />
    </>
  ),
  missing: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5L21 21" />
    </>
  ),
  box: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </>
  ),
};

export function Icon({
  name,
  size = 24,
  ...rest
}: { name: string; size?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {PATHS[name] ?? PATHS.chip}
    </svg>
  );
}
