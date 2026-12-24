import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder } from 'expo-audio';
import { Button, confirm, Empty, Group, IconButton, Initials, Segmented, Skeleton, Status, surface, toast, useKeyboardCover } from '../../components/ui';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import { listenToChapter } from '../../services/chapterStream';
import { borderRadius, colors, fonts, spacing, tints, typography } from '../../theme';
import { errorText, formatDateTime } from '../../utils/format';

interface ChapterMessage {
  _id: string;
  senderName: string;
  type: 'text' | 'image' | 'voice';
  text?: string;
  mediaUrl?: string;
  durationMs?: number;
  createdAt?: string;
}

interface Member {
  _id: string;
  userId: string;
  name?: string;
  status: string;
}

const MAX_VOICE_MS = 60_000;
/** The server signs every message from the team with this name. */
const ASHRAM = 'Ashram';
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

function VoiceNote({ url, durationMs, ours }: { url: string; durationMs?: number; ours: boolean }) {
  const player = useAudioPlayer(url);
  const status = useAudioPlayerStatus(player);
  const ink = ours ? colors.text.white : colors.primary.saffron;
  const toggle = () => {
    if (status.playing) return player.pause();
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration)) player.seekTo(0);
    player.play();
  };
  return (
    <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'} style={styles.voice}>
      <Icon name={status.playing ? 'pause-circle' : 'play-circle'} size={36} color={ink} />
      <Text style={[styles.body, { color: ours ? colors.text.white : colors.text.primary }]}>Voice note{durationMs ? `, ${clock(durationMs)}` : ''}</Text>
    </Pressable>
  );
}

export function ChapterDeskScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { can, canAny } = usePermissions();
  const chapterId = route.params?.chapterId as string;
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [tab, setTab] = useState<'room' | 'people'>('room');
  const [messages, setMessages] = useState<ChapterMessage[] | null>(null);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [recordedMs, setRecordedMs] = useState<number | null>(null);
  const [busyWith, setBusyWith] = useState<string | null>(null);
  const keyboard = useKeyboardCover();
  const startedAt = useRef(0);
  const mayWrite = can('chapters', 'create');
  const mayRemove = can('chapters', 'delete');
  const mayManage = canAny('chapters', ['edit', 'approve']);

  const loadMessages = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/chapters/${chapterId}/messages`);
      setMessages(Array.isArray(data) ? data : []);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [chapterId]);

  const loadMembers = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/chapters/${chapterId}/members`);
      setMembers(Array.isArray(data) ? data : []);
    } catch {
      setMembers((now) => now);
    }
  }, [chapterId]);

  useEffect(() => {
    let poll: ReturnType<typeof setInterval> | null = null;
    const startPoll = () => {
      if (!poll) poll = setInterval(loadMessages, 4000);
    };
    const stopPoll = () => {
      if (poll) clearInterval(poll);
      poll = null;
    };
    loadMessages();
    loadMembers();
    const stop = listenToChapter(
      `/admin/chapters/${chapterId}/stream`,
      (event) => {
        if (event.type === 'fallback') return startPoll();
        stopPoll();
        if (event.type === 'message') {
          setMessages((now) => (now?.some((m) => m._id === event.message._id) ? now : [...(now || []), event.message as ChapterMessage]));
        }
        if (event.type === 'removed') setMessages((now) => (now ? now.filter((m) => m._id !== event.id) : now));
        if (event.type === 'members') loadMembers();
      },
      startPoll,
    );
    return () => {
      stop();
      stopPoll();
    };
  }, [chapterId, loadMembers, loadMessages]);

  const post = async (kind: 'text' | 'image' | 'voice', file?: { uri: string; name: string; type: string }, durationMs?: number) => {
    const form = new FormData();
    form.append('type', kind);
    if (kind === 'text') form.append('text', text.trim());
    if (file) form.append('file', file as unknown as Blob);
    if (durationMs) form.append('durationMs', String(durationMs));
    setSending(true);
    try {
      await api.post(`/admin/chapters/${chapterId}/messages`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (kind === 'text') setText('');
      await loadMessages();
    } catch (error) {
      toast(errorText(error, 'That was not sent. Try again.'), 'bad');
    } finally {
      setSending(false);
    }
  };

  const sendPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    const yes = await confirm({ title: 'Send this photo to the chapter?', message: 'Every member will see it.', confirmLabel: 'Send photo' });
    if (yes) post('image', { uri: asset.uri, name: 'chapter.jpg', type: asset.mimeType || 'image/jpeg' });
  };

  const startVoice = async () => {
    try {
      const allowed = await requestRecordingPermissionsAsync();
      if (!allowed.granted) return toast('Allow the microphone for this app in your phone settings.', 'bad');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      startedAt.current = Date.now();
      setRecordedMs(0);
    } catch {
      toast('Recording could not start. Try again.', 'bad');
    }
  };

  const stopVoice = useCallback(
    async (send: boolean) => {
      const length = Math.min(Date.now() - startedAt.current, MAX_VOICE_MS);
      setRecordedMs(null);
      try {
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch {
        return toast('The recording was lost. Try again.', 'bad');
      }
      if (send && recorder.uri) postRef.current('voice', { uri: recorder.uri, name: 'note.m4a', type: 'audio/m4a' }, length);
    },
    [recorder],
  );
  const postRef = useRef(post);
  postRef.current = post;

  const recording = recordedMs !== null;
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      const ms = Date.now() - startedAt.current;
      // The server refuses anything longer, so the note is sent at the limit instead of lost.
      if (ms >= MAX_VOICE_MS) stopVoice(true);
      else setRecordedMs(ms);
    }, 500);
    return () => clearInterval(timer);
  }, [recording, stopVoice]);

  const removeMessage = async (message: ChapterMessage) => {
    const yes = await confirm({ title: 'Remove this message?', message: 'It disappears for everyone in the chapter.', confirmLabel: 'Remove', cancelLabel: 'Keep it', destructive: true });
    if (!yes) return;
    try {
      await api.delete(`/admin/chapters/${chapterId}/messages/${message._id}`);
      setMessages((now) => (now ? now.filter((m) => m._id !== message._id) : now));
    } catch (error) {
      toast(errorText(error, 'It was not removed. Try again.'), 'bad');
    }
  };

  const setMember = async (member: Member, status: 'kicked' | 'active') => {
    const name = member.name || 'this person';
    if (status === 'kicked') {
      const waiting = member.status === 'pending';
      const yes = await confirm({
        title: waiting ? `Turn down ${name}?` : `Remove ${name}?`,
        message: waiting ? 'They will not be able to join this chapter.' : 'They can no longer read or write in this chapter. You can bring them back later.',
        confirmLabel: waiting ? 'Turn down' : 'Remove',
        destructive: true,
      });
      if (!yes) return;
    }
    setBusyWith(member.userId);
    try {
      await api.put(`/admin/chapters/${chapterId}/members/${member.userId}`, { status });
      await loadMembers();
    } catch (error) {
      toast(errorText(error, 'That was not saved. Try again.'), 'bad');
    } finally {
      setBusyWith(null);
    }
  };

  const archive = async () => {
    const yes = await confirm({ title: 'Archive this chapter?', message: 'Members can no longer open it.', confirmLabel: 'Archive', cancelLabel: 'Keep it', destructive: true });
    if (!yes) return;
    setBusyWith('archive');
    try {
      await api.delete(`/admin/chapters/${chapterId}`);
      toast('Chapter archived');
      navigation.goBack();
    } catch (error) {
      toast(errorText(error, 'It was not archived. Try again.'), 'bad');
      setBusyWith(null);
    }
  };

  const newestFirst = useMemo(() => [...(messages || [])].reverse(), [messages]);
  const waiting = (members || []).filter((m) => m.status === 'pending');
  const inside = (members || []).filter((m) => m.status === 'active');
  const removed = (members || []).filter((m) => m.status === 'kicked');

  const people = (title: string, list: Member[], actions: (member: Member) => React.ReactNode) =>
    list.length ? (
      <Group title={title}>
        <View style={surface.card}>
          {list.map((member, index) => (
            <View key={member._id} style={[styles.person, index > 0 && styles.divided]}>
              <Initials name={member.name} size={40} />
              <Text style={styles.personName}>{member.name || 'Devotee'}</Text>
              {mayManage ? actions(member) : null}
            </View>
          ))}
        </View>
      </Group>
    ) : null;

  return (
    <View onLayout={keyboard.onLayout} style={[styles.screen, { paddingBottom: keyboard.cover }]}>
      <View style={styles.tabs}>
        <Segmented<'room' | 'people'>
          value={tab}
          onChange={setTab}
          options={[
            { id: 'room', label: 'Conversation' },
            { id: 'people', label: waiting.length ? `People (${waiting.length} waiting)` : 'People' },
          ]}
        />
      </View>

      {tab === 'people' ? (
        <ScrollView contentContainerStyle={[styles.people, { paddingBottom: insets.bottom + spacing.lg }]}>
          {members === null ? <Skeleton rows={3} /> : null}
          {people('Asking to join', waiting, (m) => (
            <>
              <IconButton icon="close" label={`Turn down ${m.name || 'devotee'}`} color={colors.status.error} disabled={busyWith === m.userId} onPress={() => setMember(m, 'kicked')} />
              <Button title="Accept" onPress={() => setMember(m, 'active')} loading={busyWith === m.userId} />
            </>
          ))}
          {people('Members', inside, (m) => (
            <Button title="Remove" variant="quiet" onPress={() => setMember(m, 'kicked')} loading={busyWith === m.userId} />
          ))}
          {people('Removed', removed, (m) => (
            <Button title="Bring back" variant="quiet" onPress={() => setMember(m, 'active')} loading={busyWith === m.userId} />
          ))}
          {members && !members.length ? <Empty icon="account-group-outline" title="Nobody has joined yet" text="People who ask to join from the devotee app appear here." /> : null}
          {mayRemove ? <Button title="Archive this chapter" icon="archive-outline" variant="danger" onPress={archive} loading={busyWith === 'archive'} /> : null}
        </ScrollView>
      ) : (
        <>
          {messages === null ? (
            <View style={styles.flex}>{failed ? <Empty icon="wifi-off" title="Could not load the conversation" action="Try again" onAction={loadMessages} /> : <View style={styles.people}><Skeleton rows={4} /></View>}</View>
          ) : messages.length ? (
            <FlatList
              data={newestFirst}
              inverted
              keyExtractor={(m) => m._id}
              contentContainerStyle={styles.messages}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item: m }) => {
                const ours = m.senderName === ASHRAM;
                const ink = { color: ours ? colors.text.white : colors.text.primary };
                return (
                  <View style={[styles.line, ours && styles.lineOurs]}>
                    <View style={[styles.bubble, ours && styles.bubbleOurs]}>
                      {ours ? null : <Text style={styles.sender}>{m.senderName}</Text>}
                      {m.type === 'image' && m.mediaUrl ? <Image source={{ uri: m.mediaUrl }} style={styles.photo} accessibilityLabel={`Photo from ${m.senderName}`} /> : null}
                      {m.type === 'voice' && m.mediaUrl ? <VoiceNote url={m.mediaUrl} durationMs={m.durationMs} ours={ours} /> : null}
                      {m.text ? <Text style={[styles.body, ink]}>{m.text}</Text> : null}
                      <Text style={[styles.time, ours && styles.timeOurs]}>{formatDateTime(m.createdAt)}</Text>
                    </View>
                    {mayRemove ? <IconButton icon="trash-can-outline" label={`Remove message from ${m.senderName}`} color={colors.text.secondary} onPress={() => removeMessage(m)} /> : null}
                  </View>
                );
              }}
            />
          ) : (
            <View style={styles.flex}>
              <Empty icon="forum-outline" title="No messages yet" text={mayWrite ? 'Write the first one below. It is signed “Ashram”.' : undefined} />
            </View>
          )}

          {mayWrite ? (
            <View style={[styles.composer, { paddingBottom: keyboard.open ? spacing.sm : insets.bottom + spacing.sm }]}>
              {recording ? (
                <>
                  <Button title="Discard" variant="quiet" onPress={() => stopVoice(false)} />
                  <View style={styles.recording}>
                    <Status label={`Recording ${clock(recordedMs)} of 1:00`} tone="error" icon="microphone" />
                  </View>
                  <Button title="Send" icon="send" onPress={() => stopVoice(true)} />
                </>
              ) : (
                <>
                  <IconButton icon="image-outline" label="Send a photo" color={colors.primary.saffron} disabled={sending} onPress={sendPhoto} />
                  <IconButton icon="microphone-outline" label="Record a voice note" color={colors.primary.saffron} disabled={sending} onPress={startVoice} />
                  <TextInput value={text} onChangeText={setText} placeholder="Write as the ashram" placeholderTextColor={colors.text.secondary} selectionColor={colors.primary.saffron} multiline maxLength={4000} style={styles.input} accessibilityLabel="Message" />
                  <Pressable onPress={() => post('text')} disabled={!text.trim() || sending} accessibilityRole="button" accessibilityLabel="Send message" accessibilityState={{ disabled: !text.trim() || sending }} style={[styles.send, (!text.trim() || sending) && styles.sendOff]}>
                    <Icon name="send" size={22} color={!text.trim() || sending ? colors.text.secondary : colors.text.white} />
                  </Pressable>
                </>
              )}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  flex: { flex: 1 },
  tabs: { paddingHorizontal: spacing.page, paddingBottom: spacing.sm },
  people: { paddingHorizontal: spacing.page, paddingTop: spacing.sm, gap: 28 },
  person: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.smd, paddingLeft: spacing.md, paddingRight: spacing.sm, paddingVertical: 6 },
  personName: { ...typography.titleSm, flex: 1, color: colors.text.primary },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  messages: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.smd },
  line: { flexDirection: 'row', alignItems: 'center' },
  lineOurs: { flexDirection: 'row-reverse' },
  bubble: { maxWidth: '82%', padding: spacing.smd, gap: 4, borderRadius: borderRadius.lg, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border.gold, backgroundColor: colors.background.warmWhite },
  bubbleOurs: { backgroundColor: colors.primary.maroon, borderColor: colors.primary.maroon, borderBottomLeftRadius: borderRadius.lg, borderBottomRightRadius: 4 },
  sender: { ...typography.label, color: colors.primary.saffron },
  body: { ...typography.body },
  time: { ...typography.micro, color: colors.text.secondary },
  timeOurs: { color: '#F7E6DE' },
  photo: { width: 220, height: 165, borderRadius: borderRadius.md, backgroundColor: tints.brand },
  voice: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border.gold, backgroundColor: colors.background.warmWhite },
  recording: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 52 },
  input: { flex: 1, minHeight: 48, maxHeight: 128, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, lineHeight: 24, fontFamily: fonts.regular, color: colors.text.primary, borderRadius: 24, borderWidth: 1, borderColor: colors.border.field, backgroundColor: colors.background.parchment },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginLeft: spacing.xs, backgroundColor: colors.primary.saffron },
  sendOff: { backgroundColor: colors.background.sandstone },
});
