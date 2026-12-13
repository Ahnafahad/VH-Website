'use client';

import { ClipboardList } from 'lucide-react';

import { EmptyState, MUTED } from '../lms-shared';

import { cardStyle, sectionLabel } from './detail-ui';

export function TestSection() {
  return (
        <section style={{ ...cardStyle, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <ClipboardList size={15} strokeWidth={1.5} style={{ color: MUTED }} aria-hidden />
            <h2 style={sectionLabel}>Test Taken This Day</h2>
          </div>
          <EmptyState
            icon={ClipboardList}
            message="No test↔class link exists yet — tests aren't tied to a class session in the schema, so this can't be shown reliably. Needs the test↔session link (queued, not built in this pass)."
          />
        </section>
  );
}
