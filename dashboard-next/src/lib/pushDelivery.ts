import admin from 'firebase-admin';

export type DevicePushMessage = {
  title: string;
  body: string;
  channelId: string;
  data?: Record<string, unknown>;
  imageUrl?: string;
};

export type DevicePushResult = {
  sent: number;
  failed: number;
  invalidTokens: string[];
  errors: string[];
};

function isExpoToken(token: string) {
  return token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken[');
}

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function stringData(data?: Record<string, unknown>) {
  if (!data) return undefined;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value == null) continue;
    out[key] = typeof value === 'string' ? value : JSON.stringify(value);
  }
  return Object.keys(out).length ? out : undefined;
}

function firebaseCredential() {
  const raw = process.env.FIREBASE_ADMIN_SDK_JSON;
  if (raw) {
    return admin.credential.cert(JSON.parse(raw));
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return admin.credential.cert({ projectId, clientEmail, privateKey });
  }

  return null;
}

export function ensureFirebaseAdmin() {
  if (admin.apps.length) return true;
  const credential = firebaseCredential();
  if (!credential) return false;
  admin.initializeApp({ credential });
  return true;
}

/**
 * Deliver one message to device tokens. Expo tokens go to the Expo Push API.
 * Any other token is treated as a Firebase Cloud Messaging token.
 */
export async function sendToDeviceTokens(
  tokens: string[],
  message: DevicePushMessage,
): Promise<DevicePushResult> {
  const unique = [...new Set(tokens.map((token) => token.trim()).filter(Boolean))];
  const expoTokens = unique.filter(isExpoToken);
  const fcmTokens = unique.filter((token) => !isExpoToken(token));
  const data = stringData(message.data);

  let sent = 0;
  let failed = 0;
  const invalidTokens: string[] = [];
  const errors: string[] = [];

  if (expoTokens.length) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (process.env.EXPO_ACCESS_TOKEN) {
      headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
    }

    for (const tokenChunk of chunk(expoTokens, 100)) {
      const messages = tokenChunk.map((to) => ({
        to,
        title: message.title,
        body: message.body,
        sound: 'default',
        channelId: message.channelId,
        priority: 'high',
        ...(message.imageUrl ? { richContent: { image: message.imageUrl } } : {}),
        ...(data ? { data } : {}),
      }));

      try {
        const res = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers,
          body: JSON.stringify(messages),
        });
        const json = await res.json().catch(() => null);
        const tickets = Array.isArray(json?.data) ? json.data : [];
        if (!res.ok && tickets.length === 0) {
          failed += tokenChunk.length;
          errors.push('expo-request-failed');
          continue;
        }
        tokenChunk.forEach((token, index) => {
          const ticket = tickets[index];
          if (ticket?.status === 'ok') {
            sent += 1;
            return;
          }
          failed += 1;
          const errorCode = ticket?.details?.error;
          if (errorCode === 'DeviceNotRegistered') invalidTokens.push(token);
          else errors.push(ticket?.message || 'expo-ticket-error');
        });
      } catch {
        failed += tokenChunk.length;
        errors.push('expo-request-failed');
      }
    }
  }

  if (fcmTokens.length) {
    if (!ensureFirebaseAdmin()) {
      failed += fcmTokens.length;
      errors.push(`${fcmTokens.length} native tokens skipped (Firebase not configured)`);
    } else {
      try {
        for (const tokenChunk of chunk(fcmTokens, 500)) {
          const result = await admin.messaging().sendEachForMulticast({
            tokens: tokenChunk,
            notification: {
              title: message.title,
              body: message.body,
              ...(message.imageUrl ? { imageUrl: message.imageUrl } : {}),
            },
            data: data || {},
            android: {
              priority: 'high',
              notification: {
                channelId: message.channelId,
                priority: 'max',
                sound: 'default',
              },
            },
            apns: { payload: { aps: { sound: 'default', badge: 1 } } },
          });
          sent += result.successCount;
          failed += result.failureCount;
          result.responses.forEach((response, index) => {
            const code = response.error?.code || '';
            if (
              code.includes('registration-token-not-registered') ||
              code.includes('invalid-registration-token')
            ) {
              invalidTokens.push(tokenChunk[index]);
            }
          });
        }
      } catch {
        failed += fcmTokens.length;
        errors.push('fcm-send-failed');
      }
    }
  }

  return { sent, failed, invalidTokens, errors };
}
