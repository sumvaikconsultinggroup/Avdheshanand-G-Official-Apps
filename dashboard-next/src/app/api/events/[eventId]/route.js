import { NextResponse } from 'next/server';
import Event from '@/models/Event';
import { connectDB } from '@/lib/mongodb';
import { isPicture, pictureProblem, uploadImage } from '@/lib/uploadImage';
import getCloudinary from '@/utils/cloudinary';

/** Removes a replaced event photo from Cloudinary. The event is already saved, so this never throws. */
async function deleteOldImage(imageUrl) {
  try {
    // Only photos uploaded for events; placeholders and links from elsewhere are left alone.
    const match = imageUrl?.match(/^https:\/\/res\.cloudinary\.com\/.+\/(events\/[^/.]+)\.\w+$/);
    if (!match) return;
    await getCloudinary().uploader.destroy(match[1], { timeout: 5000 });
  } catch (error) {
    console.error('Failed to delete old event image:', error);
  }
}

export async function PUT(req, { params }) {
  try {
    await connectDB();
    const { eventId } = params;

    if (!eventId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Event ID is required',
        },
        { status: 400 }
      );
    }

    // First fetch the existing event to get the current image path
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) {
      return NextResponse.json(
        {
          success: false,
          message: 'Event not found',
        },
        { status: 404 }
      );
    }

    const formData = await req.formData();

    const eventName = formData.get('eventName');
    const eventDateStr = formData.get('eventDate');
    const eventLocation = formData.get('eventLocation');
    const description = formData.get('description');
    const eventImage = formData.get('eventImage');

    if (!eventName || !eventDateStr || !eventLocation || !description) {
      return NextResponse.json(
        {
          success: false,
          message: 'All fields are required',
        },
        { status: 400 }
      );
    }

    const eventDate = new Date(eventDateStr);
    if (isNaN(eventDate.getTime())) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid date format',
        },
        { status: 400 }
      );
    }

    const updateData = {
      eventName,
      eventDate,
      eventLocation,
      description,
    };

    const newImage = isPicture(eventImage) ? eventImage : null;
    if (newImage) {
      const problem = pictureProblem(newImage);
      if (problem) {
        return NextResponse.json({ success: false, message: problem }, { status: 400 });
      }
      updateData.eventImage = await uploadImage(newImage, 'events');
    }

    const updatedEvent = await Event.findByIdAndUpdate(eventId, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedEvent) {
      return NextResponse.json(
        {
          success: false,
          message: 'Event not found',
        },
        { status: 404 }
      );
    }

    // Only once the event points at the new photo is the old one safe to remove
    if (newImage) await deleteOldImage(existingEvent.eventImage);

    return NextResponse.json(
      {
        success: true,
        message: 'Event updated successfully',
        data: JSON.parse(JSON.stringify(updatedEvent)),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('UPDATE Event Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to update event',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const { eventId } = params;

    if (!eventId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Event ID is required',
        },
        { status: 400 }
      );
    }

    const event = await Event.findByIdAndUpdate(eventId, { isDeleted: true }, { new: true });

    if (!event) {
      return NextResponse.json(
        {
          success: false,
          message: 'Event not found',
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Event deleted successfully',
        data: JSON.parse(JSON.stringify(event)),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE Event Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to delete event',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET(req, { params }) {
  try {
    await connectDB();
    const { eventId } = params;

    if (!eventId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Event ID is required',
        },
        { status: 400 }
      );
    }

    const event = await Event.findById(eventId).where({ isDeleted: false });

    if (!event) {
      return NextResponse.json(
        {
          success: false,
          message: 'Event not found',
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Event retrieved successfully',
        data: JSON.parse(JSON.stringify(event)),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Event Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to retrieve event',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
