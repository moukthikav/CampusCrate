import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

// Load server/.env when present. Existing process.env values (for example, in
// tests or on a hosting provider) always take precedence.
dotenv.config({ path: path.resolve(currentDir, '../../.env'), quiet: true });

function readPort(rawValue) {
  const fallback = 5000;
  if (rawValue === undefined || rawValue === '') return fallback;

  const port = Number(rawValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${rawValue}". Expected a whole number between 1 and 65535.`);
  }
  return port;
}

function readOrigins(rawValue) {
  const value = rawValue ?? 'http://localhost:5173';
  const origins = value
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  return origins.length > 0 ? origins : ['http://localhost:5173'];
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: readPort(process.env.PORT),
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/campuscrate',
  clientOrigins: Object.freeze(readOrigins(process.env.CLIENT_ORIGIN)),
});

export const isProduction = env.nodeEnv === 'production';
export const isTest = env.nodeEnv === 'test';
