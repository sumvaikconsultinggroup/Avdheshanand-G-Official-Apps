import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText, BlankRows, FormProblem, PhotoPage, photos, PhotoTile, PlainButton, Section } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import { ActionButton } from '../explore/DetailScreen';

type Membership = 'none' | 'pending' | 'active' | 'left' | 'kicked';
interface Chapter { _id: string; title: string; description?: string; membership?: Membership }

export function ChaptersScreen() {
  const navigation = useNavigation<any>();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const response = await api.get('/chapter-rooms');
      setChapters(Array.isArray(response.data) ? response.data : []);
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }, [isAuthenticated]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const join = async (chapter: Chapter) => {
    setProblem('');
    setJoining(chapter._id);
    try {
      await api.post(`/chapter-rooms/${chapter._id}/join`);
      await load();
    } catch (error: any) {
      setProblem(error?.response?.data?.message || t('chapters.joinFailed'));
    } finally {
      setJoining(null);
    }
  };

  // The three moments of joining, joined by a thread because they happen in this order.
  const way = [
    { icon: 'hand-wave-outline', title: t('chapters.way.askTitle'), text: t('chapters.way.askText') },
    { icon: 'account-check-outline', title: t('chapters.way.waitTitle'), text: t('chapters.way.waitText') },
    { icon: 'forum-outline', title: t('chapters.way.talkTitle'), text: t('chapters.way.talkText') },
  ] as const;

  return (
    <PhotoPage
      title={t('appDrawer.items.chapters')}
      lead={t('chapters.lead')}
      photo={photos.diyas}
      tall={0.92}
      refreshing={refreshing}
      onRefresh={isAuthenticated ? async () => { setRefreshing(true); await load(); setRefreshing(false); } : undefined}
    >
      {!isAuthenticated ? (
        <View style={styles.pad}><ActionButton label={t('auth.signIn')} onPress={() => navigation.navigate('Login')} /></View>
      ) : (
        <Section title={t('chapters.openTitle')}>
          {status === 'loading' ? <BlankRows count={3} /> : null}
          <View style={styles.pad}>
            {problem ? <FormProblem text={problem} /> : null}
            {status === 'failed' && chapters.length === 0 ? (
              <>
                <AppText variant="title">{t('explore.loadFailed')}</AppText>
                <ActionButton label={t('common.tryAgain')} onPress={() => { setStatus('loading'); load(); }} />
              </>
            ) : null}
            {status === 'ready' && chapters.length === 0 ? <AppText variant="reading" tone="muted">{t('chapters.empty')}</AppText> : null}
            {chapters.map((chapter) => {
              const membership = chapter.membership || 'none';
              return (
                <View key={chapter._id} style={[styles.chapter, { borderBottomColor: colors.surface.line }]}>
                  <AppText variant="heading">{chapter.title}</AppText>
                  {chapter.description ? <AppText variant="reading" tone="muted">{chapter.description}</AppText> : null}
                  {membership === 'active' ? (
                    <ActionButton label={t('chapters.open')} icon="forum-outline" onPress={() => navigation.navigate('ChapterRoom', { chapterId: chapter._id, title: chapter.title })} />
                  ) : null}
                  {membership === 'none' || membership === 'left' ? (
                    <PlainButton label={t('chapters.request')} icon="hand-wave-outline" busy={joining === chapter._id} onPress={() => join(chapter)} style={styles.request} />
                  ) : null}
                  {membership === 'pending' || membership === 'kicked' ? (
                    <View style={styles.state}>
                      <Icon name={membership === 'pending' ? 'clock-outline' : 'minus-circle-outline'} size={20} color={colors.ink.accent} />
                      <AppText variant="title" tone="accent" style={styles.flex}>{t(membership === 'pending' ? 'chapters.pending' : 'chapters.removed')}</AppText>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Section>
      )}

      <Section title={t('chapters.wayTitle')}>
        <View style={styles.way}>
          <View style={[styles.thread, { backgroundColor: colors.surface.line }]} />
          {way.map((item) => (
            <View key={item.title} style={styles.step} accessible>
              <View style={[styles.mark, { backgroundColor: colors.primary.brand }]}><Icon name={item.icon} size={24} color="#FFFFFF" /></View>
              <View style={styles.flex}>
                <AppText variant="title">{item.title}</AppText>
                <AppText variant="reading" tone="muted">{item.text}</AppText>
              </View>
            </View>
          ))}
        </View>
      </Section>

      <View style={styles.tiles}>
        <PhotoTile style={styles.flex} ratio={0.88} photo={photos.harmonium} title={t('appDrawer.items.liveSatsang')} detail={t('live.upcomingStreams')} onPress={() => navigation.navigate('LiveStream')} />
        <PhotoTile style={styles.flex} ratio={0.88} photo={photos.satsang} title={t('tabs.schedule')} detail={t('schedule.upcoming')} onPress={() => navigation.navigate('Main', { screen: 'Schedule' })} />
      </View>
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { paddingHorizontal: 20 },
  chapter: { paddingVertical: 18, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  request: { marginTop: 10 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  way: { paddingHorizontal: 20, gap: 26 },
  thread: { position: 'absolute', left: 43, top: 20, bottom: 40, width: 2 },
  step: { flexDirection: 'row', gap: 16 },
  mark: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 34 },
});
