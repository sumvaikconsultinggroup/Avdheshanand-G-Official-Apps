import React, { useEffect, useState } from 'react';
import { NavigationContainer, DefaultTheme, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useAuth } from '../context/AuthContext';
import { useInbox } from '../context/InboxContext';
import { ModuleId, usePermissions } from '../context/PermissionContext';
import { colors, fonts, spacing, TAB_BAR_HEIGHT, tints } from '../theme';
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

/** Out of the way while someone types, so it never rides up on the keyboard. */
function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setTyping(e.endCoordinates.height > 120));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return typing;
}

function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { total } = useInbox();
  if (useTyping()) return null;

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        const focused = state.index === index;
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
            <View style={styles.mark}>
              {focused ? <View style={styles.markOn} /> : null}
              <Icon name={focused ? tab.on : tab.icon} size={24} color={focused ? colors.primary.saffron : colors.text.secondary} />
              {badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText} allowFontScaling={false}>
                    {badge > 99 ? '99+' : badge}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={[styles.label, focused && styles.labelOn]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background.parchment },
  bar: { flexDirection: 'row', paddingHorizontal: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border.gold, backgroundColor: colors.background.warmWhite },
  item: { flex: 1, height: TAB_BAR_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 2 },
  mark: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  markOn: { position: 'absolute', top: 0, left: 0, width: 56, height: 30, borderRadius: 15, backgroundColor: tints.brand },
  label: { fontSize: 12, lineHeight: 18, fontFamily: fonts.medium, color: colors.text.secondary },
  labelOn: { fontFamily: fonts.semibold, color: colors.primary.saffron },
  badge: {
    position: 'absolute',
    top: -3,
    left: 31,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary.saffron,
    borderWidth: 1.5,
    borderColor: colors.background.warmWhite,
  },
  badgeText: { fontSize: 11, lineHeight: 15, fontFamily: fonts.semibold, color: colors.text.white },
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
      tabBar={(props) => <TabBar {...props} />}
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
          headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 20 },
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
