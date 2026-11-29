import type { Credentials, Reading } from '../types';
import { parseReadings } from './parse';

/**
 * Client for Dexcom Share (US servers) — the same unofficial service the
 * Dexcom Follow app uses. Not supported by Dexcom; it can change without notice.
 */
export const US_SHARE_BASE_URL = 'https://share2.dexcom.com/ShareWebServices/Services';
const APPLICATION_ID = 'd89443d2-327c-4a6f-89e5-496bbb0317db';
const NULL_ID = '00000000-0000-0000-0000-000000000000';

export const MAX_MINUTES = 1440;
export const MAX_COUNT = 288;

const FRIENDLY_ERRORS: Record<string, string> = {
  AccountPasswordInvalid: 'Username or password is incorrect.',
  SSO_AuthenticatePasswordInvalid: 'Username or password is incorrect.',
  SSO_AuthenticateAccountNotFound: 'No Dexcom account found for that username.',
  SSO_AuthenticateMaxAttemptsExceeed:
    'Too many login attempts. Dexcom has paused logins for about 10 minutes.',
  SSO_AuthenticateMaxAttemptsExceeded:
    'Too many login attempts. Dexcom has paused logins for about 10 minutes.',
};

const SESSION_ERRORS = new Set(['SessionIdNotFound', 'SessionNotValid']);

export class DexcomShareError extends Error {
  constructor(message: string, readonly code: string) {
    super(message);
    this.name = 'DexcomShareError';
  }
}

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export interface ShareClientOptions {
  fetchFn?: FetchFn;
  baseUrl?: string;
}

export class DexcomShareClient {
  private sessionId: string | null = null;
  private readonly fetchFn: FetchFn;
  private readonly baseUrl: string;
  private readonly username: string;
  private readonly password: string;

  constructor(credentials: Credentials, options: ShareClientOptions = {}) {
    const username = credentials.username.trim();
    if (!username || !credentials.password) {
      throw new DexcomShareError('Enter your Dexcom username and password.', 'InvalidInput');
    }
    this.username = username;
    this.password = credentials.password;
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.baseUrl = options.baseUrl ?? US_SHARE_BASE_URL;
  }

  /** Exchanges credentials for a session id (two-step Share login). */
  async login(): Promise<void> {
    const accountId = await this.post('/General/AuthenticatePublisherAccount', {
      accountName: this.username,
      password: this.password,
      applicationId: APPLICATION_ID,
    });
    assertId(accountId, 'Could not sign in to Dexcom. Check your username and password.');

    const sessionId = await this.post('/General/LoginPublisherAccountById', {
      accountId,
      password: this.password,
      applicationId: APPLICATION_ID,
    });
    assertId(sessionId, 'Dexcom sign-in failed. Make sure Share is turned on in your G7 app.');
    this.sessionId = sessionId as string;
  }

  /** Fetches readings from the last `minutes` (max 24h), oldest first. */
  async getReadings(minutes = MAX_MINUTES, maxCount = MAX_COUNT): Promise<Reading[]> {
    const m = clamp(Math.ceil(minutes), 1, MAX_MINUTES);
    const c = clamp(Math.ceil(maxCount), 1, MAX_COUNT);
    if (!this.sessionId) await this.login();
    try {
      return await this.readOnce(m, c);
    } catch (err) {
      if (err instanceof DexcomShareError && SESSION_ERRORS.has(err.code)) {
        await this.login();
        return this.readOnce(m, c);
      }
      throw err;
    }
  }

  private async readOnce(minutes: number, maxCount: number): Promise<Reading[]> {
    const query = `sessionId=${encodeURIComponent(this.sessionId ?? '')}&minutes=${minutes}&maxCount=${maxCount}`;
    const raw = await this.post(`/Publisher/ReadPublisherLatestGlucoseValues?${query}`);
    return parseReadings(raw);
  }

  private async post(path: string, body?: object): Promise<unknown> {
    let res: Response;
    try {
      res = await this.fetchFn(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new DexcomShareError('Can’t reach Dexcom. Check your internet connection.', 'Network');
    }
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      const rec = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
      const code = typeof rec.Code === 'string' ? rec.Code : `HTTP${res.status}`;
      const message =
        FRIENDLY_ERRORS[code] ??
        (typeof rec.Message === 'string' ? rec.Message : `Dexcom returned an error (${res.status}).`);
      throw new DexcomShareError(message, code);
    }
    return data;
  }
}

function assertId(value: unknown, message: string): void {
  if (typeof value !== 'string' || !value || value === NULL_ID) {
    throw new DexcomShareError(message, 'InvalidId');
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
