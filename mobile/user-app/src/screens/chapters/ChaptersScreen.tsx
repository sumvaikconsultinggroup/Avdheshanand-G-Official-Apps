import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, BlankRows, FormProblem, LiveIcon, PhotoPage, photos, PhotoStory, PhotoTile, PlainButton, Section, Steps } from '../../components/common';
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
                      <LiveIcon name={membership === 'pending' ? 'clock-outline' : 'minus-circle-outline'} size={20} color={colors.ink.accent} />
                      <AppText variant="title" tone="accent" style={styles.flex}>{t(membership === 'pending' ? 'chapters.pending' : 'chapters.removed')}</AppText>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Section>
      )}

      <PhotoStory photo={photos.diyaCircle} ratio={1.5} title={t('chapters.wayTitle')} style={styles.how} />
      <Steps items={[...way]} />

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
  how: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
  tiles: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 34 },
});
