import React, { useState } from 'react';
import { Image, StyleSheet, Text } from 'react-native';
import { Facts, Group, Initials, ListView, PersonHeader, Row, Sheet, Status, useList } from '../../components/ui';
import { borderRadius, colors, typography } from '../../theme';
import { formatDate, isUrl, parseDate } from '../../utils/format';

interface OfflineRecord {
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
}

const typeOf = (record: OfflineRecord) => (record.registrationType || '').toLowerCase();
const LABEL: Record<string, string> = { existing: 'Already initiated', new: 'New' };

/** The ashram's own register. It is never shown on the website or in the devotee app. */
export function OfflineDikshaScreen() {
  const list = useList<OfflineRecord>('/offline-diksha', 'records');
  const [item, setItem] = useState<OfflineRecord | null>(null);
  const [open, setOpen] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  return (
    <>
      <ListView
        list={list}
        what="records"
        top={list.items.length ? <Text style={styles.about}>Records kept by the ashram. Only the team can see them.</Text> : null}
        filters={[
          { id: 'all', label: 'All', test: () => true },
          { id: 'existing', label: LABEL.existing, test: (r) => typeOf(r) === 'existing' },
          { id: 'new', label: LABEL.new, test: (r) => typeOf(r) === 'new' },
        ]}
        searchOf={(r) => `${r.fullName || ''} ${r.spiritualName || ''} ${r.mobileNumber || ''} ${r.email || ''} ${r.currentCity || ''}`}
        searchHint="Search by name, phone or city"
        sort={(a, b) => (parseDate(b.registrationDate || b.createdAt)?.getTime() || 0) - (parseDate(a.registrationDate || a.createdAt)?.getTime() || 0)}
        renderRow={(r) => (
          <Row
            lead={<Initials name={r.fullName} />}
            title={r.fullName || 'No name recorded'}
            lines={[[r.currentCity, r.mobileNumber].filter(Boolean).join(' · '), formatDate(r.registrationDate || r.createdAt)]}
            onPress={() => {
              setItem(r);
              setPhotoFailed(false);
              setOpen(true);
            }}
          />
        )}
        empty={{ icon: 'book-account-outline', title: 'No records yet' }}
      />
      <Sheet visible={open} title="Diksha record" onClose={() => setOpen(false)}>
        {item ? (
          <>
            <PersonHeader name={item.fullName || 'No name recorded'} line={item.currentCity} phone={item.mobileNumber} whatsapp={item.whatsappNumber} email={item.email} status={<Status label={LABEL[typeOf(item)] || item.registrationType || 'Record'} tone="brand" />} />
            {isUrl(item.recentPhoto) && !photoFailed ? <Image source={{ uri: item.recentPhoto }} style={styles.photo} resizeMode="contain" onError={() => setPhotoFailed(true)} accessibilityLabel={`Photo of ${item.fullName || 'this person'}`} /> : null}
            <Group title="Diksha">
              <Facts
                items={[
                  { label: 'Year', value: item.dikshaYear },
                  { label: 'Place', value: item.dikshaPlace },
                  { label: 'Spiritual name', value: item.spiritualName },
                  { label: 'Earlier Diksha', value: item.previousDiksha },
                  { label: 'Progress', value: item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1).replace(/_/g, ' ') : undefined },
                  { label: 'Path', value: item.spiritualPath, long: true },
                  { label: 'Intention', value: item.spiritualIntent, long: true },
                  { label: 'Message', value: item.message, long: true },
                  { label: 'Team note', value: item.adminNotes, long: true },
                ]}
              />
            </Group>
            <Group title="Personal details">
              <Facts
                items={[
                  { label: 'Phone', value: item.mobileNumber },
                  { label: 'WhatsApp', value: item.whatsappNumber },
                  { label: 'Email', value: item.email },
                  { label: 'Born', value: formatDate(item.dateOfBirth) },
                  { label: 'Anniversary', value: formatDate(item.anniversaryDate) },
                  { label: 'Gender', value: item.gender },
                  { label: 'Nationality', value: item.nationality },
                  { label: 'Work', value: item.occupation },
                  { label: 'Photo from', value: item.photoSource },
                  { label: 'Aadhaar', value: item.aadhaarNumber },
                  { label: 'Passport', value: item.passportNumber },
                  { label: 'Aadhaar copy', value: isUrl(item.aadhaarDocument) && 'Open the document', link: item.aadhaarDocument },
                  { label: 'Passport copy', value: isUrl(item.passportDocument) && 'Open the document', link: item.passportDocument },
                ]}
              />
            </Group>
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  about: { ...typography.bodySm, color: colors.text.secondary },
  photo: { width: '100%', height: 280, borderRadius: borderRadius.lg, backgroundColor: colors.background.sandstone },
});
