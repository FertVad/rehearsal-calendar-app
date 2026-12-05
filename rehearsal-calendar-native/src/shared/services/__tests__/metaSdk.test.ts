/**
 * Whether Meta's SDK is started in a launch (T-435): only in a Release build
 * on a real device, with the app's Meta keys, in an App Store storefront that
 * is known and not closed — and the native `start` is never called otherwise.
 */
import { NativeModules, Platform } from 'react-native';
import { decideMetaSdkStart, startMetaSdk, META_SDK_CLOSED_STOREFRONTS, MetaSdkFacts } from '../metaSdk';
import { logger } from '../../utils/logger';

const modules = NativeModules as Record<string, unknown>;
const phone = (storefront: unknown, more: Partial<MetaSdkFacts> = {}): MetaSdkFacts =>
  ({ release: true, device: true, configured: true, storefront, ...more });

describe('decideMetaSdkStart', () => {
  it('starts in a Release build on a phone in Israel', () => {
    expect(decideMetaSdkStart(phone('ISR'))).toEqual({ start: true });
  });

  it.each(['USA', 'CAN', 'AUS', 'BRA', 'MEX', 'UKR', 'TUR', 'JPN'])('starts in %s', (storefront) => {
    expect(decideMetaSdkStart(phone(storefront))).toEqual({ start: true });
  });

  it('does not start in a Debug build', () => {
    expect(decideMetaSdkStart(phone('ISR', { release: false }))).toEqual({ start: false, why: 'debug build' });
  });

  it('does not start on a simulator, a Release build too — every e2e run', () => {
    expect(decideMetaSdkStart(phone('ISR', { device: false }))).toEqual({ start: false, why: 'simulator' });
    expect(decideMetaSdkStart(phone('USA', { device: false, release: false }))).toEqual({ start: false, why: 'debug build' });
  });

  it('does not start without the client token', () => {
    expect(decideMetaSdkStart(phone('ISR', { configured: false }))).toEqual({ start: false, why: 'no client token' });
  });

  it('does not start in Germany', () => {
    expect(decideMetaSdkStart(phone('DEU'))).toEqual({ start: false, why: 'storefront closed' });
  });

  it('does not start in Russia', () => {
    expect(decideMetaSdkStart(phone('RUS'))).toEqual({ start: false, why: 'storefront closed' });
  });

  it.each(['GBR', 'CHE', 'NOR', 'ISL', 'LIE', 'FRA', 'ESP', 'ITA', 'NLD', 'POL', 'IRL', 'SWE'])('does not start in %s', (storefront) => {
    expect(decideMetaSdkStart(phone(storefront))).toEqual({ start: false, why: 'storefront closed' });
  });

  it('reads the storefront whatever its case', () => {
    expect(decideMetaSdkStart(phone('deu'))).toEqual({ start: false, why: 'storefront closed' });
    expect(decideMetaSdkStart(phone(' isr '))).toEqual({ start: true });
  });

  it.each([[null], [undefined], [''], ['DE'], ['GERMANY'], [276], [{}]])('does not start when the storefront is unknown: %p', (storefront) => {
    expect(decideMetaSdkStart(phone(storefront))).toEqual({ start: false, why: 'storefront unknown' });
  });

  it('takes a fact the module did not give as "no"', () => {
    expect(decideMetaSdkStart({})).toEqual({ start: false, why: 'debug build' });
    expect(decideMetaSdkStart({ release: 'true', device: true, configured: true, storefront: 'ISR' })).toEqual({ start: false, why: 'debug build' });
    expect(decideMetaSdkStart({ release: true, device: 1, configured: true, storefront: 'ISR' })).toEqual({ start: false, why: 'simulator' });
  });

  it('closes the EU, the EEA, the United Kingdom, Switzerland and Russia — 33 storefronts, each three letters', () => {
    expect(META_SDK_CLOSED_STOREFRONTS.size).toBe(27 + 3 + 2 + 1);
    for (const storefront of META_SDK_CLOSED_STOREFRONTS) expect(storefront).toMatch(/^[A-Z]{3}$/);
    for (const open of ['ISR', 'USA']) expect(META_SDK_CLOSED_STOREFRONTS.has(open)).toBe(false);
  });
});

describe('startMetaSdk', () => {
  let warn: jest.SpyInstance;
  const native = (facts: unknown) => {
    const module = { facts: jest.fn().mockResolvedValue(facts), start: jest.fn().mockResolvedValue(null), refused: jest.fn() };
    modules.RehearslyMeta = module;
    return module;
  };

  beforeEach(() => {
    warn = jest.spyOn(logger, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    delete modules.RehearslyMeta;
    (Platform as { OS: string }).OS = 'ios';
    jest.restoreAllMocks();
  });

  it('starts the SDK once the decision is to, with no argument', async () => {
    const module = native(phone('ISR'));
    await startMetaSdk();
    expect(module.start).toHaveBeenCalledTimes(1);
    expect(module.start).toHaveBeenCalledWith();
    expect(warn).toHaveBeenCalledWith('[Meta] the SDK is started');
    // The module writes "started" into the device log itself.
    expect(module.refused).not.toHaveBeenCalled();
  });

  it.each([
    ['a Debug build', phone('ISR', { release: false }), 'debug build'],
    ['a simulator', phone('ISR', { device: false }), 'simulator'],
    ['no client token', phone('ISR', { configured: false }), 'no client token'],
    ['Germany', phone('DEU'), 'storefront closed'],
    ['Russia', phone('RUS'), 'storefront closed'],
    ['an unknown storefront', phone(null), 'storefront unknown'],
    ['no facts at all', null, 'debug build'],
  ])('never calls start for %s, and says why', async (_name, facts, why) => {
    const module = native(facts);
    await startMetaSdk();
    expect(module.facts).toHaveBeenCalledTimes(1);
    expect(module.start).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(`[Meta] the SDK is not started: ${why}`);
    // T-440: a Release build's warn does not reach a phone's log; the module
    // is told the reason and writes it there.
    expect(module.refused).toHaveBeenCalledTimes(1);
    expect(module.refused).toHaveBeenCalledWith(why);
  });

  it('does not name the storefront in the log, JS\'s or the module\'s', async () => {
    const module = native(phone('DEU'));
    await startMetaSdk();
    expect(JSON.stringify(warn.mock.calls)).not.toMatch(/DEU/);
    expect(JSON.stringify(module.refused.mock.calls)).toBe('[["storefront closed"]]');
  });

  it('logs a failure of the facts or of the start and resolves', async () => {
    const module = native(phone('ISR'));
    module.facts.mockRejectedValueOnce(new Error('no storefront'));
    await expect(startMetaSdk()).resolves.toBeUndefined();
    expect(module.start).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith('[Meta] the SDK is not started:', expect.any(Error));
    // The error's text stays in JS: the device log gets "failed".
    expect(module.refused.mock.calls).toEqual([['failed']]);

    module.start.mockRejectedValueOnce(new Error('refused'));
    await expect(startMetaSdk()).resolves.toBeUndefined();
    expect(warn).toHaveBeenLastCalledWith('[Meta] the SDK is not started:', expect.any(Error));
    expect(warn).not.toHaveBeenCalledWith('[Meta] the SDK is started');
    expect(module.refused.mock.calls).toEqual([['failed'], ['failed']]);
  });

  it('decides and starts all the same when the module cannot write the reason', async () => {
    const module = native(phone('DEU'));
    module.refused.mockImplementation(() => { throw new Error('no such method'); });
    await expect(startMetaSdk()).resolves.toBeUndefined();
    expect(module.start).not.toHaveBeenCalled();
    delete (module as { refused?: unknown }).refused;
    await expect(startMetaSdk()).resolves.toBeUndefined();
    expect(module.start).not.toHaveBeenCalled();
    module.facts.mockResolvedValue(phone('ISR'));
    await expect(startMetaSdk()).resolves.toBeUndefined();
    expect(module.start).toHaveBeenCalledTimes(1);
  });

  it('warns on iOS when the native module is missing', async () => {
    await expect(startMetaSdk()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith('[Meta] the native module RehearslyMeta is missing; the SDK is not started');
  });

  it('does nothing and logs nothing off iOS', async () => {
    const module = native(phone('ISR'));
    (Platform as { OS: string }).OS = 'android';
    await startMetaSdk();
    expect(module.facts).not.toHaveBeenCalled();
    expect(module.start).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
