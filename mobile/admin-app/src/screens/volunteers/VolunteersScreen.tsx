import React, { useState } from 'react';
import { Button, confirm, Facts, Initials, ListView, PersonHeader, Row, Sheet, Status, toast, useList } from '../../components/ui';
import { useInbox } from '../../context/InboxContext';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import { Volunteer } from '../../types';
import { errorText, formatDate, parseDate } from '../../utils/format';

const cityOf = (v: Volunteer) => [v.city || v.location, v.state].filter(Boolean).join(', ');

export function VolunteersScreen() {
  const { can, canAny } = usePermissions();
  const { refresh: refreshInbox } = useInbox();
  const list = useList<Volunteer>('/volunteer', 'volunteers');
  const [item, setItem] = useState<Volunteer | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const mayDecide = canAny('volunteers', ['edit', 'approve']);
  const mayDelete = can('volunteers', 'delete');

  const run = async (key: string, work: () => Promise<unknown>, done: string) => {
    setBusy(key);
    setProblem(null);
    try {
      await work();
      setOpen(false);
      toast(done);
      list.reload();
      refreshInbox();
    } catch (error) {
      setProblem(errorText(error, 'Nothing was saved. Check your connection and try again.'));
    } finally {
      setBusy(null);
    }
  };

  const setApproved = async (approved: boolean) => {
    if (!item) return;
    if (!approved) {
      const yes = await confirm({ title: `Remove ${item.fullName} from approved volunteers?`, message: 'They will stop getting volunteer messages. You can approve them again later.', confirmLabel: 'Remove approval', destructive: true });
      if (!yes) return;
    }
    run('decide', () => api.put(`/volunteer/${item._id}`, { isApproved: approved }), approved ? `${item.fullName} is now a volunteer` : 'Approval removed');
  };

  const remove = async () => {
    if (!item) return;
    const yes = await confirm({ title: `Delete ${item.fullName}’s application?`, message: 'It leaves this list. They are not told.', confirmLabel: 'Delete', cancelLabel: 'Keep it', destructive: true });
    if (yes) run('delete', () => api.delete(`/volunteer/${item._id}`), 'Application deleted');
  };

  return (
    <>
      <ListView
        list={list}
        what="volunteers"
        filters={[
          { id: 'waiting', label: 'Waiting', test: (v) => !v.isApproved },
          { id: 'approved', label: 'Approved', test: (v) => !!v.isApproved },
        ]}
        searchOf={(v) => `${v.fullName} ${v.phone} ${v.email} ${cityOf(v)} ${(v.skills || []).join(' ')}`}
        searchHint="Search by name, city or skill"
        sort={(a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0)}
        renderRow={(v) => (
          <Row
            lead={<Initials name={v.fullName} />}
            title={v.fullName}
            lines={[cityOf(v), (v.skills || []).join(', ')]}
            onPress={() => {
              setItem(v);
              setProblem(null);
              setOpen(true);
            }}
          />
        )}
        empty={{ icon: 'account-heart-outline', title: 'No volunteers yet', text: 'People who offer seva from the app and website appear here.' }}
      />
      <Sheet
        visible={open}
        title="Volunteer"
        onClose={() => setOpen(false)}
        busy={!!busy}
        error={problem}
        footer={
          item && (mayDecide || mayDelete) ? (
            <>
              {mayDelete ? <Button title="Delete" variant="danger" icon="trash-can-outline" onPress={remove} loading={busy === 'delete'} disabled={busy === 'decide'} /> : null}
              {mayDecide ? (
                <Button title={item.isApproved ? 'Remove approval' : 'Approve'} icon={item.isApproved ? undefined : 'check'} variant={item.isApproved ? 'secondary' : 'primary'} onPress={() => setApproved(!item.isApproved)} loading={busy === 'decide'} disabled={busy === 'delete'} grow />
              ) : null}
            </>
          ) : undefined
        }
      >
        {item ? (
          <>
            <PersonHeader
              name={item.fullName}
              line={[cityOf(item), item.age ? `${item.age} years` : ''].filter(Boolean).join(' · ')}
              phone={item.phone}
              email={item.email}
              status={item.isApproved ? <Status label="Approved" tone="success" /> : <Status label="Waiting" tone="warning" />}
            />
            <Facts
              items={[
                { label: 'Skills', value: (item.skills || []).join(', ') },
                { label: 'Free on', value: (item.availability || []).join(', ') },
                { label: 'From', value: formatDate(item.availableFrom) || item.availableFrom },
                { label: 'Until', value: formatDate(item.availableUntil) || item.availableUntil },
                { label: 'Work', value: item.occupation || item.occupationType },
                { label: 'Applied', value: formatDate(item.createdAt) },
                { label: 'Why they want to help', value: item.motivation, long: true },
                { label: 'Experience', value: item.experience, long: true },
              ]}
            />
          </>
        ) : null}
      </Sheet>
    </>
  );
}
