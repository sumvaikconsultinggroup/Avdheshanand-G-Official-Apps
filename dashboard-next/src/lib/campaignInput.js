import { isPicture } from '@/lib/uploadImage';

const TEXTS = ['title', 'description', 'additionalText'];
const TRANSLATIONS = ['titleTranslations', 'descriptionTranslations', 'additionalTextTranslations'];
const NUMBERS = ['goal', 'achieved', 'donors', 'totalDays'];

function parse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

/**
 * Reads a campaign from either app: the admin app sends JSON with a link to a picture,
 * the dashboard sends a form with the picture itself. Fields not sent stay undefined.
 */
export async function readCampaign(req) {
  if ((req.headers.get('content-type') || '').includes('application/json')) {
    return { fields: await req.json(), picture: null };
  }

  const form = await req.formData();
  const fields = {};
  for (const key of TEXTS) if (form.has(key)) fields[key] = form.get(key);
  for (const key of TRANSLATIONS) if (form.has(key)) fields[key] = parse(form.get(key));
  for (const key of NUMBERS) if (form.has(key)) fields[key] = Number(form.get(key));
  if (form.has('isActive')) fields.isActive = form.get('isActive') === 'true';

  const image = form.get('backgroundImage');
  if (typeof image === 'string' && image.trim()) fields.backgroundImage = image.trim();
  return { fields, picture: isPicture(image) ? image : null };
}
