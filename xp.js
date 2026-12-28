// =========================================
// STUDYPRO – SCHRITT 27
// ERFAHRUNGSPUNKTE UND LEVELSYSTEM
// VERSION 27.0.0
// =========================================

const StudyXP = (() => {


  // =========================================
  // 1. DYNAMISCHE LEVELGRENZEN
  // =========================================

  const threshold = level =>

    25 * (level - 1) * (level + 2);


  // Aktuelles Level anhand der XP berechnen

  const level = xp =>

    Math.floor(

      (

        Math.sqrt(

          9 + 4 * xp / 25

        ) - 1

      ) / 2

    );


  // =========================================
  // 2. BELOHNTE AKTIVITÄTEN ERMITTELN
  // =========================================

  const count = day =>

    day?.rewardCount ??

    day?.actions.length ??

    0;


  // =========================================
  // 3. TAGES-XP BERECHNEN
  // =========================================

  function daily(day) {

    if (!day) {

      return 0;

    }


    // Neue gespeicherte Tages-XP verwenden.
    // Ältere Speicherstände mit der bisherigen
    // Berechnungsweise unterstützen.

    return day.earnedXP ??

      (

        10 * day.actions.length +

        (

          day.actions.length >= dailyGoal

            ? 30

            : 0

        )

      );

  }


  // =========================================
  // 4. ZENTRALE XP-VERGABE
  // =========================================

  function award(p, key, round) {

    const g = p.progress;

    const date = today();


    // Tagesfortschritt vorbereiten

    const day = g.days[date] ??= {

      actions: []

    };


    // =====================================
    // DOPPELTE AKTIVITÄTEN VERHINDERN
    // =====================================

    if (day.actions.includes(key)) {

      return '';

    }


    // Bereits vorhandene Tageswerte erhalten

    day.earnedXP ??= daily(day);

    day.rewardCount ??= day.actions.length;


    // Aktivität für Lernstatistiken speichern
// =========================================
// TAGESZIEL FÜR DIESEN TAG FESTLEGEN
// =========================================

if (!day.actions.length) {

  day.goalTarget = StudyGoals.daily(g);

}
    day.actions.push(key);


    const id = key.slice(5);


    // Prüfen, ob diese Aktivität bereits
    // an einem früheren Tag vorhanden war.

    const old = Object.entries(g.days)

      .some(([d, x]) =>

        d !== date &&

        x.actions.includes(key)

      );


    // Bei pausierter Gamification weiterhin
    // die Lernaktivität erfassen.

    if (

      g.pauseXP ||

      (

        old &&

        !key.startsWith('card:')

      )

    ) {

      return '';

    }


    // =====================================
    // GRUNDWERTE
    // =====================================

    let base = 0;

    let bonus = 0;

    let subject;


    const reasons = [];


    // =========================================
    // 5. KARTEIKARTEN-XP
    // =========================================

    if (key.startsWith('card:')) {

      const c = p.data.cards.find(

        x => x.id === id

      );


      // Tatsächliche Bewertung erforderlich

      if (!c?.review?.count) {

        return '';

      }


      subject = c.subject;


      // Einmal täglich pro Karte

      base = 5;

    }


    // =========================================
    // 6. AUFGABEN-XP
    // =========================================

    else if (key.startsWith('task:')) {

      const t = p.data.tasks.find(

        x => x.id === id

      );


      // Nur neu abgeschlossene Aufgaben
      // dürfen belohnt werden.

      if (

        !t?.done ||

        getEntry('tasks', id)?.done

      ) {

        return '';

      }


      subject = t.subject;

      base = 10;


      // =====================================
      // 7. LERNPLANBONUS
      // =====================================

      const paid = g.paidPlans ??= [];


      for (const e of p.events || []) {

        const ids = e.study?.ids;


        if (

          !Array.isArray(ids) ||

          !ids.includes(id) ||

          paid.includes(e.id)

        ) {

          continue;

        }


        // Sind sämtliche geplanten
        // Lerneinheiten erledigt?

        if (

          ids.filter(Boolean).every(k =>

            p.data.tasks.some(x =>

              x.id === k &&

              x.done

            )

          )

        ) {

          // Bereits belohnten Plan merken

          paid.push(e.id);


          bonus += 40;


          reasons.push(

            'Lernplan +40'

          );

        }

      }

    }


    // =========================================
    // 8. QUIZ- UND PRÜFUNGS-XP
    // =========================================

    else if (key.startsWith('quiz:')) {

      const r = p.data.results.find(

        x => x.id === id

      );


      // Mindestens 50 Prozent der Fragen
      // müssen richtig beantwortet sein.

      if (

        !r ||

        r.score * 2 < r.total ||

        !round

      ) {

        return '';

      }


      // Richtige Fragen ermitteln

      const correct = round.questions.filter(

        q => q.ok

      );


      // Bereits heute belohnte Fragen

      const paid = day.correctKeys ??= [];


      // Nur neue richtige Antworten
      // für die Belohnung berücksichtigen

      const fresh = correct.filter(q =>

        !paid.includes(

          errorKey(q)

        )

      );


      // Identische Wiederholung verhindern

      if (!fresh.length) {

        return '';

      }


      // Erfolgreiche Fragen merken

      paid.push(

        ...new Set(

          fresh.map(errorKey)

        )

      );


      // Prüfung oder normales Quiz

      base = r.exam

        ? 20

        : 10;


      // Eindeutiges Fach erkennen

      if (

        new Set(

          round.questions.map(q =>

            q.subject

          )

        ).size === 1

      ) {

        subject = correct[0].subject;

      }


      // =====================================
      // 9. FEHLERTRAINING-BONUS
      // =====================================

      const errors = errorMap(

        profile()

      );


      if (

        round.title === 'Fehlertraining' &&

        fresh.some(q =>

          errors.has(

            errorKey(q)

          )

        )

      ) {

        bonus += 5;


        reasons.push(

          'Fehlertraining +5'

        );

      }

    }


    // Keine belohnbare Lernaktivität

    if (!base) {

      return '';

    }


    // =========================================
    // 10. FACHPUNKTE UND FACHZIELE
    // =========================================

    if (subject) {

      const s = g.subjects[

        subjectKey(subject)

      ] ??= {

        name: subject,

        xp: 0

      };


      // Bisherigen Fachfortschritt merken

      const before = s.xp;


      // Grundpunkte dem Fach zuordnen

      s.xp += base;


      // Fachziel erstmals überschritten

      if (

        before < s.goal &&

        s.xp >= s.goal

      ) {

        bonus += 20;


        reasons.push(

          'Fachziel +20'

        );

      }

    }


    // =========================================
    // 11. TAGESZIEL
    // =========================================

if (++day.rewardCount === StudyGoals.limit(day)) {

      bonus += 30;


      reasons.push(

        'Tagesziel +30'

      );

    }


    // =========================================
    // 12. GESAMTPUNKTE AKTUALISIEREN
    // =========================================

    const before = level(g.xp);


    const gain = base + bonus;


    g.xp += gain;

    day.earnedXP += gain;


    // =========================================
    // 13. LEVELAUFSTIEGE SPEICHERN
    // =========================================

    for (

      let n = before + 1;

      n <= level(g.xp);

      n++

    ) {

      (g.levelHistory ??= []).push({

        level: n,

        date

      });


      reasons.push(

        'Level ' + n

      );

    }


    // =========================================
    // 14. ERFOLGSMELDUNG ERSTELLEN
    // =========================================

    return ' +' +

      gain +

      ' XP' +

      (

        reasons.length

          ? ' (' +

            reasons.join(' · ') +

            ')'

          : ''

      );

  }


  // =========================================
  // 15. LEVELANZEIGE IM DASHBOARD
  // =========================================

  function panelHTML() {

    const g = profile().progress;


    // Gamification aktivieren oder pausieren

    const toggle = button(

      g.pauseXP

        ? 'XP aktivieren'

        : 'XP pausieren',

      'id="xp-toggle"'

    );


    if (g.pauseXP) {

      return `

        <p>

          XP pausiert.

          Lernstatistiken laufen weiter.

        </p>

        ${toggle}

      `;

    }


    // Aktuelles und nächstes Level

    const n = level(g.xp);

    const start = threshold(n);

    const next = threshold(n + 1);


    // Bisherige Levelhistorie

    const log = Array.isArray(g.levelHistory)

      ? g.levelHistory

      : [];


    return `

      <strong>

        Level ${n}

        ·

        ${g.xp} XP

      </strong>


      <progress

        aria-label="Level ${n}"

        max="${next - start}"

        value="${g.xp - start}"

      ></progress>


      <small>

        Noch ${next - g.xp} XP

        bis Level ${n + 1}

      </small>


      <details>

        <summary>

          Levelverlauf und Regeln

        </summary>


        ${log.length

          ? log.slice().reverse().map(x => `

              <p>

                Level ${escape(x.level)}

                ·

                ${escape(

                  dateLabel(

                    String(x.date)

                  )

                )}

              </p>

            `).join('')

          : 'Neue Aufstiege erscheinen hier.'

        }


        <p>

          Karte 5 XP pro Tag,

          Aufgabe einmalig 10 XP.

          Ab 50 % richtigen Antworten gibt es
          für ein Quiz 10 XP oder für eine
          Prüfung 20 XP.

          Mindestens eine richtige Frage muss
          heute neu gewertet werden.

        </p>


        <p>

          Zusätzlich gibt es 5 XP für
          erfolgreiches Fehlertraining,

          20 für ein Fachziel,

          30 für das Tagesziel

          und 40 pro abgeschlossenem Lernplan.

        </p>


        ${toggle}

      </details>

    `;

  }


  // =========================================
  // 16. GAMIFICATION EIN- UND AUSSCHALTEN
  // =========================================

  document.addEventListener('click', e => {

    if (!e.target.closest('#xp-toggle')) {

      return;

    }


    if (save((_, p) => {

      p.progress.pauseXP =

        !p.progress.pauseXP;


    }, 'XP-Einstellung gespeichert.')) {

      render();

    }

  });


  // =========================================
  // 17. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    award,

    level,

    daily,

    count,

    panelHTML

  };

})();
