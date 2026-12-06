import ProfileScreen from '../screens/shared/ProfileScreen';
import createApproverStack from './ApproverStack';
import AlertsStack from './AlertsStack';
import createRoleTabs from './createRoleTabs';

// Approver: Queue, Decided, Alerts, Profile
export default createRoleTabs([
  { name: 'Queue', label: 'Queue', icon: 'inbox-arrow-down-outline', component: createApproverStack('PendingQueue') },
  { name: 'Decided', label: 'Decided', icon: 'check-decagram-outline', component: createApproverStack('DecidedHome') },
  { name: 'Alerts', label: 'Alerts', icon: 'bell-outline', component: AlertsStack },
  { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: ProfileScreen },
]);
