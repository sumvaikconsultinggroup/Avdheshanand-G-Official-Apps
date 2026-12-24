import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Keyboard, Platform, Pressable, StyleSheet, Switch, Text, TextInput, TextInputProps, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LANGUAGE_OPTIONS, LanguageCode } from '../../i18n/translations';
import { pickImage } from '../../services/imageUpload';
import type { LocalizedText } from '../../types';
import { formatDate, formatDateTime, parseDate, toYmd } from '../../utils/format';
import { borderRadius, colors, fonts, spacing, tints, TOUCH, typography } from '../../theme';
import { Button, IconName } from './buttons';
import { SheetScrollContext } from './Sheet';

// ─── Form state ──────────────────────────────────────────────────────

export type Errors<F> = Partial<Record<keyof F, string | false | undefined>>;

/** Shown above the button when a check fails. It goes away once every marked field is fixed. */
export const FIX_FIELDS = 'Please fix the fields marked in red.';

export function useForm<F extends object>(blank: F) {
  const [values, setValues] = useState(blank);
  const [saved, setSaved] = useState(blank);
  const [errors, setErrors] = useState<Errors<F>>({});
  const [attempt, setAttempt] = useState(0);
  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [saved, values]);
  return {
    values,
    errors,
    /** What to show above the button, given what last went wrong. */
    banner: (problem: string | null) => (problem === FIX_FIELDS && !Object.values(errors).some(Boolean) ? null : problem),
    dirty,
    attempt,
    /** Load something to edit. It starts out clean. */
    start(next: F) {
      setValues(next);
      setSaved(next);
      setErrors({});
    },
    set<K extends keyof F>(key: K, value: F[K]) {
      setValues((now) => ({ ...now, [key]: value }));
      setErrors((now) => (now[key] ? { ...now, [key]: undefined } : now));
    },
    /** Shows each problem beside its field. True when there are none. */
    check(rules: Errors<F>) {
      setErrors(rules);
      setAttempt((n) => n + 1);
      return !Object.values(rules).some(Boolean);
    },
  };
}

export type FormApi<F extends object> = ReturnType<typeof useForm<F>>;

/** A picked photo in the shape React Native's FormData uploads. */
export function photoPart(uri: string, fallback = 'cover.jpg') {
  const name = uri.split('/').pop() || fallback;
  const type = /\.(\w+)$/.exec(name);
  return { uri, name, type: type ? `image/${type[1]}` : 'image/jpeg' } as unknown as Blob;
}

// ─── Layout ──────────────────────────────────────────────────────────

/** A titled run of related fields. */
export function Group({ title, text, children }: { title?: string; text?: string; children?: React.ReactNode }) {
  return (
    <View style={styles.group}>
      {title ? (
        <View>
          <Text style={styles.groupTitle} accessibilityRole="header">
            {title}
          </Text>
          {text ? <Text style={styles.hint}>{text}</Text> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

interface FieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | false;
}

export function Field({ label, required, hint, error, children }: FieldProps & { children: React.ReactNode }) {
  const sheet = useContext(SheetScrollContext);
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const attempt = sheet?.attempt;
  useEffect(() => {
    if (!error || !sheet?.body.current) return;
    box.current?.measureLayout(sheet.body.current, (_x, y) => sheet.showError(y), () => {});
    // Only a new attempt should move the page, not every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, !!error]);
  return (
    <View ref={box} collapsable={false} style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.star}> *</Text> : null}
      </Text>
      {children}
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Icon name="alert-circle-outline" size={16} color={colors.status.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

// ─── Controls ────────────────────────────────────────────────────────

type TextFieldProps = FieldProps & {
  value: string;
  onChange: (text: string) => void;
  locked?: boolean;
  secure?: boolean;
  inputRef?: React.Ref<React.ComponentRef<typeof TextInput>>;
} & Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText' | 'style'>;

export function TextField({ label, required, hint, error, value, onChange, locked, secure, multiline, inputRef, ...input }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <View style={[styles.box, multiline && styles.boxTall, focused && styles.boxOn, !!error && styles.boxBad, locked && styles.boxLocked]}>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          editable={!locked}
          multiline={multiline}
          secureTextEntry={secure && hidden}
          placeholderTextColor={colors.text.secondary}
          selectionColor={colors.primary.saffron}
          accessibilityLabel={required ? `${label}, required` : label}
          accessibilityHint={error || hint}
          style={[styles.input, multiline && styles.inputTall]}
          {...input}
        />
        {secure ? (
          <Pressable onPress={() => setHidden((v) => !v)} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'} style={styles.eye}>
            <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} size={22} color={colors.text.secondary} />
          </Pressable>
        ) : null}
      </View>
    </Field>
  );
}

type DateFieldProps = FieldProps & {
  /** `YYYY-MM-DD` for a day, or a full ISO time when `withTime` is set. */
  value: string;
  onChange: (value: string) => void;
  withTime?: boolean;
  min?: Date;
  locked?: boolean;
  clearable?: boolean;
};

/** The rest of the picker takes its colour from app.json when the app is built. */
const PICKER_BUTTONS = {
  positiveButton: { label: 'Choose', textColor: colors.primary.saffron },
  negativeButton: { label: 'Cancel', textColor: colors.text.primary },
};

export function DateField({ label, required, hint, error, value, onChange, withTime, min, locked, clearable }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const current = parseDate(value) || new Date();
  const text = value ? (withTime ? formatDateTime(value) : formatDate(value)) : '';
  const done = (date: Date) => onChange(withTime ? date.toISOString() : toYmd(date));

  const choose = () => {
    Keyboard.dismiss();
    if (Platform.OS !== 'android') {
      setOpen((v) => !v);
      return;
    }
    DateTimePickerAndroid.open({
      value: current,
      mode: 'date',
      minimumDate: min,
      ...PICKER_BUTTONS,
      onChange: (event, picked) => {
        if (event.type !== 'set' || !picked) return;
        if (!withTime) return done(picked);
        DateTimePickerAndroid.open({
          value: current,
          mode: 'time',
          ...PICKER_BUTTONS,
          onChange: (timeEvent, time) => {
            if (timeEvent.type !== 'set' || !time) return;
            const both = new Date(picked);
            both.setHours(time.getHours(), time.getMinutes(), 0, 0);
            done(both);
          },
        });
      },
    });
  };

  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <View style={styles.dateRow}>
        <Pressable
          onPress={choose}
          disabled={locked}
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${text || 'not set'}`}
          style={[styles.box, styles.grow, styles.date, !!error && styles.boxBad, locked && styles.boxLocked]}
        >
          <Icon name={withTime ? 'calendar-clock-outline' : 'calendar-blank-outline'} size={22} color={colors.primary.saffron} />
          <Text style={[styles.dateText, !text && styles.placeholder]}>{text || (withTime ? 'Choose a date and time' : 'Choose a date')}</Text>
        </Pressable>
        {clearable && value && !locked ? (
          <Pressable onPress={() => onChange('')} accessibilityRole="button" accessibilityLabel={`Clear ${label}`} style={styles.eye}>
            <Icon name="close-circle-outline" size={22} color={colors.text.secondary} />
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <DateTimePicker value={current} mode={withTime ? 'datetime' : 'date'} display="spinner" minimumDate={min} onChange={(_e, picked) => picked && done(picked)} />
      ) : null}
    </Field>
  );
}

export interface Choice<K extends string> {
  id: K;
  label: string;
  text?: string;
  icon?: IconName;
}

/** A few short options, shown all at once and wrapped, never cut off. */
export function ChoiceField<K extends string>({
  options,
  value,
  onChange,
  locked,
  ...field
}: FieldProps & { options: Choice<K>[]; value: K | ''; onChange: (id: K) => void; locked?: boolean }) {
  return (
    <Field {...field}>
      <View style={styles.choices} accessibilityRole="radiogroup">
        {options.map((option) => {
          const on = option.id === value;
          return (
            <Pressable
              key={option.id}
              onPress={() => onChange(option.id)}
              disabled={locked}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled: !!locked }}
              style={[styles.choice, on && styles.choiceOn]}
            >
              {option.icon ? <Icon name={option.icon} size={18} color={on ? colors.primary.saffron : colors.text.secondary} /> : null}
              <Text style={[styles.choiceText, on && styles.choiceTextOn]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

/** Options that need a sentence each, or a long list of people. */
export function RadioRows<K extends string>({
  options,
  value,
  onChange,
  locked,
}: {
  options: Choice<K>[];
  value: K | '';
  onChange: (id: K) => void;
  locked?: boolean;
}) {
  return (
    <View style={styles.card} accessibilityRole="radiogroup">
      {options.map((option, index) => {
        const on = option.id === value;
        return (
          <Pressable
            key={option.id || 'none'}
            onPress={() => onChange(option.id)}
            disabled={locked}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: !!locked }}
            style={({ pressed }) => [styles.radioRow, index > 0 && styles.divided, pressed && styles.pressed]}
          >
            <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={on ? colors.primary.saffron : colors.border.field} />
            <View style={styles.grow}>
              <Text style={styles.radioTitle}>{option.label}</Text>
              {option.text ? <Text style={styles.hint}>{option.text}</Text> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SwitchField({ label, text, value, onChange, locked }: { label: string; text?: string; value: boolean; onChange: (on: boolean) => void; locked?: boolean }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={locked}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={text}
      accessibilityState={{ checked: value, disabled: !!locked }}
      style={[styles.card, styles.switchRow]}
    >
      <View style={styles.grow}>
        <Text style={styles.radioTitle}>{label}</Text>
        {text ? <Text style={styles.hint}>{text}</Text> : null}
      </View>
      <View pointerEvents="none">
        <Switch value={value} disabled={locked} trackColor={{ true: colors.primary.saffron, false: colors.border.maroon }} thumbColor={colors.background.warmWhite} />
      </View>
    </Pressable>
  );
}

/** One photo with what is live now, what was just picked, and how to change it. */
export function ImageField({
  label,
  hint,
  picked,
  current,
  onPick,
  source = pickImage,
  locked,
  aspect = 16 / 9,
  ...field
}: FieldProps & {
  picked: string | null;
  current?: string;
  onPick: (uri: string | null) => void;
  /** Where the photo comes from. An error it throws is shown under the field. */
  source?: () => Promise<string | null>;
  locked?: boolean;
  aspect?: number;
}) {
  const [problem, setProblem] = useState('');
  const uri = picked || current;
  const choose = async () => {
    setProblem('');
    try {
      const next = await source();
      if (next) onPick(next);
    } catch (error) {
      setProblem((source !== pickImage && (error as Error)?.message) || 'Allow photo access for this app in your phone settings, then try again.');
    }
  };
  return (
    <Field label={label} hint={hint} {...field} error={problem || field.error}>
      {uri ? (
        <View style={styles.photoWrap}>
          <Image source={{ uri }} style={[styles.photo, { aspectRatio: aspect }]} resizeMode="cover" accessibilityLabel={`${label} preview`} />
          {locked ? null : (
            <View style={styles.photoActions}>
              <Button title="Change photo" icon="image-edit-outline" variant="secondary" onPress={choose} grow />
              {picked ? <Button title={current ? 'Undo' : 'Remove'} variant="quiet" onPress={() => onPick(null)} /> : null}
            </View>
          )}
        </View>
      ) : (
        <Pressable onPress={choose} disabled={locked} accessibilityRole="button" accessibilityLabel={locked ? `${label}, none` : `Add ${label}`} style={[styles.photoEmpty, locked && styles.photoNone]}>
          <Icon name={locked ? 'image-off-outline' : 'image-plus'} size={28} color={locked ? colors.text.secondary : colors.primary.saffron} />
          <Text style={[styles.photoEmptyText, locked && { color: colors.text.secondary }]}>{locked ? 'No photo' : 'Add a photo'}</Text>
        </Pressable>
      )}
    </Field>
  );
}

// ─── Languages ───────────────────────────────────────────────────────

export const emptyLanguages = (): LocalizedText => Object.fromEntries(LANGUAGE_OPTIONS.map((l) => [l.code, '']));

/** Saved translations merged over blanks; the plain text fills English when nothing else does. */
export function toLanguages(saved?: LocalizedText | null, plain?: string): LocalizedText {
  const out: LocalizedText = { ...emptyLanguages(), ...(saved || {}) };
  if (plain && !Object.values(out).some((v) => v?.trim())) out.en = plain;
  return out;
}

/** Only the languages somebody actually wrote. */
export const filledLanguages = (map: LocalizedText): Record<string, string> =>
  Object.fromEntries(Object.entries(map).filter(([, v]) => v?.trim()).map(([k, v]) => [k, String(v).trim()]));

export const mainText = (map: LocalizedText) => map.en?.trim() || map.hi?.trim() || Object.values(filledLanguages(map))[0] || '';

export interface LanguageInput<F> {
  key: keyof F;
  label: string;
  multiline?: boolean;
  required?: boolean;
  placeholder?: string;
}

const REST = LANGUAGE_OPTIONS.filter((l) => l.code !== 'en' && l.code !== 'hi');

/** English and Hindi up front. The other ten languages wait behind one tap. */
export function LanguageFields<F extends object>({ form, inputs, locked }: { form: FormApi<F>; inputs: LanguageInput<F>[]; locked?: boolean }) {
  const [more, setMore] = useState(false);
  const [code, setCode] = useState<LanguageCode>(REST[0].code);
  const mapOf = (key: keyof F) => form.values[key] as unknown as LocalizedText;
  const has = (language: LanguageCode) => inputs.some((input) => mapOf(input.key)?.[language]?.trim());
  const filled = REST.filter((l) => has(l.code)).length;

  const block = (language: LanguageCode, name: string) =>
    inputs.map((input) => (
      <TextField
        key={`${language}-${String(input.key)}`}
        label={`${input.label} in ${name}`}
        required={language === 'en' && input.required}
        error={language === 'en' ? form.errors[input.key] : undefined}
        value={mapOf(input.key)?.[language] || ''}
        onChange={(text) => form.set(input.key, { ...mapOf(input.key), [language]: text } as F[keyof F])}
        multiline={input.multiline}
        placeholder={language === 'en' ? input.placeholder : undefined}
        locked={locked}
      />
    ));

  return (
    <>
      <Group>{block('en', 'English')}</Group>
      <Group>{block('hi', 'Hindi')}</Group>
      <View style={styles.card}>
        <Pressable
          onPress={() => setMore((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: more }}
          style={({ pressed }) => [styles.radioRow, pressed && styles.pressed]}
        >
          <Icon name="translate" size={22} color={colors.primary.saffron} />
          <View style={styles.grow}>
            <Text style={styles.radioTitle}>Other languages</Text>
            <Text style={styles.hint}>{filled ? `${filled} of ${REST.length} written` : 'Optional. Ten more are available.'}</Text>
          </View>
          <Icon name={more ? 'chevron-up' : 'chevron-down'} size={24} color={colors.text.secondary} />
        </Pressable>
        {more ? (
          <View style={styles.moreBody}>
            <View style={styles.choices}>
              {REST.map((l) => {
                const on = l.code === code;
                return (
                  <Pressable
                    key={l.code}
                    onPress={() => setCode(l.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[styles.choice, on && styles.choiceOn]}
                  >
                    {has(l.code) ? <Icon name="check" size={16} color={colors.status.success} /> : null}
                    <Text style={[styles.choiceText, on && styles.choiceTextOn]}>{l.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {block(code, REST.find((l) => l.code === code)?.label || '')}
          </View>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 20 },
  groupTitle: { ...typography.title, color: colors.text.primary },
  field: { gap: spacing.sm },
  label: { ...typography.label, color: colors.text.primary },
  star: { color: colors.status.error },
  hint: { ...typography.bodySm, color: colors.text.secondary },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  errorText: { ...typography.label, flex: 1, color: colors.status.error },
  grow: { flex: 1 },
  box: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border.field,
    backgroundColor: colors.background.warmWhite,
  },
  boxTall: { alignItems: 'flex-start' },
  boxOn: { borderColor: colors.primary.saffron, borderWidth: 2, margin: -1 },
  boxBad: { borderColor: colors.status.error },
  boxLocked: { backgroundColor: colors.background.sandstone, borderColor: colors.border.maroon },
  input: { flex: 1, minHeight: 50, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, fontFamily: fonts.regular, color: colors.text.primary },
  inputTall: { minHeight: 120, textAlignVertical: 'top', lineHeight: 25 },
  eye: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  date: { gap: 10, paddingHorizontal: 14 },
  dateText: { ...typography.body, flex: 1, color: colors.text.primary },
  placeholder: { color: colors.text.secondary },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border.maroon,
    backgroundColor: colors.background.warmWhite,
  },
  choiceOn: { backgroundColor: tints.brand, borderColor: colors.primary.saffron },
  choiceText: { ...typography.label, color: colors.text.primary },
  choiceTextOn: { color: colors.primary.saffron, fontFamily: fonts.semibold },
  card: { borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border.gold, backgroundColor: colors.background.warmWhite, overflow: 'hidden' },
  radioRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.smd, paddingHorizontal: spacing.md, paddingVertical: spacing.smd },
  radioTitle: { ...typography.titleSm, color: colors.text.primary },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  pressed: { backgroundColor: colors.background.cream },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  photoWrap: { gap: spacing.sm },
  photo: { width: '100%', borderRadius: borderRadius.lg, backgroundColor: colors.background.sandstone },
  photoActions: { flexDirection: 'row', gap: spacing.sm },
  photoNone: { backgroundColor: colors.background.cream, borderColor: colors.border.field },
  photoEmpty: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border.field,
    backgroundColor: colors.background.warmWhite,
  },
  photoEmptyText: { ...typography.label, color: colors.primary.saffron },
  moreBody: { padding: spacing.md, paddingTop: spacing.xs, gap: spacing.md },
});
