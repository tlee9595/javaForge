import * as dotenv from 'dotenv';
import { authorize } from './auth';
import { getUnreadEmails, markEmailAsRead } from './gmail';
import { getOrCreateTaskList, createTask } from './tasks';
import { getAiProvider } from './ai';

dotenv.config();

async function processEmails() {
  console.log('--- Starting Email Processing Run ---');
  try {
    const auth = await authorize();
    console.log('Successfully authenticated with Google.');

    const emails = await getUnreadEmails(auth, 10);
    console.log(`Found ${emails.length} unread emails.`);

    if (emails.length === 0) {
      console.log('No new emails to process.');
      return;
    }

    const aiProvider = getAiProvider();
    const taskListId = await getOrCreateTaskList(auth, 'AI Generated Tasks');

    for (const email of emails) {
      console.log(`\nProcessing Email ID: ${email.id}`);
      console.log(`Subject: ${email.subject}`);
      console.log(`From: ${email.sender}`);

      try {
        const decision = await aiProvider.analyzeEmail(email.subject, email.body, email.sender);

        if (decision.isTask && decision.title) {
          console.log(`>> Actionable Task Found! Creating task: "${decision.title}"`);
          const notes = decision.notes ? `${decision.notes}\n\nOriginal Sender: ${email.sender}` : `Original Sender: ${email.sender}`;
          await createTask(auth, taskListId, decision.title, notes);
          console.log('>> Task created successfully in Google Tasks.');
        } else {
          console.log('>> No actionable task found in this email.');
        }

        // Always mark as read so we don't process it again
        await markEmailAsRead(auth, email.id);
        console.log(`>> Marked Email ID: ${email.id} as read.`);
      } catch (err) {
        console.error(`Failed to process email ${email.id}:`, err);
      }
    }
  } catch (error) {
    console.error('Error during execution:', error);
  }
  console.log('--- Finished Email Processing Run ---\n');
}

// Check if running as a background loop or single run
const RUN_INTERVAL_MS = parseInt(process.env.RUN_INTERVAL_MS || '0', 10);

if (RUN_INTERVAL_MS > 0) {
    console.log(`Starting in background mode. Checking every ${RUN_INTERVAL_MS} milliseconds.`);
    processEmails(); // Run once immediately
    setInterval(processEmails, RUN_INTERVAL_MS);
} else {
    // Single manual run
    processEmails();
}
