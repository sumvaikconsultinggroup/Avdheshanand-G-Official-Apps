'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import axios from 'axios';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

type Localized = Record<string, string>;

interface Campaign {
  _id: string;
  title: string;
  description: string;
  additionalText?: string;
  titleTranslations?: Localized;
  descriptionTranslations?: Localized;
  additionalTextTranslations?: Localized;
  goal: number;
  achieved: number;
  totalDays: number;
  backgroundImage?: string;
  isActive: boolean;
}

const FIELDS = [
  { key: 'title', label: 'Title', required: true, limit: 50 },
  { key: 'description', label: 'Description', required: true, limit: undefined },
  { key: 'additionalText', label: 'More details', required: false, limit: undefined },
] as const;

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
] as const;

const rupees = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

const reason = (error: unknown, fallback: string) =>
  (axios.isAxiosError(error) && error.response?.data?.message) || fallback;

/** The wording to edit: the translation when there is one, else the plain text as English. */
const wording = (campaign: Campaign | null, field: (typeof FIELDS)[number]['key'], language: string) =>
  campaign?.[`${field}Translations`]?.[language] ?? (language === 'en' ? (campaign?.[field] ?? '') : '');

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<Campaign | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/donate?all=1');
      setCampaigns(Array.isArray(data) ? data : (data.data ?? []));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const edit = (campaign: Campaign | null) => {
    setEditing(campaign);
    setActive(campaign?.isActive ?? true);
    setOpen(true);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = new FormData();

    for (const { key } of FIELDS) {
      const translations: Localized = { ...editing?.[`${key}Translations`] };
      for (const { code } of LANGUAGES) translations[code] = String(form.get(`${key}.${code}`) ?? '').trim();
      body.append(key, translations.en);
      body.append(`${key}Translations`, JSON.stringify(translations));
    }
    body.append('goal', String(form.get('goal')));
    body.append('totalDays', String(form.get('totalDays')));
    body.append('isActive', String(active));
    const picture = form.get('backgroundImage');
    if (picture instanceof File && picture.size > 0) body.append('backgroundImage', picture);

    setSaving(true);
    try {
      if (editing) await axios.put(`/api/donate/${editing._id}`, body);
      else await axios.post('/api/donate', body);
      toast.success('Campaign saved. The app and the website show it now.');
      setOpen(false);
      await load();
    } catch (error) {
      toast.error(reason(error, 'Could not save the campaign'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    try {
      await axios.delete(`/api/donate/${removing._id}`);
      toast.success('Campaign removed');
      await load();
    } catch (error) {
      toast.error(reason(error, 'Could not remove the campaign'));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Donation Campaigns</h1>
          <p className="mt-1 text-sm text-muted-foreground">The causes devotees can give to in the app and on the website</p>
        </div>
        <Button onClick={() => edit(null)}>
          <Plus /> Add campaign
        </Button>
      </div>

      {failed ? (
        <div className="space-y-3">
          <p>Could not load the campaigns.</p>
          <Button variant="outline" onClick={load}>Try again</Button>
        </div>
      ) : campaigns === null ? (
        <Loader2 className="animate-spin" aria-label="Loading" />
      ) : campaigns.length === 0 ? (
        <p className="text-muted-foreground">No campaigns yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {campaigns.map((campaign) => (
            <li key={campaign._id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                {campaign.backgroundImage?.startsWith('http') ? (
                  <Image src={campaign.backgroundImage} alt="" fill sizes="96px" className="object-cover" unoptimized />
                ) : null}
              </div>
              <div className="min-w-48 flex-1">
                <p className="font-medium">{campaign.title}</p>
                <p className="line-clamp-1 text-sm text-muted-foreground">{campaign.description}</p>
                <p className="mt-1 text-sm tabular-nums">
                  {rupees(campaign.achieved)} of {rupees(campaign.goal)}
                  {campaign.isActive ? '' : ' · Hidden'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" aria-label={`Edit ${campaign.title}`} onClick={() => edit(campaign)}>
                  <Pencil />
                </Button>
                <Button variant="outline" size="icon" aria-label={`Remove ${campaign.title}`} onClick={() => setRemoving(campaign)}>
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit campaign' : 'Add campaign'}</DialogTitle>
            <DialogDescription>Readers without a Hindi version see the English one.</DialogDescription>
          </DialogHeader>
          <form key={editing?._id ?? 'new'} onSubmit={save} className="space-y-4">
            {FIELDS.map(({ key, label, required, limit }) => (
              <div key={key} className="grid gap-4 sm:grid-cols-2">
                {LANGUAGES.map(({ code, label: language }) => {
                  const name = `${key}.${code}`;
                  const shared = {
                    id: name,
                    name,
                    lang: code,
                    maxLength: limit,
                    required: required && code === 'en',
                    defaultValue: wording(editing, key, code),
                  };
                  return (
                    <div key={code} className="space-y-2">
                      <Label htmlFor={name}>{`${label} (${language})`}</Label>
                      {key === 'title' ? <Input {...shared} /> : <Textarea rows={4} {...shared} />}
                    </div>
                  );
                })}
              </div>
            ))}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="goal">Goal (₹)</Label>
                <Input id="goal" name="goal" type="number" min={1} required defaultValue={editing?.goal} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="totalDays">Days to run</Label>
                <Input id="totalDays" name="totalDays" type="number" min={1} required defaultValue={editing?.totalDays ?? 30} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="backgroundImage">{editing ? 'New picture (leave empty to keep the current one)' : 'Picture'}</Label>
              <Input id="backgroundImage" name="backgroundImage" type="file" accept="image/*" />
            </div>
            <div className="flex items-center gap-3">
              <Switch id="isActive" checked={active} onCheckedChange={setActive} />
              <Label htmlFor="isActive">Show to devotees</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : null} Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={removing !== null} onOpenChange={(next) => !next && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove “{removing?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>Devotees will no longer see it in the app or on the website.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
