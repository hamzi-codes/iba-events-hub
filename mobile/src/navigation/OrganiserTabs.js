import BrowseStack from './BrowseStack';
import SubmissionsStack from './SubmissionsStack';
import AlertsStack from './AlertsStack';
import ProfileScreen from '../screens/shared/ProfileScreen';
import createRoleTabs from './createRoleTabs';

// Organiser: Browse, Submissions, Alerts, Profile
export default createRoleTabs([
  { name: 'Browse', label: 'Browse', icon: 'compass-outline', component: BrowseStack },
  { name: 'Submissions', label: 'Submissions', icon: 'file-document-edit-outline', component: SubmissionsStack },
  { name: 'Alerts', label: 'Alerts', icon: 'bell-outline', component: AlertsStack },
  { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: ProfileScreen },
]);
