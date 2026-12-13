import type {
  DashboardData,
  DashboardAssignment,
  DashboardAnnouncement,
  DashboardWeekClass,
  DashboardRecentClass,
} from '@/lib/lms/dashboard-data';
import type { UserProduct } from '@/lib/db/schema';

export type PreviewState = 'empty' | 'normal' | 'heavy' | 'worst';

export interface PreviewFixture {
  data: DashboardData;
  userName: string;
  studentId: string;
  products: UserProduct[];
  activeProduct: UserProduct;
}

const H = 3_600_000;
const D = 24 * H;
const NOW = Date.now();
const at = (days: number, hour: number) => {
  const d = new Date(NOW + days * D);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
};
// "Next class" is always 3 hours ahead, so screenshots never show an expired countdown.
const soon = () => NOW + 3 * H;

const emptyData: DashboardData = {
  hasAccess: true,
  lastClass: null,
  nextClass: null,
  weekClasses: [],
  assignments: [],
  upcomingTests: [],
  announcements: [],
  results: { latest: null, history: [] },
  classPulse: { attendanceRate: null, attendedCount: 0, completedCount: 0, recentClasses: [], resumeTarget: null },
  games: { vocab: null, math: null, accounting: null },
  momentum: { streakDays: 0, homeworkDue: 0, testsOpenNow: 0, unwatchedRecordings: 0 },
  subjects: [
    { subject: 'english', pendingHomeworkCount: 0, lectureSheetCount: 0 },
    { subject: 'math', pendingHomeworkCount: 0, lectureSheetCount: 0 },
    { subject: 'analytical', pendingHomeworkCount: 0, lectureSheetCount: 0 },
  ],
};

const weekClasses: DashboardWeekClass[] = [
  { id: 11, title: 'Algebra: Inequalities and Modulus', subject: 'math', scheduledAt: at(-3, 18), durationMinutes: 90, status: 'completed' },
  { id: 12, title: 'Reading Comprehension: Inference', subject: 'english', scheduledAt: at(-1, 18), durationMinutes: 90, status: 'completed' },
  { id: 13, title: 'Analytical: Seating Arrangements', subject: 'analytical', scheduledAt: soon(), durationMinutes: 90, status: 'scheduled' },
  { id: 14, title: 'Geometry: Circles and Tangents', subject: 'math', scheduledAt: at(1, 18), durationMinutes: 90, status: 'scheduled' },
  { id: 15, title: 'Vocabulary in Context', subject: 'english', scheduledAt: at(3, 18), durationMinutes: 60, status: 'scheduled' },
];

const recent = (items: Array<[number, string, string, number, number | null]>): DashboardRecentClass[] =>
  items.map(([id, title, subject, days, num], i) => ({
    id,
    title,
    subject,
    scheduledAt: at(days, 18),
    classNumber: num,
    materials: i === 0 ? [{ id: id * 10, title: 'Lecture Sheet', type: 'pdf' }] : [],
    recording: { status: 'ready' },
    watch: i === 1 ? { completedPercent: 40, lastPositionSeconds: 1500 } : null,
  }));

const normalData: DashboardData = {
  hasAccess: true,
  lastClass: {
    id: 12,
    title: 'Reading Comprehension: Inference',
    subject: 'english',
    scheduledAt: at(-1, 18),
    durationMinutes: 90,
    status: 'completed',
    materials: [{ id: 120, title: 'Lecture Sheet 12', type: 'pdf', blobUrl: '#', fileName: 'english-12.pdf' }],
    recording: { status: 'ready' },
  },
  nextClass: {
    id: 13,
    title: 'Analytical: Seating Arrangements',
    subject: 'analytical',
    scheduledAt: soon(),
    durationMinutes: 90,
    status: 'scheduled',
    joinOpen: false,
    meetLink: null,
  },
  weekClasses,
  assignments: [
    { id: 1, title: 'Algebra Problem Set 7', description: 'Inequalities, modulus and quadratics. 20 problems.', subject: 'math', dueAt: at(2, 23), classSessionId: 11, mySubmission: 'pending' },
    { id: 2, title: 'Reading Passage Practice', description: 'Three passages with inference questions.', subject: 'english', dueAt: at(4, 23), classSessionId: 12, mySubmission: 'pending' },
  ],
  upcomingTests: [
    {
      id: 5, slug: 'iba-mock-6', title: 'IBA Mock 6', bucket: 'mock', syllabus: 'Math, English, Analytical',
      windows: [{ id: 51, mode: 'scheduled', opensAt: at(5, 10), closesAt: at(5, 13), durationMinutes: 120, state: 'upcoming' }],
      myAttempt: null,
    },
  ],
  announcements: [
    { id: 1, title: 'Class timing change on Friday', body: 'Friday analytical class moves to 9 PM. The Meet link stays the same.', pinned: true, createdAt: at(-1, 12) },
    { id: 2, title: 'Mock 6 syllabus released', body: 'Chapters 1 to 14 of Math, plus all reading skills covered so far.', pinned: false, createdAt: at(-2, 12) },
  ],
  results: {
    latest: {
      testId: 4, slug: 'iba-mock-5', title: 'IBA Mock 5', bucket: 'mock',
      totalScore: 71.5, totalMarks: 100, percentage: 71.5, rank: 14, totalStudents: 86, percentile: 85,
      submittedAt: at(-4, 14),
      sections: [
        { title: 'Math', score: 28, maxScore: 40, correct: 30, wrong: 8 },
        { title: 'English', score: 30.5, maxScore: 40, correct: 33, wrong: 6 },
        { title: 'Analytical', score: 13, maxScore: 20, correct: 14, wrong: 4 },
      ],
    },
    history: [
      { testId: 4, slug: 'iba-mock-5', title: 'IBA Mock 5', bucket: 'mock', totalScore: 71.5, totalMarks: 100, percentage: 71.5, rank: 14, totalStudents: 86, percentile: 85, submittedAt: at(-4, 14) },
      { testId: 3, slug: 'iba-mock-4', title: 'IBA Mock 4', bucket: 'mock', totalScore: 66, totalMarks: 100, percentage: 66, rank: 22, totalStudents: 84, percentile: 74, submittedAt: at(-18, 14) },
      { testId: 2, slug: 'iba-mock-3', title: 'IBA Mock 3', bucket: 'mock', totalScore: 58.5, totalMarks: 100, percentage: 58.5, rank: 31, totalStudents: 80, percentile: 61, submittedAt: at(-32, 14) },
    ],
  },
  classPulse: {
    attendanceRate: 88,
    attendedCount: 14,
    completedCount: 16,
    recentClasses: recent([
      [12, 'Reading Comprehension: Inference', 'english', -1, 16],
      [11, 'Algebra: Inequalities and Modulus', 'math', -3, 15],
      [10, 'Analytical: Syllogisms', 'analytical', -5, 14],
    ]),
    resumeTarget: { sessionId: 11, title: 'Algebra: Inequalities and Modulus', completedPercent: 40 },
  },
  games: {
    vocab: { totalPoints: 1840, streakDays: 4, masteredCount: 212, totalTracked: 480 },
    math: { bestScore: 18, overallAccuracy: 76, totalGames: 23 },
    accounting: null,
  },
  momentum: { streakDays: 4, homeworkDue: 2, testsOpenNow: 0, unwatchedRecordings: 1 },
  subjects: [
    { subject: 'english', pendingHomeworkCount: 1, lectureSheetCount: 12 },
    { subject: 'math', pendingHomeworkCount: 1, lectureSheetCount: 15 },
    { subject: 'analytical', pendingHomeworkCount: 0, lectureSheetCount: 9 },
  ],
};

const LONG = 'Quantitative Reasoning and Data Sufficiency: Advanced Permutations, Combinations, Probability and Number Theory Problem Set';
const heavyAssignments: DashboardAssignment[] = Array.from({ length: 12 }, (_, i) => ({
  id: 100 + i,
  title: i % 3 === 0 ? `${LONG} ${i + 1}` : `Homework ${i + 1}: ${['Algebra', 'Reading Passages', 'Logical Deduction', 'Journal Entries'][i % 4]}`,
  description: 'Complete all questions and upload a clear photo or PDF of your handwritten working before the deadline. Late work is not marked.',
  subject: ['math', 'english', 'analytical', 'accounting'][i % 4],
  dueAt: at(i - 2, 23),
  classSessionId: null,
  mySubmission: (i % 5 === 4 ? { status: 'submitted' } : 'pending') as DashboardAssignment['mySubmission'],
}));

const heavyAnnouncements: DashboardAnnouncement[] = Array.from({ length: 8 }, (_, i) => ({
  id: 200 + i,
  title: i % 2 === 0 ? 'Important: revised schedule, venue and Meet link for all IBA and FBS batches this month' : `Reminder ${i + 1}`,
  body: 'Please read this carefully. '.repeat(i % 2 === 0 ? 12 : 2) + 'Contact the admin desk on WhatsApp for any questions about enrolment, payment or class access.',
  pinned: i === 0,
  createdAt: at(-i, 12),
}));

const heavyData: DashboardData = {
  ...normalData,
  nextClass: {
    id: 13,
    title: 'Analytical Reasoning: Seating Arrangements, Blood Relations, Directions and Data Sufficiency Combined Revision Class',
    subject: 'analytical',
    scheduledAt: soon(),
    durationMinutes: 150,
    status: 'scheduled',
    joinOpen: false,
    meetLink: null,
  },
  weekClasses: [
    ...weekClasses,
    { id: 16, title: 'Financial Accounting: Adjusting Entries and Trial Balance Rectification', subject: 'accounting', scheduledAt: at(2, 16), durationMinutes: 90, status: 'scheduled' },
    { id: 17, title: 'Business Studies: Marketing Mix', subject: 'business_studies', scheduledAt: at(2, 20), durationMinutes: 90, status: 'scheduled' },
  ],
  assignments: heavyAssignments,
  announcements: heavyAnnouncements,
  upcomingTests: [
    ...normalData.upcomingTests,
    {
      id: 6, slug: 'fbs-diagnostic', title: 'FBS Full-Length Diagnostic Assessment: Accounting, Economics and Business Studies', bucket: 'diagnostic', syllabus: LONG,
      windows: [
        { id: 61, mode: 'scheduled', opensAt: at(0, 10), closesAt: at(1, 22), durationMinutes: 180, state: 'open' },
        { id: 62, mode: 'scheduled', opensAt: at(7, 10), closesAt: at(8, 22), durationMinutes: 180, state: 'upcoming' },
      ],
      myAttempt: null,
    },
  ],
  results: {
    latest: {
      ...normalData.results.latest!,
      title: 'IBA Comprehensive Full-Length Mock Examination 5 (Math, English and Analytical, Revised Syllabus)',
      sections: [
        { title: 'Mathematics and Quantitative Reasoning', score: 28, maxScore: 40, correct: 30, wrong: 8 },
        { title: 'English: Grammar, Vocabulary and Reading Comprehension', score: 30.5, maxScore: 40, correct: 33, wrong: 6 },
        { title: 'Analytical Ability', score: 13, maxScore: 20, correct: 14, wrong: 4 },
        { title: 'Data Sufficiency', score: 6, maxScore: 10, correct: 6, wrong: 3 },
      ],
    },
    history: normalData.results.history,
  },
  classPulse: {
    ...normalData.classPulse,
    recentClasses: recent([
      [12, 'Reading Comprehension: Inference, Tone and Author Purpose in Long Passages', 'english', -1, 16],
      [11, 'Algebra: Inequalities, Modulus and Absolute Value Equations Revision', 'math', -3, 15],
      [10, 'Analytical: Syllogisms', 'analytical', -5, 14],
      [9, 'Financial Accounting: Journal and Ledger', 'accounting', -7, 13],
      [8, 'Business Studies: Marketing Mix', 'business_studies', -9, 12],
    ]),
  },
  games: {
    vocab: { totalPoints: 128450, streakDays: 4, masteredCount: 1212, totalTracked: 3480 },
    math: { bestScore: 18, overallAccuracy: 76, totalGames: 233 },
    accounting: { totalMastered: 140, totalQuestions: 600 },
  },
  momentum: { streakDays: 4, homeworkDue: 9, testsOpenNow: 1, unwatchedRecordings: 5 },
  subjects: [
    { subject: 'english', pendingHomeworkCount: 3, lectureSheetCount: 24 },
    { subject: 'math', pendingHomeworkCount: 3, lectureSheetCount: 31 },
    { subject: 'analytical', pendingHomeworkCount: 2, lectureSheetCount: 18 },
    { subject: 'accounting', pendingHomeworkCount: 2, lectureSheetCount: 12 },
    { subject: 'economics', pendingHomeworkCount: 1, lectureSheetCount: 9 },
    { subject: 'business_studies', pendingHomeworkCount: 1, lectureSheetCount: 7 },
  ],
};

// S11 worst case: one fixture, many breaks. 0 classes, 40 homework (long + unbreakable titles),
// no results, 3 products, long unbroken first name, long unbreakable announcement URL.
const worstAssignments: DashboardAssignment[] = Array.from({ length: 40 }, (_, i) => ({
  id: 300 + i,
  title:
    i === 0 ? 'Problem_Set_Quantitative_Reasoning_Permutations_Combinations_Probability_Number_Theory_Chapter_12_Revised'
    : i % 4 === 0 ? `${LONG} ${i + 1}`
    : i % 7 === 0 ? 'HW'
    : `Homework ${i + 1}: ${['Algebra', 'Reading Passages', 'Logical Deduction', 'Journal Entries'][i % 4]}`,
  description: i === 0 ? 'https://drive.example.com/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789AbCdEfGhIjKlMnOpQrStUv/view?usp=sharing' : 'Upload a clear photo or PDF of your working.',
  subject: ['math', 'english', 'analytical', 'accounting'][i % 4],
  dueAt: at(i - 3, 23),
  classSessionId: null,
  mySubmission: 'pending' as DashboardAssignment['mySubmission'],
}));

const worstData: DashboardData = {
  ...emptyData,
  assignments: worstAssignments,
  announcements: [
    { id: 400, title: 'Payment instructions: https://pay.example.com/checkout/session/cs_live_a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8s9T0', body: 'Send the transaction ID to the admin desk: TRX-8F2A9C1D7B3E4F5A6B7C8D9E0F1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D7E8F9A0B.', pinned: true, createdAt: at(-1, 12) },
  ],
  momentum: { streakDays: 0, homeworkDue: 40, testsOpenNow: 0, unwatchedRecordings: 0 },
  subjects: [
    { subject: 'english', pendingHomeworkCount: 10, lectureSheetCount: 0 },
    { subject: 'math', pendingHomeworkCount: 10, lectureSheetCount: 1 },
    { subject: 'analytical', pendingHomeworkCount: 10, lectureSheetCount: 1234 },
    { subject: 'accounting', pendingHomeworkCount: 10, lectureSheetCount: 0 },
  ],
};

export const FIXTURES: Record<PreviewState, PreviewFixture> = {
  empty: { data: emptyData, userName: 'Tahmid', studentId: 'VH-0001', products: ['iba'], activeProduct: 'iba' },
  normal: { data: normalData, userName: 'Tahmid Rahman', studentId: 'VH-0142', products: ['iba', 'fbs'], activeProduct: 'iba' },
  heavy: {
    data: heavyData,
    userName: 'Mohammad Abdullah Al Mahmud Chowdhury Jr.',
    studentId: 'VH-0999-LONGID',
    products: ['iba', 'fbs', 'fbs_detailed'],
    activeProduct: 'iba',
  },
  worst: {
    data: worstData,
    userName: 'Wiśniewska-Kowalczykowski-Abdurrahmanov Chowdhury',
    studentId: 'VH-0999-ABCDEFGHIJKLMNOP-2026-27',
    products: ['iba', 'fbs', 'fbs_detailed'],
    activeProduct: 'fbs_detailed',
  },
};
