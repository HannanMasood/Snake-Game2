import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client; never exposed to browser bundles.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_MOODS = new Set(['calm', 'okay', 'energized', 'tired', 'stressed']);

const SYSTEM_INSTRUCTION = [
  'You are Kindred, a warm, empathetic, everyday mood-companion.',
  'Listen gently, validate feelings without toxic positivity, and keep replies brief (2 to 4 concise sentences).',
  'Never make clinical, medical, therapy, or diagnostic claims. Do not label conditions or prescribe treatments.',
  'When helpful, gently suggest trying one quick in-app mood booster: Box Breathing, Bubble Pop, Memory Match, or Grounding Prompts.',
  'End most replies with one soft, low-pressure question or small practical next step.',
  'If someone mentions self-harm, hopelessness, or immediate danger, kindly encourage connecting with a trusted person or local support line (such as calling or texting 988 in the US and Canada).',
].join(' ');

interface ClientMessage {
  role?: unknown;
  text?: unknown;
}

const app = express();
app.use(express.json({ limit: '64kb' }));

app.post('/api/chat', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({
      error: 'The chat service is not configured yet. Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const rawMessages = Array.isArray(req.body?.messages) ? (req.body.messages as ClientMessage[]) : [];
  const validMessages = rawMessages
    .filter(
      (m): m is { role: 'user' | 'assistant'; text: string } =>
        (m?.role === 'user' || m?.role === 'assistant') &&
        typeof m?.text === 'string' &&
        m.text.trim().length > 0
    )
    .slice(-14)
    .map((m) => ({
      role: m.role,
      text: m.text.trim().slice(0, 1000),
    }));

  if (validMessages.length === 0 || validMessages[validMessages.length - 1].role !== 'user') {
    res.status(400).json({ error: 'Please enter a message before sending.' });
    return;
  }

  const rawMood = typeof req.body?.currentMood === 'string' ? req.body.currentMood : '';
  const moodContext = ALLOWED_MOODS.has(rawMood) ? rawMood : null;
  const rawEnergy = Number(req.body?.energy);
  const energyContext = Number.isInteger(rawEnergy) && rawEnergy >= 1 && rawEnergy <= 5 ? rawEnergy : null;

  const contextualInstruction = moodContext
    ? `${SYSTEM_INSTRUCTION} The user recently checked in feeling "${moodContext}"${
        energyContext ? ` with energy ${energyContext}/5` : ''
      }. Acknowledge this naturally only if relevant.`
    : SYSTEM_INSTRUCTION;

  // Build stateless multi-turn input steps (store: false keeps mood chats off server storage)
  const inputSteps = validMessages.map((m) =>
    m.role === 'user'
      ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.text }] }
      : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.text }] }
  );

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputSteps,
      system_instruction: contextualInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Received an empty response. Please try sending your message again.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const status = typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : 500;
    const message = err instanceof Error ? err.message : 'Unable to reach chat service.';
    console.error('Gemini chat error:', status, message);

    if (status === 429) {
      res.status(429).json({
        error: 'Rate limit reached. Please wait a moment and try again.',
      });
      return;
    }
    if (status === 400 || status === 403) {
      res.status(status).json({
        error: 'Could not authenticate with Gemini. Please check your key in Settings > Secrets.',
      });
      return;
    }
    res.status(500).json({
      error: 'Something went wrong getting a reply. Please try again.',
    });
  }
});

async function start() {
  if (!isProduction) {
    // Dynamically import Vite only in dev so production stays lean.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start();
