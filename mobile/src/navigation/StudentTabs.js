import { placeholder } from '../components/PlaceholderScreen';
import BrowseStack from './BrowseStack';
import MyEventsStack from './MyEventsStack';
import SearchStack from './SearchStack';
import AlertsStack from './AlertsStack';
import ProfileScreen from '../screens/shared/ProfileScreen';
import createRoleTabs from './createRoleTabs';

// Student: Home, Search, My events, Alerts, Profile
export default createRoleTabs([
  { name: 'Home', label: 'Home', icon: 'home-variant-outline', component: BrowseStack },
  { name: 'Search', label: 'Search', icon: 'magnify', component: SearchStack },
  { name: 'MyEvents', label: 'My events', icon: 'ticket-confirmation-outline', component: MyEventsStack },
  { name: 'Alerts', label: 'Alerts', icon: 'bell-outline', component: AlertsStack },
  { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: ProfileScreen },
]);
