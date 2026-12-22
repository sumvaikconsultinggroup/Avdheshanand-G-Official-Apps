import { NextRequest, NextResponse } from "next/server";
import admin from "firebase-admin";
import { connectDB } from "@/lib/mongodb";
import NotificationPreference from "@/models/NotificationPreference";
import { ensureFirebaseAdmin, sendToDeviceTokens } from "@/lib/pushDelivery";

const NotificationPreferenceModel = NotificationPreference as any;

export async function POST(req: NextRequest) {
  try {
    const { title, body, topic, imageUrl, data } = await req.json();

    if (!title || !body) {
      return NextResponse.json(
        { success: false, message: "Title and body are required" },
        { status: 400 }
      );
    }

    const message: admin.messaging.Message = {
      notification: {
        title,
        body,
        ...(imageUrl && { imageUrl }),
      },
      ...(data && { data }),
      topic: topic || "all",
    };

    await connectDB();
    const preferences = await NotificationPreferenceModel.find({ isActive: true }).select('pushToken').lean();
    const expoTokens = preferences
      .map((item: { pushToken?: string }) => item.pushToken || '')
      .filter((token: string) => token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['));
    const delivery = await sendToDeviceTokens(expoTokens, {
      title,
      body,
      channelId: 'general_announcements',
      imageUrl,
      data: data && typeof data === 'object' ? data : undefined,
    });

    let messageId: string | null = null;
    if (ensureFirebaseAdmin()) {
      try {
        messageId = await admin.messaging().send(message);
      } catch (error) {
        console.error('Topic notification failed:', error);
      }
    }

    return NextResponse.json({
      success: delivery.sent > 0 || Boolean(messageId),
      data: { messageId, pushSent: delivery.sent, pushFailed: delivery.failed },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
