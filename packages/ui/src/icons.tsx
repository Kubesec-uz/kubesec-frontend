import type { SVGProps } from "react";

/** Icons copied path-for-path from design/source. All are decorative (aria-hidden). */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 16, strokeWidth = 1.8, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const LearnIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2 9l10-5 10 5-10 5z" />
    <path d="M6 11v5c3 2 9 2 12 0v-5" />
  </Svg>
);
/** "Sinfxona" (v2 app nav). */
export const ClassroomIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 21h18M5 21V9l7-5 7 5v12" />
    <path d="M10 21v-5h4v5" />
  </Svg>
);
/** "Jonli darslar" (v2 app nav). */
export const LiveIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="2" />
    <path d="M8 16a6 6 0 010-8M16 8a6 6 0 010 8M5 19a10 10 0 010-14M19 5a10 10 0 010 14" />
  </Svg>
);
export const PracticeIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M7 9l3 3-3 3M12 15h5" />
  </Svg>
);
export const FlagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </Svg>
);
export const CommunityIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 100-6M21 20c0-2-1.5-4-4-4.6" />
  </Svg>
);
export const BellIcon = (p: IconProps) => (
  <Svg size={20} {...p}>
    <path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8" />
    <path d="M10 21h4" />
  </Svg>
);
export const SearchIcon = (p: IconProps) => (
  <Svg strokeWidth={2} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </Svg>
);
export const VideoIcon = (p: IconProps) => (
  <Svg size={18} {...p}>
    <rect x="3" y="6" width="13" height="12" rx="2" />
    <path d="M16 10l5-3v10l-5-3" />
  </Svg>
);
export const TerminalIcon = (p: IconProps) => (
  <Svg size={18} {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M7 9l3 3-3 3" />
  </Svg>
);
export const CertificateIcon = (p: IconProps) => (
  <Svg size={18} {...p}>
    <circle cx="12" cy="9" r="5" />
    <path d="M9 13.5L8 21l4-2 4 2-1-7.5" />
  </Svg>
);
/** The feedback button and its admin section (step 22): a speech bubble with an exclamation mark. */
export const FeedbackIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 5h16v11h-9l-4 4v-4H4z" />
    <path d="M12 8v3M12 13.2v.1" />
  </Svg>
);
export const BookIcon = (p: IconProps) => (
  <Svg size={18} {...p}>
    <path d="M4 5h11a3 3 0 013 3v12H7a3 3 0 01-3-3z" />
  </Svg>
);
export const UserIcon = (p: IconProps) => (
  <Svg size={14} strokeWidth={2} {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
  </Svg>
);
/** Not in the design: used only by the mobile menu buttons (compact header, admin drawer). */
export const MenuIcon = (p: IconProps) => (
  <Svg size={20} strokeWidth={2} {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Svg>
);
export const CloseIcon = (p: IconProps) => (
  <Svg size={20} strokeWidth={2} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

/** LabStates: a condition met, a condition failed, the terminal reconnecting. */
export const CheckIcon = (p: IconProps) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M20 6L9 17l-5-5" />
  </Svg>
);

export const CrossIcon = (p: IconProps) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M18 6L6 18M6 6l12 12" />
  </Svg>
);

export const SignalIcon = (p: IconProps) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0" />
    <path d="M12 19.5v.5" />
  </Svg>
);
/** Labs board: a lab card's minutes. */
export const ClockIcon = (p: IconProps) => (
  <Svg size={14} strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
);
/** Labs board: "TEZ KUNDA" tracks. */
export const LockIcon = (p: IconProps) => (
  <Svg size={14} strokeWidth={2} {...p}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </Svg>
);
