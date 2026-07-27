import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

/* Icon paths are taken from the design handoff (hand-drawn 24x24, stroke 2-2.4,
   round caps). Colors are parametrized via currentColor. */
function icon(node: ReactNode) {
  return function Icon({ size = 24, ...rest }: IconProps) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true" {...rest}>
        {node}
      </svg>
    );
  };
}

const stroke = {
  stroke: "currentColor",
  fill: "none",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export const IconDumbbell = icon(
  <>
    <rect x="1.5" y="9" width="3.2" height="6" rx="1.3" fill="currentColor" />
    <rect x="5.3" y="7" width="3.2" height="10" rx="1.3" fill="currentColor" />
    <rect x="15.5" y="7" width="3.2" height="10" rx="1.3" fill="currentColor" />
    <rect x="19.3" y="9" width="3.2" height="6" rx="1.3" fill="currentColor" />
    <rect x="9" y="10.6" width="6" height="2.8" rx="1.2" fill="currentColor" />
  </>,
);

export const IconCamera = icon(
  <>
    <path
      d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8A1.5 1.5 0 0 1 10.55 3.5h2.9a1.5 1.5 0 0 1 1.25.7L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-9z"
      {...stroke}
      strokeWidth="2"
    />
    <circle cx="12" cy="13" r="3.4" {...stroke} strokeWidth="2" />
  </>,
);

export const IconGeoPin = icon(
  <>
    <path
      d="M12 2.5a7 7 0 0 1 7 7c0 5-7 12.5-7 12.5S5 14.5 5 9.5a7 7 0 0 1 7-7z"
      {...stroke}
      strokeWidth="2"
    />
    <circle cx="12" cy="9.5" r="2.6" fill="currentColor" />
  </>,
);

export const IconGeoPinFilled = icon(
  <>
    <path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7z" fill="currentColor" />
    <circle cx="12" cy="9" r="2.6" fill="var(--icon-contrast, #fff)" />
  </>,
);

export const IconLock = icon(
  <>
    <rect x="5.5" y="10.5" width="13" height="9" rx="2.5" fill="currentColor" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconLockKeyhole = icon(
  <>
    <rect x="5.5" y="10.5" width="13" height="9" rx="2.5" {...stroke} strokeWidth="2" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...stroke} strokeWidth="2" />
    <circle cx="12" cy="14.6" r="1.5" fill="currentColor" />
  </>,
);

export const IconKey = icon(
  <>
    <circle cx="9" cy="12" r="4" {...stroke} strokeWidth="2.2" />
    <path d="M13 12h8M18 12v3.5M21 12v2.5" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconCheck = icon(
  <path d="M5.5 12.5l4.2 4.2L18.5 7.5" {...stroke} strokeWidth="2.6" />,
);

export const IconCheckBold = icon(<path d="M4.5 12.5l5 5L19.5 7" {...stroke} strokeWidth="3" />);

export const IconCheckCircle = icon(
  <>
    <circle cx="12" cy="12" r="10" fill="currentColor" />
    <path
      d="M8 12.5l2.6 2.6L16 9.5"
      {...stroke}
      stroke="var(--icon-contrast, #fff)"
      strokeWidth="2.6"
    />
  </>,
);

export const IconCross = icon(
  <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...stroke} strokeWidth="2.6" />,
);

export const IconClock = icon(
  <>
    <circle cx="12" cy="12" r="9" {...stroke} strokeWidth="2.2" />
    <path d="M12 7.5V12l3 2.5" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconLightning = icon(
  <path d="M13 2L5 13.5h5L9 22l8-11.5h-5L13 2z" fill="currentColor" />,
);

export const IconFire = icon(
  <path
    d="M12 2.5c2.3 3 6 5.6 6 9.9a6 6 0 0 1-12 0c0-2 .9-3.7 2.1-5.2.4 1.2 1.1 2.2 2 2.7-.3-2.5.6-5.3 1.9-7.4z"
    fill="currentColor"
  />,
);

export const IconStar = icon(
  <path
    d="M12 2.5l2.6 6.2 6.7.5-5.1 4.4 1.6 6.5L12 16.6l-5.8 3.5 1.6-6.5-5.1-4.4 6.7-.5L12 2.5z"
    fill="currentColor"
  />,
);

export const IconReply = icon(
  <path
    d="M9.5 5.5L4 11l5.5 5.5M4.4 11H14a5.5 5.5 0 015.5 5.5v1.2"
    {...stroke}
    strokeWidth="2.2"
  />,
);

export const IconSnowflake = icon(
  <>
    <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" {...stroke} strokeWidth="2.2" />
    <path
      d="M12 6.6l-2 -2M12 6.6l2 -2M12 17.4l-2 2M12 17.4l2 2M7.3 9.4l-2.7 .3M7.3 14.6l-2.7 -.3M16.7 9.4l2.7 .3M16.7 14.6l2.7 -.3"
      {...stroke}
      strokeWidth="2"
    />
  </>,
);

export const IconMedal = icon(
  <>
    <circle cx="12" cy="14.5" r="4.6" {...stroke} strokeWidth="2.2" />
    <path d="M8.5 3.5l2.3 5M15.5 3.5l-2.3 5" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconTrophy = icon(
  <>
    <path d="M7.5 4h9v3.6a4.5 4.5 0 0 1-9 0V4z" {...stroke} strokeWidth="2" />
    <path
      d="M7.5 5.2H5a2.6 2.6 0 0 0 2.9 3.4M16.5 5.2H19a2.6 2.6 0 0 1-2.9 3.4"
      {...stroke}
      strokeWidth="1.8"
    />
    <path d="M10.8 12h2.4v3h-2.4z" fill="currentColor" />
    <rect x="8.2" y="15.6" width="7.6" height="2.6" rx="1.2" fill="currentColor" />
  </>,
);

export const IconClipboard = icon(
  <>
    <rect x="8" y="3" width="8" height="4" rx="1.5" {...stroke} strokeWidth="2" />
    <path
      d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16"
      {...stroke}
      strokeWidth="2"
    />
  </>,
);

export const IconShare = icon(
  <>
    <path d="M12 15.2V3.8" {...stroke} strokeWidth="2.2" />
    <path d="M8.3 7.4L12 3.7l3.7 3.7" {...stroke} strokeWidth="2.2" />
    <path
      d="M5.6 13.4v5A2.6 2.6 0 0 0 8.2 21h7.6a2.6 2.6 0 0 0 2.6-2.6v-5"
      {...stroke}
      strokeWidth="2.2"
    />
  </>,
);

export const IconLink = icon(
  <>
    <path
      d="M10 13.5a4 4 0 0 0 6 .5l2.5-2.5a4 4 0 0 0-5.7-5.7L11.5 7"
      {...stroke}
      strokeWidth="2.2"
    />
    <path
      d="M14 10.5a4 4 0 0 0-6-.5L5.5 12.5a4 4 0 0 0 5.7 5.7l1.3-1.2"
      {...stroke}
      strokeWidth="2.2"
    />
  </>,
);

export const IconGlobe = icon(
  <>
    <circle cx="12" cy="12" r="9" {...stroke} strokeWidth="2" />
    <path
      d="M3.5 12h17M12 3.5c2.5 2.3 3.8 5.2 3.8 8.5s-1.3 6.2-3.8 8.5c-2.5-2.3-3.8-5.2-3.8-8.5s1.3-6.2 3.8-8.5z"
      {...stroke}
      strokeWidth="2"
    />
  </>,
);

export const IconRooms = icon(
  <>
    <rect x="3" y="3" width="8" height="8" rx="2.5" fill="currentColor" />
    <rect x="13" y="3" width="8" height="8" rx="2.5" fill="currentColor" />
    <rect x="3" y="13" width="8" height="8" rx="2.5" fill="currentColor" />
    <rect x="13" y="13" width="8" height="8" rx="2.5" fill="currentColor" opacity=".5" />
  </>,
);

export const IconPerson = icon(
  <>
    <circle cx="12" cy="8" r="4" fill="currentColor" />
    <rect x="4" y="14" width="16" height="7" rx="3.5" fill="currentColor" />
  </>,
);

export const IconSettings = icon(
  <>
    <circle cx="12" cy="12" r="3" {...stroke} strokeWidth="1.5" />
    <path
      d="M13.7654 2.15224C13.3978 2 12.9319 2 12 2C11.0681 2 10.6022 2 10.2346 2.15224C9.74457 2.35523 9.35522 2.74458 9.15223 3.23463C9.05957 3.45834 9.0233 3.7185 9.00911 4.09799C8.98826 4.65568 8.70226 5.17189 8.21894 5.45093C7.73564 5.72996 7.14559 5.71954 6.65219 5.45876C6.31645 5.2813 6.07301 5.18262 5.83294 5.15102C5.30704 5.08178 4.77518 5.22429 4.35436 5.5472C4.03874 5.78938 3.80577 6.1929 3.33983 6.99993C2.87389 7.80697 2.64092 8.21048 2.58899 8.60491C2.51976 9.1308 2.66227 9.66266 2.98518 10.0835C3.13256 10.2756 3.3397 10.437 3.66119 10.639C4.1338 10.936 4.43789 11.4419 4.43786 12C4.43783 12.5581 4.13375 13.0639 3.66118 13.3608C3.33965 13.5629 3.13248 13.7244 2.98508 13.9165C2.66217 14.3373 2.51966 14.8691 2.5889 15.395C2.64082 15.7894 2.87379 16.193 3.33973 17C3.80568 17.807 4.03865 18.2106 4.35426 18.4527C4.77508 18.7756 5.30694 18.9181 5.83284 18.8489C6.07289 18.8173 6.31632 18.7186 6.65204 18.5412C7.14547 18.2804 7.73556 18.27 8.2189 18.549C8.70224 18.8281 8.98826 19.3443 9.00911 19.9021C9.02331 20.2815 9.05957 20.5417 9.15223 20.7654C9.35522 21.2554 9.74457 21.6448 10.2346 21.8478C10.6022 22 11.0681 22 12 22C12.9319 22 13.3978 22 13.7654 21.8478C14.2554 21.6448 14.6448 21.2554 14.8477 20.7654C14.9404 20.5417 14.9767 20.2815 14.9909 19.902C15.0117 19.3443 15.2977 18.8281 15.781 18.549C16.2643 18.2699 16.8544 18.2804 17.3479 18.5412C17.6836 18.7186 17.927 18.8172 18.167 18.8488C18.6929 18.9181 19.2248 18.7756 19.6456 18.4527C19.9612 18.2105 20.1942 17.807 20.6601 16.9999C21.1261 16.1929 21.3591 15.7894 21.411 15.395C21.4802 14.8691 21.3377 14.3372 21.0148 13.9164C20.8674 13.7243 20.6602 13.5628 20.3387 13.3608C19.8662 13.0639 19.5621 12.558 19.5621 11.9999C19.5621 11.4418 19.8662 10.9361 20.3387 10.6392C20.6603 10.4371 20.8675 10.2757 21.0149 10.0835C21.3378 9.66273 21.4803 9.13087 21.4111 8.60497C21.3592 8.21055 21.1262 7.80703 20.6602 7C20.1943 6.19297 19.9613 5.78945 19.6457 5.54727C19.2249 5.22436 18.693 5.08185 18.1671 5.15109C17.9271 5.18269 17.6837 5.28136 17.3479 5.4588C16.8545 5.71959 16.2644 5.73002 15.7811 5.45096C15.2977 5.17191 15.0117 4.65566 14.9909 4.09794C14.9767 3.71848 14.9404 3.45833 14.8477 3.23463C14.6448 2.74458 14.2554 2.35523 13.7654 2.15224Z"
      {...stroke}
      strokeWidth="1.5"
    />
  </>,
);

export const IconMenuDots = icon(
  <>
    <circle cx="6" cy="12" r="1.9" fill="currentColor" />
    <circle cx="12" cy="12" r="1.9" fill="currentColor" />
    <circle cx="18" cy="12" r="1.9" fill="currentColor" />
  </>,
);

export const IconChevronDown = icon(<path d="M6 10l6 5 6-5" {...stroke} strokeWidth="2.4" />);

export const IconChevronLeft = icon(<path d="M14 6l-6 6 6 6" {...stroke} strokeWidth="2.4" />);

export const IconChevronRight = icon(<path d="M9 6l6 6-6 6" {...stroke} strokeWidth="2.4" />);

export const IconPlus = icon(<path d="M12 5v14M5 12h14" {...stroke} strokeWidth="2.6" />);

export const IconMinus = icon(<path d="M5 12h14" {...stroke} strokeWidth="2.6" />);

export const IconImage = icon(
  <>
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" {...stroke} strokeWidth="1.9" />
    <path d="M3.5 17l4.5-4.5 3.5 3.5 4-5 5 6" {...stroke} strokeWidth="1.9" />
  </>,
);

export const IconCloudOff = icon(
  <>
    <path
      d="M7.5 18a4.5 4.5 0 0 1-.4-9A5.5 5.5 0 0 1 17.8 10a3.75 3.75 0 0 1-.3 7.5"
      {...stroke}
      strokeWidth="2"
    />
    <path d="M4 4l16 16" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconLeave = icon(
  <>
    <path
      d="M14 7V5.5A1.5 1.5 0 0 0 12.5 4h-6A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20h6a1.5 1.5 0 0 0 1.5-1.5V17"
      {...stroke}
      strokeWidth="2.1"
    />
    <path d="M10 12h10M17 8.5l3.5 3.5L17 15.5" {...stroke} strokeWidth="2.1" />
  </>,
);

export const IconUserCheck = icon(
  <>
    <circle cx="9" cy="8" r="3.2" {...stroke} strokeWidth="1.9" />
    <path d="M3.5 19c.7-3 2.9-4.6 5.5-4.6s4.8 1.6 5.5 4.6" {...stroke} strokeWidth="1.9" />
    <path d="M15.5 9.5l1.8 1.8 3.2-3.6" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconExpand = icon(
  <path
    d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M20 9V5.5A1.5 1.5 0 0 0 18.5 4H15M4 15v3.5A1.5 1.5 0 0 0 5.5 20H9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15"
    {...stroke}
    strokeWidth="2"
  />,
);

export const IconInfo = icon(
  <>
    <circle cx="12" cy="12" r="9" {...stroke} strokeWidth="2" />
    <path d="M12 11v5" {...stroke} strokeWidth="2.4" />
    <circle cx="12" cy="7.6" r="1.4" fill="currentColor" />
  </>,
);

export const IconAlert = icon(
  <>
    <path d="M12 4.6 2.9 19.2h18.2L12 4.6Z" {...stroke} strokeWidth="2" strokeLinejoin="round" />
    <path d="M12 10.2v3.9" {...stroke} strokeWidth="2.4" />
    <circle cx="12" cy="16.8" r="1.3" fill="currentColor" />
  </>,
);

export const IconTarget = icon(
  <>
    <circle cx="12" cy="12" r="9" {...stroke} strokeWidth="2" />
    <circle cx="12" cy="12" r="5" {...stroke} strokeWidth="2" />
    <circle cx="12" cy="12" r="1.7" fill="currentColor" />
  </>,
);

export const IconUsers = icon(
  <>
    <circle cx="8.5" cy="8" r="3.3" {...stroke} strokeWidth="1.9" />
    <path d="M3.4 18.6c.6-2.9 2.6-4.6 5.1-4.6s4.5 1.7 5.1 4.6" {...stroke} strokeWidth="1.9" />
    <path d="M15.4 5.5a3 3 0 0 1 0 5.7M16.6 14.2c1.9.2 3.4 1.6 4 4" {...stroke} strokeWidth="1.9" />
  </>,
);

export const IconCalendar = icon(
  <>
    <rect x="4" y="5" width="16" height="15" rx="2.6" {...stroke} strokeWidth="2" />
    <path d="M4 9.3h16M8 3.5v3.4M16 3.5v3.4" {...stroke} strokeWidth="2" />
  </>,
);

export const IconActivity = icon(
  <path d="M3 12.5h3.7l2.4-6.5 3.8 12 2.5-5.5H21" {...stroke} strokeWidth="2.2" />,
);

export const IconAt = icon(
  <>
    <circle cx="12" cy="12" r="4" {...stroke} strokeWidth="2.1" />
    <path d="M16 12v1.2a2.8 2.8 0 0 0 5.5.7A9.8 9.8 0 1 0 18 19" {...stroke} strokeWidth="2.1" />
  </>,
);

export const IconDownload = icon(
  <>
    <path d="M12 3v11M7.5 10.5 12 15l4.5-4.5" {...stroke} strokeWidth="2.2" />
    <path d="M5 19h14" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconBell = icon(
  <>
    <path
      d="M6.5 10a5.5 5.5 0 0 1 11 0c0 5 2.2 5.6 2.2 7H4.3c0-1.4 2.2-2 2.2-7Z"
      {...stroke}
      strokeWidth="2"
    />
    <path d="M9.5 20h5" {...stroke} strokeWidth="2.2" />
  </>,
);

export const IconTelegram = icon(
  <path
    d="M21 4 3.8 10.6c-1.2.5-1.2 1.2-.2 1.5l4.4 1.4 1.7 5.2c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.1-2 4.5 3.3c.8.5 1.4.3 1.6-.8L22.5 5c.3-1.3-.5-1.8-1.5-1Zm-11.5 9.2 8.9-5.6c.4-.3.8-.1.5.2l-7.3 6.6-.3 3.1-1.8-4.3Z"
    fill="currentColor"
  />,
);

export const IconLogout = icon(
  <>
    <path
      d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10"
      {...stroke}
      strokeWidth="2.1"
    />
    <path d="M13 8.5 16.5 12 13 15.5M8.5 12h8" {...stroke} strokeWidth="2.1" />
  </>,
);

export const IconSparkles = icon(
  <>
    <path d="M12 3l1.7 4.4L18 9l-4.3 1.6L12 15l-1.7-4.4L6 9l4.3-1.6L12 3z" fill="currentColor" />
    <path d="M18.4 13.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" fill="currentColor" />
  </>,
);

/* A lens inside a rotation ring: the camera body made the old glyph unreadable at 20px.
   The arrow heads are chevrons, so the whole glyph stays round-cornered. */
export const IconCameraFlip = icon(
  <>
    <circle cx="12" cy="12" r="3.7" {...stroke} strokeWidth="2.1" />
    <path d="M4.5 8.6A8.3 8.3 0 0 1 19.2 8.1" {...stroke} strokeWidth="2.1" />
    <path d="M15.6 8.6l3.7-.4.5-3.7" {...stroke} strokeWidth="2.1" />
    <path d="M19.5 15.4A8.3 8.3 0 0 1 4.8 15.9" {...stroke} strokeWidth="2.1" />
    <path d="M8.4 15.4l-3.7.4-.5 3.7" {...stroke} strokeWidth="2.1" />
  </>,
);

export const IconSliders = icon(
  <>
    <path d="M5 4v5M5 15v5M12 4v3M12 13v7M19 4v9M19 19v1" {...stroke} strokeWidth="2.2" />
    <circle cx="5" cy="12" r="2.4" {...stroke} strokeWidth="2" />
    <circle cx="12" cy="10" r="2.4" {...stroke} strokeWidth="2" />
    <circle cx="19" cy="16" r="2.4" {...stroke} strokeWidth="2" />
  </>,
);

export const IconHeart = icon(
  <path
    d="M12 20.2s-7.5-4.5-7.5-9.7a4.3 4.3 0 0 1 7.5-2.9 4.3 4.3 0 0 1 7.5 2.9c0 5.2-7.5 9.7-7.5 9.7z"
    {...stroke}
    strokeWidth="1.9"
  />,
);

export const IconHeartFilled = icon(
  <path
    d="M12 20.2s-7.5-4.5-7.5-9.7a4.3 4.3 0 0 1 7.5-2.9 4.3 4.3 0 0 1 7.5 2.9c0 5.2-7.5 9.7-7.5 9.7z"
    fill="currentColor"
  />,
);

export const IconComment = icon(
  <path
    d="M20.5 11.8c0 4-3.8 7.2-8.5 7.2-1 0-2-.15-2.9-.4L4 20l1.4-3.6A6.9 6.9 0 0 1 3.5 11.8c0-4 3.8-7.2 8.5-7.2s8.5 3.2 8.5 7.2z"
    {...stroke}
    strokeWidth="1.9"
  />,
);

export const IconTrash = icon(
  <>
    <path d="M4 6.5h16M9.5 6.5V4.8h5v1.7" {...stroke} strokeWidth="1.9" />
    <path d="M6.5 6.5l1 12.2h9l1-12.2" {...stroke} strokeWidth="1.9" />
  </>,
);

export const IconSend = icon(
  <path d="M4.5 12L20 4.5l-4 15.5-4.5-5.5-7-2.5z" {...stroke} strokeWidth="1.9" />,
);

export const IconSunrise = icon(
  <>
    <path d="M12 4.5v3M5.5 8.5l2 2M18.5 8.5l-2 2" {...stroke} strokeWidth="1.9" />
    <path d="M7.5 17a4.5 4.5 0 0 1 9 0" {...stroke} strokeWidth="1.9" />
    <path d="M3.5 17h17" {...stroke} strokeWidth="1.9" />
  </>,
);

export const IconMoon = icon(
  <path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.3 8.3 0 1 0 10.5 10.5z" {...stroke} strokeWidth="1.9" />,
);
