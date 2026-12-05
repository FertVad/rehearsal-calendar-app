/**
 * The emails Rehearsly sends, in the four languages of the app, plain text.
 * Each language is written on its own terms, as on the landing page, and uses
 * the app's form of address (du, tú). The code sits in the subject so it can be
 * read off a notification.
 */
import { LOCALES } from '../../utils/accountInput.js';

const SUPPORT = 'support@rehearsly.me';
// The policy on the site. It opens in the language ?lang= names (legal.js);
// with none, in the reader's last choice there, else the browser's language,
// else English.
const POLICY = 'https://rehearsly.me/privacy';

// The notice of a material change to the privacy policy (T-436), sent once to
// each account by scripts/policy-notice.mjs. It is short by the owner's word
// of 05.12.2026 (T-443): a greeting from the team, one sentence that the policy
// was updated, and the link to it in the reader's language — what changed is
// the policy's to say, not the email's. Three paragraphs, the link alone in the
// last; no support line. "Updated", not "added to": the change also took
// sentences out of the policy. The texts are the native editors', final,
// character for character (audit/evidence/T-443/texts.md): any edit goes
// through their reading first, and policyNotice.test.js holds a second copy.
const policyChange = {
  en: {
    subject: 'Rehearsly’s privacy policy has been updated',
    text: `Hi, it’s the Rehearsly team.\n\nWe’ve updated our privacy policy, which you can read here:\n\n${POLICY}`,
  },
  ru: {
    subject: 'Политика конфиденциальности Rehearsly обновлена',
    text: `Привет! Это команда Rehearsly.\n\nМы обновили политику конфиденциальности — прочитать её можно по ссылке:\n\n${POLICY}?lang=ru`,
  },
  es: {
    subject: 'Actualización de la política de privacidad de Rehearsly',
    text: `¡Hola! Somos el equipo de Rehearsly.\n\nHemos actualizado nuestra política de privacidad, que puedes leer aquí:\n\n${POLICY}?lang=es`,
  },
  de: {
    subject: 'Rehearsly: Datenschutzerklärung aktualisiert',
    text: `Hallo! Hier ist das Rehearsly-Team.\n\nWir haben unsere Datenschutzerklärung aktualisiert – du findest sie hier:\n\n${POLICY}?lang=de`,
  },
};

const text = {
  en: {
    subject: (code) => `${code} is your Rehearsly code`,
    verify: (code) => `Enter ${code} in Rehearsly to confirm this email address. The code expires in 15 minutes.\n\nIf you did not create a Rehearsly account, you can safely ignore this email. Nothing happens without the code.`,
    reset: (code) => `Enter ${code} in Rehearsly to set a new password. The code expires in 15 minutes.\n\nIf you did not ask to reset your password, you can safely ignore this email. Your password will stay the same.`,
    change: (code) => `Enter ${code} in Rehearsly to start signing in with this email address. The code expires in 15 minutes.\n\nIf you did not ask for this, you can safely ignore this email.`,
    confirm: (code) => `Enter ${code} in Rehearsly to confirm that you are changing the email address you sign in with. The code expires in 15 minutes.\n\nIf you are not changing it, you can safely ignore this email. Your email address will stay the same.`,
    changedSubject: 'Your Rehearsly email address was changed',
    changed: (address) => `Your Rehearsly account’s email address is now ${address}. Use it to sign in from now on.\n\nIf you did not make this change, contact us at ${SUPPORT}.`,
  },
  ru: {
    subject: (code) => `${code} — ваш код Rehearsly`,
    verify: (code) => `Введите код ${code} в приложении Rehearsly, чтобы подтвердить этот адрес. Код действует 15 минут.\n\nЕсли вы не регистрировались в Rehearsly, просто проигнорируйте письмо: без кода ничего не произойдёт.`,
    reset: (code) => `Введите код ${code} в приложении Rehearsly, чтобы задать новый пароль. Код действует 15 минут.\n\nЕсли вы не просили сбросить пароль, проигнорируйте письмо: пароль останется прежним.`,
    change: (code) => `Введите код ${code} в приложении Rehearsly, чтобы входить с этим адресом. Код действует 15 минут.\n\nЕсли вы этого не просили, проигнорируйте письмо.`,
    confirm: (code) => `Введите код ${code} в приложении Rehearsly, чтобы подтвердить смену адреса для входа. Код действует 15 минут.\n\nЕсли вы ничего не меняете, проигнорируйте письмо: адрес останется прежним.`,
    changedSubject: 'Адрес для входа в Rehearsly изменён',
    changed: (address) => `Теперь вы входите в Rehearsly с адресом ${address}.\n\nЕсли это были не вы, напишите на ${SUPPORT}.`,
  },
  es: {
    subject: (code) => `${code} es tu código de Rehearsly`,
    verify: (code) => `Escribe ${code} en Rehearsly para confirmar esta dirección de correo. El código es válido durante 15 minutos.\n\nSi no te has registrado en Rehearsly, ignora este correo: sin el código no pasa nada.`,
    reset: (code) => `Escribe ${code} en Rehearsly para crear una contraseña nueva. El código es válido durante 15 minutos.\n\nSi no pediste cambiar la contraseña, ignora este correo: tu contraseña sigue igual.`,
    change: (code) => `Escribe ${code} en Rehearsly para iniciar sesión con esta dirección a partir de ahora. El código es válido durante 15 minutos.\n\nSi no lo pediste tú, ignora este correo.`,
    confirm: (code) => `Escribe ${code} en Rehearsly para confirmar que cambias la dirección con la que inicias sesión. El código es válido durante 15 minutos.\n\nSi no estás cambiando nada, ignora este correo: tu dirección sigue igual.`,
    changedSubject: 'Ha cambiado el correo de tu cuenta de Rehearsly',
    changed: (address) => `La dirección de correo de tu cuenta de Rehearsly ahora es ${address}. A partir de ahora inicias sesión con ella.\n\nSi no fuiste tú, escríbenos a ${SUPPORT}.`,
  },
  de: {
    subject: (code) => `${code} ist dein Rehearsly-Code`,
    verify: (code) => `Gib ${code} in Rehearsly ein, um diese E-Mail-Adresse zu bestätigen. Der Code gilt 15 Minuten.\n\nWenn du dich nicht bei Rehearsly registriert hast, ignoriere diese E-Mail. Ohne den Code passiert nichts.`,
    reset: (code) => `Gib ${code} in Rehearsly ein, um ein neues Passwort festzulegen. Der Code gilt 15 Minuten.\n\nWenn du kein neues Passwort angefordert hast, ignoriere diese E-Mail. Dein Passwort bleibt, wie es ist.`,
    change: (code) => `Gib ${code} in Rehearsly ein, um dich ab jetzt mit dieser Adresse anzumelden. Der Code gilt 15 Minuten.\n\nWenn du das nicht angefordert hast, ignoriere diese E-Mail.`,
    confirm: (code) => `Gib ${code} in Rehearsly ein, um zu bestätigen, dass du deine Anmeldeadresse änderst. Der Code gilt 15 Minuten.\n\nWenn du nichts änderst, ignoriere diese E-Mail. Deine Adresse bleibt, wie sie ist.`,
    changedSubject: 'Die E-Mail-Adresse deines Rehearsly-Kontos wurde geändert',
    changed: (address) => `Die E-Mail-Adresse deines Rehearsly-Kontos lautet jetzt ${address}. Du meldest dich ab jetzt damit an.\n\nWenn du das nicht warst, schreib an ${SUPPORT}.`,
  },
};

/** The language a message goes out in: the person's, or English when it is none of the four. */
export const language = (locale) => (LOCALES.includes(locale) ? locale : 'en');

/** The notice of the material change to the privacy policy, in the person's language. */
export function policyChangeMessage({ to, locale }) {
  return { to, ...policyChange[language(locale)] };
}

/** The message carrying a code: purpose is 'verify', 'reset', 'change' or 'confirm'. */
export function codeMessage({ to, code, purpose, locale }) {
  const t = text[language(locale)];
  return { to, subject: t.subject(code), text: t[purpose](code) };
}

/** The notice sent to the old address after a confirmed change. */
export function addressChangedMessage({ to, newAddress, locale }) {
  const t = text[language(locale)];
  return { to, subject: t.changedSubject, text: t.changed(newAddress) };
}
