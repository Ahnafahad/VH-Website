import { redirect } from 'next/navigation';
import { loadProfileData } from './profile-data';
import ProfileScreen from './ProfileScreen';

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  // Old deep link (DeadlineBanner and bookmarks): settings now has its own page.
  if (tab === 'settings') redirect('/vocab/profile/settings');

  const data = await loadProfileData('/vocab/profile');
  return <ProfileScreen data={data} />;
}
