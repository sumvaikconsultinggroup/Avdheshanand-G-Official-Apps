import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import api from '../../services/api';
import { borderRadius, colors, spacing } from '../../theme';
import { AdminPill, AdminSurface, AppSpinner, Badge, PagedFlatList, PagedPillRow } from '../../components/common';

type RegistrationType = 'all' | 'existing' | 'new';

type OfflineRecord = {
  _id: string;
  registrationType?: string;
  status?: string;
  fullName?: string;
  dateOfBirth?: string;
  anniversaryDate?: string;
  occupation?: string;
  gender?: string;
  nationality?: string;
  mobileNumber?: string;
  email?: string;
  whatsappNumber?: string;
  aadhaarNumber?: string;
  aadhaarDocument?: string;
  passportNumber?: string;
  passportDocument?: string;
  recentPhoto?: string;
  photoSource?: string;
  spiritualIntent?: string;
  spiritualPath?: string;
  previousDiksha?: string;
  dikshaYear?: number;
  dikshaPlace?: string;
  spiritualName?: string;
  currentCity?: string;
  message?: string;
  adminNotes?: string;
  registrationDate?: string;
  createdAt?: string;
};

const TYPE_LABEL: Record<Exclude<RegistrationType, 'all'>, string> = {
  existing: 'Existing',
  new: 'New',
};

function formatDate(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function isUrl(value?: string | null) {
  return typeof value === 'string' && /^https?:\/\//i.test(value);
}

function Field({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label}</Text>
      <Text style={styles.sectionValue} selectable>
        {String(value)}
      </Text>
    </View>
  );
}

function DocLink({ label, url }: { label: string; url?: string | null }) {
  if (!isUrl(url)) return null;
  return (
    <TouchableOpacity
      style={styles.docButton}
      onPress={() => Linking.openURL(url as string)}
      activeOpacity={0.85}
      accessibilityRole="link"
      accessibilityLabel={label}
    >
      <Icon name="file-document-outline" size={18} color={colors.primary.saffron} />
      <Text style={styles.docLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

export function OfflineDikshaScreen() {
  const { height } = useWindowDimensions();
  const [records, setRecords] = useState<OfflineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<RegistrationType>('all');
  const [selected, setSelected] = useState<OfflineRecord | null>(null);
  const [photoFailed, setPhotoFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await api.get('/offline-diksha');
      const data = Array.isArray(response.data) ? response.data : [];
      setRecords(data);
    } catch {
      console.error('Failed to load offline diksha');
      Alert.alert('Offline Diksha', 'The register could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPhotoFailed(false);
  }, [selected?._id]);

  const filtered = useMemo(() => {
    if (filter === 'all') return records;
    return records.filter((item) => (item.registrationType || '').toLowerCase() === filter);
  }, [filter, records]);

  const typeOf = (item: OfflineRecord) => {
    const key = (item.registrationType || '').toLowerCase();
    if (key === 'existing' || key === 'new') return TYPE_LABEL[key];
    return item.registrationType || 'Record';
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <AppSpinner size="large" color={colors.primary.maroon} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <PagedFlatList
        items={filtered}
        resetKey={filter}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary.maroon}
            colors={[colors.primary.maroon]}
          />
        }
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Offline Diksha</Text>
            <Text style={styles.subtitle}>
              {records.length} records already collected for the ashram team. This register is not on the website or the devotee app.
            </Text>
            <PagedPillRow style={styles.pills}>
              {(['all', 'existing', 'new'] as RegistrationType[]).map((item) => (
                <AdminPill
                  key={item}
                  label={item === 'all' ? 'All' : TYPE_LABEL[item]}
                  selected={filter === item}
                  onPress={() => setFilter(item)}
                />
              ))}
            </PagedPillRow>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No offline diksha records in this view.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setSelected(item)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.fullName || 'record'}`}
          >
            <AdminSurface style={styles.card}>
              <View style={styles.row}>
                <View style={styles.identity}>
                  <Text style={styles.name}>{item.fullName || 'Unnamed record'}</Text>
                  {item.currentCity ? <Text style={styles.meta}>{item.currentCity}</Text> : null}
                  {item.mobileNumber ? <Text style={styles.meta}>{item.mobileNumber}</Text> : null}
                </View>
                <Badge label={typeOf(item)} tone={colors.primary.saffron} variant="soft" />
              </View>
              <Text style={styles.footer}>
                {[item.status || 'pending', formatDate(item.registrationDate || item.createdAt)].filter(Boolean).join(' · ')}
              </Text>
            </AdminSurface>
          </TouchableOpacity>
        )}
      />

      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelected(null)}
            accessibilityRole="button"
            accessibilityLabel="Close record"
          />
          {selected ? (
            <View style={[styles.modalCard, { maxHeight: height * 0.86 }]}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeading}>
                  <Text style={styles.modalTitle}>{selected.fullName || 'Offline Diksha'}</Text>
                  <Text style={styles.modalMeta}>{typeOf(selected)}</Text>
                  {selected.currentCity ? <Text style={styles.modalMeta}>{selected.currentCity}</Text> : null}
                </View>
                <TouchableOpacity
                  style={styles.modalClose}
                  onPress={() => setSelected(null)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <Icon name="close" size={20} color={colors.text.primary} />
                </TouchableOpacity>
              </View>
              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalScrollContent}
                showsVerticalScrollIndicator={false}
              >
                {isUrl(selected.recentPhoto) && !photoFailed ? (
                  <Image
                    source={{ uri: selected.recentPhoto }}
                    style={styles.photo}
                    accessibilityLabel="Recent photo"
                    onError={() => setPhotoFailed(true)}
                  />
                ) : null}
                <Field label="Spiritual name" value={selected.spiritualName} />
                <Field label="Gender" value={selected.gender} />
                <Field label="Date of birth" value={formatDate(selected.dateOfBirth)} />
                <Field label="Anniversary" value={formatDate(selected.anniversaryDate)} />
                <Field label="Occupation" value={selected.occupation} />
                <Field label="Nationality" value={selected.nationality} />
                <Field label="Mobile" value={selected.mobileNumber} />
                <Field label="WhatsApp" value={selected.whatsappNumber} />
                <Field label="Email" value={selected.email} />
                <Field label="Aadhaar number" value={selected.aadhaarNumber} />
                <Field label="Passport number" value={selected.passportNumber} />
                <Field label="Diksha year" value={selected.dikshaYear} />
                <Field label="Diksha place" value={selected.dikshaPlace} />
                <Field label="Previous diksha" value={selected.previousDiksha} />
                <Field label="Spiritual path" value={selected.spiritualPath} />
                <Field label="Spiritual intent" value={selected.spiritualIntent} />
                <Field label="Message" value={selected.message} />
                <Field label="Admin notes" value={selected.adminNotes} />
                <Field label="Photo source" value={selected.photoSource} />
                <Field label="Registered" value={formatDate(selected.registrationDate || selected.createdAt)} />
                <Field label="Status" value={selected.status} />
                <DocLink label="Open Aadhaar document" url={selected.aadhaarDocument} />
                <DocLink label="Open passport document" url={selected.passportDocument} />
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.parchment },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background.parchment },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  header: { marginBottom: spacing.sm, gap: spacing.sm },
  title: { fontSize: 24, fontWeight: '700', color: colors.primary.maroon },
  subtitle: { color: colors.text.secondary, lineHeight: 22 },
  pills: { marginTop: spacing.sm },
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  identity: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text.primary, lineHeight: 22 },
  meta: { color: colors.text.secondary, lineHeight: 20 },
  footer: { color: colors.text.secondary, fontSize: 13 },
  empty: { textAlign: 'center', color: colors.text.secondary, marginTop: spacing.lg },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(47, 21, 5, 0.46)',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.background.warmWhite,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border.gold as string,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.gold as string,
  },
  modalHeading: { flex: 1, gap: 2 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: colors.primary.maroon, lineHeight: 28 },
  modalMeta: { color: colors.text.secondary, lineHeight: 20 },
  modalClose: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.parchment,
  },
  modalScroll: { flexGrow: 0 },
  modalScrollContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  photo: { width: '100%', height: 180, borderRadius: borderRadius.md, backgroundColor: colors.background.parchment },
  section: { gap: 2 },
  sectionLabel: { fontSize: 12, color: colors.text.secondary, textTransform: 'uppercase', letterSpacing: 0.4 },
  sectionValue: { color: colors.text.primary, lineHeight: 22, fontSize: 16 },
  docButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  docLabel: { color: colors.primary.saffron, fontSize: 16, fontWeight: '600' },
});
