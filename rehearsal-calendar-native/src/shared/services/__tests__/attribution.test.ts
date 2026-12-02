/**
 * The JS half of the install postback (T-424). Three outcomes, each in the log:
 * iOS took the value — `logger.debug`; iOS refused it, or the native module is
 * not there at all — `logger.warn` (a module that never registered would
 * otherwise leave the ads without installs, unnoticed). Off iOS nothing is
 * called and nothing logged. It never throws out of the app's start.
 */
import { NativeModules, Platform } from 'react-native';
import { registerInstall, registerInstallThenStartMeta } from '../attribution';
import { logger } from '../../utils/logger';

const modules = NativeModules as Record<string, unknown>;

let debug: jest.SpyInstance;
let warn: jest.SpyInstance;

beforeEach(() => {
  debug = jest.spyOn(logger, 'debug').mockImplementation(() => undefined);
  warn = jest.spyOn(logger, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  delete modules.RehearslyAttribution;
  delete modules.RehearslyMeta;
  (Platform as { OS: string }).OS = 'ios';
  jest.restoreAllMocks();
});

it('asks the native module once and logs the value taken as debug', async () => {
  const install = jest.fn().mockResolvedValue('taken');
  modules.RehearslyAttribution = { install };
  await registerInstall();
  expect(install).toHaveBeenCalledTimes(1);
  expect(install).toHaveBeenCalledWith();
  expect(debug).toHaveBeenCalledWith('[Attribution] the install conversion value was taken');
  expect(warn).not.toHaveBeenCalled();
});

it('logs an install registered before as kept, not as taken again (T-435)', async () => {
  modules.RehearslyAttribution = { install: jest.fn().mockResolvedValue('kept') };
  await registerInstall();
  expect(debug).toHaveBeenCalledTimes(1);
  expect(debug).toHaveBeenCalledWith('[Attribution] the install conversion value is kept: registered before');
  expect(warn).not.toHaveBeenCalled();
});

describe('registerInstallThenStartMeta (T-435)', () => {
  const phone = { release: true, device: true, configured: true, storefront: 'ISR' };
  const meta = () => {
    const module = { facts: jest.fn().mockResolvedValue(phone), start: jest.fn().mockResolvedValue(null) };
    modules.RehearslyMeta = module;
    return module;
  };

  it('asks nothing of Meta\'s SDK until iOS has answered our own value', async () => {
    let answer: (outcome: string) => void = () => undefined;
    const install = jest.fn(() => new Promise<string>((resolve) => { answer = resolve; }));
    modules.RehearslyAttribution = { install };
    const module = meta();

    const launch = registerInstallThenStartMeta();
    await new Promise((resolve) => setImmediate(resolve));
    expect(install).toHaveBeenCalledTimes(1);
    expect(module.facts).not.toHaveBeenCalled();
    expect(module.start).not.toHaveBeenCalled();

    answer('taken');
    await launch;
    expect(module.start).toHaveBeenCalledTimes(1);
    expect(install.mock.invocationCallOrder[0]).toBeLessThan(module.facts.mock.invocationCallOrder[0]);
    expect(install).toHaveBeenCalledTimes(1);
  });

  it('starts the SDK all the same when iOS refused our value, or the module is missing', async () => {
    modules.RehearslyAttribution = { install: jest.fn().mockRejectedValue(new Error('SKANErrorDomain 10')) };
    const module = meta();
    await expect(registerInstallThenStartMeta()).resolves.toBeUndefined();
    expect(module.start).toHaveBeenCalledTimes(1);

    delete modules.RehearslyAttribution;
    await expect(registerInstallThenStartMeta()).resolves.toBeUndefined();
    expect(module.start).toHaveBeenCalledTimes(2);
  });

  it('registers the install where the SDK is not started', async () => {
    const install = jest.fn().mockResolvedValue('taken');
    modules.RehearslyAttribution = { install };
    const module = meta();
    module.facts.mockResolvedValue({ ...phone, storefront: 'DEU' });
    await registerInstallThenStartMeta();
    expect(install).toHaveBeenCalledTimes(1);
    expect(module.start).not.toHaveBeenCalled();
  });
});

it('logs a refused value as a warning and resolves', async () => {
  modules.RehearslyAttribution = { install: jest.fn().mockRejectedValue(new Error('SKANErrorDomain 10')) };
  await expect(registerInstall()).resolves.toBeUndefined();
  expect(warn).toHaveBeenCalledWith('[Attribution] the install conversion value was not taken:', expect.any(Error));
  expect(debug).not.toHaveBeenCalled();
});

it('warns on iOS when the native module is missing', async () => {
  await expect(registerInstall()).resolves.toBeUndefined();
  expect(warn).toHaveBeenCalledWith('[Attribution] the native module RehearslyAttribution is missing; no install postback');
  expect(debug).not.toHaveBeenCalled();
});

it('does nothing and logs nothing off iOS', async () => {
  const install = jest.fn();
  modules.RehearslyAttribution = { install };
  (Platform as { OS: string }).OS = 'android';
  await registerInstall();
  delete modules.RehearslyAttribution;
  await registerInstall();
  expect(install).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
  expect(debug).not.toHaveBeenCalled();
});
