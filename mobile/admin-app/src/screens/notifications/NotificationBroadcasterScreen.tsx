import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRoute } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Button, ChoiceField, confirm, DateField, Empty, Group, IconButton, ImageField, Segmented, Sheet, Status, surface, TextField, toast, useBottomSpace, useForm, useList } from '../../components/ui';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import { borderRadius, colors, spacing, Tone, typography } from '../../theme';
import { errorText, formatDateTime, parseDate, plural } from '../../utils/format';

type Kind = 'push' | 'whatsapp';
type Audience = 'all_followers' | 'city_followers';

interface Scheduled {
  _id: string;
  title: string;
  mode: string;
  scheduledAt: string;
  status: string;
}

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

const STATE: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Waiting to go out', tone: 'warning' },
  processing: { label: 'Going out now', tone: 'info' },
  sent: { label: 'Sent', tone: 'success' },
  failed: { label: 'Not sent', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

const blank = { kind: 'push' as Kind, audience: 'all_followers' as Audience, city: '', title: '', body: '', eventName: '', eventDate: '', eventPlace: '', message: '', photo: '', later: 'now' as 'now' | 'later', sendAt: '' };
type Values = typeof blank;

/** The wording the server uses when nobody writes their own. */
const standardMessage = (v: Values) =>
  `🕉️ Hari Om, Devotee 🙏\n\nWith divine blessings, you are lovingly invited to offer your seva:\n\n📿 ${v.eventName || 'the upcoming event'}` +
  `${v.eventDate ? `\n🗓️  ${formatDateTime(v.eventDate)}` : ''}${v.eventPlace ? `\n📍  ${v.eventPlace}` : ''}\n\n` +
  'Your presence and selfless service mean a great deal to us. Kindly confirm your availability with the Ashram team. 🌸\n\nWith gratitude & blessings,\nSwami Avdheshanand G\nTowards Divinity';

export function NotificationBroadcasterScreen() {
  const route = useRoute<any>();
  const bottom = useBottomSpace();
  const { can } = usePermissions();
  const list = useList<Scheduled>('/notifications/scheduled', 'notifications');
  const form = useForm<Values>(blank);
  const [open, setOpen] = useState(!!route.params?.create);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const encoded = useRef('');
  const maySend = can('notifications', 'create');
  const { values } = form;

  const start = () => {
    form.start(blank);
    encoded.current = '';
    setProblem(null);
    setOpen(true);
  };

  const pickPhoto = async () => {
    const allowed = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!allowed.granted) throw new Error('Allow photo access for this app in your phone settings, then try again.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
    const asset = result.canceled ? null : result.assets?.[0];
    if (!asset?.base64) return null;
    if (Math.ceil((asset.base64.length * 3) / 4) > MAX_IMAGE_BYTES) throw new Error('That photo is too large. Choose one under 3 MB.');
    encoded.current = `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`;
    return asset.uri;
  };

  const push = values.kind === 'push';
  const city = values.city.trim();
  const sendAt = values.later === 'later' ? parseDate(values.sendAt) : null;
  const audience = push ? (values.audience === 'all_followers' ? 'everyone who has the app' : `app users in ${city}`) : `every approved volunteer in ${city}`;

  const send = async () => {
    setProblem(null);
    const ok = form.check({
      city: (!push || values.audience === 'city_followers') && !city && 'Enter the city.',
      title: push && !values.title.trim() && 'Write a title.',
      body: push && !values.body.trim() && 'Write the message.',
      eventName: !push && !values.eventName.trim() && !values.message.trim() && 'Enter the event, or write your own message below.',
      sendAt: values.later === 'later' && (!sendAt ? 'Choose when it should go out.' : sendAt.getTime() <= Date.now() && 'Choose a time that has not passed yet.'),
    });
    if (!ok) {
      setProblem('Please fix the fields marked in red.');
      return;
    }
    const yes = await confirm({
      title: sendAt ? `Schedule for ${formatDateTime(values.sendAt)}?` : `Send to ${audience}?`,
      message: `${push ? `“${values.title.trim()}”\n${values.body.trim()}` : values.eventName.trim() || 'Your own message'}\n\n${sendAt ? `It will go to ${audience}. You can cancel it until then.` : 'It goes out straight away and cannot be taken back.'}`,
      confirmLabel: sendAt ? 'Schedule' : 'Send now',
      cancelLabel: 'Keep editing',
    });
    if (!yes) return;
    setBusy(true);
    try {
      const extra = { imageBase64: (values.photo && encoded.current) || undefined, scheduledAt: sendAt?.toISOString() };
      const { data } = await api.post(
        '/notifications/broadcast',
        push
          ? { mode: 'push', title: values.title.trim(), body: values.body.trim(), audience: values.audience, cityName: values.audience === 'city_followers' ? city : undefined, ...extra }
          : {
              mode: 'volunteer_whatsapp',
              cityName: city,
              eventName: values.eventName.trim() || undefined,
              eventDate: values.eventDate || undefined,
              eventLocation: values.eventPlace.trim() || undefined,
              message: values.message.trim() || undefined,
              ...extra,
            },
      );
      if (!push && !data?.scheduled && !data?.whatsappSent) {
        const reason = Array.isArray(data?.failures) && data.failures[0] ? String(data.failures[0]) : '';
        setProblem(data?.matchedVolunteers ? `Nothing was sent to the ${plural(data.matchedVolunteers, 'volunteer')} in ${city}. ${reason}`.trim() : `There are no approved volunteers in ${city}, so nothing was sent.`);
        return;
      }
      setOpen(false);
      form.start(blank);
      toast(
        data?.scheduled
          ? `Scheduled for ${formatDateTime(data.scheduledAt || values.sendAt)}`
          : push
            ? `Sent to ${plural(data?.pushSent ?? 0, 'phone')}`
            : `Sent to ${data.whatsappSent} of ${plural(data.matchedVolunteers ?? data.whatsappSent, 'volunteer')}`,
      );
      list.reload();
    } catch (error) {
      setProblem(errorText(error, 'It may not have been sent. Check the list before you try again.'));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (item: Scheduled) => {
    const yes = await confirm({ title: `Cancel “${item.title}”?`, message: `It will not go out on ${formatDateTime(item.scheduledAt)}.`, confirmLabel: 'Cancel sending', cancelLabel: 'Keep it', destructive: true });
    if (!yes) return;
    try {
      await api.delete(`/notifications/scheduled/${item._id}`);
      toast('It will not be sent');
    } catch (error) {
      toast(errorText(error, 'It could not be cancelled. Try again.'), 'bad');
    }
    list.reload();
  };

  return (
    <>
      <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
        <Text style={styles.about}>Reach devotees on their phones, or ask volunteers in one city for help on WhatsApp.</Text>
        {maySend ? <Button title="Write a new one" icon="pencil-outline" onPress={start} /> : null}
        <Group title="Scheduled and recent">
          {list.items.length ? (
            <View style={surface.card}>
              {list.items.map((item, index) => (
                <View key={item._id} style={[styles.row, index > 0 && styles.divided]}>
                  <Icon name={item.mode === 'push' ? 'bell-outline' : 'whatsapp'} size={24} color={colors.primary.saffron} />
                  <View style={styles.grow}>
                    <Text style={styles.rowTitle}>{item.title}</Text>
                    <Text style={styles.rowText}>{formatDateTime(item.scheduledAt)}</Text>
                    <Status {...(STATE[item.status] || { label: item.status, tone: 'neutral' as Tone })} />
                  </View>
                  {item.status === 'pending' && can('notifications', 'delete') ? <IconButton icon="close" label={`Cancel ${item.title}`} onPress={() => cancel(item)} /> : null}
                </View>
              ))}
            </View>
          ) : list.loading ? null : list.error ? (
            <Empty icon="wifi-off" title="Could not load the list" text={list.error} action="Try again" onAction={list.reload} />
          ) : (
            <Text style={styles.about}>Nothing is scheduled.</Text>
          )}
        </Group>
      </ScrollView>

      <Sheet
        visible={open && maySend}
        title="New notification"
        onClose={() => setOpen(false)}
        dirty={form.dirty}
        busy={busy}
        error={problem}
        attempt={form.attempt}
        note={push || city ? `Goes to ${push && values.audience === 'city_followers' && !city ? 'app users in one city' : audience}.` : undefined}
        footer={<Button title={values.later === 'later' ? 'Schedule' : 'Send now'} icon={values.later === 'later' ? 'clock-outline' : 'send'} onPress={send} loading={busy} grow />}
      >
        <Segmented<Kind>
          label="Kind of message"
          value={values.kind}
          onChange={(v) => form.set('kind', v)}
          options={[
            { id: 'push', label: 'App notification' },
            { id: 'whatsapp', label: 'Volunteers' },
          ]}
        />
        {push ? (
          <Group>
            <ChoiceField<Audience>
              label="Who gets it"
              value={values.audience}
              onChange={(v) => form.set('audience', v)}
              options={[
                { id: 'all_followers', label: 'Everyone' },
                { id: 'city_followers', label: 'One city' },
              ]}
            />
            {values.audience === 'city_followers' ? <TextField label="City" required value={values.city} onChange={(v) => form.set('city', v)} error={form.errors.city} placeholder="Delhi" /> : null}
            <TextField label="Title" required value={values.title} onChange={(v) => form.set('title', v)} error={form.errors.title} placeholder="Darshan at 5 PM today" />
            <TextField label="Message" required multiline value={values.body} onChange={(v) => form.set('body', v)} error={form.errors.body} hint="Phones show about two lines, so put the main point first." />
          </Group>
        ) : (
          <Group>
            <TextField label="City" required value={values.city} onChange={(v) => form.set('city', v)} error={form.errors.city} placeholder="Haridwar" hint="Approved volunteers there get a WhatsApp message." />
            <TextField label="Event" value={values.eventName} onChange={(v) => form.set('eventName', v)} error={form.errors.eventName} />
            <DateField label="Event date and time" withTime clearable value={values.eventDate} onChange={(v) => form.set('eventDate', v)} />
            <TextField label="Place" value={values.eventPlace} onChange={(v) => form.set('eventPlace', v)} />
            <TextField label="Your own message" multiline value={values.message} onChange={(v) => form.set('message', v)} hint="Leave empty to use the standard invitation below." />
            {values.message.trim() ? null : (
              <View style={styles.preview}>
                <Text style={styles.previewText}>{standardMessage(values)}</Text>
              </View>
            )}
          </Group>
        )}
        <ImageField label="Photo" hint="Optional. Up to 3 MB." picked={values.photo || null} source={pickPhoto} onPick={(uri) => form.set('photo', uri || '')} />
        <Group>
          <ChoiceField<'now' | 'later'>
            label="When"
            value={values.later}
            onChange={(v) => form.set('later', v)}
            options={[
              { id: 'now', label: 'Now' },
              { id: 'later', label: 'Later' },
            ]}
          />
          {values.later === 'later' ? <DateField label="Send at" required withTime min={new Date()} value={values.sendAt} onChange={(v) => form.set('sendAt', v)} error={form.errors.sendAt} /> : null}
        </Group>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.lg },
  about: { ...typography.body, color: colors.text.secondary },
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.smd, paddingLeft: spacing.md, paddingRight: spacing.sm, paddingVertical: spacing.smd },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  grow: { flex: 1, gap: 2, alignItems: 'flex-start' },
  rowTitle: { ...typography.titleSm, color: colors.text.primary },
  rowText: { ...typography.bodySm, color: colors.text.secondary },
  preview: { padding: spacing.md, borderRadius: borderRadius.lg, backgroundColor: colors.background.sandstone },
  previewText: { ...typography.body, color: colors.text.primary },
});
