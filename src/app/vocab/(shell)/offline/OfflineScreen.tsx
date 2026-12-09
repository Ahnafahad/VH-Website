'use client';

import { useState } from 'react';
import OfflineManager from '@/components/vocab/OfflineManager';
import OfflineStudy from '@/components/vocab/OfflineStudy';
import { lxFs } from '@/lib/vocab/ui';

export default function OfflineScreen({ exam }: { exam: { id: number; name: string } | null }) {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div className="flex flex-col gap-5 px-5 pb-8 pt-10 md:mx-auto md:w-full md:max-w-2xl md:px-8 md:pt-12">
      <h1 className="m-0 text-lx-text-primary" style={{ fontFamily: 'var(--font-lexi-word), Georgia, serif', fontSize: lxFs('2rem'), fontWeight: 700, fontStyle: 'italic' }}>
        Offline study
      </h1>
      {exam ? (
        <>
          <OfflineManager examId={exam.id} examName={exam.name} onChanged={() => setRefreshKey((k) => k + 1)} />
          <OfflineStudy examId={exam.id} refreshKey={refreshKey} />
        </>
      ) : (
        <p className="m-0 text-lx-text-secondary" style={{ fontSize: lxFs('0.9375rem') }}>Choose an exam first, then come back to download its words.</p>
      )}
    </div>
  );
}
