import type { StoredHostSession, StoredParticipantSession } from '../types/protocol';

const PENDING_ROOM_KEY = 'parallax:pendingRoomCode';
const LAST_PROFILE_KEY = 'parallax:lastProfile';
const SESSION_PREFIX = 'parallax:session:';
const HOST_SESSION_PREFIX = 'parallax:host:';

export function savePendingRoomCode(roomCode: string): void {
  try {
    sessionStorage.setItem(PENDING_ROOM_KEY, roomCode);
  } catch {
    // Ignore storage unavailability
  }
}

export function getPendingRoomCode(): string | null {
  try {
    return sessionStorage.getItem(PENDING_ROOM_KEY);
  } catch {
    return null;
  }
}

export function clearPendingRoomCode(): void {
  try {
    sessionStorage.removeItem(PENDING_ROOM_KEY);
  } catch {
    // Ignore
  }
}

export function saveParticipantSession(session: StoredParticipantSession): void {
  try {
    sessionStorage.setItem(`${SESSION_PREFIX}${session.roomCode}`, JSON.stringify(session));
    sessionStorage.setItem(
      LAST_PROFILE_KEY,
      JSON.stringify({ displayName: session.displayName, characterId: session.characterId }),
    );
  } catch {
    // Ignore
  }
}

export function getParticipantSession(roomCode: string): StoredParticipantSession | null {
  try {
    const raw = sessionStorage.getItem(`${SESSION_PREFIX}${roomCode}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredParticipantSession>;
    if (
      parsed.roomCode === roomCode &&
      typeof parsed.participantId === 'string' &&
      typeof parsed.participantToken === 'string' &&
      typeof parsed.displayName === 'string' &&
      typeof parsed.characterId === 'string'
    ) {
      return parsed as StoredParticipantSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearParticipantSession(roomCode: string): void {
  try {
    sessionStorage.removeItem(`${SESSION_PREFIX}${roomCode}`);
  } catch {
    // Ignore
  }
}

export function getLastProfile(): { displayName: string; characterId: string } | null {
  try {
    const raw = sessionStorage.getItem(LAST_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { displayName?: unknown; characterId?: unknown };
    if (typeof parsed.displayName === 'string' && typeof parsed.characterId === 'string') {
      return { displayName: parsed.displayName, characterId: parsed.characterId };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveHostSession(session: StoredHostSession): void {
  try {
    sessionStorage.setItem(`${HOST_SESSION_PREFIX}${session.roomCode}`, JSON.stringify(session));
  } catch {
    // Ignore storage unavailability
  }
}

export function getHostSession(roomCode: string): StoredHostSession | null {
  try {
    const raw = sessionStorage.getItem(`${HOST_SESSION_PREFIX}${roomCode}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredHostSession>;
    if (
      parsed.roomCode === roomCode &&
      typeof parsed.sessionId === 'string' &&
      typeof parsed.hostToken === 'string' &&
      typeof parsed.quizId === 'string'
    ) {
      return parsed as StoredHostSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearHostSession(roomCode: string): void {
  try {
    sessionStorage.removeItem(`${HOST_SESSION_PREFIX}${roomCode}`);
  } catch {
    // Ignore
  }
}
