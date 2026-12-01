import { NativeModules, Platform } from 'react-native';
import { logger } from '../utils/logger';

/**
 * Whether Meta's SDK is started in this launch (T-435).
 *
 * The SDK is in the app so that Meta's ads of the app can count an install
 * and a launch; it is given nothing else and nothing about the person. Until
 * it is started it does nothing (plugins/meta-sdk/RehearslyMeta.m), so the
 * decision is made here, before the start, from what the native module says
 * of the build and of the App Store storefront.
 */

/**
 * App Store storefronts where the SDK is never started, ISO 3166-1 alpha-3 as
 * SKStorefront gives them. The one list.
 *
 * - The EU's 27 and the EEA's Iceland, Liechtenstein and Norway, the United
 *   Kingdom and Switzerland: the ePrivacy rule (art. 5(3)) asks consent for an
 *   identifier kept on the device to measure ads, and the app has no consent
 *   screen.
 * - Russia: Meta shows no ads there and is itself banned there.
 */
export const META_SDK_CLOSED_STOREFRONTS: ReadonlySet<string> = new Set([
  // EU
  'AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'IRL',
  'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE',
  // EEA outside the EU
  'ISL', 'LIE', 'NOR',
  // United Kingdom, Switzerland
  'GBR', 'CHE',
  // Russia
  'RUS',
]);

/** What the native module knows; anything it did not say is taken as "no". */
export interface MetaSdkFacts {
  /** A Release build: a Debug one never reaches Meta. */
  release?: unknown;
  /** A real device: a simulator — every e2e run, Release too — never reaches Meta. */
  device?: unknown;
  /** Info.plist has the app's Meta id and client token. */
  configured?: unknown;
  /** The App Store storefront's country, alpha-3, or null when iOS does not know it. */
  storefront?: unknown;
}

export type MetaSdkRefusal = 'debug build' | 'simulator' | 'no client token' | 'storefront unknown' | 'storefront closed';
export type MetaSdkDecision = { start: true } | { start: false; why: MetaSdkRefusal };

/**
 * Start only in a Release build, on a real device, with the app's Meta keys,
 * in a storefront that is known and not closed. An unknown storefront is a
 * refusal for this launch: the next launch asks again.
 */
export function decideMetaSdkStart(facts: MetaSdkFacts): MetaSdkDecision {
  if (facts.release !== true) return { start: false, why: 'debug build' };
  if (facts.device !== true) return { start: false, why: 'simulator' };
  if (facts.configured !== true) return { start: false, why: 'no client token' };
  const storefront = typeof facts.storefront === 'string' ? facts.storefront.trim().toUpperCase() : '';
  if (!/^[A-Z]{3}$/.test(storefront)) return { start: false, why: 'storefront unknown' };
  if (META_SDK_CLOSED_STOREFRONTS.has(storefront)) return { start: false, why: 'storefront closed' };
  return { start: true };
}

interface NativeMeta {
  facts?: () => Promise<MetaSdkFacts | null>;
  start?: () => Promise<void>;
}

/**
 * Decides, and starts the SDK if the decision is to. Every outcome on iOS is
 * a warning in the log, which Release keeps: started; not started, and why
 * (the storefront is not named — only "closed" or "unknown"); the native
 * module missing; a failure. Off iOS nothing is called and nothing logged.
 *
 * Never throws: a launch that did not start it is made up by the next.
 */
export async function startMetaSdk(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  const native = NativeModules.RehearslyMeta as NativeMeta | undefined;
  if (typeof native?.facts !== 'function' || typeof native.start !== 'function') {
    logger.warn('[Meta] the native module RehearslyMeta is missing; the SDK is not started');
    return;
  }
  try {
    const decision = decideMetaSdkStart((await native.facts()) ?? {});
    if (!decision.start) {
      logger.warn(`[Meta] the SDK is not started: ${decision.why}`);
      return;
    }
    await native.start();
    logger.warn('[Meta] the SDK is started');
  } catch (error) {
    logger.warn('[Meta] the SDK is not started:', error);
  }
}
