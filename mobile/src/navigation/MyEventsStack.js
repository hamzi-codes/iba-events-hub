import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import CategoryEventsScreen from '../screens/student/CategoryEventsScreen';
import EventDetailsScreen from '../screens/student/EventDetailsScreen';
import MyEventsScreen from '../screens/student/MyEventsScreen';

const Stack = createNativeStackNavigator();

// My events tab (S2-06): the list, and Event details when a row is tapped.
export default function MyEventsStack() {
  return (
    <Stack.Navigator initialRouteName="MyEventsHome" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MyEventsHome" component={MyEventsScreen} />
      <Stack.Screen name="EventDetails" component={EventDetailsScreen} />
      <Stack.Screen name="CategoryEvents" component={CategoryEventsScreen} />
    </Stack.Navigator>
  );
}
