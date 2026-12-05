import { placeholder } from '../components/PlaceholderScreen';
import BrowseStack from './BrowseStack';
import MyEventsStack from './MyEventsStack';
import AlertsStack from './AlertsStack';
import ProfileScreen from '../screens/shared/ProfileScreen';
import createRoleTabs from './createRoleTabs';

// Student: Home, My events, Alerts, Profile (Search and Alerts are added in later changes)
export default createRoleTabs([
  { name: 'Home', label: 'Home', icon: 'home-variant-outline', component: BrowseStack },
  { name: 'MyEvents', label: 'My events', icon: 'ticket-confirmation-outline', component: MyEventsStack },
  { name: 'Alerts', label: 'Alerts', icon: 'bell-outline', component: AlertsStack },
  { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: ProfileScreen },
]);
