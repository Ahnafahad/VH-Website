import { RED, SURFACE_ALT, SHADOW_SM, RED_HOVER } from '../tokens';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ClassSession {
  id: number;
  scheduleId: number | null;
  title: string;
  description: string | null;
  subject: string;
  product: string;
  batch: string | null;
  scheduledAt: number;
  durationMinutes: number;
  status: string;
  meetLink: string | null;
  googleEventId: string | null;
  recallBotId: string | null;
  instructorId: number | null;
  topic: string | null;
  classNumber: number | null;
  displayClassNumber: number | null;
  createdBy: number;
  createdAt: number;
  // Per-class counts added by GET /api/lms/admin/classes (absent on rows
  // returned by POST/PATCH, hence optional).
  materialCount?: number;
  homeworkCount?: number;
  attendanceCount?: number;
  recordingStatus?: string | null;
}

export interface ClassSchedule {
  id: number;
  titleTemplate: string;
  subject: string;
  product: string;
  batch: string | null;
  dayOfWeek: number;
  timeOfDay: string;
  durationMinutes: number;
  active: boolean;
  createdBy: number;
  createdAt: number;
}

export interface Props {
  initialSessions: ClassSession[];
  initialSchedules: ClassSchedule[];
  teachingUsers: TeachingUser[];
}

export interface TeachingUser {
  id: number;
  name: string;
}

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const STATUSES = ['draft', 'scheduled', 'live', 'completed', 'cancelled'];

// Hover/focus-visible states for the custom (non-shared) interactive elements
// in this file. Inline `style` objects can't express pseudo-classes, so these
// are applied via className alongside the base inline styles.
export const INTERACTIVE_CSS = `
.lms-cc-focus:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }
.lms-cc-bordered:hover { background: ${SURFACE_ALT}; border-color: ${RED}; }
.lms-cc-text:hover { color: ${RED_HOVER}; }
.lms-cc-icon:hover { background: ${SURFACE_ALT}; color: ${RED}; }
.lms-cc-row:hover { box-shadow: ${SHADOW_SM}; border-color: ${RED_HOVER}44; }
`;
