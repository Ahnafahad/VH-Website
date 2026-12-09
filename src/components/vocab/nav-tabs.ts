// Single source of truth for the four LexiCore destinations (mobile bar + desktop sidebar).
// Routes are unchanged; only which tab "owns" which route is decided here.

export const NAV_TABS = [
  { id: 'home',  href: '/vocab/home',    icon: 'navigation/nav-home.svg',  label: 'Home',  owns: ['/vocab/home'] },
  { id: 'learn', href: '/vocab/study',   icon: 'navigation/nav-learn.svg', label: 'Learn', owns: ['/vocab/study', '/vocab/review', '/vocab/practice'] },
  { id: 'play',  href: '/vocab/games',   icon: 'navigation/nav-play.svg',  label: 'Play',  owns: ['/vocab/games'] },
  { id: 'me',    href: '/vocab/profile', icon: 'navigation/nav-me.svg',    label: 'Me',    owns: ['/vocab/profile', '/vocab/leaderboard', '/vocab/help'] },
] as const;

export type NavTabId = (typeof NAV_TABS)[number]['id'];

export function activeTabId(pathname: string): NavTabId {
  const hit = NAV_TABS.find(t => t.owns.some(p => pathname === p || pathname.startsWith(`${p}/`)));
  return hit?.id ?? 'home';
}
