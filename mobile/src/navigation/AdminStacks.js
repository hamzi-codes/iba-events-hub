import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AdminEventDetailScreen from '../screens/admin/AdminEventDetailScreen';
import AdminMenuScreen from '../screens/admin/AdminMenuScreen';
import ConfigurationScreen from '../screens/admin/ConfigurationScreen';
import DeliveryFailuresScreen from '../screens/admin/DeliveryFailuresScreen';
import NotificationWordingScreen from '../screens/admin/NotificationWordingScreen';
import AllEventsScreen from '../screens/admin/AllEventsScreen';
import OrganisationFormScreen from '../screens/admin/OrganisationFormScreen';
import OrganisationsScreen from '../screens/admin/OrganisationsScreen';
import UserDetailScreen from '../screens/admin/UserDetailScreen';
import UsersScreen from '../screens/admin/UsersScreen';
import VenuesScreen from '../screens/admin/VenuesScreen';

const MenuStack = createNativeStackNavigator();
const EventsStack = createNativeStackNavigator();

// Admin tab: menu (20) > Users (21) > User detail (22); Organisations (23) > form (24); Venues (25); Delivery failures, Notification wording and Configuration (Sprint 2).
export function AdminMenuStack() {
  return (
    <MenuStack.Navigator initialRouteName="AdminMenu" screenOptions={{ headerShown: false }}>
      <MenuStack.Screen name="AdminMenu" component={AdminMenuScreen} />
      <MenuStack.Screen name="Users" component={UsersScreen} />
      <MenuStack.Screen name="UserDetail" component={UserDetailScreen} />
      <MenuStack.Screen name="Organisations" component={OrganisationsScreen} />
      <MenuStack.Screen name="OrganisationForm" component={OrganisationFormScreen} />
      <MenuStack.Screen name="Venues" component={VenuesScreen} />
      <MenuStack.Screen name="DeliveryFailures" component={DeliveryFailuresScreen} />
      <MenuStack.Screen name="NotificationWording" component={NotificationWordingScreen} />
      <MenuStack.Screen name="Configuration" component={ConfigurationScreen} />
    </MenuStack.Navigator>
  );
}

// Events tab: All events (26) > event with history.
export function AdminEventsStack() {
  return (
    <EventsStack.Navigator initialRouteName="AllEvents" screenOptions={{ headerShown: false }}>
      <EventsStack.Screen name="AllEvents" component={AllEventsScreen} />
      <EventsStack.Screen name="AdminEventDetail" component={AdminEventDetailScreen} />
    </EventsStack.Navigator>
  );
}
