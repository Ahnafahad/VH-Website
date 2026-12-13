#!/usr/bin/env node
// Pull AGGREGATED LMS usage from Turso for the dashboard redesign.
// Output: design-lab/lms/usage/usage.json — counts, medians and shares only.
// No names, emails, user ids, free text or URLs with ids leave the DB.
//
// Run locally (needs TURSO_DATABASE_URL + TURSO_AUTH_TOKEN, e.g. from .env.local):
//   NODE_EXTRA_CA_CERTS=../win-roots.pem node design-lab/lms/usage/pull-usage.mjs [days=90]
import { createClient } from '@libsql/client';
import { config } from 'dotenv';
import { writeFileSync } from 'node:fs';

config({ path: '.env.local' });
const DAYS = Number(process.argv[2] ?? 90);
const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
const since = Math.floor(Date.now() / 1000) - DAYS * 86400;
const q = async (sql, args = []) => (await db.execute({ sql, args })).rows.map((r) => ({ ...r }));

// /dashboard/classes/123 -> /dashboard/classes/[id]
const norm = (p) => (p ?? '').split('?')[0].replace(/\/\d+(?=\/|$)/g, '/[id]').replace(/\/[0-9a-f-]{20,}(?=\/|$)/g, '/[id]');
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const STAFF = "('admin','super_admin','instructor')";

async function pagesFor(where) {
  const views = await q(`SELECT e.path, COUNT(*) n, COUNT(DISTINCT e.user_id) u
    FROM analytics_events e LEFT JOIN users us ON us.id = e.user_id
    WHERE e.type='pageview' AND e.created_at >= ? AND ${where} GROUP BY e.path`, [since]);
  const exits = await q(`SELECT e.path, e.duration_ms d FROM analytics_events e LEFT JOIN users us ON us.id = e.user_id
    WHERE e.type='page_exit' AND e.duration_ms > 0 AND e.duration_ms < 3600000 AND e.created_at >= ? AND ${where}`, [since]);
  const by = {};
  for (const r of views) { const k = norm(r.path); by[k] ??= { path: k, views: 0, users: 0, secs: [] }; by[k].views += Number(r.n); by[k].users = Math.max(by[k].users, Number(r.u)); }
  for (const r of exits) { const k = norm(r.path); if (by[k]) by[k].secs.push(Number(r.d) / 1000); }
  return Object.values(by).map(({ secs, ...r }) => ({ ...r, medianSec: median(secs) && Math.round(median(secs)) }))
    .sort((a, b) => b.views - a.views).slice(0, 40);
}

async function transitions(prefix, where) {
  // next page after each pageview within the same session
  const rows = await q(`SELECT e.session_id s, e.path p, e.created_at t FROM analytics_events e LEFT JOIN users us ON us.id = e.user_id
    WHERE e.type='pageview' AND e.created_at >= ? AND ${where} ORDER BY e.session_id, e.created_at, e.id`, [since]);
  const c = {};
  for (let i = 0; i < rows.length - 1; i++) {
    if (rows[i].s !== rows[i + 1].s || !norm(rows[i].p).startsWith(prefix)) continue;
    const k = `${norm(rows[i].p)} -> ${norm(rows[i + 1].p)}`; c[k] = (c[k] ?? 0) + 1;
  }
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => ({ step: k, n }));
}

const STUDENT = `us.role='student'`, STAFFW = `us.role IN ${STAFF}`;
const out = { generatedAt: new Date().toISOString(), days: DAYS };

out.population = await q(`SELECT role, COUNT(*) n FROM users WHERE status='active' GROUP BY role`);
out.student = {
  pages: await pagesFor(`${STUDENT} AND (e.path LIKE '/dashboard%' OR e.module='lms')`),
  allModules: await q(`SELECT e.module, COUNT(*) views, COUNT(DISTINCT e.user_id) users FROM analytics_events e JOIN users us ON us.id=e.user_id
    WHERE e.type='pageview' AND e.created_at >= ? AND ${STUDENT} GROUP BY e.module ORDER BY views DESC`, [since]),
  features: await q(`SELECT e.name, COUNT(*) n, COUNT(DISTINCT e.user_id) users FROM analytics_events e JOIN users us ON us.id=e.user_id
    WHERE e.type IN ('feature','click','custom') AND e.created_at >= ? AND ${STUDENT} GROUP BY e.name ORDER BY n DESC LIMIT 40`, [since]),
  afterDashboard: await transitions('/dashboard', STUDENT),
  devices: await q(`SELECT s.device, COUNT(*) n FROM analytics_sessions s JOIN users us ON us.id=s.user_id
    WHERE s.started_at >= ? AND ${STUDENT} AND s.entry_path LIKE '/dashboard%' GROUP BY s.device`, [since]),
  hourDhaka: await q(`SELECT CAST(strftime('%H', e.created_at + 21600, 'unixepoch') AS INT) h, COUNT(*) n FROM analytics_events e JOIN users us ON us.id=e.user_id
    WHERE e.type='pageview' AND e.path LIKE '/dashboard%' AND e.created_at >= ? AND ${STUDENT} GROUP BY h ORDER BY h`, [since]),
  daysActivePerUser: await q(`SELECT days, COUNT(*) users FROM (SELECT e.user_id, COUNT(DISTINCT date(e.created_at,'unixepoch')) days
    FROM analytics_events e JOIN users us ON us.id=e.user_id WHERE e.type='pageview' AND e.path LIKE '/dashboard%' AND e.created_at >= ? AND ${STUDENT}
    GROUP BY e.user_id) GROUP BY days ORDER BY days`, [since]),
};
out.behaviour = {
  attendanceByStatusMode: await q(`SELECT a.status, a.mode, COUNT(*) n FROM class_attendance a JOIN class_sessions cs ON cs.id=a.session_id
    WHERE a.joined_at >= ? OR a.joined_at IS NULL GROUP BY a.status, a.mode`, [since]),
  recordingWatch: await q(`SELECT CASE WHEN completed_percent>=90 THEN '90-100' WHEN completed_percent>=50 THEN '50-89' WHEN completed_percent>=10 THEN '10-49' ELSE '0-9' END band,
    COUNT(*) n FROM recording_watch_progress WHERE updated_at >= ? GROUP BY band`, [since]),
  assignments: await q(`SELECT COUNT(*) total, SUM(CASE WHEN due_at < unixepoch() THEN 1 ELSE 0 END) pastDue FROM assignments WHERE created_at >= ?`, [since]),
  submissionsByStatusMode: await q(`SELECT s.status, s.mode, COUNT(*) n,
    SUM(CASE WHEN a.due_at IS NOT NULL AND s.submitted_at > a.due_at THEN 1 ELSE 0 END) late
    FROM assignment_submissions s JOIN assignments a ON a.id=s.assignment_id WHERE a.created_at >= ? GROUP BY s.status, s.mode`, [since]),
  materialsByType: await q(`SELECT type, COUNT(*) n FROM materials WHERE created_at >= ? GROUP BY type`, [since]),
  highlightsAndDrawings: await q(`SELECT (SELECT COUNT(DISTINCT user_id) FROM material_highlights WHERE updated_at >= ?) highlightUsers,
    (SELECT COUNT(DISTINCT user_id) FROM material_drawings WHERE updated_at >= ?) drawingUsers`, [since, since]),
};
out.staff = {
  pages: await pagesFor(`${STAFFW} AND e.path LIKE '/admin%'`),
  byRole: await q(`SELECT us.role, COUNT(*) views, COUNT(DISTINCT e.user_id) users FROM analytics_events e JOIN users us ON us.id=e.user_id
    WHERE e.type='pageview' AND e.path LIKE '/admin%' AND e.created_at >= ? AND ${STAFFW} GROUP BY us.role`, [since]),
  features: await q(`SELECT e.name, COUNT(*) n, COUNT(DISTINCT e.user_id) users FROM analytics_events e JOIN users us ON us.id=e.user_id
    WHERE e.type IN ('feature','click','custom') AND e.created_at >= ? AND ${STAFFW} GROUP BY e.name ORDER BY n DESC LIMIT 40`, [since]),
  afterAdminHome: await transitions('/admin', STAFFW),
  devices: await q(`SELECT s.device, COUNT(*) n FROM analytics_sessions s JOIN users us ON us.id=s.user_id
    WHERE s.started_at >= ? AND ${STAFFW} AND s.entry_path LIKE '/admin%' GROUP BY s.device`, [since]),
  hourDhaka: await q(`SELECT CAST(strftime('%H', e.created_at + 21600, 'unixepoch') AS INT) h, COUNT(*) n FROM analytics_events e JOIN users us ON us.id=e.user_id
    WHERE e.type='pageview' AND e.path LIKE '/admin%' AND e.created_at >= ? AND ${STAFFW} GROUP BY h ORDER BY h`, [since]),
};

// Coerce BigInt for JSON
writeFileSync('design-lab/lms/usage/usage.json', JSON.stringify(out, (_, v) => (typeof v === 'bigint' ? Number(v) : v), 2));
console.log(`wrote design-lab/lms/usage/usage.json (${DAYS} days)`);
