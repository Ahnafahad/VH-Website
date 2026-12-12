'use client';

/**
 * The "Go to" strip for the current page (see related-nav.ts). The admin layout renders it above list
 * pages; item pages render <PageRelatedLinks inline /> under their own breadcrumb and title.
 */

import { usePathname } from 'next/navigation';
import RelatedLinks from './lms/RelatedLinks';
import { BADGE_HINT, relatedFor } from './related-nav';
import { useNavBadges } from './useNavBadges';
import { useAdminNavScope } from './AdminNavScope';

export default function PageRelatedLinks({ inline = false }: { inline?: boolean }) {
  const pathname = usePathname();
  const badges = useNavBadges();
  const scope = useAdminNavScope();
  if (!scope) return null;
  const links = relatedFor(pathname, scope.role, scope.hidden, inline ? 'inline' : 'layout').map(l => {
    const n = l.badge && badges ? badges[l.badge] : 0;
    return { href: l.href, label: l.label, primary: l.primary, hint: n > 0 ? `${n} ${BADGE_HINT[l.badge!]}` : undefined };
  });
  return <RelatedLinks links={links} />;
}
