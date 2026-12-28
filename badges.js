// =========================================
// STUDYPRO – SCHRITT 28
// ABZEICHEN UND ERFOLGE
// VERSION 28.0.0
// =========================================

const StudyBadges = (() => {


  // =========================================
  // 1. ABZEICHEN DEFINIEREN
  // =========================================

  const definitions = [
// =========================================
// LERNSERIEN – IM RHYTHMUS
// =========================================

[

  'series3',

  '🌿',

  'Im Rhythmus',

  3,

  '3 Lerntage in Folge'

],


// =========================================
// LERNSERIEN – LERNWOCHE
// =========================================

[

  'series7',

  '🌻',

  'Lernwoche',

  7,

  '7 Lerntage in Folge'

],
    [

      'start',

      '🌱',

      'Durchstarter',

      1,

      'Erste mit XP belohnte Aktivität'

    ],


    [

      'pro',

      '📚',

      'Lernprofi',

      100,

      'Belohnte Lernaktivitäten'

    ],


    [

      'cards',

      '🗂️',

      'Karteikartenmeister',

      100,

      'Belohnte Karten, je einmal pro Tag'

    ],


    [

      'quiz',

      '🏆',

      'Quiz-Champion',

      10,

      'Belohnte Quizze oder Prüfungen mit mindestens 90 % richtigen Antworten'

    ],


    [

      'week',

      '🎯',

      'Wochenziel erreicht',

      15,

      'Belohnte Aktivitäten von Montag bis Sonntag'

    ],


    [

      'plan',

      '📝',

      'Prüfungsvorbereiter',

      1,

      'Lernplan mit Abschlussbonus'

    ],


    [

      'tasks',

      '📋',

      'Organisationstalent',

      50,

      'Verschiedene mit XP abgeschlossene Aufgaben'

    ],


    [

      'errors',

      '💡',

      'Fehlerbezwinger',

      20,

      'Verschiedene Fehlerfragen zweimal in Folge richtig gelöst'

    ],


    [

      'goal',

      '⭐',

      'Ziel erreicht',

      1,

      'Fachziel durch Lernen erreichen'

    ],


    [

      'focus',

      '⏱️',

      'Fokusmeister',

      10,

      'Abgeschlossene Fokuseinheiten · verfügbar ab dem Fokusmodus'

    ]

  ];


  // =========================================
  // 2. PERSÖNLICHES WOCHENZIEL
  // =========================================

  function goal(g) {

    const n = g.badgeWeekTarget;


    // Standardwert von 15 Aktivitäten

    return Number.isInteger(n) &&

      n >= 1 &&

      n <= 100

        ? n

        : 15;

  }


  // =========================================
  // 3. ABZEICHENFORTSCHRITT BERECHNEN
  // =========================================

  function progress(g) {

    const b = g.badges || {};


    // Montag der aktuellen Woche bestimmen

    const monday = taskDay(

      today(),

      -((new Date().getDay() + 6) % 7)

    );


    let total = 0;

    let week = 0;


    // =====================================
    // GESPEICHERTE LERNAKTIVITÄTEN
    // =====================================

    for (

      const [date, day]

      of Object.entries(g.days)

    ) {

      // Kompatibilität mit älteren
      // StudyPro-Speicherständen

      const n =

        day.rewardCount ??

        day.actions.length;


      total += n;


      // Aktivitäten der aktuellen Woche

      if (

        date >= monday &&

        date <= today()

      ) {

        week += n;

      }

    }


    // =====================================
    // FORTSCHRITTSWERTE ZURÜCKGEBEN
    // =====================================

 // =========================================
// LÄNGSTE ERREICHTE LERNSERIE
// =========================================

const best = StudyStreaks.calc(

  g.days

).longest;


return {

  series3: best,

  series7: best,

      start: total,

      pro: total,

      week,

      cards: b.cards || 0,

      quiz: b.quiz || 0,

      tasks: b.tasks || 0,

      errors: b.fixed?.length || 0,

      goal: b.goal || 0,

      plan: g.paidPlans?.length || 0,

      focus: b.focusIds?.length || 0

    };

  }


  // =========================================
  // 4. NEUE ABZEICHEN FREISCHALTEN
  // =========================================

  function check(p) {

    const g = p.progress;


    // Gamification-Pause berücksichtigen

    if (g.pauseXP) {

      return '';

    }


    // Speicher vorbereiten

    const b = g.badges ??= {};

    const won = b.won ??= {};


    // Aktuellen Fortschritt berechnen

    const counts = progress(g);


    // Neu erreichte Abzeichen sammeln

    const fresh = [];


    // =====================================
    // ALLE FREISCHALTBEDINGUNGEN PRÜFEN
    // =====================================

    for (

      const [key, , name, limit]

      of definitions

    ) {

      // Individuelles Wochenziel berücksichtigen

      const target = key === 'week'

        ? goal(g)

        : limit;


      // Bereits erreichte Abzeichen
      // nicht mehrfach freischalten.

      if (

        !won[key] &&

        counts[key] >= target

      ) {

        won[key] = {

          date: today(),

          target

        };


        fresh.push(name);

      }

    }


    // Erfolgsmeldung erzeugen

    return fresh.length

      ? ' · Abzeichen: ' +

        fresh.join(', ')

      : '';

  }


  // =========================================
  // 5. ABZEICHEN BEI LERNAKTIVITÄTEN
  // AKTUALISIEREN
  // =========================================

  function update(p, key, round) {

    const g = p.progress;


    if (g.pauseXP) {

      return '';

    }


    // Bisheriges Profil vor der Speicherung

    const prev = profile();


    // Abzeichenspeicher vorbereiten

    const b = g.badges ??= {};


    // =====================================
    // TATSÄCHLICHE XP-BELOHNUNG ERKENNEN
    // =====================================

    const paid =

      StudyXP.count(

        g.days[today()]

      ) >

      StudyXP.count(

        prev.progress.days[today()]

      );


    if (paid) {


      // ===================================
      // 6. KARTEIKARTENMEISTER
      // ===================================

      if (key.startsWith('card:')) {

        b.cards = (b.cards || 0) + 1;

      }


      // ===================================
      // 7. ORGANISATIONSTALENT
      // ===================================

      if (key.startsWith('task:')) {

        b.tasks = (b.tasks || 0) + 1;

      }


      // ===================================
      // 8. QUIZ-CHAMPION
      // ===================================

      if (key.startsWith('quiz:')) {

        const r = p.data.results.find(

          x => x.id === key.slice(5)

        );


        // Mindestens 90 Prozent richtig

        if (

          r &&

          r.score * 10 >= r.total * 9

        ) {

          b.quiz = (b.quiz || 0) + 1;

        }

      }


      // ===================================
      // 9. PERSÖNLICHES FACHZIEL
      // ===================================

      for (

        const [k, s]

        of Object.entries(g.subjects)

      ) {

        // Fachpunkte vor der Aktivität

        const old =

          prev.progress.subjects[k]?.xp || 0;


        // Ziel durch neue Fachpunkte erreicht

        if (

          old < s.goal &&

          s.xp >= s.goal

        ) {

          b.goal = 1;

        }

      }

    }


    // =========================================
    // 10. FEHLERBEZWINGER
    // =========================================

    // Die zweite richtige Antwort kann am
    // selben Tag ohne zusätzliche XP erfolgen.

    if (

      round &&

      key.startsWith('quiz:') &&

      !b.won?.errors

    ) {

      // Fehlerliste vor der Quizrunde

      const before = errorMap(prev);


      // Fehlerliste nach der Quizrunde

      const after = errorMap(p);


      // Bereits beherrschte Fehlerfragen

      const fixed = b.fixed ??= [];


      for (const q of round.questions) {

        const id = errorKey(q);


        if (

          q.ok &&

          before.get(id) === 1 &&

          !after.has(id) &&

          !fixed.includes(id)

        ) {

          fixed.push(id);


          // Nach Erreichen des Ziels keine
          // weiteren Fragenkennungen sammeln.

          if (fixed.length >= 20) {

            break;

          }

        }

      }

    }


    // Alle Abzeichen erneut überprüfen

    return check(p);

  }


  // =========================================
  // 11. PERSÖNLICHE ABZEICHENÜBERSICHT
  // =========================================

// =========================================
// 11. PERSÖNLICHE ABZEICHENÜBERSICHT
// =========================================

function view() {

  // Aktives Profil laden

  const p = profile();

  const g = p.progress;


  // Bei pausierter Gamification ausblenden

  if (g.pauseXP) {

    return '';

  }


  // =====================================
  // BISHERIGE ERFOLGE LADEN
  // =====================================

  const won = g.badges?.won || {};

  const counts = progress(g);


  // =====================================
  // FREIGESCHALTETE ABZEICHEN
  // =====================================

  const earned = definitions.filter(

    ([k]) => won[k]

  );


  // =====================================
  // NOCH OFFENE ABZEICHEN
  // =====================================

  const pending = definitions.filter(

    ([k]) =>

      !won[k] &&

      k !== 'focus'

  );


  // =====================================
  // INDIVIDUELLE ZIELWERTE
  // =====================================

  const target = key =>

    key === 'week'

      ? goal(g)

      : definitions.find(

          d => d[0] === key

        )[3];


  // =====================================
  // PROZENTUALEN FORTSCHRITT BERECHNEN
  // =====================================

  const ratio = key =>

    (counts[key] || 0) / target(key);


  // Fast erreichte Abzeichen zuerst

  pending.sort(

    ([a], [b]) =>

      ratio(b) - ratio(a)

  );


  // =====================================
  // EINZELNE ABZEICHEN DARSTELLEN
  // =====================================

  function card([key, icon, name, , info]) {

    const award = won[key];

    const max = target(key);


    // Fortschrittswerte begrenzen

    const value = Math.min(

      counts[key] || 0,

      max

    );


    return `

      <article class="item stack">

        <h3>

          <span aria-hidden="true">

            ${icon}

          </span>

          ${name}

        </h3>


        <small>

          ${info}

        </small>


        ${award

          ? `

            <strong>

              ✓ Freigeschaltet am

              ${escape(

                dateLabel(

                  String(award.date)

                )

              )}

            </strong>

          `

          : `

            <progress

              aria-label="${name}"

              max="${escape(max)}"

              value="${escape(value)}"

              style="width:100%"

            ></progress>


            <strong>

              ${escape(value)}

              /

              ${escape(max)}

              ${value >= max

                ? ' · Bereit zur Prüfung'

                : ''

              }

            </strong>

          `

        }

      </article>

    `;

  }


  // =====================================
  // GESAMTE PROFILANSICHT
  // =====================================

  return `

    <details

      id="badge-panel"

      class="panel"

      style="grid-column:1/-1"

    >


      <summary>

        Abzeichen und Erfolge

        ·

        ${earned.length}/${earned.length + pending.length}

        ·

        ${escape(p.name)}

      </summary>


      <div class="stack">


        <p>

          Diese Woche

          ·

          ${counts.week}

          von

          ${goal(g)}

          Aktivitäten mit XP

        </p>


        <!-- ========================= -->
        <!-- NOCH OFFENE ABZEICHEN     -->
        <!-- ========================= -->

        <details class="item">

          <summary>

            Noch offen (${pending.length})

          </summary>


          <div class="columns">

            ${pending.map(card).join('') ||

              '<p>Alle verfügbaren Ziele erreicht!</p>'

            }

          </div>

        </details>


        <!-- ========================= -->
        <!-- FREIGESCHALTETE ABZEICHEN -->
        <!-- ========================= -->

        <details class="item">

          <summary>

            Freigeschaltet (${earned.length})

          </summary>


          <div class="columns">

            ${earned.map(card).join('') ||

              '<p>Hier erscheinen deine ersten Erfolge.</p>'

            }

          </div>

        </details>


        <!-- ========================= -->
        <!-- ZUKÜNFTIGE ABZEICHEN      -->
        <!-- ========================= -->

        ${won.focus

          ? ''

          : `

            <small>

              Fokusmeister wird mit dem
              Fokusmodus verfügbar.

            </small>

          `

        }


        <!-- ========================= -->
        <!-- WOCHENZIEL                -->
        <!-- ========================= -->

        <details

          class="item"

          id="badge-options"

        >

          <summary>

            Wochenziel und Erfolge prüfen

          </summary>


          <form

            id="badge-week"

            class="stack"

          >

            ${input(

              'Wochenziel in Aktivitäten',

              'target',

              goal(g),

              'type="number" min="1" max="100" step="1" required'

            )}


            ${submit(

              'Wochenziel speichern'

            )}

          </form>


          <p>

            Das Freischaltdatum ist
            der Tag der Prüfung.

          </p>


          ${button(

            'Vorhandene Erfolge prüfen',

            'id="badge-check"'

          )}


        </details>


      </div>


    </details>

  `;

}


  // =========================================
  // 12. WOCHENZIEL UND ALTE ERFOLGE SPEICHERN
  // =========================================

  function apply(target) {

    if (profile().progress.pauseXP) {

      return;

    }


    let message = '';


    if (save((_, p) => {


      // Neues Wochenziel übernehmen

      if (target) {

        p.progress.badgeWeekTarget = target;

      }


      // Bereits erreichte Bedingungen prüfen

      message = check(p);


    }, '')) {


      // Persönliches Dashboard aktualisieren

      render();


      // Abzeichenübersicht geöffnet lassen

      if ($('badge-panel')) {

        $('badge-panel').open = true;
// Einstellungen nach dem Speichern
// weiterhin geöffnet lassen.

if ($('badge-options')) {

  $('badge-options').open = true;

}
      }


      // Erfolgsmeldung anzeigen

      announce(

        (

          target

            ? 'Wochenziel gespeichert.'

            : 'Erfolge geprüft.'

        ) +

        message,

        'success'

      );

    }

  }


  // =========================================
  // 13. WOCHENZIELFORMULAR
  // =========================================

  document.addEventListener('submit', e => {

    if (e.target.id !== 'badge-week') {

      return;

    }


    e.preventDefault();


    const n = Number(

      e.target.elements.target.value

    );


    if (

      Number.isInteger(n) &&

      n >= 1 &&

      n <= 100

    ) {

      apply(n);

    }

  });


  // =========================================
  // 14. VORHANDENE ERFOLGE PRÜFEN
  // =========================================

  document.addEventListener('click', e => {

    if (e.target.closest('#badge-check')) {

      apply();

    }

  });


  // =========================================
  // 15. VORBEREITUNG DES FOKUSMODUS
  // =========================================

  // Diese Funktion wird später vom Fokusmodus
  // innerhalb derselben Speicherung aufgerufen.

  function focus(p, sessionId) {

    if (

      p.progress.pauseXP ||

      !sessionId

    ) {

      return '';

    }


    const b = p.progress.badges ??= {};


    const ids = b.focusIds ??= [];


    // Doppelte Fokuseinheiten verhindern

    if (

      ids.length >= 10 ||

      ids.includes(sessionId)

    ) {

      return '';

    }


    ids.push(sessionId);


    return check(p);

  }


  // =========================================
  // 16. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {
    check,
    update,

    view,

    focus

  };

})();
