import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

export interface Email {
  id: string;
  subject: string;
  body: string;
  sender: string;
}

/**
 * Fetches recent unread emails from the user's inbox.
 */
export async function getUnreadEmails(auth: OAuth2Client, maxResults: number = 10): Promise<Email[]> {
  const gmail = google.gmail({ version: 'v1', auth });
  const res = await gmail.users.messages.list({
    userId: 'me',
    q: 'is:unread in:inbox',
    maxResults,
  });

  const messages = res.data.messages;
  if (!messages || messages.length === 0) {
    return [];
  }

  const emails: Email[] = [];

  for (const message of messages) {
    if (!message.id) continue;

    const msgData = await gmail.users.messages.get({
      userId: 'me',
      id: message.id,
      format: 'full', // 'full' gives headers and body
    });

    const payload = msgData.data.payload;
    const headers = payload?.headers;

    const subject = headers?.find(h => h.name === 'Subject')?.value || 'No Subject';
    const sender = headers?.find(h => h.name === 'From')?.value || 'Unknown Sender';

    // Extract body (prefer plain text if available, fallback to html or empty)
    let bodyText = '';

    // Recursive function to handle nested multipart messages
    const findTextData = (part: any): string | undefined => {
      if (!part) return undefined;

      if (part.mimeType === 'text/plain' && part.body?.data) {
          return part.body.data;
      }

      if (part.parts) {
          // Try to find plain text first
          for (const nested of part.parts) {
             const data = findTextData(nested);
             if (data) return data;
          }
      }

      return undefined;
    };

    const data = findTextData(payload);
    if (data) {
       bodyText = Buffer.from(data, 'base64url').toString('utf-8');
    } else if (payload?.body?.data) { // Fallback to top level body
       bodyText = Buffer.from(payload.body.data, 'base64url').toString('utf-8');
    }

    emails.push({
      id: message.id,
      subject,
      sender,
      body: bodyText,
    });
  }

  return emails;
}

/**
 * Marks an email as read so it won't be processed again.
 */
export async function markEmailAsRead(auth: OAuth2Client, messageId: string): Promise<void> {
  const gmail = google.gmail({ version: 'v1', auth });
  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: {
      removeLabelIds: ['UNREAD'],
    },
  });
}
