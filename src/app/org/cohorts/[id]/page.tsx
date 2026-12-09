import { getServerSession } from 'next-auth/next';
import { redirect, notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';
import { db, users } from '@/lib/db';
import { cohortsEnabled } from '@/lib/cohorts/core';
import { canViewCohort, getCohortDashboard } from '@/lib/cohorts/service';
// Server Component: import tokens from ./tokens, never from the 'use client' lms-shared file.
import {
  RED, SLATE, BORDER, MUTED, BG, SURFACE, SURFACE_ALT, OK, R_XL, SHADOW_SM, FONT_HEADING, T_SM, T_BASE, T_LG, T_XL,
} from '@/components/admin/lms/tokens';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cohort | LexiCore' };

const card: React.CSSProperties = {
  background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: R_XL, boxShadow: SHADOW_SM, padding: 20,
};
const h2: React.CSSProperties = { fontFamily: FONT_HEADING, fontSize: T_LG, color: SLATE, margin: '0 0 12px' };
const cell: React.CSSProperties = { padding: '6px 8px', fontSize: T_BASE, color: SLATE, borderBottom: `1px solid ${BORDER}` };

// Teacher membership of this cohort or any staff role only; students and strangers get a 404.
export default async function CohortDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  if (!cohortsEnabled()) notFound();
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/auth/signin');
  const [me] = await db.select({ id: users.id, role: users.role }).from(users)
    .where(eq(users.email, session.user.email.toLowerCase())).limit(1);
  const id = Number((await params).id);
  if (!me || !Number.isInteger(id) || id <= 0 || !(await canViewCohort(me, id))) notFound();
  const data = await getCohortDashboard(id);
  if (!data) notFound();

  const pct = data.seats.limit > 0 ? Math.round((data.seats.used / data.seats.limit) * 100) : 0;

  return (
    <main style={{ background: BG, minHeight: '100vh', padding: '24px 16px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h1 style={{ fontFamily: FONT_HEADING, fontSize: T_XL, color: SLATE, margin: 0 }}>{data.cohort.name}</h1>
        <p style={{ color: MUTED, fontSize: T_BASE, margin: '4px 0 20px' }}>{data.cohort.orgName}</p>

        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          <section style={card} aria-label="Active seats">
            <h2 style={h2}>Active seats</h2>
            <p style={{ fontSize: 36, margin: 0, color: RED, fontFamily: FONT_HEADING }}>
              {data.seats.used} / {data.seats.limit}
            </p>
            <div style={{ height: 8, background: SURFACE_ALT, borderRadius: 999, marginTop: 10 }} role="presentation">
              <div style={{ width: `${Math.min(100, pct)}%`, height: 8, background: OK, borderRadius: 999 }} />
            </div>
          </section>

          <section style={card} aria-label="Weekly study completion">
            <h2 style={h2}>Weekly study completion</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th scope="col" style={{ ...cell, textAlign: 'left', color: MUTED, fontSize: T_SM }}>Student</th>
                <th scope="col" style={{ ...cell, textAlign: 'right', color: MUTED, fontSize: T_SM }}>This week</th></tr></thead>
              <tbody>
                {data.weekly.map((w) => (
                  <tr key={w.userId}><td style={cell}>{w.name}</td><td style={{ ...cell, textAlign: 'right' }}>{w.completionPct}%</td></tr>
                ))}
                {data.weekly.length === 0 && <tr><td style={{ ...cell, color: MUTED }} colSpan={2}>No students have joined yet.</td></tr>}
              </tbody>
            </table>
          </section>

          <section style={card} aria-label="Most missed words and confusion pairs">
            <h2 style={h2}>Top missed words</h2>
            <ol style={{ margin: 0, paddingLeft: 20, fontSize: T_BASE, color: SLATE }}>
              {data.missedWords.map((m) => <li key={m.wordId}>{m.word} <span style={{ color: MUTED }}>({m.misses})</span></li>)}
            </ol>
            {data.missedWords.length === 0 && <p style={{ color: MUTED, fontSize: T_BASE }}>No misses recorded yet.</p>}
            <h2 style={{ ...h2, marginTop: 18 }}>Top confusion pairs</h2>
            <ol style={{ margin: 0, paddingLeft: 20, fontSize: T_BASE, color: SLATE }}>
              {data.confusionPairs.map((p, i) => <li key={i}>{p.a} / {p.b} <span style={{ color: MUTED }}>({p.total})</span></li>)}
            </ol>
          </section>

          <section style={card} aria-label="Cohort leaderboard">
            <h2 style={h2}>Cohort leaderboard (this week)</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {data.leaderboard.map((l) => (
                  <tr key={l.rank}><td style={cell}>{l.rank}</td><td style={cell}>{l.name}</td><td style={{ ...cell, textAlign: 'right' }}>{l.points}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </main>
  );
}
