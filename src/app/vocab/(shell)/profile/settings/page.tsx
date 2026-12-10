import { loadProfileData } from '../profile-data';
import SettingsScreen from './SettingsScreen';

export default async function SettingsPage() {
  const data = await loadProfileData('/vocab/profile/settings', { cardPreview: true });
  return <SettingsScreen data={data} />;
}
