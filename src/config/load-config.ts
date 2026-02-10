import fs from 'node:fs';
import path from 'node:path';
import { configSchema, type AppConfig } from './schema.js';
import { buildDefaultConfig } from './default-config.js';

export function loadConfig(configPath = process.env.INBOXGUARD_CONFIG ?? './config.json'): AppConfig {
  const absolutePath = path.resolve(configPath);

  if (!fs.existsSync(absolutePath)) {
    const defaultConfig = buildDefaultConfig();
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, JSON.stringify(defaultConfig, null, 2));
  }

  const raw = fs.readFileSync(absolutePath, 'utf-8');
  const parsed = JSON.parse(raw) as unknown;
  return configSchema.parse(parsed);
}
