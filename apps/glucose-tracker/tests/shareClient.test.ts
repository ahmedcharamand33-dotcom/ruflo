import { DexcomShareClient, DexcomShareError } from '../src/dexcom/shareClient';

type Call = { url: string; body?: string };

function mockFetch(responses: Array<{ status?: number; body: unknown }>) {
  const calls: Call[] = [];
  const fetchFn = jest.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body as string | undefined });
    const next = responses.shift();
    if (!next) throw new Error('unexpected call');
    const status = next.status ?? 200;
    return { ok: status < 400, status, text: async () => JSON.stringify(next.body) } as Response;
  });
  return { fetchFn, calls };
}

const creds = { username: ' me@example.com ', password: 'pw' };
const ACCOUNT = '11111111-2222-3333-4444-555555555555';
const SESSION = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

describe('DexcomShareClient', () => {
  it('logs in with the two-step flow and fetches readings', async () => {
    const { fetchFn, calls } = mockFetch([
      { body: ACCOUNT },
      { body: SESSION },
      { body: [{ WT: 'Date(1000)', Value: 110, Trend: 'Flat' }] },
    ]);
    const client = new DexcomShareClient(creds, { fetchFn });
    const readings = await client.getReadings(60, 13);

    expect(readings).toEqual([{ t: 1000, v: 110, trend: 'flat' }]);
    expect(calls[0].url).toMatch(/General\/AuthenticatePublisherAccount$/);
    expect(JSON.parse(calls[0].body!)).toMatchObject({ accountName: 'me@example.com', password: 'pw' });
    expect(JSON.parse(calls[1].body!)).toMatchObject({ accountId: ACCOUNT });
    expect(calls[2].url).toContain(`sessionId=${SESSION}&minutes=60&maxCount=13`);
    expect(calls[2].url.startsWith('https://share2.dexcom.com/')).toBe(true);
  });

  it('clamps minutes and count to what Share allows', async () => {
    const { fetchFn, calls } = mockFetch([{ body: ACCOUNT }, { body: SESSION }, { body: [] }]);
    await new DexcomShareClient(creds, { fetchFn }).getReadings(99999, 99999);
    expect(calls[2].url).toContain('minutes=1440&maxCount=288');
  });

  it('re-logs in once when the session expires', async () => {
    const { fetchFn } = mockFetch([
      { body: ACCOUNT },
      { body: SESSION },
      { status: 500, body: { Code: 'SessionIdNotFound', Message: 'expired' } },
      { body: ACCOUNT },
      { body: SESSION },
      { body: [{ WT: 'Date(5)', Value: 99, Trend: 'Flat' }] },
    ]);
    const readings = await new DexcomShareClient(creds, { fetchFn }).getReadings();
    expect(readings).toHaveLength(1);
    expect(fetchFn).toHaveBeenCalledTimes(6);
  });

  it('turns a bad password into a friendly error', async () => {
    const { fetchFn } = mockFetch([{ status: 500, body: { Code: 'AccountPasswordInvalid', Message: 'x' } }]);
    await expect(new DexcomShareClient(creds, { fetchFn }).login()).rejects.toMatchObject({
      code: 'AccountPasswordInvalid',
      message: 'Username or password is incorrect.',
    });
  });

  it('rejects the all-zero account id Dexcom returns on failure', async () => {
    const { fetchFn } = mockFetch([{ body: '00000000-0000-0000-0000-000000000000' }]);
    await expect(new DexcomShareClient(creds, { fetchFn }).login()).rejects.toBeInstanceOf(DexcomShareError);
  });

  it('reports network failures clearly', async () => {
    const fetchFn = jest.fn(async () => { throw new TypeError('Network request failed'); });
    await expect(new DexcomShareClient(creds, { fetchFn }).login()).rejects.toMatchObject({ code: 'Network' });
  });

  it('refuses empty credentials', () => {
    expect(() => new DexcomShareClient({ username: '  ', password: 'x' })).toThrow(DexcomShareError);
  });
});
