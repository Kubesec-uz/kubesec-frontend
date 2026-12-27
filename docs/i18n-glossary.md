# i18n glossary

One list of product terms for Uzbek (the source of meaning), Russian and English. The Russian and
English texts are machine drafts until a person has proofread them (`docs/i18n-review-ru.md`,
`docs/i18n-review-en.md`). Use these terms in every catalogue (web, admin, the sign-in theme and
its e-mails, the backend's texts). When a new term is needed, add it here first.

## Terms

| Uzbek (source)                  | Russian                                              | English                       | Notes                                                           |
| ------------------------------- | ---------------------------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| kurs, kurslar                   | курс, курсы                                          | course, courses               |                                                                 |
| modul                           | модуль                                               | module                        |                                                                 |
| dars, darslar                   | урок, уроки                                          | lesson, lessons               |                                                                 |
| lab, lablar; Topshiriqli lablar | лабораторная, лабораторные; лабораторные с заданиями | lab, labs; guided labs        | ru: "лабораторная" as a noun (не "лаба")                        |
| Amaliyot (/play)                | Практика                                             | Practice                      | the section                                                     |
| mashq muhiti, erkin muhit       | песочница                                            | playground                    | /play/free                                                      |
| muhit                           | среда                                                | environment                   | a lab's cluster or VM                                           |
| sessiya                         | сессия                                               | session                       | a running lab                                                   |
| klaster                         | кластер                                              | cluster                       |                                                                 |
| imtihon                         | экзамен                                              | exam                          |                                                                 |
| test (savollar)                 | тест                                                 | quiz                          |                                                                 |
| topshiriq                       | задание                                              | assignment                    | in a class; "task" for a lab step                               |
| ball                            | баллы                                                | points                        |                                                                 |
| KUBE                            | KUBE                                                 | KUBE                          | the points currency; never translated                           |
| sertifikat                      | сертификат                                           | certificate                   |                                                                 |
| sinfxona, sinf                  | класс                                                | class, classroom              | "Sinfxonalarim" → «Мои классы» → "My classes"                   |
| jonli dars, jonli darslar       | живой урок, живые уроки                              | live lesson, live lessons     |                                                                 |
| oʻqituvchi                      | преподаватель                                        | teacher                       |                                                                 |
| talaba                          | студент                                              | student                       |                                                                 |
| moderator                       | модератор                                            | moderator                     |                                                                 |
| administrator                   | администратор                                        | administrator                 |                                                                 |
| hamjamiyat                      | сообщество                                           | community                     |                                                                 |
| reyting                         | рейтинг                                              | leaderboard                   | "Haftalik reyting" → «Рейтинг недели» → "Weekly leaderboard"    |
| seriya (kunlar)                 | серия                                                | streak                        |                                                                 |
| daraja                          | уровень                                              | level                         |                                                                 |
| oʻrganish yoʻli, yoʻl           | учебный путь                                         | learning path                 |                                                                 |
| darsliklar (/docs)              | документация                                         | docs                          |                                                                 |
| maqola, maqolalar               | статья, статьи                                       | article, articles             |                                                                 |
| tarif                           | тариф                                                | plan                          |                                                                 |
| obuna                           | подписка                                             | subscription                  |                                                                 |
| toʻlov                          | платёж; оплата (the act)                             | payment                       |                                                                 |
| narxlar                         | цены                                                 | pricing                       |                                                                 |
| bildirishnoma                   | уведомление                                          | notification                  |                                                                 |
| fikr, fikr bildirish            | отзыв, «Оставить отзыв» on buttons                   | feedback, "Send feedback"     | the feedback button; "Fikrlar" → «Отзывы» → "Feedback" in admin |
| skrinshot                       | скриншот                                             | screenshot                    |                                                                 |
| shablon                         | шаблон                                               | template                      |                                                                 |
| hisob                           | аккаунт                                              | account                       |                                                                 |
| profil                          | профиль                                              | profile                       |                                                                 |
| sozlamalar                      | настройки                                            | settings                      |                                                                 |
| Bosh sahifa                     | Главная                                              | Home                          |                                                                 |
| Kirish                          | Вход; «Войти» on buttons                             | Sign in                       |                                                                 |
| Chiqish                         | Выйти                                                | Sign out                      |                                                                 |
| Roʻyxatdan oʻtish               | Регистрация; «Зарегистрироваться» on buttons         | Sign up                       |                                                                 |
| parol                           | пароль                                               | password                      |                                                                 |
| email                           | email                                                | email                         | one spelling in every language                                  |
| Tarjimalar                      | Переводы                                             | Translations                  | admin                                                           |
| taklif kodi                     | код приглашения                                      | invite code                   |                                                                 |
| yopiq beta                      | закрытая бета, закрытое бета-тестирование            | closed beta                   | step 22                                                         |
| Oʻzbekcha / Русский / English   | Oʻzbekcha / Русский / English                        | Oʻzbekcha / Русский / English | the language switcher shows each name in its own language       |

## Never translated

kubectl, Pod, NetworkPolicy, namespace, Deployment, Service, Ingress, Secret, ConfigMap, YAML,
Kubernetes, OpenTofu, Helm, Git, Bash, CTF, KUBE, KubeSec.uz, commands, file paths, code, and any
text inside `<code>`, backticks or a terminal.

## Style

- **Uzbek:** Latin script only (no Cyrillic). The letters oʻ and gʻ take U+02BB (ʻ); the tutuq
  belgisi takes U+02BC (ʼ), as the existing catalogues do.
- **Russian:** address the reader as «вы» (lower case). Use ё. Quotes «ёлочки». Buttons are
  infinitives («Сохранить», «Начать лабораторную»). Russian strings run about 20–30 % longer than
  Uzbek: prefer the shorter of two good wordings.
- **English:** sentence case ("Start lab", not "Start Lab"), second person, plain words, straight
  apostrophes in contractions are fine; quotes “curly”. American spelling (color, canceled,
  catalog), as in the Kubernetes documentation learners read; dates stay day-first (`en-GB`:
  21/12/2026).
- **Plurals:** ICU messages, never concatenation. Russian needs `one`, `few`, `many` and `other`
  (1 урок, 2 урока, 5 уроков, 21 урок); English `one` and `other`; Uzbek does not inflect a noun
  after a number, so a plain argument is enough there. The argument names stay the same in every
  language.
- **Placeholders and tags:** keep every `{argument}` and rich-text tag (`<b>…</b>`) of the Uzbek
  source, with the same names. The build fails otherwise.
- **Numbers, dates, money:** never written into a message. Pass them as arguments and let the
  formatter (Intl, time zone Asia/Tashkent) write them in the reader's language. The sum is
  "soʻm" in Uzbek, «сум» in Russian, "UZS" in English (Intl's currency display for UZS).
