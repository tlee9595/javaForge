# Email to Tasks AI Agent

This project is a Node.js TypeScript application that reads your unread Gmail messages, uses an AI (either Google Gemini or a local LLM like Ollama/Llama 3) to determine if the email contains an actionable task, and automatically creates a task in Google Tasks.

## Features
- **Agnostic AI Provider**: Out of the box support for Google Gemini and OpenAI-compatible endpoints (useful for local models).
- **Scheduled or Manual**: Run it manually once or configure it to run in the background on an interval.
- **Smart Filtering**: Evaluates the content of the email and only creates tasks for emails with actionable intent, saving you from clutter.

## Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- A Google Cloud Project

### 2. Google Cloud Setup
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project.
3. Navigate to **APIs & Services > Library** and enable:
   - **Gmail API**
   - **Google Tasks API**
4. Navigate to **APIs & Services > OAuth consent screen**.
   - Choose "External" or "Internal" and fill out the required app info.
   - Add the scopes: `.../auth/gmail.readonly`, `.../auth/gmail.modify`, and `.../auth/tasks`.
   - Add your Google account email as a Test User.
5. Navigate to **APIs & Services > Credentials**.
   - Create Credentials -> OAuth client ID.
   - Application Type: **Desktop app**.
   - Download the JSON file and save it in the root of this project as `credentials.json`.

### 3. Install Dependencies
\`\`\`bash
npm install
\`\`\`

### 4. Environment Variables
Create a `.env` file in the root of the project with the following configuration:

\`\`\`env
# AI Provider Configuration ('gemini' or 'local')
AI_PROVIDER=gemini

# If using Gemini:
GEMINI_API_KEY=your_gemini_api_key_here

# If using a Local LLM via an OpenAI-compatible endpoint (e.g. Ollama):
# LOCAL_LLM_URL=http://localhost:11434/v1
# LOCAL_LLM_KEY=not-needed
# LOCAL_LLM_MODEL=llama3

# Run Mode:
# Leave empty or set to 0 to run once and exit.
# Set a value in milliseconds to run in a continuous loop in the background. (e.g., 60000 = 1 minute)
RUN_INTERVAL_MS=
\`\`\`

### 5. Running the Application

**First Run (Authentication):**
The very first time you run the app, it will open a browser window asking you to authenticate with Google. Once completed, it will save a `token.json` file so it can run automatically in the future.

Run it manually using ts-node:
\`\`\`bash
npx ts-node src/index.ts
\`\`\`

**Background Scheduling Options:**

1. **Internal Loop:** Set `RUN_INTERVAL_MS=300000` (5 mins) in your `.env` and run the script in the background using a process manager like `pm2`:
   \`\`\`bash
   npm install -g pm2
   pm2 start npx --name "email-tasks" -- ts-node src/index.ts
   \`\`\`

2. **Cron Job:** Leave `RUN_INTERVAL_MS=0` (or empty) and use your operating system's cron to trigger the run periodically.
   \`\`\`bash
   crontab -e
   # Add this line to run every 10 minutes:
   */10 * * * * cd /path/to/project && npx ts-node src/index.ts >> run.log 2>&1
   \`\`\`
