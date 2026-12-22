import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
} from 'expo-audio';
import api from '../../services/api';
import { listenToChapter } from '../../services/chapterStream';
import { borderRadius, colors, spacing } from '../../theme';

type ChapterMessage = {
  _id: string;
  senderName: string;
  type: 'text' | 'image' | 'voice';
  text?: string;
  mediaUrl?: string;
};

type Member = { _id: string; userId: string; name?: string; status: string };

function VoiceNote({ url }: { url: string }) {
  const player = useAudioPlayer(url);
  return (
    <TouchableOpacity onPress={() => player.play()} accessibilityRole="button" accessibilityLabel="Play voice note">
      <Text style={styles.link}>Play voice note</Text>
    </TouchableOpacity>
  );
}

export function ChapterDeskScreen() {
  const route = useRoute<any>();
  const chapterId = route.params?.chapterId as string;
  const title = route.params?.title as string;
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [tab, setTab] = useState<'room' | 'people'>('room');
  const [messages, setMessages] = useState<ChapterMessage[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const started = React.useRef(0);

  const loadMessages = useCallback(async () => {
    const response = await api.get(`/admin/chapters/${chapterId}/messages`);
    setMessages(Array.isArray(response.data) ? response.data : []);
  }, [chapterId]);

  const loadMembers = useCallback(async () => {
    const response = await api.get(`/admin/chapters/${chapterId}/members`);
    setMembers(Array.isArray(response.data) ? response.data : []);
  }, [chapterId]);

  useEffect(() => {
    let poll: ReturnType<typeof setInterval> | null = null;
    const startPoll = () => {
      if (poll) return;
      poll = setInterval(() => {
        loadMessages().catch(() => undefined);
      }, 4000);
    };
    loadMessages().catch(() => undefined);
    loadMembers().catch(() => undefined);
    const stop = listenToChapter(
      `/admin/chapters/${chapterId}/stream`,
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
        if (event.type === 'members') {
          loadMembers().catch(() => undefined);
        }
      },
      startPoll
    );
    return () => {
      stop();
      if (poll) clearInterval(poll);
    };
  }, [chapterId, loadMembers, loadMessages]);

  const send = async (kind: 'text' | 'image' | 'voice', file?: { uri: string; name: string; type: string }, durationMs?: number) => {
    const form = new FormData();
    form.append('type', kind);
    if (kind === 'text') form.append('text', text.trim());
    if (file) form.append('file', file as unknown as Blob);
    if (durationMs) form.append('durationMs', String(durationMs));
    await api.post(`/admin/chapters/${chapterId}/messages`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (kind === 'text') setText('');
    await loadMessages();
  };

  const removeMessage = (messageId: string) => {
    Alert.alert('Remove message', 'This hides the message for everyone in the chapter.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await api.delete(`/admin/chapters/${chapterId}/messages/${messageId}`);
          loadMessages();
        },
      },
    ]);
  };

  const setMember = async (userId: string, status: 'kicked' | 'active') => {
    await api.put(`/admin/chapters/${chapterId}/members/${userId}`, { status });
    loadMembers();
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    await send('image', { uri: asset.uri, name: 'chapter.jpg', type: asset.mimeType || 'image/jpeg' });
  };

  const toggleVoice = async () => {
    if (!recording) {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) return;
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
    if (!recorder.uri || duration > 60000) return;
    await send('voice', { uri: recorder.uri, name: 'note.m4a', type: 'audio/m4a' }, duration);
  };

  const archive = () => {
    Alert.alert('Archive chapter', 'Members will no longer be able to open it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: async () => {
          await api.delete(`/admin/chapters/${chapterId}`);
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === 'room' && styles.tabOn]} onPress={() => setTab('room')}>
          <Text style={styles.tabText}>Room</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'people' && styles.tabOn]} onPress={() => setTab('people')}>
          <Text style={styles.tabText}>People</Text>
        </TouchableOpacity>
      </View>
      {tab === 'room' ? (
        <View style={styles.room}>
          <ScrollView style={styles.roomScroll} contentContainerStyle={styles.messages}>
            {messages.map((item) => (
              <View key={item._id} style={styles.bubble}>
                <Text style={styles.name}>{item.senderName}</Text>
                {item.type === 'text' ? <Text style={styles.body}>{item.text}</Text> : null}
                {item.type === 'image' && item.mediaUrl ? <Image source={{ uri: item.mediaUrl }} style={styles.image} /> : null}
                {item.type === 'voice' && item.mediaUrl ? <VoiceNote url={item.mediaUrl} /> : null}
                <TouchableOpacity onPress={() => removeMessage(item._id)} accessibilityLabel="Remove message">
                  <Text style={styles.remove}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
          <View style={styles.composer}>
            <TouchableOpacity onPress={pickImage} style={styles.icon} accessibilityLabel="Send a picture">
              <Icon name="image-outline" size={22} color={colors.primary.saffron} />
            </TouchableOpacity>
            <TouchableOpacity onPress={toggleVoice} style={styles.icon} accessibilityLabel="Record a voice note">
              <Icon name={recording ? 'stop' : 'microphone'} size={22} color={colors.primary.saffron} />
            </TouchableOpacity>
            <TextInput value={text} onChangeText={setText} placeholder="Write as the ashram" placeholderTextColor={colors.text.secondary} style={styles.input} />
            <TouchableOpacity onPress={() => send('text')} style={styles.send} accessibilityLabel="Send">
              <Icon name="send" size={18} color={colors.text.white} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.messages}>
          {members.map((member) => (
            <View key={member._id} style={styles.person}>
              <View style={styles.personText}>
                <Text style={styles.name}>{member.name || 'Devotee'}</Text>
                <Text style={styles.meta}>{member.status}</Text>
              </View>
              {member.status === 'kicked' || member.status === 'pending' ? (
                <TouchableOpacity style={styles.restore} onPress={() => setMember(member.userId, 'active')}>
                  <Text style={styles.restoreText}>{member.status === 'pending' ? 'Accept' : 'Restore'}</Text>
                </TouchableOpacity>
              ) : null}
              {member.status !== 'kicked' ? (
                <TouchableOpacity style={styles.kick} onPress={() => setMember(member.userId, 'kicked')}>
                  <Text style={styles.kickText}>Remove</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ))}
          {members.length === 0 ? <Text style={styles.meta}>No one has joined yet.</Text> : null}
          <TouchableOpacity onPress={archive} style={styles.archive}>
            <Text style={styles.kickText}>Archive chapter</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.parchment },
  room: { flex: 1 },
  roomScroll: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: colors.primary.maroon, padding: spacing.md },
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md },
  tab: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border.gold as string },
  tabOn: { backgroundColor: colors.background.warmWhite },
  tabText: { color: colors.text.primary, fontWeight: '600' },
  messages: { padding: spacing.md, gap: spacing.sm },
  bubble: { backgroundColor: colors.background.warmWhite, borderRadius: borderRadius.lg, padding: spacing.sm, gap: 4, borderWidth: 1, borderColor: colors.border.gold as string },
  name: { color: colors.primary.maroon, fontWeight: '700' },
  body: { color: colors.text.primary, fontSize: 16, lineHeight: 22 },
  image: { width: 220, height: 160, borderRadius: borderRadius.md },
  link: { color: colors.primary.saffron, fontWeight: '600', minHeight: 44, textAlignVertical: 'center' },
  remove: { color: colors.status.error, fontSize: 13 },
  composer: { flexDirection: 'row', alignItems: 'center', padding: spacing.sm, gap: spacing.xs },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 44, color: colors.text.primary },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary.maroon, alignItems: 'center', justifyContent: 'center' },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  personText: { flex: 1 },
  meta: { color: colors.text.secondary },
  kick: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md },
  kickText: { color: colors.status.error, fontWeight: '700' },
  restore: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md },
  restoreText: { color: colors.primary.saffron, fontWeight: '700' },
  archive: { marginTop: spacing.lg, minHeight: 44, justifyContent: 'center' },
});
