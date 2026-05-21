import { GoogleGenerativeAI } from '@google/generative-ai';
import { OpenAI } from 'openai'; // Used for both actual OpenAI and OpenAI-compatible Local LLMs

export interface TaskDecision {
  isTask: boolean;
  title?: string;
  notes?: string;
}

const SYSTEM_PROMPT = `
You are an intelligent assistant tasked with reading emails and deciding if they contain actionable tasks for the user.
If the email contains a task, extract a concise "title" and a brief "notes" section describing what needs to be done.
If the email does not contain a task, just indicate that.

Return your response strictly in the following JSON format:
{
  "isTask": boolean,
  "title": "Short title of the task if applicable",
  "notes": "Brief notes or context"
}
`;

export interface IAiProvider {
  analyzeEmail(subject: string, body: string, sender: string): Promise<TaskDecision>;
}

export class GeminiProvider implements IAiProvider {
  private ai: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenerativeAI(apiKey);
  }

  async analyzeEmail(subject: string, body: string, sender: string): Promise<TaskDecision> {
    const model = this.ai.getGenerativeModel({ model: "gemini-1.5-flash", systemInstruction: SYSTEM_PROMPT });
    const prompt = `From: ${sender}\nSubject: ${subject}\n\nBody:\n${body}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return this.parseJSON(text);
  }

  private parseJSON(text: string): TaskDecision {
    try {
        const cleaned = text.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
        return JSON.parse(cleaned);
    } catch(e) {
        console.error("Failed to parse Gemini response:", text);
        return { isTask: false };
    }
  }
}

export class LocalLLMProvider implements IAiProvider {
  private client: OpenAI;
  private model: string;

  constructor(baseURL: string, apiKey: string = 'not-needed', model: string = 'local-model') {
    this.client = new OpenAI({ baseURL, apiKey });
    this.model = model;
  }

  async analyzeEmail(subject: string, body: string, sender: string): Promise<TaskDecision> {
    const prompt = `From: ${sender}\nSubject: ${subject}\n\nBody:\n${body}`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      response_format: { type: 'json_object' } // Ensure JSON output if supported
    });

    const text = response.choices[0]?.message?.content || '{}';
    try {
        return JSON.parse(text);
    } catch(e) {
        console.error("Failed to parse Local LLM response:", text);
        return { isTask: false };
    }
  }
}

export function getAiProvider(): IAiProvider {
  const providerType = process.env.AI_PROVIDER || 'gemini';

  if (providerType === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");
    return new GeminiProvider(apiKey);
  } else if (providerType === 'local') {
    const baseURL = process.env.LOCAL_LLM_URL || 'http://localhost:11434/v1'; // Default Ollama OpenAI compatibility port
    const apiKey = process.env.LOCAL_LLM_KEY || 'not-needed';
    const model = process.env.LOCAL_LLM_MODEL || 'llama3';
    return new LocalLLMProvider(baseURL, apiKey, model);
  } else {
    throw new Error(`Unsupported AI_PROVIDER: ${providerType}`);
  }
}
