import type { ClassSession, TeachingUser } from './types';

export interface ClassSessionInfo {
  id: number;
  title: string;
  subject: string;
  product: string;
  batch: string | null;
  scheduledAt: number;
  durationMinutes: number;
  status: string;
  meetLink: string | null;
  recallBotId: string | null;
  topic: string | null;
  displayClassNumber: number | null;
  instructorName: string | null;
}

export interface RecordingInfo {
  id: number;
  status: string;
  durationSeconds: number | null;
  fileSize: number | null;
  errorMessage: string | null;
  createdAt: number;
}

// Full session roster — present and absent students alike, each with an
// explicit mode (present rows: online/offline; absent rows: no attendance row
// at all, present=false).
export interface RosterStudent {
  userId: number;
  name: string;
  email: string;
  present: boolean;
  mode: 'online' | 'offline';
  joinedAt: number | null;
  watchProgress: { secondsWatched: number; completedPercent: number } | null;
}

export interface HomeworkRow {
  id: number;
  title: string;
  dueAt: number;
  subject: string;
}

export interface GrantRow {
  id: number;
  userId: number | null;
  expiresAt: number;
  grantedBy: number;
  createdAt: number;
}

export interface UserOption {
  id: number;
  name: string;
  email: string;
}

export interface AnswerRow {
  id: number;
  body: string;
  createdAt: number;
  userId: number;
  userName: string;
  isStaff: boolean;
  isOwn: boolean;
}

export interface QuestionThread {
  id: number;
  body: string;
  createdAt: number;
  userId: number;
  userName: string;
  isStaff: boolean;
  isOwn: boolean;
  answers: AnswerRow[];
}

export interface MaterialInfo {
  id: number;
  title: string;
  type: string;
  fileName: string | null;
  fileSize: number | null;
  subject: string;
  createdAt: number;
}

export interface Props {
  classSession: ClassSessionInfo;
  rawSession: ClassSession;
  teachingUsers: TeachingUser[];
  recording: RecordingInfo | null;
  roster: RosterStudent[];
  grants: GrantRow[];
  allUsers: UserOption[];
  initialThreads: QuestionThread[];
  currentUserId: number;
  initialMaterials: MaterialInfo[];
  homework: HomeworkRow[];
}
