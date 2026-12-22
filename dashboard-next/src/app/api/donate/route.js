import Donate from '@/models/Donate';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyJwtToken } from '@/utils/verifyJwtToken';
import { readCampaign } from '@/lib/campaignInput';
import { pictureProblem, uploadImage } from '@/lib/uploadImage';

const CONTENT_LANGUAGES = ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'or', 'as'];

function normalizeLocalizedText(input) {
  if (!input || typeof input !== 'object') return undefined;

  const normalized = {};
  for (const language of CONTENT_LANGUAGES) {
    const value = input[language];
    if (typeof value === 'string' && value.trim()) {
      normalized[language] = value.trim();
    }
  }

  return Object.keys(normalized).length ? normalized : undefined;
}

function getPrimaryLocalizedValue(localized, fallback) {
  return (
    localized?.en ||
    localized?.hi ||
    localized?.bn ||
    localized?.ta ||
    localized?.te ||
    localized?.mr ||
    localized?.gu ||
    localized?.kn ||
    localized?.ml ||
    localized?.pa ||
    localized?.or ||
    localized?.as ||
    fallback ||
    ''
  );
}

async function isStaff(req) {
  const token =
    req.headers.get('authorization')?.replace(/^Bearer /, '') ||
    req.cookies.get('auth_token')?.value ||
    req.cookies.get('token')?.value;
  const payload = token ? await verifyJwtToken(token).catch(() => null) : null;
  return payload?.adminId != null;
}

/** Devotees get the campaigns that are open. Staff can ask for the hidden ones too (`?all=1`). */
export async function GET(req) {
  try {
    await connectDB();

    const everything = req.nextUrl.searchParams.has('all') && (await isStaff(req));
    const donations = await Donate.find({ isDeleted: false, ...(everything ? {} : { isActive: true }) });

    if (!donations || donations.length === 0) {
      return NextResponse.json(
        {
          success: true,
          message: 'No active donations found',
          data: [],
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Donations fetched successfully',
        data: donations,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch donations',
        error: error?.message || 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    await connectDB();

    const { fields, picture } = await readCampaign(req);
    const titleTranslations = normalizeLocalizedText(fields.titleTranslations);
    const descriptionTranslations = normalizeLocalizedText(fields.descriptionTranslations);
    const additionalTextTranslations = normalizeLocalizedText(fields.additionalTextTranslations);
    const { title, description, additionalText, goal, isActive = false } = fields;
    const achieved = fields.achieved || 0;
    const donors = fields.donors || 0;
    const totalDays = fields.totalDays || 30;

    if (!title || !description || !goal) {
      return NextResponse.json(
        { success: false, message: 'Title, description and goal are required' },
        { status: 400 }
      );
    }

    const problem = picture && pictureProblem(picture);
    if (problem) {
      return NextResponse.json({ success: false, message: problem }, { status: 400 });
    }
    const backgroundImageUrl = picture
      ? await uploadImage(picture, 'donations')
      : fields.backgroundImage || '/placeholder.svg';

    const newDonation = new Donate({
      title: getPrimaryLocalizedValue(titleTranslations, title),
      description: getPrimaryLocalizedValue(descriptionTranslations, description),
      goal,
      titleTranslations,
      descriptionTranslations,
      additionalText: getPrimaryLocalizedValue(additionalTextTranslations, additionalText) || undefined,
      additionalTextTranslations,
      achieved,
      donors,
      totalDays,
      backgroundImage: backgroundImageUrl,
      isActive,
    });

    await newDonation.validate();
    await newDonation.save();

    return NextResponse.json(
      {
        success: true,
        message: 'Donation created successfully',
        data: newDonation,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating donation campaign:', error);

    if (error?.name === 'ValidationError') {
      return NextResponse.json(
        {
          success: false,
          message: 'Validation error',
          error: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: 'Failed to create donation campaign',
        error: error?.message || 'Unknown error',
      },
      { status: 500 }
    );
  }
}
