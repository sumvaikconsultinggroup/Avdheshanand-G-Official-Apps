import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Button, confirm, FIX_FIELDS, Group, Initials, ListView, PersonHeader, RadioRows, Row, Segmented, Sheet, Status, surface, TextField, toast, useForm, useList } from '../../components/ui';
import {
  ACCESS_LEVELS,
  AccessLevel,
  accessLevelsToMap,
  ALL_MODULE_IDS,
  ASSIGNABLE_ROLES,
  mapToAccessLevels,
  MODULE_GROUPS,
  MODULE_LABELS,
  ModuleId,
  PermissionMap,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_TEMPLATES,
  RoleName,
  usePermissions,
} from '../../context/PermissionContext';
import api from '../../services/api';
import { colors, spacing, typography } from '../../theme';
import { errorText, formatDate, isEmail } from '../../utils/format';

interface TeamMember {
  _id: string;
  name: string;
  username: string;
  email?: string;
  role?: RoleName;
  permissions?: PermissionMap;
  isActive?: boolean;
  createdAt?: string;
}

type Levels = Record<ModuleId, AccessLevel>;

const isOn = (member: TeamMember) => member.isActive !== false;
/** Some older accounts were saved without a role. */
const roleOf = (member: TeamMember): RoleName | null => (member.role && member.role in ROLE_LABELS ? member.role : null);
const nameOf = (member: TeamMember) => member.name || member.username;
const levelsOf = (member: TeamMember): Levels => {
  const own = member.permissions && Object.keys(member.permissions).length > 0;
  const role = roleOf(member);
  return mapToAccessLevels(own ? member.permissions! : role ? ROLE_TEMPLATES[role] : {});
};
const blank = { name: '', username: '', email: '', password: '', role: 'editor' as RoleName, levels: mapToAccessLevels(ROLE_TEMPLATES.editor) };

/** Who can use this app and what each person can reach. The server enforces every choice made here. */
export function TeamManagementScreen() {
  const { role: myRole } = usePermissions();
  const list = useList<TeamMember>('/admin/team', 'team', (data) => data?.data || data);
  const form = useForm(blank);
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState<TeamMember | null>(null);
  const [busy, setBusy] = useState<'save' | 'state' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const isSuper = myRole === 'superadmin';
  const locked = !isSuper || member?.role === 'superadmin' || busy !== null;

  const show = (next: TeamMember | null) => {
    setMember(next);
    form.start(next ? { ...blank, name: next.name || '', username: next.username, email: next.email || '', role: roleOf(next) ?? 'viewer', levels: levelsOf(next) } : blank);
    setProblem(null);
    setOpen(true);
  };

  const finish = (text: string) => {
    setOpen(false);
    toast(text);
    list.reload();
  };

  const save = async () => {
    const { name, username, email, password, role, levels } = form.values;
    setProblem(null);
    if (
      !member &&
      !form.check({
        name: !name.trim() && 'Enter their name.',
        username: !username.trim() && 'Choose a username for them.',
        email: !!email.trim() && !isEmail(email) && 'This email address does not look right.',
        password: password.length < 6 && 'Use at least 6 characters.',
      })
    ) {
      setProblem(FIX_FIELDS);
      return;
    }
    setBusy('save');
    try {
      const permissions = accessLevelsToMap(levels);
      if (member) await api.put('/admin/team', { id: member._id, role, permissions });
      else await api.post('/admin/team', { name: name.trim(), username: username.trim(), email: email.trim() || undefined, password, role, permissions });
      finish(member ? `${nameOf(member)}’s access is updated` : `${name.trim()} can now sign in`);
    } catch (error) {
      setProblem(errorText(error, 'Nothing was saved. Check your connection and try again.'));
    } finally {
      setBusy(null);
    }
  };

  const setActive = async (on: boolean) => {
    if (!member) return;
    if (!on) {
      const yes = await confirm({ title: `Stop ${nameOf(member)} from signing in?`, message: 'They lose access to this app and the dashboard straight away. You can turn it back on later.', confirmLabel: 'Stop access', destructive: true });
      if (!yes) return;
    }
    setBusy('state');
    setProblem(null);
    try {
      if (on) await api.put('/admin/team', { id: member._id, isActive: true });
      else await api.delete(`/admin/team?id=${member._id}`);
      finish(on ? `${nameOf(member)} can sign in again` : `${nameOf(member)} can no longer sign in`);
    } catch (error) {
      setProblem(errorText(error, 'Nothing was changed. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const off = member && !isOn(member);
  return (
    <>
      <ListView
        list={list}
        what="team"
        top={isSuper ? null : <Text style={styles.text}>Only a Super Admin can add people or change what they can do.</Text>}
        filters={[
          { id: 'active', label: 'Can sign in', test: isOn },
          { id: 'off', label: 'Stopped', test: (m) => !isOn(m) },
        ]}
        searchOf={(m) => `${m.name} ${m.username} ${m.email || ''}`}
        searchHint="Search by name"
        renderRow={(m) => (
          <Row
            lead={<Initials name={nameOf(m)} />}
            title={nameOf(m)}
            lines={[m.email || m.username]}
            status={<Status label={roleOf(m) ? ROLE_LABELS[roleOf(m)!] : 'No role yet'} tone={roleOf(m) ? 'neutral' : 'warning'} />}
            onPress={() => show(m)}
          />
        )}
        empty={{ icon: 'account-group-outline', title: 'No one here yet' }}
        add={isSuper ? { title: 'Add person', onPress: () => show(null) } : null}
      />
      <Sheet
        visible={open}
        title={member ? 'Team member' : 'Add a person'}
        onClose={() => setOpen(false)}
        dirty={form.dirty}
        busy={busy !== null}
        error={form.banner(problem)}
        attempt={form.attempt}
        note={member?.role === 'superadmin' ? 'A Super Admin always has full access.' : off ? 'Turn their access back on before you change it.' : undefined}
        footer={
          !isSuper || member?.role === 'superadmin' ? undefined : off ? (
            <Button title="Let them sign in again" onPress={() => setActive(true)} loading={busy === 'state'} grow />
          ) : (
            <>
              {member ? <Button title="Stop access" variant="danger" onPress={() => setActive(false)} loading={busy === 'state'} disabled={busy === 'save'} /> : null}
              <Button title={member ? 'Save access' : 'Add person'} onPress={save} loading={busy === 'save'} disabled={busy === 'state' || (!!member && !form.dirty)} grow />
            </>
          )
        }
      >
        {member ? (
          <PersonHeader name={nameOf(member)} line={[member.username, member.createdAt && `Added ${formatDate(member.createdAt)}`].filter(Boolean).join(' · ')} email={member.email} status={off ? <Status label="Cannot sign in" tone="error" /> : undefined} />
        ) : (
          <Group>
            {/* Someone else’s details. The password is shown because the admin reads it out, and a hidden one makes Android offer to keep it on this phone. */}
            <TextField label="Name" required importantForAutofill="no" value={form.values.name} onChange={(v) => form.set('name', v)} error={form.errors.name} />
            <TextField label="Username" required importantForAutofill="no" value={form.values.username} onChange={(v) => form.set('username', v)} error={form.errors.username} hint="They sign in with this." autoCapitalize="none" autoCorrect={false} />
            <TextField label="Email" value={form.values.email} importantForAutofill="no" onChange={(v) => form.set('email', v)} error={form.errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <TextField label="First password" required importantForAutofill="no" value={form.values.password} onChange={(v) => form.set('password', v)} error={form.errors.password} hint="At least 6 characters. Share it with them in person." autoCapitalize="none" autoCorrect={false} autoComplete="off" />
          </Group>
        )}
        <Group title="Role">
          <RadioRows
            value={form.values.role}
            onChange={(role) => {
              form.set('role', role);
              form.set('levels', mapToAccessLevels(ROLE_TEMPLATES[role]));
            }}
            options={(member?.role === 'superadmin' ? (['superadmin'] as RoleName[]) : ASSIGNABLE_ROLES).map((id) => ({ id, label: ROLE_LABELS[id], text: ROLE_DESCRIPTIONS[id] }))}
            locked={locked || !!off}
          />
        </Group>
        <Access role={form.values.role} levels={form.values.levels} onChange={(levels) => form.set('levels', levels)} locked={locked || !!off} />
      </Sheet>
    </>
  );
}

/** Each section opens on its own, so nobody faces two dozen switches at once. */
function Access({ role, levels, onChange, locked }: { role: RoleName; levels: Levels; onChange: (levels: Levels) => void; locked: boolean }) {
  const [shown, setShown] = useState<string | null>(null);
  const usual = mapToAccessLevels(ROLE_TEMPLATES[role]);
  const changed = ALL_MODULE_IDS.filter((id) => levels[id] !== usual[id]).length;
  return (
    <Group title="What they can reach" text={changed ? `${changed} changed from the usual ${ROLE_LABELS[role]} access.` : `The usual ${ROLE_LABELS[role]} access. Open a part to change it.`}>
      {changed && !locked ? <Button title={`Go back to usual ${ROLE_LABELS[role]} access`} icon="restore" variant="secondary" onPress={() => onChange(usual)} /> : null}
      <View style={surface.card}>
        {MODULE_GROUPS.map((group, index) => {
          const open = shown === group.title;
          const visible = group.modules.filter((id) => levels[id] !== 'none').length;
          return (
            <View key={group.title} style={index > 0 && styles.divided}>
              <Pressable onPress={() => setShown(open ? null : group.title)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [styles.head, pressed && styles.pressed]}>
                <View style={styles.grow}>
                  <Text style={styles.title}>{group.title}</Text>
                  <Text style={styles.text}>{visible ? `Sees ${visible} of ${group.modules.length}` : 'Hidden'}</Text>
                </View>
                <Icon name={open ? 'chevron-up' : 'chevron-down'} size={24} color={colors.text.secondary} />
              </Pressable>
              {open ? (
                <View style={styles.modules} pointerEvents={locked ? 'none' : 'auto'}>
                  <Text style={styles.text}>Full also allows deleting, exporting and approving.</Text>
                  {group.modules.map((id) => (
                    <View key={id} style={styles.module}>
                      <Text style={styles.name}>{MODULE_LABELS[id]}</Text>
                      <Segmented<AccessLevel> label={MODULE_LABELS[id]} value={levels[id] || 'none'} onChange={(level) => onChange({ ...levels, [id]: level })} options={ACCESS_LEVELS} />
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Group>
  );
}

const styles = StyleSheet.create({
  text: { ...typography.bodySm, color: colors.text.secondary },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  head: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.smd, paddingHorizontal: spacing.md, paddingVertical: spacing.smd },
  pressed: { backgroundColor: colors.background.cream },
  grow: { flex: 1 },
  title: { ...typography.titleSm, color: colors.text.primary },
  modules: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.md },
  module: { gap: 6 },
  name: { ...typography.label, color: colors.text.primary },
});
