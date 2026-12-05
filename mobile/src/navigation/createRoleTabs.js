import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from 'react-native-paper';

import { useAlerts } from '../context/AlertsContext';

// Builds a bottom tab navigator from a list of { name, label, icon, component }.
// Sprint 1 shows only the tabs that work (Master Document 7.2, 3.5).
export default function createRoleTabs(tabs) {
  const Tab = createBottomTabNavigator();
  return function RoleTabs() {
    const theme = useTheme();
    const { unread } = useAlerts();
    return (
      <Tab.Navigator
        screenOptions={{ headerShown: false, tabBarActiveTintColor: theme.colors.primary }}
      >
        {tabs.map((tab) => (
          <Tab.Screen
            key={tab.name}
            name={tab.name}
            component={tab.component}
            options={{
              title: tab.label,
              // The Alerts tab shows the number of unread alerts (S2-09).
              tabBarBadge: tab.name === 'Alerts' && unread > 0 ? unread : undefined,
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name={tab.icon} color={color} size={size} />
              ),
            }}
          />
        ))}
      </Tab.Navigator>
    );
  };
}
