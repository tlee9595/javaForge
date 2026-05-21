import { google, tasks_v1 } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

/**
 * Ensures a specific task list exists or creates it, returning its ID.
 */
export async function getOrCreateTaskList(auth: OAuth2Client, listTitle: string = 'AI Generated Tasks'): Promise<string> {
  const tasksAPI = google.tasks({ version: 'v1', auth });

  // List existing task lists
  const res = await tasksAPI.tasklists.list();
  const taskLists = res.data.items || [];

  const existingList = taskLists.find(list => list.title === listTitle);
  if (existingList && existingList.id) {
    return existingList.id;
  }

  // Create if it doesn't exist
  const createRes = await tasksAPI.tasklists.insert({
    requestBody: {
      title: listTitle,
    }
  });

  return createRes.data.id!;
}

/**
 * Creates a new task in the specified list.
 */
export async function createTask(auth: OAuth2Client, taskListId: string, title: string, notes: string): Promise<tasks_v1.Schema$Task> {
  const tasksAPI = google.tasks({ version: 'v1', auth });

  const res = await tasksAPI.tasks.insert({
    tasklist: taskListId,
    requestBody: {
      title: title,
      notes: notes,
    }
  });

  return res.data;
}
