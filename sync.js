// =========================================
// STUDYPRO – CLOUD-SYNCHRONISIERUNG
// =========================================

(() => {

  const box = document.getElementById('account-session');

  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'button';
  button.textContent = 'Jetzt synchronisieren';

  const info = document.createElement('p');

  info.setAttribute('role', 'status');

  box.append(button, info);

  let generation = 0;
  let uid = null;

  // Änderungen des Benutzerkontos erkennen

  window.addEventListener(
    'studypro-account-changed',
    event => {

      generation++;

      uid = event.detail.uid;

           // =========================================
      // STUDYPRO – SITZUNGSSTATUS ZURÜCKSETZEN
      // =========================================

      // Nach einer Anmeldung, Abmeldung oder
      // einem Kontowechsel darf kein alter
      // Fehlerzustand bestehen bleiben.

      button.disabled = false;


      // Standardbeschriftung wiederherstellen.

      button.textContent =

        'Jetzt synchronisieren';


      // Vorherige Fehler- oder Warnfarbe entfernen.

      info.dataset.kind = 'info';
      info.textContent = uid
        ? 'Synchronisiert alle gespeicherten Lernprofile dieses Kontos mit Firebase. Gastdaten bleiben auf diesem Gerät.'
        : '';

    }
  );

  // Gespeicherte Daten überprüfen

  // =========================================
  // STUDYPRO – CLOUD-DATENVALIDIERUNG
  // =========================================

  function validate(raw) {

    try {

      // =========================================
      // DATENFORMAT ÜBERPRÜFEN
      // =========================================

      if (typeof raw !== 'string') {

        throw new Error('format');

      }


      // =========================================
      // CLOUD-SPEICHERSTAND LESEN
      // =========================================

      const parsed = JSON.parse(raw);


      // =========================================
      // ZENTRALE DATENPRÜFUNG VERWENDEN
      // =========================================

      // Verwendet dieselbe Prüfung wie
      // die lokale Speicherung in script.js.
      //
      // Überprüft unter anderem:
      //
      // - Profilstruktur
      // - Profilnamen
      // - Profil-IDs
      // - Aktives Profil
      // - Lernzettel
      // - Karteikarten
      // - Aufgaben
      // - Noten
      // - Quizfragen
      // - Quizversuche
      // - Tagesfortschritt
      // - Erfahrungspunkte
      // - Fachziele
      // - Doppelte IDs

      const checked = decodeState(parsed);


      // =========================================
      // GEPRÜFTE DATEN ZURÜCKGEBEN
      // =========================================

      return checked;


    } catch {

      // Die vorhandene Fehlerbehandlung
      // der Synchronisierung übernimmt
      // die Anzeige der Fehlermeldung.

      throw new Error('format');

    }

  }
  // Synchronisierung starten

  // =========================================
  // STUDYPRO – SICHERE SYNCHRONISIERUNG
  // =========================================

  button.addEventListener('click', async () => {


    // =========================================
    // DOPPELTE ANFRAGEN VERHINDERN
    // =========================================

    if (

      button.disabled ||

      !uid

    ) {

      return;

    }


    // =========================================
    // AKTUELLE SITZUNG FESTHALTEN
    // =========================================

    const user = uid;


    // Jede Änderung des Benutzerkontos
    // erhöht die vorhandene Generation.

    const run = generation;


    // Aktuellen lokalen Speicherbereich merken.

    const key = storageKey;


    // Letzten gültigen Speicherstand merken.

    const local = lastSnapshot;


    // Vergleichsstand der letzten erfolgreichen
    // Synchronisierung.

    const baseKey = key + ':sync-v1';


    // =========================================
    // AKTUELLE SITZUNG ÜBERPRÜFEN
    // =========================================

    const current = () =>

      generation === run &&

      uid === user &&

      storageKey === key;


    // =========================================
    // ZUGEHÖRIGKEIT DES SPEICHERBEREICHS
    // =========================================

    // Für die Synchronisierung darf ausschließlich
    // der Speicherbereich des aktuell angemeldeten
    // Firebase-Benutzers verwendet werden.

    if (

      key !== guestStorageKey + ':konto:' + user

    ) {

      info.textContent =

        'Konto und Speicherbereich stimmen nicht überein.';

      return;

    }


    // =========================================
    // SPEICHERSPERRE ÜBERPRÜFEN
    // =========================================

    // Bei einer fehlgeschlagenen Datenprüfung
    // oder unbekannten Datenversion darf kein
    // Cloud-Abgleich durchgeführt werden.

    if (local === undefined) {

      info.textContent =

        'Speicherung gesperrt. Prüfe den Speicherhinweis.';

      return;

    }


    // =========================================
    // SYNCHRONISIERUNG STARTEN
    // =========================================

        // =========================================
    // STUDYPRO – INTERNETVERBINDUNG ÜBERPRÜFEN
    // =========================================

    // Wenn der Browser bereits einen
    // Offline-Zustand meldet, wird keine
    // Firebase-Anfrage gestartet.

    if (navigator.onLine === false) {

      info.dataset.kind = 'warning';


      info.textContent =

        'Du bist offline. Versuche es mit Verbindung erneut.';


      button.textContent =

        'Synchronisierung erneut versuchen';


      return;

    }


    // =========================================
    // MEHRFACHE AUFRUFE VERHINDERN
    // =========================================

    button.disabled = true;


    // =========================================
    // BUTTON-BESCHRIFTUNG ZURÜCKSETZEN
    // =========================================

    button.textContent =

      'Jetzt synchronisieren';


    // =========================================
    // LADESTATUS AKTIVIEREN
    // =========================================

    info.dataset.kind = 'info';


    info.textContent =

      'Prüfe Anmeldung und Lernstand …';


    // =========================================
    // SYNCHRONISIERUNG AUSFÜHREN
    // =========================================

    try {

      // =========================================
      // LETZTEN CLOUD-VERGLEICHSSTAND LADEN
      // =========================================

      const base = localStorage.getItem(

        baseKey

      );


      // =========================================
      // FIREBASE-MODULE LADEN
      // =========================================

      // Verwendet dieselbe Firebase-Version
      // wie das vorhandene Kontosystem.

      const [

        authSdk,

        fs

      ] = await Promise.all([

        import(
          'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'
        ),

        import(
          'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'
        )

      ]);


      // =========================================
      // KONTOWECHSEL WÄHREND DES LADENS
      // =========================================

      // Falls sich der Benutzer während des
      // Ladens abgemeldet oder umgemeldet hat,
      // wird dieser Abgleich beendet.

      if (!current()) {

        return;

      }


      // =========================================
      // BESTEHENDE FIREBASE-ANMELDUNG ABRUFEN
      // =========================================

      const auth = authSdk.getAuth();


      // =========================================
      // ZENTRALE SICHERHEITSPRÜFUNG
      // =========================================

      function check() {


        // =========================================
        // FIREBASE-BENUTZER ÜBERPRÜFEN
        // =========================================

        if (

          !current() ||

          auth.currentUser?.uid !== user

        ) {

          throw Error('session');

        }


        // =========================================
        // LOKALE ÄNDERUNGEN ERKENNEN
        // =========================================

        if (

          lastSnapshot !== local ||

          !sourceUnchanged() ||

          localStorage.getItem(baseKey) !== base

        ) {

          throw Error('changed');

        }

      }


      // =========================================
      // ERSTE SICHERHEITSPRÜFUNG
      // =========================================

      check();


      // =========================================
      // LOKALE DATEN VALIDIEREN
      // =========================================

      if (local !== null) {

        validate(local);

      }


      // =========================================
      // FIRESTORE MIT DER BESTEHENDEN
      // FIREBASE-ANWENDUNG VERBINDEN
      // =========================================

      const db = fs.getFirestore(

        auth.app

      );


      // =========================================
      // PERSÖNLICHES CLOUD-DOKUMENT
      // =========================================

      // Der Dokumentname entspricht weiterhin
      // der persönlichen Firebase-Benutzer-ID.
      //
      // Bestehende Cloud-Daten bleiben dadurch
      // unter demselben Pfad erreichbar.

      const ref = fs.doc(

        db,

        'studyproSync',

        user

      );


      // =========================================
      // STATUSANZEIGE
      // =========================================

      info.textContent =

        'Vergleiche Lernstände …';

      // Cloud-Daten vergleichen

      const remote = await fs.runTransaction(
        db,
        async tx => {

          const snap = await tx.get(ref);

          check();

          if (!snap.exists()) {

            if (local === null) return null;

            if (base !== null) {
              throw Error('missing');
            }

          } else {

            const raw = snap.data().payload;

            validate(raw);

            if (
              raw === local ||
              raw !== base ||
              local === null
            ) {
              return raw;
            }

          }

          if (new Blob([local]).size > 900000) {
            throw Error('size');
          }

          tx.set(ref, {
            payload: local
          });

          return local;

        }
      );

      check();

      if (remote === null) {

        info.textContent =
          'Noch keine Kontodaten. Speichere zuerst etwas im angemeldeten Profil.';

        return;

      }

      let merged = false;

      // Unterschiedliche Speicherstände erkennen

      if (remote !== local) {

        const incoming = validate(remote);

        const conflict =
          local !== null &&
          local !== base;

        if (conflict) {

          if (!confirm(
            'Beide Geräte haben eigene Änderungen. Lokale Profile zusätzlich als Kopien behalten und den Cloud-Stand laden? XP werden nicht addiert. Abbrechen lässt beide Stände unverändert.'
          )) {

            info.textContent =
              'Abgebrochen. Beide Stände sind unverändert.';

            return;

          }

          for (const p of validate(local).profiles) {

            incoming.profiles.push({

              ...p,

              id: id(),

              name:
                text(p.name, 32) + ' (lokale Kopie)'

            });

          }

          merged = true;

        } else if (!confirm(
          'Cloud-Stand laden? Offene Eingaben und laufende Quiz gehen dabei verloren.'
        )) {

          info.textContent =
            'Laden abgebrochen.';

          return;

        }

        check();

        const raw = merged
          ? JSON.stringify(incoming)
          : remote;

        localStorage.setItem(key, raw);

        resetProfileView();

        state = load();

        render();

      }

      localStorage.setItem(baseKey, remote);

      info.textContent = merged

        ? 'Kopien unter Profile prüfen. Danach erneut synchronisieren, um sie hochzuladen.'

        : 'Synchronisiert um ' +
          new Date().toLocaleTimeString('de-DE') +
          '.';

      } catch (error) {

      // =========================================
      // STUDYPRO – SYNCHRONISIERUNGSFEHLER
      // =========================================

      // Nach einem Kontowechsel keine Meldungen
      // der vorherigen Sitzung anzeigen.

      if (!current()) {

        return;

      }


      // =========================================
      // ZENTRALE FEHLERMELDUNGEN
      // =========================================

      const reasons = {


        // =========================================
        // ANMELDUNG UND SITZUNG
        // =========================================

        session:

          'Anmeldung geändert. Prüfe dein Konto.',


        unauthenticated:

          'Sitzung abgelaufen. Melde dich erneut an.',


        // =========================================
        // LOKALE SPEICHERÄNDERUNGEN
        // =========================================

        changed:

          'Speicherstand geändert. Sichere Eingaben und lade neu.',


        // =========================================
        // FEHLENDES CLOUD-DOKUMENT
        // =========================================

        missing:

          'Cloud-Dokument fehlt. Es wurde nichts hochgeladen.',


        // =========================================
        // UNBEKANNTES DATENFORMAT
        // =========================================

        format:

          'Unbekanntes Speicherformat. Abgleich gestoppt.',


        // =========================================
        // SPEICHERGRÖSSE
        // =========================================

        size:

          'Lernstand über 900 KB. Upload gestoppt.',


        // =========================================
        // FIREBASE-BERECHTIGUNGEN
        // =========================================

        'permission-denied':

          'Zugriff verweigert. Prüfe Konto und Firestore-Regeln.',


        // =========================================
        // INTERNETVERBINDUNG
        // =========================================

        unavailable:

          'Cloud nicht erreichbar. Prüfe die Verbindung.',


        // =========================================
        // ZEITÜBERSCHREITUNG
        // =========================================

        'deadline-exceeded':

          'Zeitüberschreitung. Prüfe den Abgleich erneut.',


        // =========================================
        // FIREBASE-NUTZUNGSLIMIT
        // =========================================

        'resource-exhausted':

          'Cloud-Limit erreicht. Versuche es später erneut.',


        // =========================================
        // LOKALER SPEICHER VOLL
        // =========================================

        QuotaExceededError:

          'Browserspeicher voll. Sichere deine Daten.',


        // =========================================
        // BROWSER BLOCKIERT SPEICHERZUGRIFF
        // =========================================

        SecurityError:

          'Der Browser blockiert den lokalen Speicher.'

      };


      // =========================================
      // FEHLERURSACHE ERMITTELN
      // =========================================

      const reason = [

        error?.code,

        error?.message,

        error?.name

      ].find(

        key => Object.hasOwn(reasons, key)

      );


      // =========================================
      // FEHLER ANZEIGEN
      // =========================================

      info.dataset.kind = 'error';


      info.textContent =

        reasons[reason] ||

        'Abgleich nicht abgeschlossen. Prüfe die Verbindung und versuche es erneut.';


      // =========================================
      // ERNEUTEN VERSUCH ANBIETEN
      // =========================================

      button.textContent =

        'Synchronisierung erneut versuchen';


    } finally {

      // =========================================
      // BUTTON WIEDER FREIGEBEN
      // =========================================

      // Nur die aktuelle Sitzung darf den
      // Synchronisierungsbutton verändern.

      if (current()) {

        button.disabled = false;

      }

    }

  });

})();
