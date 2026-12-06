import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import CategoryEventsScreen from '../screens/student/CategoryEventsScreen';
import EventDetailsScreen from '../screens/student/EventDetailsScreen';
import SearchScreen from '../screens/student/SearchScreen';

const Stack = createNativeStackNavigator();

// Search tab for students (S2-03): the search form, Event details, and Category events.
export default function SearchStack() {
  return (
    <Stack.Navigator initialRouteName="SearchHome" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SearchHome" component={SearchScreen} />
      <Stack.Screen name="EventDetails" component={EventDetailsScreen} />
      <Stack.Screen name="CategoryEvents" component={CategoryEventsScreen} />
    </Stack.Navigator>
  );
}
