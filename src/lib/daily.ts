import 'server-only';

// Daily (daily.co) video rooms. The API key lives in Vercel (DAILY_API_KEY).
const API = 'https://api.daily.co/v1';

export function hasDailyKey(): boolean {
  return Boolean(process.env.DAILY_API_KEY);
}

async function call<T>(path: string, init: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${process.env.DAILY_API_KEY}`, 'Content-Type': 'application/json' },
    });
    if (!res.ok) {
      console.error('Daily error', path, res.status, await res.text());
      return null;
    }
    return (await res.json()) as T;
  } catch (e) {
    console.error('Daily request failed', e);
    return null;
  }
}

// A private room that opens 15 minutes early and closes 1 hour after the end.
// Nothing is recorded.
export async function createRoom(start: Date, durationMinutes: number) {
  const nbf = Math.floor(start.getTime() / 1000) - 15 * 60;
  const exp = Math.floor(start.getTime() / 1000) + (durationMinutes + 60) * 60;
  return call<{ name: string; url: string }>('/rooms', {
    method: 'POST',
    body: JSON.stringify({
      privacy: 'private',
      properties: { nbf, exp, eject_at_room_exp: true, enable_prejoin_ui: true, max_participants: 4 },
    }),
  });
}

// A waiting-room session: applicants join without a token and "knock";
// HR (owner token) lets them in one at a time. Opens 15 minutes early.
export async function createSessionRoom(start: Date, end: Date) {
  const nbf = Math.floor(start.getTime() / 1000) - 15 * 60;
  const exp = Math.floor(end.getTime() / 1000) + 60 * 60;
  return call<{ name: string; url: string }>('/rooms', {
    method: 'POST',
    body: JSON.stringify({
      privacy: 'private',
      properties: { nbf, exp, eject_at_room_exp: true, enable_prejoin_ui: true, enable_knocking: true, max_participants: 50 },
    }),
  });
}

export async function deleteRoom(name: string) {
  await call(`/rooms/${encodeURIComponent(name)}`, { method: 'DELETE' });
}

// A personal entry token for one person, valid until the room closes.
export async function meetingToken(roomName: string, userName: string, isOwner: boolean, expUnix: number) {
  const res = await call<{ token: string }>('/meeting-tokens', {
    method: 'POST',
    body: JSON.stringify({ properties: { room_name: roomName, user_name: userName.slice(0, 60), is_owner: isOwner, exp: expUnix } }),
  });
  return res?.token ?? null;
}
