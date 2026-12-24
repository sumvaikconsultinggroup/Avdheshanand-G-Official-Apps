import React, { useState } from 'react';
import { Facts, Initials, ListView, PersonHeader, Row, Sheet, Status, useList } from '../../components/ui';
import { User } from '../../types';
import { formatDate, parseDate, plural } from '../../utils/format';
import { StyleSheet, Text } from 'react-native';
import { colors, typography } from '../../theme';

const nameOf = (user: User) => user.name || user.email || 'No name';

/** People with an account in the devotee app. Look-up only. */
export function UsersScreen() {
  const list = useList<User>('/users', 'devotees', (data) => data?.users || data);
  const [item, setItem] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <ListView
        list={list}
        what="devotees"
        top={list.items.length ? <Text style={styles.total}>{plural(list.items.length, 'devotee has', 'devotees have')} an account</Text> : null}
        searchOf={(user) => `${user.name || ''} ${user.email || ''} ${user.phone || ''}`}
        searchHint="Search by name, email or phone"
        sort={(a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0)}
        renderRow={(user) => (
          <Row
            lead={<Initials name={nameOf(user)} />}
            title={nameOf(user)}
            lines={[user.email || user.phone, `Joined ${formatDate(user.createdAt)}`]}
            onPress={() => {
              setItem(user);
              setOpen(true);
            }}
          />
        )}
        empty={{ icon: 'account-multiple-outline', title: 'No accounts yet', text: 'People who sign up in the devotee app appear here.' }}
      />
      <Sheet visible={open} title="Devotee" onClose={() => setOpen(false)}>
        {item ? (
          <>
            <PersonHeader name={nameOf(item)} line={`Joined ${formatDate(item.createdAt)}`} phone={item.phone} email={item.email} status={item.isVerified ? <Status label="Email confirmed" tone="success" icon="check" /> : <Status label="Email not confirmed" tone="neutral" />} />
            <Facts
              items={[
                { label: 'Email', value: item.email },
                { label: 'Phone', value: item.phone },
                { label: 'Signs in with', value: item.authMethod === 'google' || item.authMethod === 'oauth' ? 'Google' : 'Email and password' },
              ]}
            />
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({ total: { ...typography.bodySm, color: colors.text.secondary } });
