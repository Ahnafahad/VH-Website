'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BORDER, INK_SOFT, MUTED, R_LG, RED, SHADOW_LG, SURFACE, SURFACE_ALT, T_BASE, T_SM, T_XS, Z_MODAL, Z_MODAL_BACKDROP } from './lms/tokens';
import { useDialogBehaviour } from './lms/lms-shared';
import type { NavGroup } from './admin-nav';
import { highlightIndices, rank } from './search/fuzzy';
import { buildPageEntries } from './search/synonyms';

type RecType = 'student' | 'class' | 'material' | 'homework' | 'mock';
interface IndexRow { t: RecType; id: number; label: string; sub: string; href: string }
interface Row { key: string; group: string; label: string; sub: string; href: string; keywords: readonly string[] }

const RECORD_GROUP: Record<RecType, string> = {
  student: 'Students', class: 'Classes', material: 'Materials', homework: 'Homework', mock: 'Mocks',
};
const MAX_PER_GROUP = 5;
const RECENT_KEY = 'admin-jump-recent';
const LISTBOX_ID = 'admin-jump-listbox';

// Records are kept for 5 minutes, then re-fetched on the next open, so new records and
// changes to an instructor's hidden pages show up without a reload. (Sign-out is a full
// page load, which clears this module state.)
const RECORD_TTL_MS = 5 * 60_000;
let recordCache: IndexRow[] | null = null;
let recordCachedAt = 0;
let recordInflight: Promise<IndexRow[]> | null = null;
function loadRecords(): Promise<IndexRow[]> {
  if (recordCache && Date.now() - recordCachedAt < RECORD_TTL_MS) return Promise.resolve(recordCache);
  recordInflight ??= fetch('/api/admin/search-index')
    .then(r => (r.ok ? (r.json() as Promise<IndexRow[]>) : []))
    .then(rows => { recordCache = Array.isArray(rows) ? rows : []; recordCachedAt = Date.now(); return recordCache; })
    .catch(() => []) // search keeps working on pages alone; retry on the next open
    .finally(() => { recordInflight = null; });
  return recordInflight;
}

interface Recent { label: string; sub: string; href: string }
function readRecents(): Recent[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter(r => r && typeof r.href === 'string' && typeof r.label === 'string').slice(0, 5) : [];
  } catch { return []; }
}
function pushRecent(r: Recent) {
  try {
    const next = [r, ...readRecents().filter(x => x.href !== r.href)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* storage blocked: recents just don't persist */ }
}

function Highlight({ text, query }: { text: string; query: string }) {
  const hit = useMemo(() => (query.trim() ? highlightIndices(query, text) : new Set<number>()), [text, query]);
  if (hit.size === 0) return <>{text}</>;
  return (
    <>
      {Array.from(text).map((ch, i) => (hit.has(i) ? <mark key={i} style={{ background: 'transparent', color: RED, fontWeight: 700 }}>{ch}</mark> : ch))}
    </>
  );
}

/** Smart jump palette over pages, actions and records. Opened by the sidebar search box, the phone top bar, or Cmd/Ctrl-K. */
export default function AdminJumpPalette(props: { groups: readonly NavGroup[]; open: boolean; onClose: () => void }) {
  // Inner component remounts on every open, so the query and selection start fresh.
  return props.open ? <Palette groups={props.groups} onClose={props.onClose} /> : null;
}

function Palette({ groups, onClose }: { groups: readonly NavGroup[]; onClose: () => void }) {
  const router = useRouter();
  const ref = useDialogBehaviour(true, onClose);
  const listRef = useRef<HTMLUListElement>(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [records, setRecords] = useState<IndexRow[]>(recordCache ?? []);
  const [recents, setRecents] = useState<Recent[]>([]);

  useEffect(() => {
    setRecents(readRecents());
    if (recordCache && Date.now() - recordCachedAt < RECORD_TTL_MS) return;
    let alive = true;
    loadRecords().then(r => { if (alive) setRecords(r); });
    return () => { alive = false; };
  }, []);

  const pages = useMemo(() => buildPageEntries(groups), [groups]);
  const recordRows = useMemo<Row[]>(() => records.map(r => ({
    key: `${r.t}-${r.id}-${r.href}`, group: RECORD_GROUP[r.t], label: r.label, sub: r.sub, href: r.href, keywords: [],
  })), [records]);
  const pageRows = useMemo<Row[]>(() => pages.map(p => ({
    key: `${p.kind}-${p.href}-${p.label}`, group: p.kind === 'page' ? 'Pages' : 'Actions', label: p.label, sub: '', href: p.href, keywords: p.keywords,
  })), [pages]);

  const query = q.trim();
  const sections = useMemo(() => {
    if (!query) {
      const out: { title: string; rows: Row[] }[] = [];
      if (recents.length) out.push({ title: 'Recent', rows: recents.map(r => ({ key: `recent-${r.href}`, group: 'Recent', label: r.label, sub: r.sub, href: r.href, keywords: [] })) });
      out.push({ title: 'Pages', rows: pageRows.filter(r => r.group === 'Pages') });
      return out;
    }
    const byGroup = new Map<string, { row: Row; score: number }[]>();
    for (const x of rank(query, [...pageRows, ...recordRows], r => r)) {
      const list = byGroup.get(x.item.group) ?? [];
      if (list.length < MAX_PER_GROUP) list.push({ row: x.item, score: x.score });
      byGroup.set(x.item.group, list);
    }
    return [...byGroup.entries()]
      .sort((a, b) => b[1][0].score - a[1][0].score)
      .map(([title, list]) => ({ title, rows: list.map(l => l.row) }));
  }, [query, pageRows, recordRows, recents]);

  const flat = useMemo(() => sections.flatMap(s => s.rows), [sections]);
  const suggestion = useMemo(
    () => (query && flat.length === 0 ? rank(query, pageRows, r => r, { relaxed: true })[0]?.item ?? null : null),
    [query, flat.length, pageRows],
  );
  const active = Math.min(sel, Math.max(flat.length - 1, 0));
  const optId = (i: number) => `admin-jump-opt-${i}`;

  useEffect(() => { document.getElementById(optId(active))?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const go = (r: { href: string; label: string; sub: string }) => {
    pushRecent({ label: r.label, sub: r.sub, href: r.href });
    onClose();
    router.push(r.href);
  };

  let idx = -1;
  return (
    <>
      <div onClick={onClose} aria-hidden style={{ position: 'fixed', inset: 0, background: 'rgba(26,5,7,0.35)', zIndex: Z_MODAL_BACKDROP }} />
      <div
        ref={ref} role="dialog" aria-modal="true" aria-label="Search" tabIndex={-1}
        style={{
          position: 'fixed', top: '14vh', left: '50%', transform: 'translateX(-50%)', width: 'min(520px, 92vw)',
          background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: R_LG, boxShadow: SHADOW_LG, zIndex: Z_MODAL, overflow: 'hidden',
        }}
      >
        <input
          autoFocus value={q} placeholder="Search pages, students, classes…" aria-label="Search pages, students, classes"
          role="combobox" aria-expanded={flat.length > 0} aria-controls={LISTBOX_ID} aria-autocomplete="list"
          aria-activedescendant={flat.length > 0 ? optId(active) : undefined}
          autoComplete="off" spellCheck={false}
          onChange={e => { setQ(e.target.value); setSel(0); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(active + 1, flat.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(active - 1, 0)); }
            else if (e.key === 'Enter') {
              e.preventDefault();
              if (flat[active]) go(flat[active]);
              else if (suggestion) go(suggestion);
            }
          }}
          style={{ width: '100%', boxSizing: 'border-box', padding: '14px 16px', border: 0, borderBottom: `1px solid ${BORDER}`, fontSize: 15, color: INK_SOFT, background: SURFACE, outline: 'none' }}
        />
        <ul id={LISTBOX_ID} ref={listRef} role="listbox" aria-label="Results" style={{ listStyle: 'none', margin: 0, padding: 6, maxHeight: '55vh', overflowY: 'auto' }}>
          {sections.map(s => (
            <li key={s.title} role="presentation">
              <div role="presentation" style={{ padding: '8px 12px 4px', fontSize: T_XS, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: MUTED }}>{s.title}</div>
              <ul role="group" aria-label={s.title} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {s.rows.map(r => {
                  const i = ++idx;
                  const on = i === active;
                  return (
                    <li
                      key={r.key} id={optId(i)} role="option" aria-selected={on}
                      onClick={() => go(r)} onMouseMove={() => { if (!on) setSel(i); }}
                      style={{
                        display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: 44, padding: '6px 12px', borderRadius: 6, cursor: 'pointer',
                        background: on ? SURFACE_ALT : 'transparent',
                      }}
                    >
                      <span style={{ fontSize: T_BASE, color: on ? RED : INK_SOFT, fontWeight: on ? 600 : 400 }}>
                        <Highlight text={r.label} query={query} />
                      </span>
                      {r.sub && <span style={{ fontSize: T_XS, color: MUTED }}>{r.sub}</span>}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        {query && flat.length === 0 && (
          <div role="status" style={{ padding: '10px 16px 14px', fontSize: T_SM, color: MUTED }}>
            No match for “{query}”.{' '}
            {suggestion && (
              <>
                Did you mean{' '}
                <button
                  onClick={() => go(suggestion)}
                  style={{ border: 0, background: 'none', padding: '8px 0', cursor: 'pointer', color: RED, fontWeight: 600, fontSize: T_SM, minHeight: 44 }}
                >
                  {suggestion.label}
                </button>
                ?
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
