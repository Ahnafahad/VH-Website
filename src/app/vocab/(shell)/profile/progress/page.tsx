import { loadProfileData } from '../profile-data';
import ProgressScreen from './ProgressScreen';

export default async function ProgressPage() {
  const data = await loadProfileData('/vocab/profile/progress', { words: true });
  return <ProgressScreen data={data} />;
}
