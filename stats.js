// =========================================
// STUDYPRO – SCHRITT 26
// PROFESSIONELLE LERNSTATISTIKEN
// VERSION 26.0.0
// =========================================

const StudyStats = (() => {


  // =========================================
  // 1. LERNZEIT ERFASSEN
  // =========================================

  const clocks = new Map();

  let last = performance.now();

  let section = '';


  // Sichtbare Zeit des aktuellen
  // Lernbereichs erfassen.

  function switchPage() {

    const now = performance.now();


    if (section) {

      clocks.set(

        section,

        (clocks.get(section) || 0) +

        now -

        last

      );

    }


    last = now;

    section = document.hidden

      ? ''

      : page;

  }


  // Aktuellen Zeitstand abrufen

  function time(key) {

    switchPage();

    return clocks.get(key) || 0;

  }


  // Bei ausgeblendetem Browser-Tab
  // die Zeitmessung unterbrechen.

  document.addEventListener(

    'visibilitychange',

    switchPage

  );


  // =========================================
  // 2. KARTEIKARTENZEIT SPEICHERN
  // =========================================

  function card(p, c, start) {

    if (!Number.isFinite(start)) {

      return;

    }


    const day =

      p.progress.days[today()] ??= {

        actions: []

      };


    const key = 'card:' + c.id;


    // Zeit jeder Karte getrennt speichern.

    const totals = day.cardTime ??= {};


    totals[key] =

      (Number(totals[key]) || 0) +

      Math.max(

        0,

        Math.round(

          (time('cards') - start) / 1000

        )

      );

  }


  // =========================================
  // 3. QUIZSTATISTIK ERWEITERN
  // =========================================

  function quizInfo(result, z) {

    // Einheitliches Fach oder gemischtes Quiz

    const one = list =>

      new Set(list).size === 1

        ? list[0]

        : 'Gemischt';


    // Fach bestimmen

    result.statSubject = one(

      z.questions.map(q => q.subject)

    );


    // Thema bestimmen

    result.statTopic = one(

      z.questions.map(q =>

        q.qTopic ||

        q.qTitle ||

        ''

      )

    );


    // Normale Quizzeit erfassen.
    // Prüfungen besitzen bereits eine Zeitmessung.

    if (!result.exam) {

      result.seconds = Math.max(

        0,

        Math.round(

          (time('quiz') - z.statStart) / 1000

        )

      );

    }

  }


  // =========================================
  // 4. LERNAKTIVITÄTEN ZUSAMMENFÜHREN
  // =========================================

  function collect() {

    const out = [];

    const d = data();


    // Karteikarten schnell über IDs finden

    const cards = new Map(

      d.cards.map(x => [x.id, x])

    );


    // Aufgaben schnell über IDs finden

    const tasks = new Map(

      d.tasks.map(x => [x.id, x])

    );


    // =====================================
    // GESPEICHERTE TAGESAKTIVITÄTEN
    // =====================================

    for (

      const [date, day]

      of Object.entries(

        profile().progress.days

      )

    ) {

      if (!/^\d{4}-\d\d-\d\d$/.test(date)) {

        continue;

      }


      for (const key of day.actions) {

        const card = key.startsWith('card:');


        // Quiz-Ergebnisse werden separat
        // ausgewertet, um Doppelzählungen
        // zu vermeiden.

        if (

          !card &&

          !key.startsWith('task:')

        ) {

          continue;

        }


        const x = (

          card ? cards : tasks

        ).get(key.slice(5));


        out.push({

          date,

          key,

          method: card

            ? 'Karten'

            : 'Aufgaben',

          subject: x?.subject || 'Unbekannt',

          topic:

            x?.topic ||

            x?.deck ||

            '',

          seconds: card

            ? day.cardTime?.[key]

            : undefined

        });

      }

    }


    // =====================================
    // QUIZZE UND PRÜFUNGEN
    // =====================================

    for (const r of d.results) {

      out.push({

        date: r.date,

        method: r.exam

          ? 'Prüfung'

          : 'Quiz',

        subject:

          r.statSubject ||

          'Unbekannt',

        topic:

          r.statTopic ||

          '',

        score: r.score,

        total: r.total,

        seconds: r.seconds

      });

    }


    return out;

  }


  // =========================================
  // 5. HILFSFUNKTIONEN
  // =========================================

  // Zahlen zuverlässig addieren

  const total = (a, key) =>

    a.reduce(

      (s, x) => s + (

        Number.isFinite(x[key])

          ? x[key]

          : 0

      ),

      0

    );


  // Zeit lesbar darstellen

  function duration(a) {

    if (!a.some(x =>

      Number.isFinite(x.seconds)

    )) {

      return '–';

    }


    const s = total(a, 'seconds');


    return Math.floor(s / 3600) +

      ' h ' +

      Math.floor(s / 60) % 60 +

      ' min ' +

      s % 60 +

      ' s';

  }


  // Doppelte Filterwerte entfernen

  const labels = (a, k) => [

    ...new Set(

      a.map(x => x[k]).filter(Boolean)

    )

  ].sort();


  // Montag der jeweiligen Woche bestimmen

  const monday = d =>

    taskDay(

      d,

      -((

        new Date(d + 'T12:00').getDay() + 6

      ) % 7)

    );


  // Prozentwerte berechnen

  const pct = (n, d) =>

    d

      ? number(100 * n / d) + ' %'

      : '–';


  // =========================================
  // 6. PERSÖNLICHE STATISTIKÜBERSICHT
  // =========================================

  function overview() {

    const p = profile();

    const a = collect();

    const now = today();


    // =====================================
    // LERNPLÄNE ERMITTELN
    // =====================================

    const plans = (p.events || []).filter(e =>

      Array.isArray(e.study?.ids) &&

      e.study.ids.some(Boolean)

    );


    // Vollständig abgeschlossene Lernpläne

    const done = plans.filter(e =>

      e.study.ids

        .filter(Boolean)

        .every(k =>

          getEntry('tasks', k)?.done

        )

    );


    // =====================================
    // PERSÖNLICHE FACHZIELE
    // =====================================

    const goals = Object.values(

      p.progress.subjects

    ).filter(g => g.goal > 0);


    // =====================================
    // AKTUELLE LERNSERIE
    // =====================================

    let streak = 0;

    let day = now;


    const active = d =>

      p.progress.days[d]?.actions.length;


    // Wenn heute noch keine Aktivität
    // vorhanden ist, gestern beginnen.

    if (!active(day)) {

      day = taskDay(day, -1);

    }


    while (active(day)) {

      streak++;

      day = taskDay(day, -1);

    }


    // =====================================
    // FORTSCHRITTSBALKEN
    // =====================================

    const progress = (label, n, m) =>

      m

        ? `

          <p>

            ${label}

            ·

            ${n}/${m}

            <progress

              aria-label="${label}"

              max="${m}"

              value="${n}"

              style="width:100%"

            ></progress>

          </p>

        `

        : '';


    // Sichtbarkeit der Noten berücksichtigen

    const grades = isVisible('grades')

      ? data().grades

      : [];


    // =====================================
    // ÜBERSICHT DARSTELLEN
    // =====================================

    return `

      <h3>Profil insgesamt</h3>


      <p>

        Erfasste Zeit

        ·

        ${duration(a)}

        <br>


        Heute

        ·

        ${duration(

          a.filter(x =>

            x.date === now

          )

        )}

        <br>


        Seit Montag

        ·

        ${duration(

          a.filter(x =>

            x.date >= monday(now) &&

            x.date <= now

          )

        )}

        <br>


        Dieser Monat

        ·

        ${duration(

          a.filter(x =>

            x.date.slice(0, 7) ===

            now.slice(0, 7) &&

            x.date <= now

          )

        )}

      </p>


      <p>

             ${p.progress.pauseXP

          ? 'XP pausiert'

          : 'Level ' +

            StudyXP.level(p.progress.xp) +

            ' · ' +

            p.progress.xp +

            ' XP'

        }

        ·

        Serie ${streak}

        ${streak === 1 ? 'Tag' : 'Tage'}

      </p>


      ${progress(

        'Fachziele',

        goals.filter(g =>

          g.xp >= g.goal

        ).length,

        goals.length

      )}


      ${progress(

        'Lernpläne',

        done.length,

        plans.length

      )}


      ${progress(

        'Aufgaben',

        dones(),

        data().tasks.length

      )}


      <p>

        Ein Plan zählt, wenn alle angelegten
        Einheiten erledigt sind.

        Die Serie zählt aufeinanderfolgende
       Aktivitätstage bis heute oder gestern.
      </p>


      <h3>Aktivitäten filtern</h3>


      <form id="stats-filter">


        ${taskSelect(

          'Zeitraum',

          'range',

          [

            '7 Tage',

            '30 Tage',

            '90 Tage',

            'Gesamt'

          ],

          '30 Tage'

        )}


        ${taskSelect(

          'Fach',

          'subject',

          [

            '',

            ...labels(

              [...a, ...grades],

              'subject'

            )

          ]

        )}


        ${taskSelect(

          'Lernmethode',

          'method',

          [

            '',

            ...labels(a, 'method')

          ]

        )}


        ${taskSelect(

          'Thema / Stapel',

          'topic',

          [

            '',

            ...labels(

              [

                ...a,

                ...grades.map(g => ({

                  topic: g.work

                }))

              ],

              'topic'

            )

          ]

        )}


      </form>


      <div

        id="stats-report"

        class="stack"

      ></div>

    `;

  }


  // =========================================
  // 7. ERLEDIGTE AUFGABEN ZÄHLEN
  // =========================================

  function dones() {

    return data().tasks.filter(

      t => t.done

    ).length;

  }


  // =========================================
  // 8. BALKENDIAGRAMME ERSTELLEN
  // =========================================

  function chart(title, a, key) {

    const counts = new Map();


    // Aktivitäten gruppieren

    for (const x of a) {

      const k = key(x);

      counts.set(

        k,

        (counts.get(k) || 0) + 1

      );

    }


    const max = Math.max(

      ...counts.values()

    );


    return `

      <details>

        <summary>

          ${title}

        </summary>


        ${[...counts.keys()]

          .sort()

          .map(k => `

            <p>

              ${escape(k)}

              ·

              ${counts.get(k)}

              <br>


              <progress

                aria-label="${escape(k)}"

                max="${max}"

                value="${counts.get(k)}"

                style="width:100%"

              ></progress>

            </p>

          `).join('')

        }

      </details>

    `;

  }


  // =========================================
  // 9. GEFILTERTE LERNSTATISTIK
  // =========================================

  function report() {

    const f = Object.fromEntries(

      new FormData(

        $('stats-filter')

      )

    );


    const now = today();

    const n = parseInt(f.range, 10);


    // Gewünschten Zeitraum bestimmen

    const start = n

      ? taskDay(now, 1 - n)

      : '';


    // =====================================
    // AKTIVITÄTEN FILTERN
    // =====================================

    const a = collect().filter(x =>

      x.date >= start &&

      x.date <= now &&

      [

        'subject',

        'method',

        'topic'

      ].every(k =>

        !f[k] ||

        f[k] === x[k]

      )

    );


    // Quizze und Prüfungen

    const q = a.filter(x => x.total);


    // =====================================
    // NOTENENTWICKLUNG
    // =====================================

    const scores = data().grades

      .filter(x =>

        x.date &&

        x.date >= start &&

        x.date <= now &&

        (

          !f.subject ||

          x.subject === f.subject

        ) &&

        (

          !f.topic ||

          x.work === f.topic

        )

      )

      .sort((a, b) =>

        a.date.localeCompare(b.date)

      );


    // =====================================
    // TAGESAKTIVITÄTEN ZÄHLEN
    // =====================================

    const counts = new Map();


    for (const x of a) {

      counts.set(

        x.date,

        (counts.get(x.date) || 0) + 1

      );

    }


    // =====================================
    // 10. AKTIVITÄTSKALENDER
    // =====================================

    const cells = Array.from(

      { length: 42 },

      (_, i) => {

        const d = taskDay(

          monday(now),

          i - 35

        );


        const c = counts.get(d) || 0;


        // Zukünftige oder ausgefilterte Tage

        if (d > now || d < start) {

          return '<span></span>';

        }


        return `

          <span

            title="${dateLabel(d)} · ${c}"

            aria-label="${dateLabel(d)} · ${c} Aktivitäten"

            style="background:${

              c

                ? 'var(--pale)'

                : 'transparent'

            }"

          >

            ${d.slice(-2)}

            <br>

            ${c || '·'}

          </span>

        `;

      }

    ).join('');


    // =====================================
    // 11. STATISTIKERGEBNISSE DARSTELLEN
    // =====================================

    $('stats-report').innerHTML = `


      ${a.length

        ? `

          <p>

            ${a.length} Aktivitäten

            an

            ${counts.size} Tagen

            ·

            ${duration(a)}

            <br>


            ${a.filter(x =>

              x.method === 'Karten'

            ).length}

            Karten-Tage

            ·


            ${a.filter(x =>

              x.method === 'Aufgaben'

            ).length}

            Aufgabenabschlüsse

            <br>


            ${q.length}

            Quizze und Prüfungen

            ·


            ${pct(

              total(q, 'score'),

              total(q, 'total')

            )}

            richtig

          </p>


          <h3>

            Aktivitätskalender · letzte sechs Wochen

          </h3>


          <small>

            Tag oben, Aktivitäten darunter.

            Zeitraumfilter gilt auch hier.

          </small>


          <div class="cal-grid">

            ${'Mo Di Mi Do Fr Sa So'

              .split(' ')

              .map(x =>

                '<b>' + x + '</b>'

              )

              .join('')

            }


            ${cells}

          </div>


          ${chart(

            'Aktivitäten pro Tag',

            a,

            x => x.date

          )}


          ${chart(

            'Wochen ab Montag',

            a,

            x => monday(x.date)

          )}


          ${chart(

            'Monatsverlauf',

            a,

            x => x.date.slice(0, 7)

          )}


          ${chart(

            'Fachvergleich',

            a,

            x => x.subject

          )}


          <details>

            <summary>

              Zeit pro Fach

            </summary>


            ${labels(a, 'subject').map(s => `

              <p>

                ${escape(s)}

                ·

                ${duration(

                  a.filter(x =>

                    x.subject === s

                  )

                )}

              </p>

            `).join('')}

          </details>


          ${q.length

            ? `

              <details>

                <summary>

                  Quiz-Ergebnisse

                </summary>


                ${q.map(x => `

                  <p>

                    ${escape(dateLabel(x.date))}

                    ·

                    ${x.method}

                    ·

                    ${x.score}/${x.total} richtig

                    ·

                    ${x.total - x.score}

                    falsch oder offen

                  </p>

                `).join('')}

              </details>

            `

            : ''

          }

        `

        : empty(

            'Keine Lernaktivität für diese Auswahl.'

          )

      }


      ${isVisible('grades') &&

        !f.method &&

        scores.length

          ? `

            <details>

              <summary>

                Notenverlauf

              </summary>


              ${scores.map(x => `

                <p>

                  ${dateLabel(x.date)}

                  ·

                  ${escape(x.subject)}

                  ·

                  ${number(x.value)}

                  (${escape(x.gScale)})

                </p>

              `).join('')}

            </details>

          `

          : ''

      }


      <small>

        Eine Karte und eine Aufgabe zählen
        je ID einmal täglich.

        Jedes abgegebene Quiz zählt einmal.

        Quote = richtige Antworten geteilt
        durch alle Fragen.

        Zeit = sichtbare Quiz- und Kartenrunden
        plus Prüfungsdauer.

        Aufgaben haben keine Zeitmessung.

        – bedeutet keine Zeitdaten.

      </small>

    `;

  }


  // =========================================
  // 12. STATISTIKBEREICH ÖFFNEN
  // =========================================

  document.addEventListener(

    'toggle',

    e => {

      if (

        e.target.id === 'study-stats' &&

        e.target.open

      ) {

        $('stats-body').innerHTML = overview();

        report();

      }

    },

    true

  );


  // =========================================
  // 13. FILTER AUTOMATISCH AKTUALISIEREN
  // =========================================

  document.addEventListener('change', e => {

    if (

      e.target.form?.id === 'stats-filter'

    ) {

      report();

    }

  });


  // =========================================
  // 14. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    switchPage,

    time,

    card,

    quizInfo

  };

})();
