'use client';

import { Users, Clock } from 'lucide-react';
import { formatDhaka } from '@/lib/lms/time';

import { EmptyState, SURFACE_ALT, BORDER, MUTED, SLATE, INK_SOFT, RED, OK, INFO, INFO_BG, R_PILL, T_SM } from '../lms-shared';
import type { RecordingInfo, RosterStudent } from './detail-types';
import { Pill, cardStyle, sectionLabel } from './detail-ui';

export function AttendanceSection({ roster, recording }: { roster: RosterStudent[]; recording: RecordingInfo | null }) {
  return (
        <section style={{ ...cardStyle, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={15} strokeWidth={1.5} style={{ color: MUTED }} aria-hidden />
            <h2 style={sectionLabel}>Attendance ({roster.length})</h2>
          </div>

          {roster.length === 0 ? (
            <div style={{ padding: 20 }}>
              <EmptyState icon={Users} message="No students in scope for this session yet." />
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table aria-label="Attendance" style={{ width: '100%', fontSize: T_SM, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: SURFACE_ALT, borderBottom: `1px solid ${BORDER}` }}>
                    <th scope="col" style={{ textAlign: 'left', padding: '10px 16px', fontWeight: 600, color: MUTED }}>Student</th>
                    <th scope="col" style={{ textAlign: 'left', padding: '10px 16px', fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}>
                      Mode
                    </th>
                    <th scope="col" style={{ textAlign: 'left', padding: '10px 16px', fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}>
                      Joined (Dhaka)
                    </th>
                    {recording && (
                      <>
                        <th scope="col" style={{ textAlign: 'right', padding: '10px 16px', fontWeight: 600, color: MUTED }}>
                          Watched
                        </th>
                        <th scope="col" style={{ textAlign: 'right', padding: '10px 16px', fontWeight: 600, color: MUTED }}>
                          Progress
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {roster.map((row, i) => (
                    <tr
                      key={row.userId}
                      style={{ borderBottom: `1px solid ${BORDER}`, background: i % 2 === 0 ? 'transparent' : SURFACE_ALT }}
                    >
                      <td style={{ padding: '10px 16px' }}>
                        <p style={{ margin: 0, fontWeight: 500, color: SLATE }}>{row.name}</p>
                        <p style={{ margin: 0, color: MUTED, fontSize: 10 }}>{row.email}</p>
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        {row.present
                          ? <Pill bg={row.mode === 'online' ? INFO_BG : SURFACE_ALT} color={row.mode === 'online' ? INFO : INK_SOFT}>{row.mode}</Pill>
                          : <Pill bg={`${RED}14`} color={RED}>absent</Pill>}
                      </td>
                      <td style={{ padding: '10px 16px', color: INK_SOFT, whiteSpace: 'nowrap' }}>
                        {row.joinedAt != null ? (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} style={{ color: MUTED, flexShrink: 0 }} strokeWidth={1.5} aria-hidden />
                            {formatDhaka(new Date(row.joinedAt), 'time')}
                          </span>
                        ) : (
                          <span style={{ color: MUTED }}>—</span>
                        )}
                      </td>
                      {recording && (
                        <>
                          <td style={{ padding: '10px 16px', textAlign: 'right', color: INK_SOFT, fontVariantNumeric: 'tabular-nums' }}>
                            {row.watchProgress
                              ? `${Math.round(row.watchProgress.secondsWatched / 60)} min`
                              : '—'}
                          </td>
                          <td style={{ padding: '10px 16px', textAlign: 'right' }}>
                            {row.watchProgress ? (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                                <div style={{ width: 64, height: 6, borderRadius: R_PILL, background: BORDER, overflow: 'hidden' }}>
                                  <div
                                    style={{ height: '100%', borderRadius: R_PILL, background: OK, width: `${row.watchProgress.completedPercent}%` }}
                                  />
                                </div>
                                <span style={{ color: INK_SOFT, width: 32, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                                  {row.watchProgress.completedPercent}%
                                </span>
                              </div>
                            ) : (
                              <span style={{ color: MUTED }}>—</span>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
  );
}
