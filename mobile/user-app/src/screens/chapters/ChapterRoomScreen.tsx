import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
} from 'expo-audio';
import { useTranslation } from 'react-i18next';
import { AppText, FormProblem, photos, PressScale, RoundButton } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { listenToChapter } from '../../services/chapterStream';
import { localeFor, sized } from '../home/useHomeData';

type ChapterMessage = {
  _id: string;
  senderId: string;
  senderName: string;
  type: 'text' | 'image' | 'voice';
  text?: string;
  mediaUrl?: string;
  durationMs?: number;
  createdAt?: string;
};

/** A voice note with a bar that fills as it plays. */
function VoiceNote({ url, mine }: { url: string; mine: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const player = useAudioPlayer(url);
  const { playing, currentTime, duration, didJustFinish } = useAudioPlayerStatus(player);
  const ink = mine ? '#FFFFFF' : colors.ink.accent;
  const press = async () => {
    if (playing) return player.pause();
    if (didJustFinish || (duration > 0 && currentTime >= duration - 0.05)) await player.seekTo(0);
    player.play();
  };
  return (
    <Pressable onPress={press} accessibilityRole="button" accessibilityLabel={t(playing ? 'chapters.room.pauseVoice' : 'chapters.room.playVoice')} style={voice.row}>
      <Icon name={playing ? 'pause-circle' : 'play-circle'} size={40} color={ink} />
      <View style={voice.track}>
        <View style={[voice.line, { backgroundColor: ink, opacity: 0.3 }]} />
        <View style={[voice.line, { backgroundColor: ink, width: `${duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0}%` }]} />
      </View>
    </Pressable>
  );
}
const voice = StyleSheet.create({
  row: { minHeight: 48, width: 200, flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 4 },
  line: { position: 'absolute', left: 0, top: 0, width: '100%', height: 4, borderRadius: 2 },
});

export function ChapterRoomScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const chapterId = route.params?.chapterId as string;
  const title = route.params?.title as string;
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [messages, setMessages] = useState<ChapterMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState('');
  const started = useRef(0);
  const listRef = useRef<FlatList<ChapterMessage>>(null);

  const load = useCallback(async () => {
    const response = await api.get(`/chapter-rooms/${chapterId}/messages`);
    setMessages(Array.isArray(response.data) ? response.data : []);
  }, [chapterId]);

  useEffect(() => {
    let poll: ReturnType<typeof setInterval> | null = null;
    const startPoll = () => {
      if (poll) return;
      poll = setInterval(() => {
        load().catch(() => undefined);
      }, 4000);
    };
    load().catch(() => setNotice(t('chapters.room.openFailed')));
    const stop = listenToChapter(
      `/chapter-rooms/${chapterId}/stream`,
      (event) => {
        if (event.type === 'fallback') {
          startPoll();
          return;
        }
        if (event.type === 'ready' && poll) {
          clearInterval(poll);
          poll = null;
          return;
        }
        if (poll) {
          clearInterval(poll);
          poll = null;
        }
        if (event.type === 'message') {
          setMessages((current) =>
            current.some((item) => item._id === event.message._id)
              ? current
              : [...current, event.message as ChapterMessage]
          );
        }
        if (event.type === 'removed') {
          setMessages((current) => current.filter((item) => item._id !== event.id));
        }
        if (event.type === 'closed') {
          setNotice(t('chapters.room.closed'));
        }
      },
      startPoll
    );
    return () => {
      stop();
      if (poll) clearInterval(poll);
    };
  }, [chapterId, load]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, [messages.length]);

  const send = async (kind: 'text' | 'image' | 'voice', file?: { uri: string; name: string; type: string }, durationMs?: number) => {
    const form = new FormData();
    form.append('type', kind);
    if (kind === 'text') form.append('text', text.trim());
    if (file) form.append('file', file as unknown as Blob);
    if (durationMs) form.append('durationMs', String(durationMs));
    await api.post(`/chapter-rooms/${chapterId}/messages`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (kind === 'text') setText('');
    await load();
  };

  const sendText = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await send('text');
      setNotice('');
    } catch (error: any) {
      setNotice(error?.response?.data?.message || t('chapters.room.sendFailed'));
    } finally {
      setSending(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    try {
      await send('image', { uri: asset.uri, name: 'chapter.jpg', type: asset.mimeType || 'image/jpeg' });
    } catch (error: any) {
      setNotice(error?.response?.data?.message || t('chapters.room.sendFailed'));
    }
  };

  const toggleVoice = async () => {
    if (!recording) {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(t('chapters.room.record'), t('chapters.room.allowMicrophone'));
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      started.current = Date.now();
      setRecording(true);
      return;
    }
    await recorder.stop();
    const duration = Date.now() - started.current;
    setRecording(false);
    if (duration < 600) return;
    if (duration > 60000) {
      setNotice(t('chapters.room.tooLong'));
      return;
    }
    if (!recorder.uri) return;
    try {
      await send('voice', { uri: recorder.uri, name: 'note.m4a', type: 'audio/m4a' }, duration);
    } catch (error: any) {
      setNotice(error?.response?.data?.message || t('chapters.room.sendFailed'));
    }
  };

  const leave = () =>
    Alert.alert(t('chapters.room.leave'), t('chapters.room.leaveText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('chapters.room.leave'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api.post(`/chapter-rooms/${chapterId}/leave`);
            navigation.goBack();
          } catch {
            setNotice(t('common.networkError'));
          }
        },
      },
    ]);

  const locale = localeFor(i18n.language || 'en');
  const dayOf = (item?: ChapterMessage) => (item?.createdAt ? new Date(item.createdAt).toDateString() : '');
  const ready = text.trim().length > 0;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Image source={photos.diyas} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        <View style={styles.shade} />
        <RoundButton icon="arrow-left" label={t('common.goBack')} onPress={() => navigation.goBack()} />
        <AppText variant="heading" color="#FFFFFF" numberOfLines={2} accessibilityRole="header" style={styles.flex}>{title || t('appDrawer.items.chapters')}</AppText>
        <RoundButton icon="exit-to-app" label={t('chapters.room.leave')} onPress={leave} />
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.messages}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Image source={photos.lotus} style={styles.emptyPhoto} contentFit="cover" accessible={false} />
              <AppText variant="heading" style={styles.centered}>{t('chapters.room.empty')}</AppText>
            </View>
          }
          renderItem={({ item, index }) => {
            const mine = item.senderId === user?._id;
            const before = messages[index - 1];
            const newDay = dayOf(item) !== dayOf(before);
            const sameHand = !newDay && before?.senderId === item.senderId;
            const sent = item.createdAt ? new Date(item.createdAt) : null;
            return (
              <View style={sameHand ? styles.close : styles.apart}>
                {newDay && sent ? <AppText variant="label" tone="muted" style={styles.day}>{sent.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</AppText> : null}
                {!mine && !sameHand ? <AppText variant="label" tone="accent" style={styles.name}>{item.senderName}</AppText> : null}
                <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  {item.type === 'text' && item.text ? <AppText variant="reading" color={mine ? '#FFFFFF' : undefined}>{item.text}</AppText> : null}
                  {item.type === 'image' && item.mediaUrl ? <Image source={{ uri: sized(item.mediaUrl, 800) }} style={styles.picture} contentFit="cover" accessibilityLabel={t('chapters.room.picture')} /> : null}
                  {item.type === 'voice' && item.mediaUrl ? <VoiceNote url={item.mediaUrl} mine={mine} /> : null}
                  {sent ? <AppText variant="label" color={mine ? '#FBEDE4' : colors.ink.muted} style={styles.time}>{sent.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', hour12: true })}</AppText> : null}
                </View>
              </View>
            );
          }}
        />
        {notice ? <View style={styles.notice}><FormProblem text={notice} /></View> : null}
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <Pressable style={styles.tool} onPress={pickImage} accessibilityRole="button" accessibilityLabel={t('chapters.room.sendPicture')}>
            <Icon name="image-outline" size={26} color={colors.ink.accent} />
          </Pressable>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            editable={!recording}
            placeholder={t(recording ? 'chapters.room.recording' : 'chapters.room.write')}
            accessibilityLabel={t('chapters.room.write')}
            placeholderTextColor={colors.ink.muted}
            selectionColor={colors.ink.accent}
            style={styles.input}
          />
          {/* One button at the end: a voice note until there are words to send. */}
          <PressScale
            onPress={ready ? sendText : toggleVoice}
            disabled={sending}
            accessibilityLabel={t(ready ? 'chapters.room.send' : recording ? 'chapters.room.stop' : 'chapters.room.record')}
            innerStyle={[styles.send, recording && styles.recording]}
          >
            <Icon name={ready ? 'send' : recording ? 'stop' : 'microphone'} size={22} color="#FFFFFF" />
          </PressScale>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    centered: { textAlign: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingBottom: 14, overflow: 'hidden', backgroundColor: colors.primary.deepRed },
    shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30,8,6,0.72)' },
    messages: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 16 },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32 },
    emptyPhoto: { width: 180, height: 180, borderRadius: 90 },
    close: { marginTop: 4 },
    apart: { marginTop: 16 },
    day: { textAlign: 'center', marginBottom: 14 },
    name: { marginBottom: 4, marginLeft: 4 },
    bubble: { maxWidth: '84%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
    mine: { alignSelf: 'flex-end', backgroundColor: colors.primary.brand, borderBottomRightRadius: 6 },
    theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface.sunken, borderBottomLeftRadius: 6 },
    picture: { width: 232, height: 174, borderRadius: 12, marginHorizontal: -6, marginTop: -2 },
    time: { alignSelf: 'flex-end' },
    notice: { paddingHorizontal: 20, paddingBottom: 8 },
    composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingHorizontal: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line },
    tool: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    input: { flex: 1, minHeight: 48, maxHeight: 130, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 24, fontSize: 17, color: colors.ink.strong, backgroundColor: colors.surface.sunken },
    send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary.brand },
    recording: { backgroundColor: colors.primary.deepRed },
  });
