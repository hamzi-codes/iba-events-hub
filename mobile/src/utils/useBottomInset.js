import { useContext } from 'react';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Space a fixed bottom row (buttons, a floating button) needs so the phone's own bottom
// bar (3-button navigation or the gesture line) does not cover it.
// Inside the tab screens the tab bar already sits above that bar, so no extra space is added.
// Outside the tabs (for example the follow screen) the full inset is added.
// Phones with no bottom bar report 0, so nothing changes for them.
export default function useBottomInset() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext);
  return tabBarHeight ? 0 : insets.bottom;
}
