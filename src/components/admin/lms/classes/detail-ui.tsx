'use client';

import { SURFACE, SURFACE_ALT, BORDER, MUTED, SLATE, RED, RED_HOVER, RED_DARK, OK, OK_BG, WARN, WARN_BG, INFO, INFO_BG, R_MD, R_LG, R_PILL, SHADOW_SM, FONT_HEADING, T_SM } from '../lms-shared';

// ─── Local styles (hover / focus-visible — inline style props can't express
//     pseudo-classes, so this scoped stylesheet fills that gap using the same
//     imported tokens as everything else in this file) ────────────────────────

export const LOCAL_STYLES = `
  .cdc-iconbtn { transition: background-color .15s, color .15s; }
  .cdc-iconbtn:hover:not(:disabled) { background: ${SURFACE_ALT}; }
  .cdc-iconbtn.cdc-danger:hover:not(:disabled) { background: ${RED}14; color: ${RED}; }
  .cdc-link { transition: color .15s; }
  .cdc-link:hover { color: ${RED_DARK}; }
  .cdc-btn-primary { transition: background-color .15s; }
  .cdc-btn-primary:hover:not(:disabled) { background: ${RED_HOVER}; }
  .cdc-input:hover { border-color: ${MUTED}; }
  .cdc-iconbtn:focus-visible, .cdc-link:focus-visible, .cdc-btn-primary:focus-visible,
  .cdc-input:focus-visible, .cdc-pick-row:focus-visible, .cdc-back:focus-visible {
    outline: 2px solid ${RED}; outline-offset: 2px;
  }
  .cdc-back { transition: background-color .15s; }
  .cdc-back:hover { background: ${SURFACE_ALT}; }
  .cdc-pick-row { transition: background-color .15s, border-color .15s; }
  .cdc-pick-row:hover:not(:disabled) { background: ${SURFACE}; border-color: ${BORDER}; }
`;

// ─── Helpers ─────────────────────────────────────────────────────────────────

export const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  draft:     { bg: SURFACE_ALT, color: MUTED },
  scheduled: { bg: INFO_BG,     color: INFO },
  live:      { bg: OK_BG,       color: OK },
  completed: { bg: OK_BG,       color: OK },
  cancelled: { bg: `${RED}14`,  color: RED },
};

export const RECORDING_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  pending:    { bg: WARN_BG,    color: WARN },
  processing: { bg: INFO_BG,    color: INFO },
  available:  { bg: OK_BG,      color: OK },
  failed:     { bg: `${RED}14`, color: RED },
  expired:    { bg: SURFACE_ALT, color: MUTED },
};

export function Pill({ children, bg, color }: { children: React.ReactNode; bg: string; color: string }) {
  return (
    <span
      style={{
        display: 'inline-block', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em',
        fontWeight: 600, padding: '2px 9px', borderRadius: R_PILL, background: bg, color,
      }}
    >
      {children}
    </span>
  );
}

export function statusBadge(status: string) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.draft;
  return <Pill bg={s.bg} color={s.color}>{status}</Pill>;
}

export function recordingStatusBadge(status: string) {
  const s = RECORDING_STATUS_STYLE[status] ?? RECORDING_STATUS_STYLE.expired;
  return <Pill bg={s.bg} color={s.color}>{status}</Pill>;
}

export const sectionLabel: React.CSSProperties = {
  fontFamily: FONT_HEADING, fontSize: T_SM, textTransform: 'uppercase', letterSpacing: '0.08em',
  color: MUTED, fontWeight: 600, margin: 0,
};

export const cardStyle: React.CSSProperties = {
  background: SURFACE, borderRadius: R_LG, border: `1px solid ${BORDER}`, boxShadow: SHADOW_SM,
};

export const inputStyle: React.CSSProperties = {
  fontSize: T_SM, border: `1px solid ${BORDER}`, borderRadius: R_MD, padding: '7px 10px',
  color: SLATE, background: SURFACE, outline: 'none',
};
