import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import api from '../../services/api';
import { ModuleId, usePermissions } from '../../context/PermissionContext';
import { errorText } from '../../utils/format';
import { Button, IconName } from './buttons';
import { confirm, toast } from './feedback';
import { Errors, FormApi, useForm } from './form';
import { Filter, ListView, Row, RowProps, ScreenTitle, useList } from './list';
import { Sheet } from './Sheet';

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

export interface CollectionScreenProps<T extends { _id: string }, F extends object> {
  /** Set on tab screens, which draw their own title. */
  title?: string;
  titleRight?: React.ReactNode;
  module: ModuleId;
  /** API path for the collection. Items live at `endpoint/:id`. */
  endpoint: string;
  listPath?: string;
  pick?: (data: any) => any;
  one: string;
  many: string;
  icon: IconName;
  emptyText?: string;
  nameOf: (item: T) => string;
  rowOf: (item: T) => RowProps;
  searchOf?: (item: T) => string;
  searchHint?: string;
  filters?: Filter<T>[];
  startFilter?: string;
  sort?: (a: T, b: T) => number;
  top?: (items: T[]) => React.ReactNode;
  blank: () => F;
  toForm: (item: T) => F;
  rules: (values: F, item: T | null) => Errors<F>;
  toBody: (values: F, item: T | null) => FormData | object;
  fields: (form: FormApi<F>, item: T | null, locked: boolean, actions: { close: () => void; reload: () => Promise<void> }) => React.ReactNode;
  /** Says where a save will show up. */
  note?: string;
  addLabel?: string;
  createLabel?: string;
  createdText?: string;
  savedText?: string;
  /** What deleting really does, in one sentence. */
  deleteText?: string;
  /** Last check before saving. Return false to stop. */
  beforeSave?: (values: F, item: T | null) => Promise<boolean>;
  /** Extra way to fill an empty list. */
  emptyAction?: { title: string; run: () => Promise<unknown> };
}

/**
 * Every "list of things we publish" screen: search, filter, tap to open, edit, save, delete.
 * People only see the buttons their role lets them use; without edit rights the form is read-only.
 */
export function CollectionScreen<T extends { _id: string }, F extends object>(props: CollectionScreenProps<T, F>) {
  const { module, endpoint, one, many, icon, blank, toForm } = props;
  const { can } = usePermissions();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const list = useList<T>(props.listPath || endpoint, many, props.pick);
  const form = useForm<F>(blank());
  const [open, setOpen] = useState(false);
  const [item, setItem] = useState<T | null>(null);
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const mayCreate = can(module, 'create');
  const mayEdit = can(module, 'edit');
  const mayDelete = can(module, 'delete');
  const locked = item ? !mayEdit : !mayCreate;

  const show = (next: T | null) => {
    setItem(next);
    form.start(next ? toForm(next) : blank());
    setProblem(null);
    setOpen(true);
  };

  // Home's shortcuts land straight in a new form.
  const wantsNew = route.params?.create;
  useEffect(() => {
    if (!wantsNew) return;
    navigation.setParams({ create: undefined });
    if (mayCreate) show(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsNew]);

  const save = async () => {
    setProblem(null);
    if (!form.check(props.rules(form.values, item))) {
      setProblem('Please fix the fields marked in red.');
      return;
    }
    if (props.beforeSave && !(await props.beforeSave(form.values, item))) return;
    setBusy('save');
    try {
      const body = props.toBody(form.values, item);
      const config = body instanceof FormData ? MULTIPART : undefined;
      if (item) await api.put(`${endpoint}/${item._id}`, body, config);
      else await api.post(endpoint, body, config);
      setOpen(false);
      toast(item ? props.savedText || 'Changes saved' : props.createdText || `New ${one} added`);
      list.reload();
    } catch (error) {
      setProblem(errorText(error, `This ${one} was not saved. Check your connection and try again.`));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!item) return;
    const yes = await confirm({
      title: `Delete “${props.nameOf(item)}”?`,
      message: props.deleteText || `It will disappear from the app and website straight away.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
      destructive: true,
    });
    if (!yes) return;
    setProblem(null);
    setBusy('delete');
    try {
      await api.delete(`${endpoint}/${item._id}`);
      setOpen(false);
      toast(`${one[0].toUpperCase()}${one.slice(1)} deleted`);
      list.reload();
    } catch (error) {
      setProblem(errorText(error, `This ${one} was not deleted. Try again.`));
    } finally {
      setBusy(null);
    }
  };

  const capital = `${one[0].toUpperCase()}${one.slice(1)}`;
  const createLabel = props.createLabel || `Publish ${one}`;

  return (
    <>
      <ListView
        list={list}
        what={many}
        title={props.title ? <ScreenTitle title={props.title} right={props.titleRight} /> : undefined}
        top={props.top?.(list.items)}
        renderRow={(row) => <Row icon={icon} {...props.rowOf(row)} onPress={() => show(row)} hint={mayEdit ? 'Opens it for editing' : 'Opens the details'} />}
        searchOf={props.searchOf}
        searchHint={props.searchHint}
        filters={props.filters}
        startFilter={props.startFilter}
        sort={props.sort}
        empty={{
          icon,
          title: `No ${many} yet`,
          text: mayCreate ? props.emptyText || `Tap “${props.addLabel || `New ${one}`}” to add the first one.` : undefined,
          action: mayCreate ? props.emptyAction?.title : undefined,
          onAction: props.emptyAction ? () => props.emptyAction?.run().then(list.reload) : undefined,
        }}
        add={mayCreate ? { title: props.addLabel || `New ${one}`, onPress: () => show(null) } : null}
      />
      <Sheet
        visible={open}
        title={item ? (locked ? capital : `Edit ${one}`) : `New ${one}`}
        onClose={() => setOpen(false)}
        dirty={form.dirty}
        busy={busy !== null}
        error={problem}
        attempt={form.attempt}
        note={locked ? 'You can look at this but not change it.' : props.note}
        footer={
          locked && !(item && mayDelete) ? undefined : (
            <>
              {item && mayDelete ? <Button title="Delete" variant="danger" icon="trash-can-outline" onPress={remove} loading={busy === 'delete'} disabled={busy === 'save'} /> : null}
              {locked ? null : (
                <Button title={item ? 'Save changes' : createLabel} onPress={save} loading={busy === 'save'} disabled={busy === 'delete' || (!!item && !form.dirty)} grow />
              )}
            </>
          )
        }
      >
        {props.fields(form, item, locked || busy !== null, { close: () => setOpen(false), reload: list.reload })}
      </Sheet>
    </>
  );
}
