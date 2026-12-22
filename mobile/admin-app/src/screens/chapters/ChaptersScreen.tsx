import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import api from '../../services/api';
import { borderRadius, colors, spacing } from '../../theme';
import { AdminSurface, AppSpinner } from '../../components/common';

type Chapter = {
  _id: string;
  title: string;
  description?: string;
  status?: string;
  joinMode?: 'open' | 'approval';
  memberCount?: number;
};

export function ChaptersScreen() {
  const navigation = useNavigation<any>();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await api.get('/admin/chapters');
      setChapters(Array.isArray(response.data) ? response.data : []);
    } catch {
      Alert.alert('Chapters', 'The chapter list could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const create = async () => {
    if (!title.trim()) {
      Alert.alert('Chapters', 'Give the chapter a title.');
      return;
    }
    await api.post('/admin/chapters', { title: title.trim(), description: description.trim(), joinMode: 'approval' });
    setTitle('');
    setDescription('');
    load();
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <AppSpinner size="large" color={colors.primary.maroon} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>New chapter</Text>
      <TextInput value={title} onChangeText={setTitle} placeholder="Title" placeholderTextColor={colors.text.secondary} style={styles.input} />
      <TextInput value={description} onChangeText={setDescription} placeholder="What this chapter is for" placeholderTextColor={colors.text.secondary} style={[styles.input, styles.multiline]} multiline />
      <Text style={styles.meta}>Devotees can request a place. They enter only after you accept them.</Text>
      <TouchableOpacity style={styles.create} onPress={create} accessibilityRole="button">
        <Text style={styles.createText}>Create chapter</Text>
      </TouchableOpacity>

      {chapters.map((chapter) => (
        <TouchableOpacity
          key={chapter._id}
          onPress={() => navigation.navigate('ChapterDesk', { chapterId: chapter._id, title: chapter.title })}
          accessibilityRole="button"
        >
          <AdminSurface style={styles.card}>
            <View style={styles.cardTop}>
              <Icon name="account-group-outline" size={22} color={colors.primary.saffron} />
              <Text style={styles.cardTitle}>{chapter.title}</Text>
            </View>
            {chapter.description ? <Text style={styles.cardBody}>{chapter.description}</Text> : null}
            <Text style={styles.meta}>
              {chapter.memberCount || 0} members · Requests need acceptance · {chapter.status || 'active'}
            </Text>
          </AdminSurface>
        </TouchableOpacity>
      ))}
      {chapters.length === 0 ? <Text style={styles.meta}>No chapters yet.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.parchment },
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xl },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background.parchment },
  heading: { fontSize: 22, color: colors.primary.maroon, fontWeight: '700' },
  input: { minHeight: 44, borderWidth: 1, borderColor: colors.border.gold as string, borderRadius: borderRadius.md, backgroundColor: colors.background.warmWhite, color: colors.text.primary, paddingHorizontal: spacing.md },
  multiline: { minHeight: 88, textAlignVertical: 'top', paddingVertical: spacing.sm },
  create: { minHeight: 48, borderRadius: 24, backgroundColor: colors.primary.maroon, alignItems: 'center', justifyContent: 'center' },
  createText: { color: colors.text.white, fontWeight: '700' },
  card: { gap: spacing.xs, marginTop: spacing.sm },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { flex: 1, fontSize: 18, color: colors.text.primary, fontWeight: '700' },
  cardBody: { color: colors.text.secondary, lineHeight: 20 },
  meta: { color: colors.text.secondary },
});
