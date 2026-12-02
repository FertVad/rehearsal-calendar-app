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
// policyNotice.test.js holds them to it. It goes out after the policy is on
// the site and before 1.0.3 is released, so it speaks of 1.0.3 in the future.
// The texts are the native editors' (audit/evidence/T-436/natives-<lang>.md):
// change one only with the policy's sentence it repeats.
// Sent once to each account by scripts/policy-notice.mjs.
const policyChange = {
  en: {
    subject: 'Rehearsly’s privacy policy is changing',
    text: `We have updated Rehearsly’s privacy policy for version 1.0.3 of the app.\n\nStarting with that version, the app will include Meta’s SDK (software development kit). It will tell Meta when the app is installed, opened and closed, so that we can see whether our ads on Facebook and Instagram lead to installs. Along with that, Meta will receive a random identifier created for your installation of the app, technical details of your device and the app, and your IP address. Meta will not receive your name, email address, Rehearsly account details, projects, rehearsals, availability or calendar.\n\nUnlike the other companies we rely on, Meta does not work only for us. It prepares reports on our ads for us, and it also uses what it receives for its own purposes: to measure, target and deliver ads, to personalize what it shows people, and to secure and improve its products. Meta’s terms allow it to link what it receives to people who use Facebook, Instagram or other Meta products.\n\nThe SDK will not be used if the country or region of your App Store account is in the EU or the EEA, or is the United Kingdom, Switzerland or Russia. There will be no setting in the app to turn it off; deleting the app from your device will stop it.\n\nRead the full policy: ${POLICY}\n\nQuestions: ${SUPPORT}`,
  },
  ru: {
    subject: 'Изменения в политике конфиденциальности Rehearsly',
    text: `С версии 1.0.3 приложения меняется политика конфиденциальности Rehearsly.\n\nВ этой версии появится SDK компании Meta — программный модуль, который будет сообщать Meta, что приложение установлено, а также когда его открывают и закрывают. Так мы сможем понять, приводит ли наша реклама в Facebook и Instagram к установкам. При этом Meta будет получать случайный идентификатор, созданный для этой установки приложения, технические сведения об устройстве и приложении и ваш IP-адрес. Ваше имя, адрес почты, данные аккаунта, проекты, репетиции, занятость и календарь Meta получать не будет.\n\nMeta работает не только на нас: она использует полученное и в собственных целях — чтобы оценивать, подбирать и показывать рекламу. Её условия позволяют связывать полученное с людьми, которые пользуются Facebook, Instagram или другими продуктами Meta.\n\nSDK не будет использоваться, если в вашей учётной записи App Store указана страна Европейского союза или Европейской экономической зоны, Великобритания, Швейцария или Россия. Отключить его в приложении будет нельзя: передачу прекращает только удаление приложения с устройства.\n\nПолный текст политики: ${POLICY}\n\nВопросы: ${SUPPORT}`,
  },
  es: {
    subject: 'Cambios en la política de privacidad de Rehearsly',
    text: `Hemos actualizado la política de privacidad de Rehearsly para la versión 1.0.3 de la aplicación.\n\nA partir de esa versión, la aplicación incluirá el SDK de Meta, un componente de software de esa empresa. El SDK comunicará a Meta que la aplicación se ha instalado, y cuándo se abre y se cierra, para que podamos saber si nuestros anuncios en Facebook e Instagram consiguen instalaciones. Con ello, Meta recibirá un identificador aleatorio creado para esa instalación, datos técnicos del dispositivo y de la aplicación, y tu dirección IP. No recibirá tu nombre, tu dirección de correo, el identificador de tu cuenta, tus proyectos, tus ensayos, tu disponibilidad ni tu calendario.\n\nA diferencia de nuestros demás proveedores, Meta no trabaja solo para nosotros. Elabora para nosotros los informes sobre nuestros anuncios, pero además usa lo que recibe para sus propios fines: medir, segmentar y mostrar anuncios, personalizar lo que muestra a las personas, y proteger y mejorar sus productos. Sus condiciones le permiten asociar lo que recibe con personas que usan Facebook, Instagram u otros productos de Meta.\n\nEl SDK no se usará si el país de tu cuenta de Apple pertenece a la Unión Europea o al Espacio Económico Europeo, o es el Reino Unido, Suiza o Rusia. La aplicación no tendrá ningún ajuste para desactivarlo; si la eliminas de tu dispositivo, dejará de enviarse información a Meta.\n\nLa política completa: ${POLICY}\n\nDudas: ${SUPPORT}`,
  },
  de: {
    subject: 'Die Datenschutzerklärung von Rehearsly ändert sich',
    text: `Mit der nächsten Version der App, 1.0.3, ändert sich die Datenschutzerklärung von Rehearsly.\n\nAb dieser Version wird die App ein Software-Paket von Meta enthalten, das sogenannte SDK. Es meldet Meta dann, dass die App installiert wurde und wann sie geöffnet und geschlossen wird, damit wir sehen, ob unsere Anzeigen auf Facebook und Instagram zu Installationen führen. Dabei erhält Meta eine zufällige Kennung, die für deine Installation der App erzeugt wird, technische Angaben zu Gerät und App sowie deine IP-Adresse. Deinen Namen, deine E-Mail-Adresse, dein Konto, deine Projekte, deine Proben, deine Verfügbarkeit und deinen Kalender erhält Meta nicht.\n\nAnders als unsere übrigen Dienstleister arbeitet Meta nicht nur für uns. Meta nutzt das Erhaltene auch für eigene Zwecke: um Werbung zu messen, auszurichten und auszuspielen, um zu personalisieren, was Menschen angezeigt wird, und um seine Produkte zu schützen und zu verbessern. Nach seinen Bedingungen darf Meta das Erhaltene Personen zuordnen, die Facebook, Instagram oder andere Meta-Produkte nutzen.\n\nDas SDK wird nicht genutzt, wenn das Land oder die Region deines Apple Accounts zur EU oder zum EWR gehört oder das Vereinigte Königreich, die Schweiz oder Russland ist. In der App lässt es sich nicht abschalten; wenn du die App von deinem Gerät löschst, endet die Übermittlung.\n\nDie vollständige Datenschutzerklärung: ${POLICY}\n\nFragen: ${SUPPORT}`,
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
