import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { Button, ListView, Row, Sheet, TextField, toast, useForm, useList } from '../../components/ui';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import { errorText, plural } from '../../utils/format';

interface Chapter {
  _id: string;
  title: string;
  description?: string;
  status?: string;
  memberCount?: number;
}

/** Group chats run by the ashram. */
export function ChaptersScreen() {
  const navigation = useNavigation<any>();
  const { can } = usePermissions();
  const list = useList<Chapter>('/admin/chapters', 'chapters');
  const form = useForm({ title: '', description: '' });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const start = () => {
    form.start({ title: '', description: '' });
    setProblem(null);
    setOpen(true);
  };

  const create = async () => {
    setProblem(null);
    if (!form.check({ title: !form.values.title.trim() && 'Give the chapter a name.' })) return;
    setBusy(true);
    try {
      await api.post('/admin/chapters', { title: form.values.title.trim(), description: form.values.description.trim(), joinMode: 'approval' });
      setOpen(false);
      toast('Chapter created');
      list.reload();
    } catch (error) {
      setProblem(errorText(error, 'The chapter was not created. Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ListView
        list={list}
        what="chapters"
        searchOf={(c) => `${c.title} ${c.description || ''}`}
        searchHint="Search chapters"
        renderRow={(c) => (
          <Row
            icon="forum-outline"
            title={c.title}
            lines={[c.description, plural(c.memberCount || 0, 'member')]}
            hint="Opens the conversation"
            onPress={() => navigation.navigate('ChapterDesk', { chapterId: c._id, title: c.title })}
          />
        )}
        empty={{ icon: 'forum-outline', title: 'No chapters yet', text: can('chapters', 'create') ? 'Start one for a city or a group of devotees.' : undefined }}
        add={can('chapters', 'create') ? { title: 'New chapter', onPress: start } : null}
      />
      <Sheet
        visible={open}
        title="New chapter"
        onClose={() => setOpen(false)}
        dirty={form.dirty}
        busy={busy}
        error={problem}
        attempt={form.attempt}
        note="Devotees ask to join, and enter only after you accept them."
        footer={<Button title="Create chapter" onPress={create} loading={busy} grow />}
      >
        <TextField label="Name" required value={form.values.title} onChange={(v) => form.set('title', v)} error={form.errors.title} placeholder="Haridwar chapter" />
        <TextField label="What it is for" multiline value={form.values.description} onChange={(v) => form.set('description', v)} />
      </Sheet>
    </>
  );
}
