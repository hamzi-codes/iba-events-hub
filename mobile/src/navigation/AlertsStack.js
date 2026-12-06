import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AlertsScreen from '../screens/shared/AlertsScreen';
import CategoryEventsScreen from '../screens/student/CategoryEventsScreen';
import EventDetailsScreen from '../screens/student/EventDetailsScreen';

const Stack = createNativeStackNavigator();

// Alerts tab (S2-09), the same for every role: the list, and Event details for most alerts.
export default function AlertsStack() {
  return (
    <Stack.Navigator initialRouteName="AlertsHome" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AlertsHome" component={AlertsScreen} />
      <Stack.Screen name="EventDetails" component={EventDetailsScreen} />
      <Stack.Screen name="CategoryEvents" component={CategoryEventsScreen} />
    </Stack.Navigator>
  );
}
