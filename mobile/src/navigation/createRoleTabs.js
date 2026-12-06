import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from 'react-native-paper';

import { useAlerts } from '../context/AlertsContext';
import { fonts, palette } from '../theme/theme';

// Builds a bottom tab navigator from a list of { name, label, icon, component }.
// Sprint 1 shows only the tabs that work (Master Document 7.2, 3.5).
export default function createRoleTabs(tabs) {
  const Tab = createBottomTabNavigator();
  return function RoleTabs() {
    const theme = useTheme();
    const { unread } = useAlerts();
    const insets = useSafeAreaInsets();
    return (
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: palette.textMuted,
          tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
          tabBarStyle: {
            backgroundColor: palette.surface,
            borderTopColor: palette.outlineSoft,
            height: 62 + insets.bottom,
            paddingTop: 6,
            paddingBottom: 6 + insets.bottom,
          },
          tabBarBadgeStyle: { backgroundColor: palette.accent, color: palette.onAccent, fontFamily: fonts.semibold, fontSize: 10 },
        }}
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
              // Soft blue pill behind the icon of the open tab.
              tabBarIcon: ({ color, focused }) => (
                <View style={[styles.pill, focused && styles.pillOn]}>
                  <MaterialCommunityIcons name={tab.icon} color={color} size={22} />
                </View>
              ),
            }}
          />
        ))}
      </Tab.Navigator>
    );
  };
}

const styles = StyleSheet.create({
  pill: { width: 48, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: palette.primarySoft },
});
