import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';

async function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input, output });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

async function main(): Promise<void> {
  const apiIdText = await prompt('Telegram api_id: ');
  const apiHash = await prompt('Telegram api_hash: ');
  const phoneNumber = await prompt('Telegram phone number (e.g. +15551234567): ');

  const apiId = Number(apiIdText);
  if (!apiId || !apiHash || !phoneNumber) {
    throw new Error('api_id, api_hash, and phone number are required');
  }

  const client = new TelegramClient(new StringSession(''), apiId, apiHash, {
    connectionRetries: 5
  });

  await client.start({
    phoneNumber: async () => phoneNumber,
    password: async () => prompt('2FA password (leave blank if disabled): '),
    phoneCode: async () => prompt('Telegram login code: '),
    onError: (error) => {
      throw error;
    }
  });

  const sessionString = client.session.save();
  console.log('\nSession string (save this securely):\n');
  console.log(sessionString);

  await client.disconnect();
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
