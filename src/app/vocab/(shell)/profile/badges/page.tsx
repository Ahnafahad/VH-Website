import { loadProfileData } from '../profile-data';
import BadgesScreen from './BadgesScreen';

export default async function BadgesPage() {
  const data = await loadProfileData('/vocab/profile/badges');
  return <BadgesScreen data={data} />;
}
