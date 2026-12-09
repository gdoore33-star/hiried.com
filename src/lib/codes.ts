import 'server-only';
import { createHash, randomInt } from 'node:crypto';

// No 0/O, 1/I/L: easy to read out and type.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// HR-XXXX-XXXX: 8 random characters, about 40 bits.
export function generateCode(): string {
  const pick = () => ALPHABET[randomInt(ALPHABET.length)];
  const block = () => Array.from({ length: 4 }, pick).join('');
  return `HR-${block()}-${block()}`;
}

// Accepts what people type: lower case, spaces, missing dashes.
export function normalizeCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = raw.startsWith('HR') ? raw.slice(2) : raw;
  if (body.length !== 8) return null;
  return `HR-${body.slice(0, 4)}-${body.slice(4)}`;
}

export function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

export function addDays(from: Date, days: number): Date {
  return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
}

// Current time; a function so pages that read it at request time stay clear.
export function nowMs(): number {
  return Date.now();
}
