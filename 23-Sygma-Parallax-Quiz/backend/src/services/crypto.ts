import crypto from 'node:crypto';

export function generateId(): string {
  return crypto.randomUUID();
}

export function generateSessionToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function safeTokenHashEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateRoomCode(existingCodes: Set<string>): string {
  const maxAttempts = 1000;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const code = String(crypto.randomInt(100_000, 1_000_000));
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  throw new Error('Unable to allocate a unique 6-digit room code');
}
