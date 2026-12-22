import { isPicture, pictureProblem, uploadImage } from '@/lib/uploadImage';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import RoomsBooking from '@/models/RoomsBooking';

// Utility: Error response
const errorResponse = (message, error, status = 500) => {
  return NextResponse.json({ success: false, message, error }, { status });
};

// Utility: Success response
const successResponse = (data, message, status = 200) => {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
    },
    { status }
  );
};

export async function DELETE(req, { params }) {
  try {
    await connectDB();

    const { Id } = params;
    if (!Id) {
      return errorResponse('Room booking ID is required', undefined, 400);
    }

    const roomBooking = await RoomsBooking.findByIdAndUpdate(
      Id,
      { isDeleted: true },
      { new: true }
    ).lean();

    if (!roomBooking) {
      return errorResponse('Room booking not found', undefined, 404);
    }

    return successResponse(roomBooking, 'Room booking deleted successfully', 200);
  } catch (error) {
    console.error('Error deleting room booking:', error);
    return errorResponse(
      'Failed to delete room booking',
      error instanceof Error ? error.message : 'Unknown error',
      500
    );
  }
}

const listFrom = (form, name) =>
  [...form.entries()].filter(([key]) => key.startsWith(`${name}[`)).map(([, value]) => value);

/** The dashboard sends a form with pictures; the admin app sends JSON with only the fields it edits. */
async function readRoom(req) {
  if ((req.headers.get('content-type') || '').includes('application/json')) {
    return { body: await req.json(), pictures: [] };
  }
  const form = await req.formData();
  const body = {};
  for (const key of ['name', 'place', 'email', 'description']) if (form.has(key)) body[key] = form.get(key);
  for (const key of ['price', 'occupancy']) if (form.has(key)) body[key] = Number(form.get(key));
  for (const key of ['available', 'isBooked']) if (form.has(key)) body[key] = form.get(key) === 'true';
  body.date = listFrom(form, 'date');
  body.amenities = listFrom(form, 'amenities');
  body.images = listFrom(form, 'existingImages');
  return { body, pictures: form.getAll('images').filter(isPicture) };
}

export async function PUT(req, { params }) {
  try {
    await connectDB();

    const { Id } = params;

    if (!Id) {
      return errorResponse('Room booking ID is required', undefined, 400);
    }

    const { body, pictures } = await readRoom(req);

    if (!body) {
      return errorResponse('Room booking data is required', undefined, 400);
    }

    // Fields left out keep their saved value; "not available" is an answer, not a gap.
    const missingFields = ['name', 'place', 'price', 'occupancy', 'email'].filter(
      field => field in body && !body[field]
    );

    if (missingFields.length > 0) {
      return errorResponse(`Missing required fields: ${missingFields.join(', ')}`, undefined, 400);
    }

    if (body.date && Array.isArray(body.date)) {
      body.date = body.date.map(date => new Date(date));
    }

    const problem = pictures.map(pictureProblem).find(Boolean);
    if (problem) return errorResponse(problem, undefined, 400);
    if (pictures.length) {
      if ((body.images?.length || 0) + pictures.length > 5) {
        return errorResponse('Maximum 5 images allowed per room', undefined, 400);
      }
      const added = await Promise.all(pictures.map(file => uploadImage(file, 'rooms')));
      body.images = [...(body.images || []), ...added];
    }

    const roomBooking = await RoomsBooking.findByIdAndUpdate(
      Id,
      body,
      { new: true, runValidators: true }
    ).lean();

    if (!roomBooking) {
      return errorResponse('Room booking not found', undefined, 404);
    }

    return successResponse(roomBooking, 'Room booking updated successfully', 200);
  } catch (error) {
    console.error('Error updating room booking:', error);
    return errorResponse(
      'Failed to update room booking',
      error instanceof Error ? error.message : 'Unknown error',
      500
    );
  }
}

export async function GET(req, { params }) {
  try {
    await connectDB();

    const { Id } = params;
    if (!Id) {
      return errorResponse('Room booking ID is required', undefined, 400);
    }

    const roomBooking = await RoomsBooking.findById(Id).where({ isDeleted: false }).lean();

    if (!roomBooking) {
      return errorResponse('Room booking not found', undefined, 404);
    }

    return successResponse(roomBooking, 'Room booking retrieved successfully', 200);
  } catch (error) {
    console.error('Error retrieving room booking:', error);
    return errorResponse(
      'Failed to retrieve room booking',
      error instanceof Error ? error.message : 'Unknown error',
      500
    );
  }
}
