import { Tabs } from 'expo-router/js-tabs';

import { NAVIGATOR_BACKGROUND } from '@/components/navigation/navigatorBackground';

// The 19 tab screens draw the Tab_Bar inside their own frame (`RouteTabBar`), as the Prototype does,
// so the navigator draws none. Back follows the order the tabs were visited in (16.8).
const noTabBar = () => null;

export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={noTabBar}
      screenOptions={{ headerShown: false, sceneStyle: NAVIGATOR_BACKGROUND }}
    >
      <Tabs.Screen name="(today)" />
      <Tabs.Screen name="(library)" />
      <Tabs.Screen name="(races)" />
      <Tabs.Screen name="(club)" />
    </Tabs>
  );
}
