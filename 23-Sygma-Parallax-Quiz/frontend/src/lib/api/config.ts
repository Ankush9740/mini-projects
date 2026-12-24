function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
export const API_BASE_URL = trimTrailingSlash(rawApiUrl || 'http://localhost:3000');

function deriveWsBaseUrl(apiBase: string): string {
  try {
    const parsed = new URL(apiBase);
    parsed.protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return trimTrailingSlash(parsed.toString());
  } catch {
    return 'ws://localhost:3000';
  }
}

const rawWsUrl = import.meta.env.VITE_WS_URL?.trim();
export const WS_BASE_URL = trimTrailingSlash(rawWsUrl || deriveWsBaseUrl(API_BASE_URL));
export const WS_ENDPOINT = WS_BASE_URL.endsWith('/ws') ? WS_BASE_URL : `${WS_BASE_URL}/ws`;

const rawPublicAppUrl = import.meta.env.VITE_PUBLIC_APP_URL?.trim();

export function getPublicAppOrigin(): string {
  if (rawPublicAppUrl) {
    return trimTrailingSlash(rawPublicAppUrl);
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return trimTrailingSlash(window.location.origin);
  }
  return '';
}

export function buildParticipantJoinUrl(roomCode: string): string {
  const origin = getPublicAppOrigin();
  const path = `/join?room=${encodeURIComponent(roomCode)}`;
  return origin ? `${origin}${path}` : path;
}
