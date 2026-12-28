// =========================================
// STUDYPRO – SCHRITT 25
// PROFESSIONELLE NOTENVERWALTUNG
// VERSION 25.0.0
// =========================================

const GradeBook = (() => {


  // =========================================
  // 1. NOTENSYSTEME
  // =========================================

  const scales = [

    '1–6',

    '1–5',

    '0–15 Punkte',

    '0–100 %',

    '1–6 (6 beste)'

  ];


  // =========================================
  // 2. LEISTUNGSARTEN
  // =========================================

  const types = [

    'Schriftlich',

    'Mündlich',

    'Test',

    'Referat',

    'Projekt',

    'Sonstige Leistung'

  ];


  // =========================================
  // 3. SCHULHALBJAHRE
  // =========================================

  const terms = [

    '1. Halbjahr',

    '2. Halbjahr',

    'Ohne Zuordnung'

  ];


  // =========================================
  // 4. GRENZEN DER NOTENSYSTEME
  // =========================================

  const limits = [

    [1, 6],

    [1, 5],

    [0, 15],

    [0, 100],

    [1, 6]

  ];


  // =========================================
  // 5. ZAHLEN VERARBEITEN
  // =========================================

  const num = v =>

    typeof v === 'number'

      ? v

      : /^\d+(?:[.,]\d+)?$/.test(text(v))

        ? Number(

            text(v).replace(',', '.')

          )

        : NaN;


  // =========================================
  // 6. GEWICHTUNGEN ADDIEREN
  // =========================================

  const sum = rows =>

    rows.reduce(

      (a, r) => a + r.gWeight,

      0

    );


  // =========================================
  // 7. GEWICHTETEN DURCHSCHNITT BERECHNEN
  // =========================================

  const mean = rows =>

    rows.reduce(

      (a, r) =>

        a + r.value * r.gWeight,

      0

    ) / sum(rows);


  // Doppelte Werte entfernen

  const unique = list => [

    ...new Set(list)

  ];


  // =========================================
  // 8. NOTEN VALIDIEREN
  // =========================================

  function clean(v, key, subject, date) {

    // Bestehende alte Noten übernehmen

    const gScale =

      v.gScale ?? scales[0];


    const gType =

      v.gType ?? types[5];


    const gTerm =

      v.gTerm ?? terms[2];


    const gYear = text(

      v.gYear,

      4

    );


    const value = num(v.value);


    // Alte Noten erhalten Gewicht 1

    const gWeight = num(

      v.gWeight ?? 1

    );


    const i = scales.indexOf(gScale);


    // =====================================
    // DATEN ÜBERPRÜFEN
    // =====================================

    if (

      !text(v.subject) ||

      i < 0 ||

      !types.includes(gType) ||

      !terms.includes(gTerm) ||

      !(

        value >= limits[i][0] &&

        value <= limits[i][1]

      ) ||

      (

        i === 2 &&

        !Number.isInteger(value)

      ) ||

      !(

        gWeight >= 0.01 &&

        gWeight <= 100

      ) ||

      (

        gYear &&

        !/^\d{4}$/.test(gYear)

      ) ||

      (

        date &&

        new Date(

          date + 'T12:00'

        ).toLocaleDateString('sv-SE') !== date

      )

    ) {

      return null;

    }


    // =====================================
    // GEPRÜFTE NOTE ZURÜCKGEBEN
    // =====================================

    return {

      id: key,

      subject,

      date,

      value,

      gScale,

      gWeight,

      gType,

      gTerm,

      gYear,

      work: text(

        v.work,

        150

      ) || 'Leistung',

      gComment: text(

        v.gComment,

        500

      )

    };

  }


  // =========================================
  // 9. DASHBOARD UND FACHORDNER
  // =========================================

  function summary(rows) {

    return unique(

      rows.map(r => r.gScale)

    ).map(k =>

      k +

      ' · ' +

      number(

        mean(

          rows.filter(r =>

            r.gScale === k

          )

        )

      )

    ).join(' / ')

    || '–';

  }


  // =========================================
  // 10. NOTENVERWALTUNG – HAUPTOBERFLÄCHE
  // =========================================

  function screen() {

    const g = editable('grades');

    const all = data().grades;


    // Vorhandene Schuljahre ermitteln

    const years = unique(

      all.map(r =>

        r.gYear || 'Ohne Jahr'

      )

    ).sort().reverse();


    return `

      <div class="columns">


        ${entryForm(

          'grades',

          'Note eintragen',


          input(

            'Fach',

            'subject',

            g.subject,

            'required maxlength="100"'

          ) +


          taskSelect(

            'Notensystem',

            'gScale',

            scales,

            g.gScale

          ) +


          input(

            'Note oder Punkte',

            'value',

            g.value,

            'required inputmode="decimal"'

          ) +


          input(

            'Datum',

            'date',

            g.id ? g.date : today(),

            'type="date"'

          ) +


          taskSelect(

            'Leistungsart',

            'gType',

            types,

            g.gType

          ) +


          input(

            'Gewicht · 2 zählt doppelt',

            'gWeight',

            g.gWeight ?? 1,

            'type="number" min="0.01" max="100" step="0.01" required'

          ) +


          input(

            'Thema / Leistung',

            'work',

            g.work,

            'maxlength="150"'

          ) +


          input(

            'Schuljahr · Startjahr',

            'gYear',

            g.gYear,

            'placeholder="2026" maxlength="4" pattern="[0-9]{4}"'

          ) +


          taskSelect(

            'Zeitraum',

            'gTerm',

            terms,

            g.gTerm || terms[2]

          ) +


          area(

            'Kommentar',

            'gComment',

            g.gComment,

            'maxlength="500"'

          ),


          'Note speichern'

        )}


        ${panel(`

          <h2>Deine Auswertung</h2>


          <form id="gb-filter">


            ${taskSelect(

              'Notensystem',

              'scale',

              scales,

              all[0]?.gScale

            )}


            ${taskSelect(

              'Schuljahr',

              'year',

              ['', ...years]

            )}


            ${taskSelect(

              'Halbjahr',

              'term',

              ['', ...terms]

            )}


            ${taskSelect(

              'Fach',

              'subject',

              ['', ...subjects(all)]

            )}


          </form>


          <div

            class="stack"

            id="gb-report"

          >

            ${report({

              scale: all[0]?.gScale

            })}

          </div>

        `)}


      </div>

    `;

  }


  // =========================================
  // 11. NOTEN FILTERN
  // =========================================

  function rows(f) {

    return data().grades.filter(r =>

      r.gScale === f.scale &&

      (

        !f.year ||

        (r.gYear || 'Ohne Jahr') === f.year

      ) &&

      (

        !f.term ||

        r.gTerm === f.term

      ) &&

      (

        !f.subject ||

        r.subject === f.subject

      )

    );

  }


  // =========================================
  // 12. LEISTUNGSDASHBOARD
  // =========================================
  // =========================================
  // STUDYPRO – SCHRITT 25.1
  // ERWEITERTE LEISTUNGSANALYSE
  // =========================================


  // =========================================
  // 1. INDIVIDUELLE FACHREGELN LADEN
  // =========================================

  function rule(scale, subject) {

    const list = profile().gradeRules;


    // Passende Regel für Fach und
    // Notensystem suchen.

    const r = Array.isArray(list) &&

      list.find(x =>

        x?.scale === scale &&

        x.subject === subject

      );


    return {

      // Prozentuale Gewichtungen überprüfen

      shares:

        Array.isArray(r?.shares) &&

        r.shares.length === types.length &&

        r.shares.every(x =>

          Number.isInteger(x) &&

          x >= 0 &&

          x <= 100

        ) &&

        r.shares.reduce(

          (a, b) => a + b,

          0

        ) === 100

          ? r.shares

          : null,


      // Individueller Fachfaktor

      factor:

        r?.factor > 0 &&

        r.factor <= 100

          ? Number(r.factor)

          : 1,


      // Persönliche Zielnote

      goal:

        Number.isFinite(r?.goal)

          ? r.goal

          : '',


      // Gewünschte Nachkommastellen

      digits:

        [0, 1, 2].includes(r?.digits)

          ? r.digits

          : 2

    };

  }


  // =========================================
  // 2. FACHSCHNITT NACH REGELN BERECHNEN
  // =========================================

  function course(a, r) {

    // Standardberechnung mit Einzelfaktoren

    if (!r.shares) {

      return mean(a);

    }


    let total = 0;

    let used = 0;


    // Jede Leistungsart einzeln auswerten

    types.forEach((type, i) => {

      const part = a.filter(

        x => x.gType === type

      );


      // Nicht vorhandene oder ausgeschlossene
      // Leistungsarten überspringen.

      if (

        !part.length ||

        !r.shares[i]

      ) {

        return;

      }


      // Durchschnitt der Leistungsart
      // mit dem Prozentanteil multiplizieren.

      total += mean(part) * r.shares[i];

      used += r.shares[i];

    });


    // Fehlende Leistungsarten anteilig
    // auf die vorhandenen verteilen.

    return used

      ? total / used

      : null;

  }


  // =========================================
  // 3. ERWEITERTE ANALYSE
  // =========================================

  function analysis(a, f) {

    const i = scales.indexOf(f.scale);

    const [lo, hi] = limits[i];


    // Höhere Werte bedeuten bei Punkten
    // eine bessere Leistung.

    const up = i >= 2;


    // =====================================
    // FACHSCHNITTE ERMITTELN
    // =====================================

    const entries = unique(

      a.map(x => x.subject)

    ).map(name => {

      const r = rule(

        f.scale,

        name

      );


      return {

        name,

        r,

        v: course(

          a.filter(x =>

            x.subject === name

          ),

          r

        )

      };

    });


    // Nur tatsächlich bewertete Fächer

    const ok = entries.filter(

      x => x.v !== null

    );


    // =====================================
    // 4. GESAMTDURCHSCHNITT
    // =====================================

    const avg = weighted => {

      let s = 0;

      let w = 0;


      for (const x of ok) {

        const k = weighted

          ? x.r.factor

          : 1;


        s += x.v * k;

        w += k;

      }


      return w

        ? number(s / w)

        : '–';

    };


    // =====================================
    // 5. ZIELERREICHUNG
    // =====================================

    const list = entries.map(({

      name,

      r,

      v

    }) => {

      const shown = v === null

        ? '–'

        : v.toLocaleString(

            'de-DE',

            {

              maximumFractionDigits: r.digits

            }

          );


      // Überprüfen, ob die Zielnote erreicht ist

      const goal =

        r.goal === '' || v === null

          ? ''

          : ' · Ziel ' +

            number(r.goal) +

            (

              (

                up

                  ? v >= r.goal - 1e-9

                  : v <= r.goal + 1e-9

              )

                ? ' erreicht'

                : ' noch offen'

            );


      return `

        <p>

          ${escape(name)}

          ·

          ${shown}

          ·

          Faktor ${r.factor}

          ${goal}

        </p>

      `;

    }).join('');


    // =====================================
    // 6. FACHÜBERSICHT
    // =====================================

    const top = `

      <h3>

        Fachschnitte nach Regeln

      </h3>


      ${list}


      <p>

        Alle Fächer gleich

        ·

        ${avg(false)}

        <br>

        Mit Fachfaktoren

        ·

        ${avg(true)}

      </p>


      <small>

        Fächer ohne bewertete Leistung
        bleiben außen vor.

      </small>

    `;


    // Wenn kein einzelnes Fach ausgewählt
    // wurde, nur die Gesamtübersicht anzeigen.

    if (!f.subject) {

      return top + `

        <p>

          Wähle oben ein Fach für Ziel,
          Verlauf und Regeln.

        </p>

      `;

    }


    // =====================================
    // 7. LEISTUNGSENTWICKLUNG
    // =====================================

    const r = rule(

      f.scale,

      f.subject

    );


    // Datierte Leistungen sortieren

    const dates = a

      .filter(x => x.date)

      .reverse()

      .sort((x, y) =>

        x.date.localeCompare(y.date)

      );


    // Laufende Durchschnitte berechnen

    const points = [];


    let s = 0;

    let w = 0;


    for (const x of dates) {

      s += x.value * x.gWeight;

      w += x.gWeight;


      points.push(

        s / w

      );

    }


    let chart =

      'Für den Trend sind zwei datierte Leistungen erforderlich.';


    // =====================================
    // 8. LINIENDIAGRAMM
    // =====================================

    if (points.length >= 2) {

      const delta =

        (

          points.at(-1) -

          points[0]

        ) *

        (up ? 1 : -1);


      // Verbesserung oder Verschlechterung

      const trend =

        Math.abs(delta) < 1e-9

          ? 'Stabil'

          : delta > 0

            ? 'Verbessert'

            : 'Verschlechtert';


      // Koordinaten für SVG erzeugen

      const xy = points.map((v, j) => {

        const y =

          (v - lo) /

          (hi - lo);


        return (

          5 +

          290 * j /

          (points.length - 1)

        ) +

        ',' +

        (

          5 +

          80 *

          (up ? 1 - y : y)

        );

      });


      // Diagramm darstellen

      chart = `

        <p>

          <strong>

            ${trend}

          </strong>

          ·

          ${number(points[0])}

          →

          ${number(points.at(-1))}

        </p>


        <svg

          viewBox="0 0 300 90"

          width="100%"

          role="img"

          aria-label="Verlauf des Schnitts nach Einzelfaktoren"

        >

          <polyline

            fill="none"

            stroke="currentColor"

            stroke-width="2"

            points="${xy.join(' ')}"

          />

        </svg>


        <small>

          ${dateLabel(dates[0].date)}

          bis

          ${dateLabel(dates.at(-1).date)}

          ·

          Laufender Schnitt nach Einzelfaktoren,
          bessere Werte oben.

        </small>

      `;

    }


    // =====================================
    // 9. PERSÖNLICHE FACHREGELN
    // =====================================

    return top + chart + `

      <details>

        <summary>

          Regeln und Ziel für

          ${escape(f.subject)}

        </summary>


        <form id="gb-rules">


          <small>

            Gilt für dieses Fach und
            Notensystem über alle Schuljahre.

            Rundung nur für die Anzeige
            des Fachwerts.

          </small>


          ${input(

            'Zielwert (leer zum Entfernen)',

            'goal',

            r.goal,

            'inputmode="decimal"'

          )}


          ${input(

            'Fachfaktor',

            'factor',

            r.factor,

            'type="number" min="0.01" max="100" step="0.01" required'

          )}


          ${taskSelect(

            'Nachkommastellen',

            'digits',

            ['0', '1', '2'],

            String(r.digits)

          )}


          <label class="check">

            <input

              type="checkbox"

              name="active"

              ${r.shares ? 'checked' : ''}

            >

            Prozentanteile verwenden

          </label>


          ${types.map((t, j) =>

            input(

              t + ' (%)',

              'p' + j,

              r.shares?.[j] ??

              [60, 40, 0, 0, 0, 0][j],

              'type="number" min="0" max="100" step="1" required'

            )

          ).join('')}


          <small>

            Summe 100 %.

            Null schließt die Art aus.

            Fehlende Arten werden
            anteilig verteilt.

            Innerhalb einer Art zählen
            Einzelfaktoren.

          </small>


          ${submit('Regeln speichern')}


          <output id="gb-msg"></output>


        </form>

      </details>

    `;

  }


  // =========================================
  // 10. FACHREGELN SPEICHERN
  // =========================================

  document.addEventListener('submit', ev => {

    if (ev.target.id !== 'gb-rules') {

      return;

    }


    ev.preventDefault();


    const f = filters();


    const v = Object.fromEntries(

      new FormData(ev.target)

    );


    const [lo, hi] = limits[

      scales.indexOf(f.scale)

    ];


    // =====================================
    // ZIELNOTE EINLESEN
    // =====================================

    const goal = v.goal.trim() === ''

      ? ''

      : num(v.goal);


    // Prozentwerte einlesen

    const shares = types.map(

      (_, j) => Number(v['p' + j])

    );


    // =====================================
    // EINGABEN ÜBERPRÜFEN
    // =====================================

    if (

      !f.subject ||

      (

        goal !== '' &&

        !(goal >= lo && goal <= hi)

      ) ||

      (

        v.active &&

        shares.reduce(

          (a, b) => a + b,

          0

        ) !== 100

      )

    ) {

      $('gb-msg').textContent =

        'Zielwert und Summe der Anteile (100 %) prüfen.';

      return;

    }


    // =====================================
    // PROFILSPEICHER VERWENDEN
    // =====================================

    if (save((_, p) => {

      const list = p.gradeRules ??= [];


      // Bisherige Regel ersetzen

      p.gradeRules = list.filter(x =>

        x?.scale !== f.scale ||

        x.subject !== f.subject

      );


      // Neue Regel speichern

      p.gradeRules.push({

        scale: f.scale,

        subject: f.subject,

        goal,

        shares: v.active ? shares : null,

        factor: Number(v.factor),

        digits: Number(v.digits)

      });


    }, 'Fachregeln gespeichert.')) {

      // Auswertung unmittelbar aktualisieren

      $('gb-report').innerHTML = report(f);

    }

  });
  function report(f) {

    const a = rows(f);


    if (!a.length) {

      return empty(

        'Keine Noten für diese Auswahl.'

      );

    }


    const [lo, hi] = limits[

      scales.indexOf(f.scale)

    ];


    // =====================================
    // BALKENDIAGRAMME
    // =====================================

    const bar = (label, v) => `

      <div>

        ${escape(label)}

        ·

        <b>${number(v)}</b>


        <meter

          style="width:100%"

          aria-label="${escape(label)}"

          min="0"

          max="${hi}"

          value="${v}"

        ></meter>

      </div>

    `;


    // =====================================
    // GRUPPIERTE DURCHSCHNITTE
    // =====================================

    const group = k =>

      unique(

        a.map(r => r[k])

      ).map(x =>

        bar(

          x,

          mean(

            a.filter(r => r[k] === x)

          )

        )

      ).join('');


    // =====================================
    // CHRONOLOGISCHER NOTENVERLAUF
    // =====================================

    const dated = a

      .filter(r => r.date)

      .reverse()

      .sort((x, y) =>

        x.date.localeCompare(y.date)

      );


    let total = 0;

    let weight = 0;


    const history = dated.map(r => {

      total += r.gWeight * r.value;

      weight += r.gWeight;


      return bar(

        dateLabel(r.date) +

        ' · ' +

        r.subject,

        r.value

      ) +

      bar(

        'Schnitt bis dahin',

        total / weight

      );

    }).join('');


    // =====================================
    // AUSWERTUNG DARSTELLEN
    // =====================================

    return `


      <h3>

   Schnitt nach Einzelfaktoren

        ·

        ${number(mean(a))}

      </h3>


      <small>

        ${a.length} Leistungen

        ·

        Summe der Gewichte

        ${number(sum(a))}.

        Jede Leistung zählt mit ihrem Faktor.

        Balken zeigen den Zahlenwert.

      </small>


      <details open>

        <summary>

          Fachvergleich

        </summary>

        ${group('subject')}

      </details>


      <details>

        <summary>

          Halbjahre

        </summary>

        ${group('gTerm')}

      </details>


      <details>

        <summary>

          Schriftlich, mündlich und weitere Arten

        </summary>

        ${group('gType')}

      </details>


      <details>

        <summary>

          Notenverlauf und laufender Schnitt

        </summary>

        Nur datierte Leistungen der Auswahl.

        ${history}

      </details>

      ${analysis(a, f)}
      <h3>Notensimulator</h3>


      <small>

               ${f.subject && rule(f.scale, f.subject).shares

          ? 'Simulation nach Fachregeln. Alle neuen Leistungen haben dieselbe Art.'

          : 'Simulation nach Einzelfaktoren. Für Fachregeln oben ein Fach wählen.'

        }

        Keine verbindliche Zeugnisnote.
      </small>


      <form id="gb-sim">
        ${f.subject && rule(f.scale, f.subject).shares

          ? taskSelect(

              'Künftige Leistungsart',

              'kind',

              types

            )

          : ''

        }

        ${input(

          'Mögliche nächste Leistung',

          'next',

          '',

          'inputmode="decimal" required'

        )}


        ${input(

          'Zielschnitt',

          'target',

                  rule(f.scale, f.subject).goal,

          'inputmode="decimal" required'

        )}


        ${input(

          'Gewicht je künftiger Leistung',

          'factor',

          1,

          'type="number" min="0.01" max="100" step="0.01" required'

        )}


        ${input(

          'Anzahl künftiger Leistungen für das Ziel',

          'count',

          1,

          'type="number" min="1" max="30" required'

        )}


        ${submit('Simulation berechnen')}


        <output

          id="gb-result"

          role="status"

        ></output>


      </form>


      <h3>Einträge</h3>


      ${a.map(r => `

        <article class="item stack">


          <h3>

            ${escape(r.subject)}

            ·

            ${number(r.value)}

            (${escape(r.gScale)})

          </h3>


          <small>

            ${escape([

              r.gType,

              r.work,

              r.date

                ? dateLabel(r.date)

                : 'Ohne Datum',

              r.gYear,

              r.gTerm,

              'Gewicht ' + r.gWeight

            ].filter(Boolean).join(' · '))}

          </small>


          <p>

            ${escape(r.gComment)}

          </p>


          ${controls('grades', r)}


        </article>

      `).join('')}

    `;

  }


  // =========================================
  // 13. PROFESSIONELLER NOTENSIMULATOR
  // =========================================

  function simulate(f, v) {

    const a = rows(f);


    const i = scales.indexOf(

      f.scale

    );


    const [lo, hi] = limits[i];


    // Mögliche nächste Note

    const x = num(v.next);


    // Gewünschter Durchschnitt

    const z = num(v.target);


    // Gewicht der zukünftigen Leistungen

    const w = num(v.factor);


    // Anzahl der zukünftigen Leistungen

    const n = num(v.count);


    // =====================================
    // EINGABEN VALIDIEREN
    // =====================================

    if (

      ![x, z].every(t =>

        t >= lo && t <= hi

      ) ||

      (

        i === 2 &&

        !Number.isInteger(x)

      ) ||

      !(

        w >= 0.01 &&

        w <= 100 &&

        Number.isInteger(n) &&

        n >= 1 &&

        n <= 30

      )

    ) {

      return 'Bitte Skala und Eingaben prüfen.';

    }


    // =====================================
    // BISHERIGE GEWICHTUNG
    // =====================================

      // =========================================
    // STUDYPRO – ERWEITERTE NOTENSIMULATION
    // =========================================

    const r = rule(

      f.scale,

      f.subject

    );


    // Individuelle Fachregeln erkennen

    const mode = f.subject && r.shares;


    // Leistungsarten mit 0 Prozent erkennen

    if (

      mode &&

      !r.shares[types.indexOf(v.kind)]

    ) {

      return 'Diese Leistungsart zählt mit 0 %. Bitte eine andere wählen.';

    }


    // =====================================
    // ZUKÜNFTIGE LEISTUNG SIMULIEREN
    // =====================================

    function forecast(value, count) {

      const future = {

        value,

        gType: v.kind,

        gWeight: w * count

      };


      return course(

        [...a, future],

        mode ? r : {}

      );

    }


    // Durchschnitt nach der nächsten Leistung

    const next = forecast(x, 1);


    // Grenzen der möglichen Entwicklung

    const low = forecast(lo, n);

    const high = forecast(hi, n);


    if (!(high > low)) {

      return 'Mit diesen Faktoren ist keine Prognose möglich.';

    }


    // =====================================
    // BENÖTIGTE ZUKÜNFTIGE NOTE
    // =====================================

    const need =

      lo +

      (z - low) *

      (hi - lo) /

      (high - low);


    // Bei höheren Punktwerten ist
    // die bessere Leistung größer.

    const up = i >= 2;


    // Ganze Punkte im Oberstufensystem

    const bound = i === 2

      ? Math.ceil(

          need * n - 1e-9

        ) / n

      : need;


    // =====================================
    // ERREICHBARKEIT PRÜFEN
    // =====================================

    const result =

      (

        up

          ? bound > hi + 1e-9

          : bound < lo - 1e-9

      )

        ? 'Ziel mit dieser Anzahl nicht erreichbar.'

        : (

            up

              ? bound <= lo + 1e-9

              : bound >= hi - 1e-9

          )

          ? 'Ziel selbst mit den schwächsten Leistungen erreichbar.'

          : 'Benötigter Schnitt für ' +

            n +

            ' Leistung(en) · ' +

            (

              up

                ? 'mindestens '

                : 'höchstens '

            ) +

            bound.toLocaleString(

              'de-DE',

              {

                maximumFractionDigits: 5

              }

            ) +

            ' (gerundet).';


    // =====================================
    // ERGEBNIS ZURÜCKGEBEN
    // =====================================

    return 'Nach einer Leistung mit Gewicht ' +

      w +

      ' · ' +

      number(next) +

      '. ' +

      result;

  }


  // =========================================
  // 14. AKTUELLE FILTER LADEN
  // =========================================

  const filters = () =>

    Object.fromEntries(

      new FormData(

        $('gb-filter')

      )

    );


  // =========================================
  // 15. FILTER SOFORT AKTUALISIEREN
  // =========================================

  document.addEventListener('change', ev => {

    if (ev.target.form?.id === 'gb-filter') {

      $('gb-report').innerHTML = report(

        filters()

      );

    }

  });


  // =========================================
  // 16. VERALTETE SIMULATION ENTFERNEN
  // =========================================

  document.addEventListener('input', ev => {

    if (ev.target.form?.id === 'gb-sim') {

      $('gb-result').textContent = '';

    }

  });


  // =========================================
  // 17. SIMULATION AUSFÜHREN
  // =========================================

  document.addEventListener('submit', ev => {

    if (ev.target.id !== 'gb-sim') {

      return;

    }


    ev.preventDefault();


    $('gb-result').textContent = simulate(

      filters(),

      Object.fromEntries(

        new FormData(ev.target)

      )

    );

  });


  // =========================================
  // 18. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    clean,

    summary,

    screen

  };

})();
