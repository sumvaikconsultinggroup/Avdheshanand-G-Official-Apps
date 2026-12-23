import React from 'react';
import { NavigationContainer, DefaultTheme, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useAuth } from '../context/AuthContext';
import { useInbox } from '../context/InboxContext';
import { ModuleId, usePermissions } from '../context/PermissionContext';
import { colors, shadows, TAB_PILL_HEIGHT } from '../theme';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { DashboardScreen } from '../screens/dashboard/DashboardScreen';
import { InboxScreen } from '../screens/inbox/InboxScreen';
import { MoreScreen } from '../screens/more/MoreScreen';
import { UsersScreen } from '../screens/users/UsersScreen';
import { EventsScreen } from '../screens/events/EventsScreen';
import { DonationsScreen } from '../screens/donations/DonationsScreen';
import { ScheduleScreen } from '../screens/schedule/ScheduleScreen';
import { AppointmentInboxScreen } from '../screens/schedule/AppointmentInboxScreen';
import { ArticlesScreen } from '../screens/content/ArticlesScreen';
import { VideosScreen } from '../screens/content/VideosScreen';
import { PodcastsScreen } from '../screens/content/PodcastsScreen';
import { BooksScreen } from '../screens/books/BooksScreen';
import { RoomBookingScreen } from '../screens/rooms/RoomBookingScreen';
import { VolunteersScreen } from '../screens/volunteers/VolunteersScreen';
import { MessagesScreen } from '../screens/messages/MessagesScreen';
import { TeamManagementScreen } from '../screens/team/TeamManagementScreen';
import { NotificationBroadcasterScreen } from '../screens/notifications/NotificationBroadcasterScreen';
import { MantraDikshaScreen } from '../screens/diksha/MantraDikshaScreen';
import { OfflineDikshaScreen } from '../screens/diksha/OfflineDikshaScreen';
import { ChaptersScreen } from '../screens/chapters/ChaptersScreen';
import { ChapterDeskScreen } from '../screens/chapters/ChapterDeskScreen';
import { SevaBoardScreen } from '../screens/seva/SevaBoardScreen';
import { SmartNotesScreen } from '../screens/notes/SmartNotesScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

/** Every page that opens on top of the tabs. Route names double as deep-link and notification targets. */
const PAGES: { name: string; path: string; title: string; component: React.ComponentType<any> }[] = [
  { name: 'ScheduleStack', path: 'schedule', title: 'Schedule', component: ScheduleScreen },
  { name: 'AppointmentInboxStack', path: 'appointments', title: 'Meeting requests', component: AppointmentInboxScreen },
  { name: 'ArticlesStack', path: 'articles', title: 'Articles', component: ArticlesScreen },
  { name: 'VideosStack', path: 'videos', title: 'Video series', component: VideosScreen },
  { name: 'PodcastsStack', path: 'podcasts', title: 'Podcasts', component: PodcastsScreen },
  { name: 'BooksStack', path: 'books', title: 'Books', component: BooksScreen },
  { name: 'RoomsStack', path: 'rooms', title: 'Rooms', component: RoomBookingScreen },
  { name: 'UsersStack', path: 'users', title: 'Devotees', component: UsersScreen },
  { name: 'VolunteersStack', path: 'volunteers', title: 'Volunteers', component: VolunteersScreen },
  { name: 'MessagesStack', path: 'messages', title: 'Prayers and messages', component: MessagesScreen },
  { name: 'BroadcasterStack', path: 'broadcaster', title: 'Send a notification', component: NotificationBroadcasterScreen },
  { name: 'MantraDikshaStack', path: 'mantra-diksha', title: 'Mantra Diksha', component: MantraDikshaScreen },
  { name: 'OfflineDikshaStack', path: 'offline-diksha', title: 'Diksha register', component: OfflineDikshaScreen },
  { name: 'ChaptersStack', path: 'chapters', title: 'Chapters', component: ChaptersScreen },
  { name: 'SevaBoardStack', path: 'seva-board', title: 'Seva tasks', component: SevaBoardScreen },
  { name: 'SmartNotesStack', path: 'smart-notes', title: 'Notes', component: SmartNotesScreen },
  { name: 'TeamStack', path: 'team', title: 'Team', component: TeamManagementScreen },
];

const linking: LinkingOptions<any> = {
  prefixes: [Linking.createURL('/'), 'https://admin.avdheshanandg.org'],
  config: {
    screens: {
      AdminMain: {
        screens: { Dashboard: '', Inbox: 'inbox', Events: 'events', Donations: 'donations', More: 'more' },
      },
      ...Object.fromEntries(PAGES.map((page) => [page.name, page.path])),
      AdminLogin: 'login',
    },
  },
};

type IconName = React.ComponentProps<typeof Icon>['name'];

const TABS: Record<string, { label: string; icon: IconName; on: IconName }> = {
  Dashboard: { label: 'Home', icon: 'home-variant-outline', on: 'home-variant' },
  Inbox: { label: 'Inbox', icon: 'inbox-outline', on: 'inbox' },
  Events: { label: 'Events', icon: 'calendar-blank-outline', on: 'calendar' },
  Donations: { label: 'Donations', icon: 'hand-heart-outline', on: 'hand-heart' },
  More: { label: 'More', icon: 'dots-horizontal', on: 'dots-horizontal' },
};

/** Floating tab bar, matching the devotee app. Content scrolls behind it. */
function FloatingPillTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { total } = useInbox();

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View style={[styles.pill, { marginBottom: Math.max(insets.bottom, 12) }]}>
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          const focused = state.index === index;
          const tint = focused ? colors.primary.saffron : colors.text.secondary;
          const badge = route.name === 'Inbox' && total > 0 ? total : 0;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={badge ? `${tab.label}, ${badge} waiting` : tab.label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.item}
            >
              <View>
                <Icon name={focused ? tab.on : tab.icon} size={26} color={tint} />
                {badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText} allowFontScaling={false}>
                      {badge > 99 ? '99+' : badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={[styles.label, { color: tint }]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background.parchment },
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    height: TAB_PILL_HEIGHT,
    borderRadius: TAB_PILL_HEIGHT / 2,
    borderWidth: 1,
    borderColor: colors.border.gold,
    backgroundColor: colors.background.warmWhite,
    paddingHorizontal: 6,
    ...shadows.raised,
  },
  item: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  badge: {
    position: 'absolute',
    top: -5,
    left: 15,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary.saffron,
    borderWidth: 2,
    borderColor: colors.background.warmWhite,
  },
  badgeText: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: colors.text.white },
});

/** Keeps scrolling text from running behind the clock. Home has its own, because its photo goes up there. */
function StatusStrip() {
  const insets = useSafeAreaInsets();
  return <View pointerEvents="none" style={[styles.strip, { height: insets.top }]} />;
}

function AdminTabs() {
  const { canAccessModule } = usePermissions();
  const { sections } = useInbox();
  const allowed = (module: ModuleId) => canAccessModule(module);

  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingPillTabBar {...props} />}
      screenLayout={({ children, route }) => (
        <>
          {children}
          {route.name === 'Dashboard' ? null : <StatusStrip />}
        </>
      )}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background.parchment } }}
    >
      {/* Tabs follow the person's permissions, so nobody opens a screen the server
          would refuse. `More` is always there and filters itself. */}
      {allowed('dashboard') && <Tab.Screen name="Dashboard" component={DashboardScreen} />}
      {sections.length > 0 && <Tab.Screen name="Inbox" component={InboxScreen} />}
      {allowed('events') && <Tab.Screen name="Events" component={EventsScreen} />}
      {allowed('donations') && <Tab.Screen name="Donations" component={DonationsScreen} />}
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary.saffron, background: colors.background.parchment, card: colors.background.parchment, text: colors.text.primary },
};

export function AppNavigator() {
  const { isLoading, isAuthenticated } = useAuth();
  const { isLoading: permissionsLoading } = usePermissions();

  // Waiting for permissions keeps the tabs from appearing one by one.
  if (isLoading || (isAuthenticated && permissionsLoading)) {
    return <View style={{ flex: 1, backgroundColor: colors.background.parchment }} />;
  }

  return (
    <NavigationContainer linking={linking} theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.background.parchment },
          headerTintColor: colors.text.primary,
          headerTitleStyle: { fontWeight: '700', fontSize: 20 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background.parchment },
        }}
      >
        {isAuthenticated ? (
          <>
            <Stack.Screen name="AdminMain" component={AdminTabs} options={{ headerShown: false }} />
            {PAGES.map((page) => (
              <Stack.Screen key={page.name} name={page.name} component={page.component} options={{ title: page.title }} />
            ))}
            <Stack.Screen name="ChapterDesk" component={ChapterDeskScreen} options={({ route }: any) => ({ title: route.params?.title || 'Chapter' })} />
          </>
        ) : (
          <Stack.Screen name="AdminLogin" component={LoginScreen} options={{ headerShown: false }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
