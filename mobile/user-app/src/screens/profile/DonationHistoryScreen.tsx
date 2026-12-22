import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, Bar, BlankRows, DateMark, PhotoPage, photos, PhotoStory, PhotoTile, Section, Steps } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { rupees } from '../donate/causes';
import { ActionButton, useOpenLink, useRecord } from '../explore/DetailScreen';
import { localeFor } from '../home/useHomeData';

interface Donation {
  id: string;
  amount: number;
  donatedAt: string;
  donationType: 'one_time' | 'subscription';
  campaignTitle: string;
  receiptNumber: string | null;
  receiptUrl: string | null;
  isAnonymous: boolean;
}
interface History {
  totals: { donationsCount: number; totalAmount: number; subscriptionCount: number };
  donations: Donation[];
}

/** What was given, where it went, and the receipts, year by year. */
export function DonationHistoryScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const openLink = useOpenLink();
  const lang = i18n.language || 'en';
  const history = useRecord<History>(`/my-donations?lang=${encodeURIComponent(lang)}`, { keep: false });
  const donations = history.data?.donations ?? [];
  const totals = history.data?.totals;

  const [causes, years] = useMemo(() => {
    const byCause = new Map<string, number>();
    const byYear = new Map<number, Donation[]>();
    donations.forEach((item) => {
      byCause.set(item.campaignTitle, (byCause.get(item.campaignTitle) ?? 0) + item.amount);
      const year = new Date(item.donatedAt).getFullYear();
      byYear.set(year, [...(byYear.get(year) ?? []), item]);
    });
    return [[...byCause].sort((a, b) => b[1] - a[1]), [...byYear].sort((a, b) => b[0] - a[0])];
  }, [donations]);

  const failed = !!user && history.status === 'failed';
  const waiting = !!user && history.status === 'loading';

  return (
    <PhotoPage
      title={t('donate.history.title')}
      lead={t('donate.history.subtitle')}
      photo={photos.thali}
      refreshing={history.refreshing}
      onRefresh={user ? history.refresh : undefined}
    >
      {waiting ? <BlankRows /> : null}
      {failed ? (
        <View style={styles.message}>
          <AppText variant="title">{t('donate.history.loadError')}</AppText>
          <ActionButton label={t('common.tryAgain')} onPress={history.retry} />
        </View>
      ) : null}
      {!waiting && !failed && donations.length === 0 ? (
        <View style={styles.message}>
          <AppText variant="heading">{t('donate.history.emptyTitle')}</AppText>
          <AppText variant="reading" tone="muted">{t('donate.history.emptySubtitle')}</AppText>
          <ActionButton label={t('home.donationSpotlight')} icon="hand-heart" onPress={() => navigation.navigate('Main', { screen: 'Donate' })} />
          <View style={styles.tiles}>
            <PhotoTile style={styles.flex} ratio={0.88} photo={photos.planting} title={t('home.quickLinksItems.volunteer')} detail={t('appDrawer.details.volunteer')} onPress={() => navigation.navigate('VolunteerForm')} />
            <PhotoTile style={styles.flex} ratio={0.88} photo={photos.chariot} title={t('appDrawer.items.missionTeachings')} detail={t('home.pathways.missionSubtitle')} onPress={() => navigation.navigate('Mission')} />
          </View>
        </View>
      ) : null}

      {totals && donations.length > 0 ? (
        <View style={styles.total}>
          <AppText variant="display" tone="accent" style={styles.sum}>{rupees(totals.totalAmount)}</AppText>
          <AppText variant="title" tone="muted">
            {[t('donate.history.totalGiven'), `${t('donate.history.totalDonations')}: ${totals.donationsCount}`, totals.subscriptionCount > 0 && `${t('donate.history.monthlyCount')}: ${totals.subscriptionCount}`].filter(Boolean).join('  ·  ')}
          </AppText>
        </View>
      ) : null}

      {causes.length > 1 ? (
        <Section title={t('donate.history.byCause')}>
          <View style={styles.list}>
            {causes.map(([title, amount]) => (
              <View key={title} style={styles.cause} accessible>
                <View style={styles.causeHead}>
                  <AppText style={styles.flex}>{title}</AppText>
                  <AppText variant="title">{rupees(amount)}</AppText>
                </View>
                <Bar height={8} share={Math.max(0.03, amount / causes[0][1])} color={colors.primary.brand} track={colors.surface.sunken} />
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      {!waiting && !failed && donations.length === 0 ? (
        <>
          <PhotoStory photo={photos.kalash} ratio={1.5} title={t('more.give.title')} style={styles.how} />
          <Steps
            items={[
              { icon: 'hand-heart-outline', title: t('more.give.chooseTitle') },
              { icon: 'shield-check-outline', title: t('more.give.payTitle') },
              { icon: 'file-document-check-outline', title: t('more.give.keepTitle'), text: t('more.give.keepText', { place: t('profile.menu.donations.title') }) },
            ]}
          />
        </>
      ) : null}

      {years.map(([year, items]) => (
        <Section key={year} title={String(year)}>
          <View style={styles.list}>
            {items.map((item) => (
              <View key={item.id} style={[styles.gift, { borderBottomColor: colors.surface.line }]}>
                <DateMark date={new Date(item.donatedAt)} locale={localeFor(lang)} />
                <View style={styles.flex}>
                  <View style={styles.causeHead}>
                    <AppText variant="title" style={styles.flex}>{item.campaignTitle}</AppText>
                    <AppText variant="title" tone="accent">{rupees(item.amount)}</AppText>
                  </View>
                  <AppText tone="muted">
                    {[t(item.donationType === 'subscription' ? 'donate.history.monthlyLabel' : 'donate.history.oneTimeLabel'), item.receiptNumber && t('donate.history.receiptNumber', { number: item.receiptNumber })].filter(Boolean).join('  ·  ')}
                  </AppText>
                  {item.receiptUrl ? (
                    <Pressable onPress={() => openLink(item.receiptUrl!)} accessibilityRole="link" style={styles.receipt}>
                      <AppText variant="title" tone="accent">{t('donate.history.downloadReceipt')}</AppText>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </Section>
      ))}
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  message: { paddingHorizontal: 20, paddingTop: 28, gap: 6 },
  total: { paddingHorizontal: 20, marginTop: 26, gap: 2 },
  sum: { fontSize: 46, lineHeight: 52 },
  list: { paddingHorizontal: 20 },
  tiles: { flexDirection: 'row', gap: 12, marginTop: 28 },
  cause: { marginBottom: 16, gap: 8 },
  causeHead: { flexDirection: 'row', gap: 12 },
  how: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
  gift: { flexDirection: 'row', gap: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  receipt: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 16 },
});
