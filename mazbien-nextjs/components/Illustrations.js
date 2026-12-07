const ORANGE = "#e8742a";
const CORAL = "#f28c7b";
const BEIGE = "#f7ebdd";
const CREAM = "#fff8f0";
const INK = "#5c2a1c";

export function HeroIllustration() {
  return (
    <svg
      role="img"
      aria-label="A small team looking over a training plan"
      width="180"
      height="148"
      viewBox="0 0 180 148"
    >
      <rect x="8" y="18" width="164" height="118" rx="22" fill={CREAM} stroke={CORAL} strokeWidth="2" />
      <circle cx="142" cy="42" r="16" fill={CORAL} />
      <circle cx="128" cy="36" r="6" fill={ORANGE} />
      <rect x="28" y="78" width="72" height="40" rx="8" fill={BEIGE} stroke={INK} strokeWidth="1.5" />
      <path d="M36 90h40M36 98h32M36 106h24" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" />
      <circle cx="58" cy="62" r="10" fill={BEIGE} stroke={INK} strokeWidth="1.5" />
      <path d="M44 92c2-12 28-12 30 0" fill={ORANGE} />
      <circle cx="96" cy="58" r="10" fill={BEIGE} stroke={INK} strokeWidth="1.5" />
      <path d="M82 94c2-14 28-14 30 0" fill={CORAL} />
      <circle cx="128" cy="66" r="9" fill={BEIGE} stroke={INK} strokeWidth="1.5" />
      <path d="M116 96c2-12 24-12 26 0" fill={ORANGE} />
      <rect x="118" y="108" width="28" height="8" rx="3" fill={CORAL} />
    </svg>
  );
}

const STEP_GLYPHS = [
  <g key="org">
    <path d="M8 28V14l10-7 10 7v14" fill={BEIGE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    <rect x="14" y="18" width="6" height="6" rx="1" fill={ORANGE} />
    <rect x="16" y="24" width="4" height="4" fill={CORAL} />
  </g>,
  <g key="ask">
    <path d="M6 8h20a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H14l-6 5v-5H6a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill={CREAM} stroke={INK} strokeWidth="1.5" transform="translate(4 4)" />
    <circle cx="14" cy="16" r="1.3" fill={ORANGE} />
    <circle cx="18" cy="16" r="1.3" fill={ORANGE} />
    <circle cx="22" cy="16" r="1.3" fill={ORANGE} />
  </g>,
  <g key="draft">
    <rect x="9" y="6" width="16" height="22" rx="2" fill={CREAM} stroke={INK} strokeWidth="1.5" />
    <path d="M13 12h8M13 16h8M13 20h5" stroke={ORANGE} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M22 22l6 2-2 3z" fill={CORAL} stroke={INK} strokeWidth="1" />
  </g>,
  <g key="review">
    <rect x="8" y="6" width="18" height="22" rx="2" fill={BEIGE} stroke={INK} strokeWidth="1.5" />
    <path d="M13 16l3 3 6-7" fill="none" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </g>,
  <g key="book">
    <rect x="7" y="8" width="22" height="20" rx="3" fill={CREAM} stroke={INK} strokeWidth="1.5" />
    <path d="M7 14h22" stroke={CORAL} strokeWidth="2" />
    <circle cx="14" cy="21" r="1.6" fill={ORANGE} />
    <circle cx="20" cy="21" r="1.6" fill={ORANGE} />
    <circle cx="26" cy="21" r="1.6" fill={CORAL} />
  </g>,
];

export function StepGlyph({ index }) {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <circle cx="18" cy="18" r="17" fill={BEIGE} />
      {STEP_GLYPHS[index]}
    </svg>
  );
}

export function EmptyAssessmentsArt() {
  return (
    <svg role="img" aria-label="An empty folder" width="72" height="56" viewBox="0 0 72 56">
      <path d="M6 16h18l6-8h36v40H6z" fill={BEIGE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M6 24h60v24H6z" fill={CREAM} stroke={INK} strokeWidth="1.5" />
      <path d="M22 36h28" stroke={CORAL} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptySessionsArt() {
  return (
    <svg role="img" aria-label="An empty calendar" width="64" height="56" viewBox="0 0 64 56">
      <rect x="6" y="10" width="52" height="40" rx="6" fill={CREAM} stroke={INK} strokeWidth="1.5" />
      <path d="M6 20h52" stroke={CORAL} strokeWidth="3" />
      <path d="M20 6v8M44 6v8" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" />
      <path d="M22 36h20" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyQueueArt() {
  return (
    <svg role="img" aria-label="An empty tray" width="72" height="52" viewBox="0 0 72 52">
      <path d="M8 18h56l-6 22H14z" fill={BEIGE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 18l8-10h40l8 10" fill={CREAM} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M28 32h16" stroke={CORAL} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SignInRibbon() {
  return (
    <svg width="360" height="36" viewBox="0 0 360 36" aria-hidden="true" focusable="false">
      <circle cx="22" cy="18" r="5" fill={CORAL} />
      <circle cx="40" cy="18" r="3" fill={ORANGE} />
      <circle cx="54" cy="18" r="2" fill={CORAL} />
      <path d="M70 24c8-12 22-12 30 0" fill="none" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" />
      <circle cx="306" cy="16" r="4" fill={CORAL} />
      <circle cx="322" cy="20" r="6" fill={ORANGE} />
      <circle cx="340" cy="14" r="3" fill={CORAL} />
    </svg>
  );
}
