# T-436 — native editor, German

The editor's round 2 work. One correction by the monitor is marked "monitor". Line numbers (Z.) refer to `policy-de.html`; r2.diff moves no German line. In "current", a line break plus indent is shown as one space.

The editor's notes:
- E4 and E5 share three sentences with the email, word for word:
  - „Anders als unsere übrigen Dienstleister arbeitet Meta nicht nur für uns.“
  - the sentence starting „Meta nutzt das Erhaltene auch für eigene Zwecke: …“
  - the sentence starting „Nach seinen Bedingungen darf Meta das Erhaltene …“
- „App-Store-Account“ becomes „Apple Account“ in four places: A9, A10, E3 and the email. Change all four or none.

## Part A — language fixes

| # | where | current (exact) | final (exact) | why |
|---|---|---|---|---|
| A1 | Z. 207 | Meta, der letzte Eintrag der Liste, ist ein Sonderfall: | Meta, der letzte Eintrag in der Liste, ist ein Sonderfall: | „in der Liste“ is the idiomatic form |
| A2 | Z. 221–222 | Wir werben für Rehearsly auf Facebook und Instagram. Um zu sehen, ob diese Anzeigen zu Installationen führen, | Wir schalten Anzeigen für Rehearsly auf Facebook und Instagram. Um zu sehen, ob sie zu Installationen führen, | „diese Anzeigen“ has nothing to refer to |
| A3 | Z. 196 | `<li>Die Werbe-ID des Geräts (IDFA) – die App fragt nicht nach der Erlaubnis zum Tracking</li>` | `<li>Werbe-ID des Geräts (IDFA) – die App fragt nicht nach der Erlaubnis zum Tracking</li>` | the other items in the list have no article |
| A4 | Z. 234 | Technische Einträge des SDK selbst: | Technische Meldungen des SDK über sich selbst: | this is what the SDK sends, not a log on the device |
| A5 | Z. 237 | Außerdem lädt das SDK seine Einstellungen für Rehearsly von Meta; | Außerdem ruft das SDK seine Einstellungen für Rehearsly bei Meta ab; | „etwas bei jemandem abrufen“ is the usual phrase |
| A6 | Z. 245 | Deine Projekte, Proben, Verfügbarkeit oder Kalender oder sonst etwas, das du in der App eingibst oder siehst | Deine Projekte, Proben, Verfügbarkeit, Kalender oder sonst etwas, das du in der App eingibst oder siehst | three „oder“ in a row |
| A7 | Z. 246 | ohne diese Erlaubnis gibt iOS nur Nullen zurück | ohne diese Erlaubnis liefert iOS statt der Werbe-ID nur Nullen | „zurückgeben“ is programmers' language (*returns*) |
| A8 | Z. 277, heading | Wie du das beendest | Wie du die Übermittlung beendest | „das“ has nothing to refer to |
| A9 | Z. 251–252 | Maßgeblich ist das Land oder die Region deines App-Store-Accounts, nicht dein Aufenthaltsort. | Maßgeblich ist das Land oder die Region deines Apple Accounts – danach richtet sich auch, welchen App Store du nutzt –, nicht dein Aufenthaltsort. | Apple's term (support.apple.com/de-de/118283); one of the four „Apple Account“ places |
| A10 | Z. 258 | Teilt iOS der App das Land des App-Store-Accounts nicht mit, | Teilt iOS der App das Land deines Apple Accounts nicht mit, | as A9 |
| A11 | Z. 48 (outside the diff) | Kennung und E-Mail deines Google- oder Apple-Kontos | Kennung und E-Mail deines Google-Kontos oder Apple Accounts | Google says „Google-Konto“, Apple says „Apple Account“ |

## Part B — round 1 findings on meaning (all decided by the monitor)

| Finding | Problem | Where it went |
|---|---|---|
| F1 | The text says Meta is not in the list, but it is | E4 |
| F2 | Switzerland asks for notice and a way to refuse, not consent | E8 |
| F3 | The email left out that Meta uses the data for its own purposes | E14 |
| P1 | Scope of „kein Dienstleister wie die anderen“ | E1 |
| P2 | How far the exception reaches | E2 |
| — | „einmal“ is correct: since 1.0.3, once per install | E12 |
| — | Pixel density was missing | E11 |
| — | Meta was missing from „Deine Rechte“ | E10 |
| P15 | aboutads.info opt-out | E7 |
| P24 | „geschlossen“ was missing from the email | E14 |

The controller's name stays, by the owner's decision.

## Part E — shared meaning changes (round 2)

| E# | where | current (exact) | final (exact) |
|---|---|---|---|
| E1 | Z. 214 | `<li><strong>Meta</strong> (Meta Platforms, Inc., USA) – kein Dienstleister wie die anderen: erhält, was unten unter „Meta und die Messung von Installationen“ beschrieben ist, und nutzt es auch für eigene Zwecke</li>` | `<li><strong>Meta</strong> (Meta Platforms, Inc., USA) – anders als die übrigen nicht nur für uns tätig: erhält, was unten unter „Meta und die Messung von Installationen“ beschrieben ist, erstellt für uns die Berichte über unsere Anzeigen und nutzt das Erhaltene auch für eigene Zwecke</li>` |
| E2 | Z. 216 (text after r2.diff) | Wir bestätigen: Jeder dieser Dienste außer Meta, der deine Daten von uns erhält, schützt sie mindestens so gut, wie es diese Erklärung zusagt, und nutzt sie nur, um seine Leistung für uns zu erbringen. Meta verarbeitet das Erhaltene nach seinen eigenen Bedingungen und seiner Datenschutzrichtlinie, wie unten beschrieben. | Für jeden dieser Dienste außer Meta bestätigen wir: Erhält er deine Daten von uns, schützt er sie mindestens so gut, wie es diese Erklärung zusagt, und nutzt sie nur, um seine Leistung für uns zu erbringen. Meta verarbeitet, was es erhält, nach seinen eigenen Bedingungen und seiner Datenschutzrichtlinie, wie unten beschrieben. |
| E3 | Z. 10–15, introduction | Ab Version 1.0.3 enthält die App das SDK von Meta: Es meldet Meta, dass die App installiert und geöffnet wurde, damit wir unsere eigenen Anzeigen auf Facebook und Instagram messen können. Es wird nicht genutzt, wenn das Land deines App-Store-Accounts zur EU oder zum EWR gehört oder das Vereinigte Königreich, die Schweiz oder Russland ist. Was es sendet, steht unten unter „Meta und die Messung von Installationen“. | Ab Version 1.0.3 enthält die App das SDK von Meta: Es meldet Meta, dass die App installiert und geöffnet wurde, damit wir die Wirkung unserer eigenen Anzeigen auf Facebook und Instagram messen können. Meta nutzt diese Angaben auch für eigene Zwecke. Das SDK wird nicht genutzt, wenn das Land oder die Region deines Apple Accounts zur EU oder zum EWR gehört oder das Vereinigte Königreich, die Schweiz oder Russland ist. Einzelheiten stehen unten unter „Meta und die Messung von Installationen“. |
| E4+E5+E6 | Z. 263–274, the whole paragraph under „Wie Meta die Daten nutzt“ | `Empfänger ist Meta Platforms, Inc. (USA). Meta gehört nicht zu den Diensten in der Liste oben, die nur für uns arbeiten. Die Berichte über unsere Anzeigen erstellt Meta in unserem Auftrag; darüber hinaus nutzt Meta das Erhaltene für eigene Zwecke, nach seinen <a href="https://www.facebook.com/legal/terms/businesstools">Nutzungsbedingungen für Business-Tools</a> und seiner <a href="https://www.facebook.com/privacy/policy/">Datenschutzrichtlinie</a>: um Werbung zu messen, auszurichten und auszuspielen, um zu personalisieren, was Menschen angezeigt wird, und um seine Produkte zu schützen und zu verbessern. Dafür kann Meta das Erhaltene einer Person zuordnen, die Facebook oder Instagram nutzt. Nach seinen Bedingungen darf Meta diese Daten bis zu zwei Jahre aufbewahren. In Metas Berichten sehen wir nur Summen, etwa die Zahl der Installationen – nicht, wer die App installiert hat.` | `Empfänger ist Meta Platforms, Inc. (USA). Anders als unsere übrigen Dienstleister arbeitet Meta nicht nur für uns. Die Berichte über unsere Anzeigen erstellt Meta in unserem Auftrag. Für alles, was Meta erhält, gelten seine <a href="https://www.facebook.com/legal/terms/businesstools">Nutzungsbedingungen für Business-Tools</a> und seine <a href="https://www.facebook.com/privacy/policy/">Datenschutzrichtlinie</a>. Meta nutzt das Erhaltene auch für eigene Zwecke: um Werbung zu messen, auszurichten und auszuspielen, um zu personalisieren, was Menschen angezeigt wird, und um seine Produkte zu schützen und zu verbessern. Nach seinen Bedingungen darf Meta das Erhaltene Personen zuordnen, die Facebook, Instagram oder andere Meta-Produkte nutzen. Nach denselben Bedingungen darf Meta diese Daten bis zu zwei Jahre aufbewahren. Die App fragt nicht nach der Erlaubnis zum Tracking. Ab iOS 17 meldet das SDK Meta deshalb mit den App-Ereignissen, die es sendet, dass Tracking nicht erlaubt ist. Für Daten, die ohne diese Erlaubnis gesendet werden, sagt Metas Dokumentation nur, dass Meta ihre Nutzung möglicherweise einschränkt; was Meta tatsächlich damit tut, können wir nicht überprüfen. In Metas Berichten sehen wir nur Gesamtzahlen, etwa die Zahl der Installationen – nicht, wer die App installiert hat.` |
| E7 | Z. 284–287 | `Für den Widerspruch gegen die Nutzung solcher Daten zur Ausrichtung von Werbung verweisen Metas Bedingungen auf <a href="https://www.aboutads.info/choices">aboutads.info/choices</a> und <a href="https://www.youronlinechoices.eu/">youronlinechoices.eu</a>.` | Wenn du Facebook oder Instagram nutzt, kannst du in Metas Kontenübersicht unter „Werbepräferenzen“ festlegen, ob Meta Informationen von Partnern – etwa aus Apps – verwendet, um dir Werbung zu zeigen. Diese Einstellung ändert nichts daran, dass das SDK sendet, was oben unter „Was Meta erhält“ steht. |
| E8 | Z. 256 | `<li>Die Länder der Europäischen Union, Island, Liechtenstein, Norwegen, das Vereinigte Königreich und die Schweiz: Dort darf eine Kennung zur Messung von Werbung nur mit deiner Einwilligung auf deinem Gerät gespeichert werden, und Rehearsly holt keine ein</li>` | `<li>Die Länder der Europäischen Union, Island, Liechtenstein, Norwegen, das Vereinigte Königreich und die Schweiz: Dort darf eine Kennung zur Messung von Werbung nur dann auf deinem Gerät gespeichert werden, wenn du vorher eine Wahl bekommst, und Rehearsly bietet keine an</li>` |
| E9a | Z. 386 | Deine Daten speichern wir, solange dein Konto besteht. | Was wir selbst von dir speichern, behalten wir, solange dein Konto besteht. |
| E9b | Z. 422–424, a new paragraph after the one on Neon and Vercel | `Die Hosting-Protokolle von Vercel werden etwa eine Stunde gespeichert. </p>` | `Die Hosting-Protokolle von Vercel werden etwa eine Stunde gespeichert. </p> <p> Was Meta über sein SDK erhalten hat, ist nicht mit deinem Konto verknüpft: Es bleibt bei Meta, auch wenn du dein Konto löschst, und nach seinen Bedingungen darf Meta es bis zu zwei Jahre aufbewahren. Die Übermittlung endet nur, wenn du die App löschst. </p>` |
| E10 | Z. 433, a new item after it | `<li><strong>Mitteilungen abschalten</strong> – Profil → Mitteilungen oder die Geräteeinstellungen.</li>` | `<li><strong>Mitteilungen abschalten</strong> – Profil → Mitteilungen oder die Geräteeinstellungen.</li> <li><strong>Übermittlung an Meta beenden</strong> – lösche die App von deinem Gerät, siehe „Meta und die Messung von Installationen“.</li>` |
| E11 | Z. 232 | Bildschirmgröße und Anzahl der Prozessorkerne | Bildschirmgröße, Pixeldichte und Anzahl der Prozessorkerne |
| E12 | Z. 292–293 | Unabhängig davon – und in jedem Land – teilt die App iOS einmal mit, dass sie installiert und geöffnet wurde (Apples SKAdNetwork). | Unabhängig vom SDK von Meta teilt die App iOS einmal mit, dass sie installiert und geöffnet wurde (Apples SKAdNetwork) – in jedem Land, auch dort, wo das SDK nicht genutzt wird. |
| E13 | Z. 159–160 | Sie werden nicht an Dritte weitergegeben, und nichts davon geht an Meta. | Sie werden nicht an Dritte weitergegeben, auch nicht an Meta. |

**Monitor, E6:** the editor's „zusammen mit dem, was es sendet“ is replaced by „mit den App-Ereignissen, die es sendet“. The flag travels with the app events, not with the settings requests.

## Email — final text (replaces `policyChange.de` whole)

subject: `Die Datenschutzerklärung von Rehearsly ändert sich`

text:
```
Mit der nächsten Version der App, 1.0.3, ändert sich die Datenschutzerklärung von Rehearsly.\n\nAb dieser Version wird die App ein Software-Paket von Meta enthalten, das sogenannte SDK. Es meldet Meta dann, dass die App installiert wurde und wann sie geöffnet und geschlossen wird, damit wir sehen, ob unsere Anzeigen auf Facebook und Instagram zu Installationen führen. Dabei erhält Meta eine zufällige Kennung, die für deine Installation der App erzeugt wird, technische Angaben zu Gerät und App sowie deine IP-Adresse. Deinen Namen, deine E-Mail-Adresse, dein Konto, deine Projekte, deine Proben, deine Verfügbarkeit und deinen Kalender erhält Meta nicht.\n\nAnders als unsere übrigen Dienstleister arbeitet Meta nicht nur für uns. Meta nutzt das Erhaltene auch für eigene Zwecke: um Werbung zu messen, auszurichten und auszuspielen, um zu personalisieren, was Menschen angezeigt wird, und um seine Produkte zu schützen und zu verbessern. Nach seinen Bedingungen darf Meta das Erhaltene Personen zuordnen, die Facebook, Instagram oder andere Meta-Produkte nutzen.\n\nDas SDK wird nicht genutzt, wenn das Land oder die Region deines Apple Accounts zur EU oder zum EWR gehört oder das Vereinigte Königreich, die Schweiz oder Russland ist. In der App lässt es sich nicht abschalten; wenn du die App von deinem Gerät löschst, endet die Übermittlung.\n\nDie vollständige Datenschutzerklärung: ${POLICY}\n\nFragen: ${SUPPORT}
```
There is no greeting or sign-off, as in the other emails.

## Checked and left
- **„lässt keinen Rückschluss auf dich oder dein Gerät zu“** (E12, last sentence) is the usual data-protection formula for "identifies neither you nor your device". Kept.
- **„in unserem Auftrag“** is the right GDPR term for Meta's role in the reports. Kept.
- **Meta's terms:** „Nutzungsbedingungen für Business-Tools“, „Datenschutzrichtlinie“ and „maximal zwei Jahre“ match Meta's German pages.
- **Apple's terms:** „Werbe-ID des Geräts (IDFA)“, „Erlaubnis zum Tracking“ and „Hintergrundaktualisierung“ fit Apple's wording.
- **„Meta-Produkte“:** medium confidence.
- **„das Erhaltene“** stays in the sentences shared with the email, where a pronoun could be read as referring to the SDK.
- **The developer's r2 sentence** „Jeder dieser Dienste außer Meta, der …“ is replaced by E2: its relative clause first reads as describing Meta.
- **Kept by the owner's decision:** Russia, the controller's name, „verkauft werden sie nie“.
- **Wording:** „du“ throughout; no „kostenlos“ or „gratis“, no Android, no „ich“.
