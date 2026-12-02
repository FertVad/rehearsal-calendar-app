# T-436 — native editor, Spanish

The editor's work from round 2. The one line the monitor corrected is marked "monitor". Quotes reduce HTML line breaks to a single space. `r2.diff` does not touch the Spanish text.

## Part A — language fixes

| # | where | current (exact) | final (exact) | why |
|---|---|---|---|---|
| A1 | Quién más procesa tus datos, frase de entrada | Meta, al final de la lista, es un caso distinto: | Meta, al final de la lista, es un caso aparte: | «Caso aparte» is the set phrase |
| A2 | Meta y la medición de instalaciones, párrafo 1 | Anunciamos Rehearsly en Facebook e Instagram. | Hacemos publicidad de Rehearsly en Facebook e Instagram. | «Anunciar» also means "to announce" |
| A3 | ídem | el SDK de Meta (Facebook SDK para iOS). Lo usamos para una sola cosa: comunica a Meta que | el SDK de Meta (SDK de Facebook para iOS). Lo usamos para una sola cosa: comunicar a Meta que | Mixes English and Spanish; after a colon Spanish takes an infinitive |
| A4 | Qué recibe Meta, último punto | qué componentes suyos incluye la aplicación, qué ajustes suyos están activados | qué componentes del SDK incluye la aplicación, cuáles de sus ajustes están activados | Two «suyos» in a row read as a calque |
| A5 | Qué no recibe Meta, punto 3 | Tus proyectos, ensayos, disponibilidad o calendario, ni ninguna otra cosa | Tus proyectos, ensayos, disponibilidad ni calendario, ni ninguna otra cosa | o/ni mixed |
| A6 | Qué no recibe Meta, punto del IDFA | sin ese permiso, iOS solo devuelve ceros | sin ese permiso, iOS solo entrega ceros en su lugar | «Devolver» is programmers' jargon |
| A7 | Dónde no se usa el SDK, párrafo | Lo que cuenta es el país o la región de tu cuenta del App Store | Lo que importa es el país o la región de tu cuenta de Apple | Avoids «cuenta… cuenta»; Apple's term is «cuenta de Apple» |
| A8 | ídem | El SDK no se inicia y no envía nada a Meta en estos casos: | El SDK no se inicia ni envía nada a Meta en estos casos: | «ni» |
| A9 | Dónde no se usa el SDK, punto «País desconocido» | el país de la cuenta del App Store, el SDK no se inicia | el país de tu cuenta de Apple, el SDK no se inicia | As A7 |
| A10 | Section heading | `<h3>Cómo detenerlo</h3>` | `<h3>Cómo detener el envío</h3>` | «lo» has no antecedent |
| A11 | El informe de instalación de Apple, última frase | no permite identificarte a ti ni a tu dispositivo. | no permite identificarte ni identificar tu dispositivo. | Doubled clitic |

The developer's new email paragraph is replaced whole by the shared sentences of E4/E5 (see Email).

## Part B — round-1 findings on meaning (the monitor has decided them)

- Lede, «No se usa si…»: the implied subject was the app. → E3
- «Meta no es uno de los proveedores de la lista anterior» contradicted the list. → E1, E4
- «Para oponerte al uso de estos datos…» with aboutads and youronlinechoices promised too much. → E7
- «Facebook o Instagram» was too narrow. → E5
- Data retention and what Meta keeps. → E9, E10
- The email left out Meta's own purposes. → E14
- «Una sola vez» is correct since 1.0.3. → E12
- `densityString`. → E11
- LFPDPPP (Mexico) stays with the owner. No text change.

## Part E — shared meaning changes (round 2)

| E# | where | current (exact) | final (exact) |
|---|---|---|---|
| E1 | Quién más procesa tus datos, elemento Meta | (Meta Platforms, Inc., Estados Unidos) — no es un proveedor como los demás: recibe lo que se describe más abajo, en «Meta y la medición de instalaciones», y lo usa también para sus propios fines | (Meta Platforms, Inc., Estados Unidos) — a diferencia de los demás, no trabaja solo para nosotros: recibe lo que se describe más abajo, en «Meta y la medición de instalaciones», elabora para nosotros los informes sobre nuestros anuncios y, además, usa lo que recibe para sus propios fines |
| E2 | frase bajo la lista | Confirmamos que cada proveedor al que enviamos tus datos, salvo Meta, les da una protección igual o equivalente a la que se describe en esta política, y solo los usa para prestarnos su servicio. Meta trata lo que recibe conforme a sus propias condiciones y a su política de privacidad, como se explica más abajo. | Confirmamos que, con la excepción de Meta, cada uno de estos proveedores que recibe tus datos de nosotros los protege al menos tan bien como promete esta política, y solo los usa para prestarnos su servicio. Meta trata lo que recibe conforme a sus propias condiciones y a su política de privacidad, como se explica más abajo. |
| E3 | entradilla | No vendemos tus datos y la aplicación no muestra anuncios. Desde la versión 1.0.3, la aplicación incluye el SDK de Meta, que comunica a Meta que la aplicación se ha instalado y se ha abierto, para que podamos medir nuestros propios anuncios en Facebook e Instagram. No se usa si el país de tu cuenta del App Store pertenece a la UE o al EEE, o es el Reino Unido, Suiza o Rusia. Lo que envía se explica más abajo, en «Meta y la medición de instalaciones». | No vendemos tus datos y la aplicación no muestra anuncios. Desde la versión 1.0.3, la aplicación incluye el SDK de Meta, que comunica a Meta que la aplicación se ha instalado y se ha abierto, para que podamos medir los resultados de nuestros propios anuncios en Facebook e Instagram. Meta también usa lo que recibe para sus propios fines. El SDK no se usa si el país de tu cuenta de Apple pertenece a la Unión Europea o al Espacio Económico Europeo, o es el Reino Unido, Suiza o Rusia. Lo que envía el SDK y lo que Meta hace con ello se explican más abajo, en «Meta y la medición de instalaciones». |
| E4+E5+E6 | Cómo usa Meta estos datos, párrafo entero | El destinatario es Meta Platforms, Inc. (Estados Unidos). Meta no es uno de los proveedores de la lista anterior, que trabajan solo para nosotros. Elabora los informes sobre nuestros anuncios siguiendo nuestras instrucciones, pero además usa lo que recibe para sus propios fines, conforme a sus `<a href="https://www.facebook.com/legal/terms/businesstools">Condiciones de las herramientas para empresas</a>` y a su `<a href="https://www.facebook.com/privacy/policy/">Política de privacidad</a>`: para medir, segmentar y mostrar anuncios, personalizar lo que muestra a las personas, y proteger y mejorar sus productos. Para ello, Meta puede asociar lo que recibe con una persona que use Facebook o Instagram. Según sus condiciones, puede conservar estos datos hasta dos años. En los informes de Meta solo vemos totales, como el número de instalaciones, no quién instaló la aplicación. | El destinatario es Meta Platforms, Inc. (Estados Unidos), que trata lo que recibe conforme a sus `<a href="https://www.facebook.com/legal/terms/businesstools">Condiciones de las herramientas para empresas</a>` y a su `<a href="https://www.facebook.com/privacy/policy/">Política de privacidad</a>`. A diferencia de nuestros demás proveedores, Meta no trabaja solo para nosotros. Elabora para nosotros los informes sobre nuestros anuncios, pero además usa lo que recibe para sus propios fines: medir, segmentar y mostrar anuncios, personalizar lo que muestra a las personas, y proteger y mejorar sus productos. Sus condiciones le permiten asociar lo que recibe con personas que usan Facebook, Instagram u otros productos de Meta. Según esas mismas condiciones, Meta puede conservar estos datos hasta dos años. La aplicación no pide permiso para rastrearte. Por eso, en iOS 17 o posterior, el SDK comunica a Meta, junto con los eventos de la aplicación que envía, que no se ha permitido el rastreo. Sobre los datos enviados sin ese permiso, la documentación de Meta solo dice que Meta puede restringir el uso que hace de ellos; nosotros no podemos comprobar qué hace con ellos. En los informes de Meta solo vemos totales, como el número de instalaciones, no quién instaló la aplicación. (monitor: «junto con lo que envía» → «junto con los eventos de la aplicación que envía»; the flag is sent with the events, not with the settings requests) |
| E7 | Cómo detener el envío, frase de exclusión | Para oponerte al uso de estos datos en la segmentación de anuncios, las condiciones de Meta remiten a `<a href="https://www.aboutads.info/choices">aboutads.info/choices</a>` y a `<a href="https://www.youronlinechoices.eu/">youronlinechoices.eu</a>`. | Si usas Facebook o Instagram, en las preferencias de anuncios del Centro de cuentas de Meta puedes elegir si Meta usa la información que recibe de otras empresas y de sus aplicaciones para mostrarte anuncios. Esa elección no impide que el SDK envíe lo que se indica en «Qué recibe Meta». |
| E8 | Dónde no se usa el SDK, punto 1 | Los países de la Unión Europea, Islandia, Liechtenstein, Noruega, el Reino Unido y Suiza: allí las normas exigen tu consentimiento para guardar en tu dispositivo un identificador con el que medir anuncios, y Rehearsly no lo solicita | Los países de la Unión Europea, Islandia, Liechtenstein, Noruega, el Reino Unido y Suiza: allí las normas solo permiten guardar en tu dispositivo un identificador con el que medir anuncios si antes se te da a elegir, y Rehearsly no ofrece esa opción |
| E9a | Cuánto tiempo conservamos tus datos, frase 1 | Tus datos existen mientras exista tu cuenta. | Los datos que guardamos sobre ti se conservan mientras exista tu cuenta. |
| E9b | ídem, al final de la sección (párrafo nuevo) | Los registros de alojamiento de Vercel se conservan alrededor de una hora. | Los registros de alojamiento de Vercel se conservan alrededor de una hora.`</p>` `<p>`Lo que Meta ha recibido a través de su SDK no está vinculado a tu cuenta: eliminarla no lo borra y, según sus condiciones, Meta puede conservarlo hasta dos años. Solo si eliminas la aplicación se detiene el envío de datos a Meta. |
| E10 | Tus derechos, elemento nuevo después de las notificaciones | `<li><strong>Desactivar las notificaciones</strong> — Perfil → Notificaciones, o la configuración del teléfono.</li>` | `<li><strong>Desactivar las notificaciones</strong> — Perfil → Notificaciones, o la configuración del teléfono.</li>` `<li><strong>Detener el envío a Meta</strong> — elimina la aplicación de tu dispositivo (véase «Meta y la medición de instalaciones»).</li>` |
| E11 | Qué recibe Meta, datos técnicos | tamaño de la pantalla y número de núcleos del procesador | tamaño y densidad de píxeles de la pantalla y número de núcleos del procesador |
| E12 | El informe de instalación de Apple, frase 1 | Aparte de esto, y en todos los países, la aplicación indica a iOS una sola vez que se ha instalado y abierto (SKAdNetwork, de Apple). | Al margen del SDK de Meta, y en todos los países, incluidos aquellos en los que el SDK no se usa, la aplicación indica a iOS una sola vez que se ha instalado y abierto (SKAdNetwork, de Apple). |
| E13 | Estadísticas internas | No se comparten con terceros, y nada de ellas llega a Meta. | No se comparten con ningún tercero, tampoco con Meta. |

The email repeats these sentences word for word (the `OWN_USE` sentences):
1. `A diferencia de nuestros demás proveedores, Meta no trabaja solo para nosotros.`
2. `Elabora para nosotros los informes sobre nuestros anuncios, pero además usa lo que recibe para sus propios fines: medir, segmentar y mostrar anuncios, personalizar lo que muestra a las personas, y proteger y mejorar sus productos.`
3. `Sus condiciones le permiten asociar lo que recibe con personas que usan Facebook, Instagram u otros productos de Meta.`

## Email — final text (replaces `policyChange.es` whole)

subject: `Cambios en la política de privacidad de Rehearsly`

text:
```
Hemos actualizado la política de privacidad de Rehearsly para la versión 1.0.3 de la aplicación.\n\nA partir de esa versión, la aplicación incluirá el SDK de Meta, un componente de software de esa empresa. El SDK comunicará a Meta que la aplicación se ha instalado, y cuándo se abre y se cierra, para que podamos saber si nuestros anuncios en Facebook e Instagram consiguen instalaciones. Con ello, Meta recibirá un identificador aleatorio creado para esa instalación, datos técnicos del dispositivo y de la aplicación, y tu dirección IP. No recibirá tu nombre, tu dirección de correo, el identificador de tu cuenta, tus proyectos, tus ensayos, tu disponibilidad ni tu calendario.\n\nA diferencia de nuestros demás proveedores, Meta no trabaja solo para nosotros. Elabora para nosotros los informes sobre nuestros anuncios, pero además usa lo que recibe para sus propios fines: medir, segmentar y mostrar anuncios, personalizar lo que muestra a las personas, y proteger y mejorar sus productos. Sus condiciones le permiten asociar lo que recibe con personas que usan Facebook, Instagram u otros productos de Meta.\n\nEl SDK no se usará si el país de tu cuenta de Apple pertenece a la Unión Europea o al Espacio Económico Europeo, o es el Reino Unido, Suiza o Rusia. La aplicación no tendrá ningún ajuste para desactivarlo; si la eliminas de tu dispositivo, dejará de enviarse información a Meta.\n\nLa política completa: ${POLICY}\n\nDudas: ${SUPPORT}
```
There is no greeting or sign-off, as in the other emails.

## Checked and left
- **Apple's terms** (checked 01.12.2026 on es-ES and es-MX): «el App Store» (masculine); «cuenta de Apple» (lowercase, neutral between the two); «país o región»; «identificador de publicidad (IDFA)»; «rastrear». «iOS 17 o posterior» follows Apple's own wording. «Actualización en segundo plano» and «densidad de píxeles» are right.
- **Meta's terms:** «Condiciones de las herramientas para empresas» (es_ES), «Política de privacidad», «segmentación de anuncios» and «dos años» are right.
- **E7:** the control's name is left out on purpose. In es-LA it became «Actividad de otros negocios» in June 2026, and the es-ES name was not checked. «Centro de cuentas» is the name in Meta's Spanish help.
- **Kept by the owner's decision:** Russia, the name in «Quién es responsable», «nunca los vendemos».
- **Register and typos:** «tú» throughout; no typos found.
