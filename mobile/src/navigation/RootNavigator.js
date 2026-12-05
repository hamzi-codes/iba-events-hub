import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoadingView from '../components/LoadingView';
import { useAuth } from '../context/AuthContext';
import OfflineBanner from '../components/OfflineBanner';
import { clearLocalReminders, syncLocalReminders } from '../utils/reminders';
import FollowOrganisationsScreen from '../screens/student/FollowOrganisationsScreen';
import { getFlag, setFlag } from '../utils/localFlag';
import AdminTabs from './AdminTabs';
import ApproverTabs from './ApproverTabs';
import AuthStack from './AuthStack';
import MultiRoleTabs from './MultiRoleTabs';
import OrganiserTabs from './OrganiserTabs';
import StudentTabs from './StudentTabs';
import { getHomeRoute } from './roleHome';

const Stack = createNativeStackNavigator();

// Tab sets that include the Browse tab (students, organisers and multi-role accounts).
const HAS_BROWSE = ['StudentTabs', 'OrganiserTabs', 'MultiRoleTabs'];

const TABS = { AdminTabs, ApproverTabs, MultiRoleTabs, OrganiserTabs, StudentTabs };

// Logged out: the auth screens. Logged in: the tabs for the user's roles.
// Detail screens (event details, forms, etc.) will be added as extra Stack.Screen
// entries inside the logged-in branch as they are built.
export default function RootNavigator() {
  const { user, booting } = useAuth();
  // "follow" is the one-time Follow organisations screen after the first login (S2-10).
  // The phone remembers per user that it was shown, so it never comes back after Continue or Skip.
  const [followState, setFollowState] = useState('unknown'); // unknown | show | done

  // Reminders live on the server; this phone schedules the notifications after login and
  // removes them on logout so the next person does not get them (FR-ENG-04).
  useEffect(() => {
    if (user) syncLocalReminders().catch(() => {});
    else clearLocalReminders().catch(() => {});
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setFollowState('unknown');
      return undefined;
    }
    // Only accounts that have the Browse tab see it. Approver-only and admin accounts cannot browse.
    if (!HAS_BROWSE.includes(getHomeRoute(user))) {
      setFollowState('done');
      return undefined;
    }
    getFlag(`followShown.${user.id}`).then((shown) => {
      if (active) setFollowState(shown ? 'done' : 'show');
    });
    return () => {
      active = false;
    };
  }, [user]);

  async function finishFollow() {
    await setFlag(`followShown.${user.id}`, true);
    setFollowState('done');
  }

  if (booting || (user && followState === 'unknown')) return <LoadingView message="Loading IBA Events Hub" />;

  return (
    <View style={styles.flex}>
      <OfflineBanner />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user && followState === 'show' ? (
        <Stack.Screen name="FollowOrganisations">{() => <FollowOrganisationsScreen onDone={finishFollow} />}</Stack.Screen>
      ) : user ? (
        <Stack.Screen name="Main" component={TABS[getHomeRoute(user)]} />
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
      </Stack.Navigator>
    </View>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
