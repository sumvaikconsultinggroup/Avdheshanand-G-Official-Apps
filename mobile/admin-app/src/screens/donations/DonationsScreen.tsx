import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import {
  Button,
  CollectionScreen,
  confirm,
  DateField,
  Empty,
  emptyLanguages,
  Facts,
  filledLanguages,
  FilterChips,
  Group,
  LanguageFields,
  ListView,
  mainText,
  Row,
  ScreenTitle,
  Segmented,
  Sheet,
  Skeleton,
  Stats,
  Status,
  surface,
  SwitchField,
  TextField,
  toast,
  toLanguages,
  useBottomSpace,
  useList,
} from '../../components/ui';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import { borderRadius, colors, spacing, Tone, typography } from '../../theme';
import { DonationAnalytics, DonationCampaign, DonationRecord, LocalizedText } from '../../types';
import { errorText, formatDate, formatDateTime, formatMoney, formatNumber, isUrl, plural, tooLong } from '../../utils/format';

type View3 = 'overview' | 'campaigns' | 'payments';
type Range = 'today' | '7d' | '30d' | 'custom';

const RANGES: { id: Range; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'custom', label: 'Choose dates' },
];

export function DonationsScreen() {
  const route = useRoute<any>();
  const { canAccessModule } = usePermissions();
  const [view, setView] = useState<View3>('overview');
  useEffect(() => {
    if (route.params?.create) setView('campaigns');
  }, [route.params?.create]);

  const switcher = (
    <Segmented<View3>
      label="Donations"
      value={view}
      onChange={setView}
      options={[
        { id: 'overview', label: 'Overview' },
        { id: 'campaigns', label: 'Campaigns' },
        ...(canAccessModule('donationsRecord') ? [{ id: 'payments' as const, label: 'Payments' }] : []),
      ]}
    />
  );

  if (view === 'campaigns') return <Campaigns switcher={switcher} />;
  if (view === 'payments') return <Payments switcher={switcher} />;
  return <Overview switcher={switcher} />;
}

// ─── Overview ────────────────────────────────────────────────────────

function Overview({ switcher }: { switcher: React.ReactNode }) {
  const bottom = useBottomSpace();
  const [range, setRange] = useState<Range>('7d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<DonationAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const latest = useRef(0);

  const incomplete = range === 'custom' && (!from || !to);
  const backwards = range === 'custom' && !!from && !!to && to < from;
  const query = range === 'custom' ? `range=custom&startDate=${encodeURIComponent(from)}&endDate=${encodeURIComponent(to)}` : `range=${range}`;

  const load = useCallback(async () => {
    const turn = ++latest.current;
    if (incomplete || backwards) {
      setLoading(false);
      return;
    }
    try {
      const response = await api.get(`/donations/analytics?${query}`);
      if (turn !== latest.current) return;
      setData(response.data || null);
      setProblem(null);
    } catch (error) {
      if (turn === latest.current) setProblem(errorText(error, 'Check your internet connection, then try again.'));
    } finally {
      if (turn === latest.current) setLoading(false);
    }
  }, [backwards, incomplete, query]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const pick = (next: string) => {
    setLoading(next !== 'custom' || (!!from && !!to));
    setData(null);
    setRange(next as Range);
  };

  const totals = data?.totals;
  const campaigns = [...(data?.campaigns || [])].sort((a, b) => b.totalAmount - a.totalAmount);
  const most = Math.max(1, ...campaigns.map((c) => c.totalAmount));

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: bottom }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
          colors={[colors.primary.saffron]}
          tintColor={colors.primary.saffron}
        />
      }
    >
      <View style={styles.head}>
        <ScreenTitle title="Donations" />
        {switcher}
        <FilterChips options={RANGES} value={range} onChange={pick} />
        {range === 'custom' ? (
          <View style={styles.dates}>
            <DateField label="From" value={from} onChange={setFrom} />
            <DateField label="To" value={to} onChange={setTo} error={backwards && 'This is before the first date.'} />
          </View>
        ) : null}
      </View>

      {incomplete || backwards ? null : problem ? (
        <Empty icon="wifi-off" title="Could not load donations" text={problem} action="Try again" onAction={load} />
      ) : loading || !totals ? (
        <Skeleton rows={3} />
      ) : (
        <View style={styles.sections}>
          <View>
            <Text style={styles.sum} adjustsFontSizeToFit numberOfLines={1}>
              {formatMoney(totals.totalAmount)}
            </Text>
            <Text style={styles.sumText}>
              received from {plural(totals.donationsCount, 'donation')} {range === 'today' ? 'today' : range === 'custom' ? `${formatDate(from)} to ${formatDate(to)}` : `in the last ${range === '7d' ? 7 : 30} days`}
            </Text>
          </View>

          {totals.totalAmount > 0 ? (
            <View style={styles.split}>
              <View style={styles.splitBar} accessible={false}>
                <View style={[styles.splitPart, { flex: totals.oneTimeAmount, backgroundColor: colors.primary.saffron }]} />
                <View style={[styles.splitPart, { flex: totals.subscriptionAmount, backgroundColor: colors.gold.main }]} />
              </View>
              <View style={styles.legend}>
                <Legend color={colors.primary.saffron} label="One-time" value={formatMoney(totals.oneTimeAmount)} />
                <Legend color={colors.gold.main} label="Monthly" value={formatMoney(totals.subscriptionAmount)} />
              </View>
            </View>
          ) : null}

          <Stats
            items={[
              { label: totals.uniqueDonors === 1 ? 'Donor' : 'Donors', value: formatNumber(totals.uniqueDonors) },
              { label: 'Gave again', value: formatNumber(totals.repeatDonors) },
              { label: 'Average gift', value: formatMoney(totals.averageDonation) },
              { label: 'Largest gift', value: formatMoney(totals.maxDonation) },
            ]}
          />

          {campaigns.length ? (
            <Group title="Where it went">
              <View style={[surface.card, styles.bars]}>
                {campaigns.map((campaign) => (
                  <View key={campaign.campaignId || campaign.campaignTitle} style={styles.barRow} accessible accessibilityLabel={`${campaign.campaignTitle}, ${formatMoney(campaign.totalAmount)}, ${plural(campaign.donationsCount, 'donation')}`}>
                    <View style={styles.barText}>
                      <Text style={styles.barName} numberOfLines={2}>
                        {campaign.campaignTitle}
                      </Text>
                      <Text style={styles.barValue}>{formatMoney(campaign.totalAmount)}</Text>
                    </View>
                    <View style={styles.track}>
                      <View style={[styles.fill, { width: `${Math.max(2, (campaign.totalAmount / most) * 100)}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            </Group>
          ) : null}

          {data?.topDonor ? (
            <Group title="Most generous donor">
              <Facts
                items={[
                  { label: 'Name', value: data.topDonor.name },
                  { label: 'Given', value: `${formatMoney(data.topDonor.totalAmount)} in ${plural(data.topDonor.donationCount, 'donation')}` },
                  { label: 'Phone', value: data.topDonor.phone, link: data.topDonor.phone ? `tel:${data.topDonor.phone}` : null },
                  { label: 'Email', value: data.topDonor.email, link: data.topDonor.email ? `mailto:${data.topDonor.email}` : null },
                ]}
              />
            </Group>
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style={styles.legendItem} accessible accessibilityLabel={`${label}, ${value}`}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
      <Text style={styles.legendValue}>{value}</Text>
    </View>
  );
}

// ─── Campaigns ───────────────────────────────────────────────────────

interface CampaignForm {
  title: LocalizedText;
  description: LocalizedText;
  additional: LocalizedText;
  goal: string;
  totalDays: string;
  photoLink: string;
  isActive: boolean;
}

function Campaigns({ switcher }: { switcher: React.ReactNode }) {
  return (
    <CollectionScreen<DonationCampaign, CampaignForm>
      title="Donations"
      top={() => switcher}
      module="donations"
      endpoint="/donate"
      listPath="/donate?all=1"
      one="campaign"
      many="campaigns"
      icon="hand-heart-outline"
      nameOf={(campaign) => campaign.title}
      searchOf={(campaign) => `${campaign.title} ${campaign.description || ''} ${Object.values(campaign.titleTranslations || {}).join(' ')}`}
      filters={[
        { id: 'open', label: 'Open', test: (c) => c.isActive },
        { id: 'closed', label: 'Closed', test: (c) => !c.isActive },
      ]}
      rowOf={(campaign) => {
        const done = campaign.goal > 0 ? Math.min(100, Math.round(((campaign.achieved || 0) / campaign.goal) * 100)) : 0;
        return {
          title: campaign.title,
          image: campaign.backgroundImage,
          lines: [`${formatMoney(campaign.achieved)} of ${formatMoney(campaign.goal)}`],
          extra: (
            <View style={styles.progress}>
              <View style={[styles.track, styles.grow]}>
                <View style={[styles.fill, { width: `${done}%` }, done >= 100 && styles.fillDone]} />
              </View>
              <Text style={[styles.percent, done >= 100 && styles.percentDone]}>{done}%</Text>
            </View>
          ),
        };
      }}
      blank={() => ({ title: emptyLanguages(), description: emptyLanguages(), additional: emptyLanguages(), goal: '', totalDays: '', photoLink: '', isActive: true })}
      toForm={(campaign) => ({
        title: toLanguages(campaign.titleTranslations, campaign.title),
        description: toLanguages(campaign.descriptionTranslations, campaign.description),
        additional: toLanguages(campaign.additionalTextTranslations, campaign.additionalText),
        goal: String(campaign.goal ?? ''),
        totalDays: String(campaign.totalDays ?? ''),
        photoLink: campaign.backgroundImage ?? '',
        isActive: campaign.isActive,
      })}
      rules={(form) => ({
        title: !mainText(form.title) ? 'Write a title in at least one language.' : tooLong(mainText(form.title), 50),
        description: !mainText(form.description) ? 'Say what the money is for.' : tooLong(mainText(form.description), 200),
        additional: tooLong(mainText(form.additional), 200),
        goal: !(Number(form.goal) > 0) && 'Enter the amount to raise, such as 500000.',
        totalDays: !!form.totalDays && !(Number(form.totalDays) > 0) && 'Use a number of days, such as 30.',
        photoLink: !!form.photoLink.trim() && !isUrl(form.photoLink) && 'Links start with https://',
      })}
      toBody={(form) => ({
        title: mainText(form.title),
        description: mainText(form.description),
        titleTranslations: filledLanguages(form.title),
        descriptionTranslations: filledLanguages(form.description),
        additionalText: mainText(form.additional) || undefined,
        additionalTextTranslations: filledLanguages(form.additional),
        goal: Number(form.goal),
        totalDays: Number(form.totalDays) || 30,
        backgroundImage: form.photoLink.trim() || undefined,
        isActive: form.isActive,
      })}
      note="Appears in the app and on the website as soon as you save."
      createdText="Campaign published"
      deleteText="Devotees will no longer be able to give to it. Payments already made are kept."
      fields={(form, campaign, locked) => (
        <>
          <SwitchField label="Open for donations" text={form.values.isActive ? 'Devotees can see it and give.' : 'Hidden from devotees.'} value={form.values.isActive} onChange={(v) => form.set('isActive', v)} locked={locked} />
          {campaign ? (
            <Facts
              items={[
                { label: 'Received', value: formatMoney(campaign.achieved) },
                { label: 'Donors', value: formatNumber(campaign.donors) },
              ]}
            />
          ) : null}
          <LanguageFields
            form={form}
            locked={locked}
            inputs={[
              { key: 'title', label: 'Title', required: true },
              { key: 'description', label: 'Description', required: true, multiline: true },
              { key: 'additional', label: 'Extra text', multiline: true },
            ]}
          />
          <Group title="Goal">
            <TextField label="Amount to raise, in rupees" required value={form.values.goal} onChange={(v) => form.set('goal', v)} error={form.errors.goal} hint={Number(form.values.goal) > 0 ? formatMoney(Number(form.values.goal)) : undefined} keyboardType="number-pad" locked={locked} />
            <TextField label="Number of days" value={form.values.totalDays} onChange={(v) => form.set('totalDays', v)} error={form.errors.totalDays} hint="Leave empty for 30 days." keyboardType="number-pad" locked={locked} />
          </Group>
          <Group title="Photo">
            {isUrl(form.values.photoLink) ? <Image source={{ uri: form.values.photoLink.trim() }} style={styles.photo} accessibilityLabel="Campaign photo preview" /> : null}
            <TextField label="Link to a photo" value={form.values.photoLink} onChange={(v) => form.set('photoLink', v)} error={form.errors.photoLink} placeholder="https://" keyboardType="url" autoCapitalize="none" autoCorrect={false} locked={locked} />
          </Group>
        </>
      )}
    />
  );
}

// ─── Payments ────────────────────────────────────────────────────────

type Payment = DonationRecord & { _id: string };

const paid = (payment: DonationRecord) => ['captured', 'paid'].includes((payment.status || '').toLowerCase());

const receiptSent = (payment: DonationRecord) => !!(payment.receiptEmailSentAt || payment.receiptWhatsappSentAt);

const PAYMENT: Record<string, { label: string; tone: Tone }> = {
  captured: { label: 'Received', tone: 'success' },
  paid: { label: 'Received', tone: 'success' },
  authorized: { label: 'Being processed', tone: 'warning' },
  created: { label: 'Not finished', tone: 'neutral' },
  failed: { label: 'Failed', tone: 'error' },
  refunded: { label: 'Refunded', tone: 'warning' },
};
const paymentState = (payment: DonationRecord) => PAYMENT[(payment.status || '').toLowerCase()] || { label: payment.status || 'Unknown', tone: 'neutral' as Tone };
const whenPaid = (payment: DonationRecord) => formatDateTime(payment.created * 1000);
const METHODS: Record<string, string> = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI' };

function Payments({ switcher }: { switcher: React.ReactNode }) {
  const { can } = usePermissions();
  const list = useList<Payment>('/donationsRecord?count=50', 'payments', (data) => (Array.isArray(data) ? data.map((row: DonationRecord) => ({ ...row, _id: row.id })) : []));
  const [item, setItem] = useState<Payment | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const resend = async () => {
    if (!item) return;
    const reach = [item.email, item.contact].filter(Boolean).join(' and ');
    const yes = await confirm({ title: receiptSent(item) ? 'Send the receipt again?' : 'Send the receipt?', message: `It goes to ${reach || 'the contact details on the payment'} straight away.`, confirmLabel: 'Send receipt' });
    if (!yes) return;
    setBusy(true);
    setProblem(null);
    try {
      const { data } = await api.post('/donations/resend-receipt', { paymentId: item.id });
      if (data?.success === false) throw new Error(data.message);
      setOpen(false);
      toast('Receipt is on its way');
      list.reload();
    } catch (error) {
      setProblem(errorText(error, (error as Error)?.message || 'The receipt was not sent. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ListView
        list={list}
        what="payments"
        title={<ScreenTitle title="Donations" />}
        top={
          <>
            {switcher}
            {list.items.length >= 50 ? <Text style={styles.latest}>The latest 50 payments.</Text> : null}
          </>
        }
        filters={[
          { id: 'paid', label: 'Received', test: paid },
          { id: 'other', label: 'Not received', test: (p) => !paid(p) },
        ]}
        searchOf={(p) => `${p.email || ''} ${p.contact || ''} ${p.amount} ${p.description || ''} ${p.receiptNumber || ''}`}
        searchHint="Search by email, phone or amount"
        renderRow={(p) => (
          <Row
            title={p.email || p.contact || 'No contact details'}
            meta={formatMoney(p.amount, p.currency)}
            metaStrong
            lines={[whenPaid(p), p.description]}
            status={
              paid(p) ? (
                receiptSent(p) ? undefined : <Status label="Receipt not sent" tone="warning" />
              ) : (
                <Status {...paymentState(p)} />
              )
            }
            onPress={() => {
              setItem(p);
              setProblem(null);
              setOpen(true);
            }}
          />
        )}
        empty={{ icon: 'hand-heart-outline', title: 'No payments yet', text: 'Donations made in the app and on the website appear here.' }}
      />
      <Sheet
        visible={open}
        title="Payment"
        onClose={() => setOpen(false)}
        busy={busy}
        error={problem}
        footer={item && paid(item) && can('donations', 'create') ? <Button title={receiptSent(item) ? 'Send receipt again' : 'Send receipt'} icon="receipt-text-send-outline" onPress={resend} loading={busy} grow /> : undefined}
      >
        {item ? (
          <>
            <View>
              <Text style={styles.sum}>{formatMoney(item.amount, item.currency)}</Text>
              <View style={styles.state}>
                <Status {...paymentState(item)} />
              </View>
            </View>
            <Facts
              items={[
                { label: 'Paid', value: whenPaid(item) },
                { label: 'For', value: item.description },
                { label: 'Paid by', value: METHODS[item.method] || item.method },
                { label: 'Email', value: item.email, link: item.email ? `mailto:${item.email}` : null },
                { label: 'Phone', value: item.contact, link: item.contact ? `tel:${item.contact}` : null },
                { label: 'Payment ID', value: item.id },
              ]}
            />
            {paid(item) ? (
              <Group title="Receipt">
                <Facts
                  items={[
                    { label: 'Number', value: item.receiptNumber || 'Not made yet' },
                    { label: 'Email', value: item.receiptEmailSentAt ? `Sent ${formatDate(item.receiptEmailSentAt)}` : 'Not sent' },
                    { label: 'WhatsApp', value: item.receiptWhatsappSentAt ? `Sent ${formatDate(item.receiptWhatsappSentAt)}` : 'Not sent' },
                  ]}
                />
              </Group>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  head: { gap: spacing.md, paddingBottom: spacing.lg },
  dates: { gap: spacing.md, paddingTop: spacing.xs },
  sections: { gap: spacing.lg },
  split: { gap: spacing.smd },
  splitBar: { flexDirection: 'row', gap: 3, height: 10 },
  splitPart: { borderRadius: 5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { ...typography.bodySm, color: colors.text.secondary },
  legendValue: { ...typography.label, color: colors.text.primary },
  grow: { flex: 1 },
  sum: { ...typography.figure, color: colors.text.primary },
  sumText: { ...typography.body, color: colors.text.secondary },
  state: { marginTop: spacing.xs },
  bars: { padding: spacing.md, gap: 20 },
  barRow: { gap: spacing.sm },
  barText: { flexDirection: 'row', gap: spacing.md },
  barName: { ...typography.body, flex: 1, color: colors.text.primary },
  barValue: { ...typography.titleSm, color: colors.text.primary },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.background.sandstone },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.primary.saffron },
  fillDone: { backgroundColor: colors.status.success },
  progress: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 6 },
  percent: { ...typography.micro, minWidth: 34, textAlign: 'right', color: colors.primary.saffron },
  percentDone: { color: colors.status.success },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: borderRadius.lg, backgroundColor: colors.background.sandstone },
  latest: { ...typography.bodySm, color: colors.text.secondary },
});
