import { NativeModules, Platform } from 'react-native';
import { logger } from '../utils/logger';
import { startMetaSdk } from './metaSdk';

/**
 * Tells iOS the app was installed and opened, for ads of the app (T-424).
 *
 * An install that came from an ad (Meta's, on Facebook or Instagram) is
 * confirmed to the ad network by Apple itself, with SKAdNetwork's install
 * postback — once the advertised app has set a conversion value. The native
 * half is plugins/install-attribution: it sets the value "installed" (fine 0,
 * coarse low, the window left open) once per install — asked on every launch,
 * it makes the call until iOS has taken it once, and never after Meta's SDK
 * has registered the install itself (T-435). Nothing is sent by this call and
 * nothing about the phone is read.
 *
 * Every outcome on iOS is logged twice. By the native module, in the device
 * log — taken, kept, or iOS's error: that is what a phone shows (T-440). And
 * here: taken now, or kept from before — debug; refused, or the native module
 * missing from the build — warn. These are for Metro and a simulator's log
 * stream: on a phone a Release build's warning was in neither the collected
 * device log nor the launch console, so a module that never registered shows
 * there as no `[Attribution]` line at all. Off iOS there is nothing to call
 * and nothing is logged.
 *
 * Never throws: a failure is only logged, and the next launch tries again.
 */
export async function registerInstall(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  const native = NativeModules.RehearslyAttribution as { install?: () => Promise<unknown> } | undefined;
  if (typeof native?.install !== 'function') {
    logger.warn('[Attribution] the native module RehearslyAttribution is missing; no install postback');
    return;
  }
  try {
    const outcome = await native.install();
    logger.debug(outcome === 'kept'
      ? '[Attribution] the install conversion value is kept: registered before'
      : '[Attribution] the install conversion value was taken');
  } catch (error) {
    logger.warn('[Attribution] the install conversion value was not taken:', error);
  }
}

/**
 * What a launch does for the ads of the app, in the one order allowed: our
 * own "installed" first, and only when iOS has answered it, Meta's SDK
 * (./metaSdk decides whether). The SDK sets conversion values of its own, and
 * a 0 of ours that came after one of them could lower it — so ours is never
 * asked once the SDK is running.
 */
export async function registerInstallThenStartMeta(): Promise<void> {
  await registerInstall();
  await startMetaSdk();
}
