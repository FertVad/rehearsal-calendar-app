/**
 * The emails Rehearsly sends, in the four languages of the app, plain text.
 * Each language is written on its own terms, as on the landing page, and uses
 * the app's form of address (du, tú). The code sits in the subject so it can be
 * read off a notification.
 */
import { LOCALES } from '../../utils/accountInput.js';

const SUPPORT = 'support@rehearsly.me';
const POLICY = 'https://rehearsly.me/privacy';

// The notice of a material change to the privacy policy (T-436): from 1.0.3
// the app has Meta's SDK. It says what the policy's section on Meta says, in
// short — what changes, from which version, that Meta also uses what it
// receives for its own advertising, where the policy is — and nothing the
// policy does not: the words about Meta's own use are the policy's, and
// policyNotice.test.js holds them to it. Sent once to each account by scripts/policy-notice.mjs.
const policyChange = {
  en: {
    subject: 'Rehearsly’s privacy policy is changing',
    text: `Rehearsly’s privacy policy changes with version 1.0.3 of the app.\n\nFrom that version, the app includes Meta’s SDK. It tells Meta that the app was installed and opened, so that we can see whether our ads on Facebook and Instagram lead to installs. With this, Meta receives a random identifier created for the installation, technical details of the device and the app, and your IP address. It does not receive your name, email address, account, projects, rehearsals or calendar.\n\nMeta is not one of our service providers, which work only for us. It also uses what it receives for its own purposes — to measure, target and deliver ads — and may connect what it receives with a person who uses Facebook or Instagram.\n\nThe SDK is not used if the country of your App Store account is in the EU or the EEA, or is the United Kingdom, Switzerland or Russia. The app has no switch for it; deleting the app from your device stops it.\n\nThe full policy: ${POLICY}\n\nQuestions: ${SUPPORT}`,
  },
  ru: {
    subject: 'Политика конфиденциальности Rehearsly меняется',
    text: `С версии 1.0.3 приложения меняется политика конфиденциальности Rehearsly.\n\nНачиная с этой версии в приложении есть SDK компании Meta. Он сообщает Meta, что приложение установлено и открыто, — так мы понимаем, приводит ли наша реклама в Facebook и Instagram к установкам. При этом Meta получает случайный идентификатор, созданный для этой установки, технические сведения об устройстве и приложении и ваш IP-адрес. Имя, адрес почты, аккаунт, проекты, репетиции и календарь Meta не получает.\n\nMeta — не наш подрядчик, который работает только на нас. Она использует полученное и в собственных целях — чтобы оценивать, подбирать и показывать рекламу — и может связать полученное с человеком, который пользуется Facebook или Instagram.\n\nSDK не используется, если страна вашей учётной записи App Store входит в ЕС или ЕЭЗ либо это Великобритания, Швейцария или Россия. Переключателя для него в приложении нет; передача прекращается, если удалить приложение с устройства.\n\nПолный текст политики: ${POLICY}\n\nВопросы: ${SUPPORT}`,
  },
  es: {
    subject: 'Cambia la política de privacidad de Rehearsly',
    text: `La política de privacidad de Rehearsly cambia con la versión 1.0.3 de la aplicación.\n\nDesde esa versión, la aplicación incluye el SDK de Meta. Comunica a Meta que la aplicación se ha instalado y se ha abierto, para que podamos saber si nuestros anuncios en Facebook e Instagram consiguen instalaciones. Con ello, Meta recibe un identificador aleatorio creado para esa instalación, datos técnicos del dispositivo y de la aplicación, y tu dirección IP. No recibe tu nombre, tu dirección de correo, tu cuenta, tus proyectos, tus ensayos ni tu calendario.\n\nMeta no es uno de nuestros proveedores, que trabajan solo para nosotros. Además usa lo que recibe para sus propios fines —medir, segmentar y mostrar anuncios— y puede asociar lo que recibe con una persona que use Facebook o Instagram.\n\nEl SDK no se usa si el país de tu cuenta del App Store pertenece a la UE o al EEE, o es el Reino Unido, Suiza o Rusia. La aplicación no tiene ningún interruptor para esto; si eliminas la aplicación de tu dispositivo, el envío se detiene.\n\nLa política completa: ${POLICY}\n\nDudas: ${SUPPORT}`,
  },
  de: {
    subject: 'Die Datenschutzerklärung von Rehearsly ändert sich',
    text: `Mit Version 1.0.3 der App ändert sich die Datenschutzerklärung von Rehearsly.\n\nAb dieser Version enthält die App das SDK von Meta. Es meldet Meta, dass die App installiert und geöffnet wurde, damit wir sehen, ob unsere Anzeigen auf Facebook und Instagram zu Installationen führen. Dabei erhält Meta eine zufällige Kennung, die für diese Installation erzeugt wird, technische Angaben zu Gerät und App sowie deine IP-Adresse. Deinen Namen, deine E-Mail-Adresse, dein Konto, deine Projekte, deine Proben und deinen Kalender erhält Meta nicht.\n\nMeta gehört nicht zu unseren Dienstleistern, die nur für uns arbeiten. Meta nutzt das Erhaltene auch für eigene Zwecke – um Werbung zu messen, auszurichten und auszuspielen – und kann das Erhaltene einer Person zuordnen, die Facebook oder Instagram nutzt.\n\nDas SDK wird nicht genutzt, wenn das Land deines App-Store-Accounts zur EU oder zum EWR gehört oder das Vereinigte Königreich, die Schweiz oder Russland ist. Die App hat dafür keinen Schalter; wenn du die App von deinem Gerät löschst, endet die Übermittlung.\n\nDie vollständige Erklärung: ${POLICY}\n\nFragen: ${SUPPORT}`,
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
