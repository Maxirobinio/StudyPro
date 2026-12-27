const firebaseConfig = {
  apiKey: 'AIzaSyCRsg7CST6rZmhoIdy1zSTL6e9jTVjlK_s',
  authDomain: 'studypro-11eb7.firebaseapp.com',
  projectId: 'studypro-11eb7',
  appId: '1:1048101786768:web:09229366772392b1237415'
};

const dialog = document.getElementById('account-dialog');
const openButton = document.getElementById('open-account');
const form = document.getElementById('account-form');
const session = document.getElementById('account-session');
const emailInput = document.getElementById('account-email');
const passwordInput = document.getElementById('account-password');
const submitButton = document.getElementById('account-submit');
const rememberInput = document.getElementById('account-remember');
const modeButton = document.getElementById('account-mode');
const resetButton = document.getElementById('account-reset');
const logoutButton = document.getElementById('account-logout');
const address = document.getElementById('account-address');
const message = document.getElementById('account-message');

let auth;
let sdk;
let registering = false;
let busy = false;
window.studyProOwnsStorage = key => {
  const uid = auth?.currentUser?.uid;

  return !!uid &&
    key === 'studypro-v2:konto:' + uid;
};
function setBusy(value) {
  busy = value;

  for (const control of [
   emailInput,
passwordInput,
rememberInput,
submitButton,
    modeButton, resetButton, logoutButton
  ]) {
    control.disabled = value;
  }
}

function setMode(createAccount) {
  registering = createAccount;
  passwordInput.value = '';
  passwordInput.autocomplete = createAccount
    ? 'new-password'
    : 'current-password';

  if (createAccount) {
    passwordInput.minLength = 8;
  } else {
    passwordInput.removeAttribute('minlength');
  }

  submitButton.textContent = createAccount ? 'Konto erstellen' : 'Anmelden';
  modeButton.textContent = createAccount
    ? 'Ich habe schon ein Konto'
    : 'Neues Konto erstellen';

  resetButton.hidden = createAccount;
  message.textContent = createAccount
    ? 'Wähle ein Passwort mit mindestens 8 Zeichen.'
    : '';
}

function errorMessage(error) {
  switch (error.code) {
    case 'auth/invalid-email':
      return 'Prüfe deine E-Mail-Adresse.';

    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Die Anmeldung ist fehlgeschlagen. Prüfe E-Mail-Adresse und Passwort.';

    case 'auth/email-already-in-use':
      return 'Die Registrierung ist fehlgeschlagen. Versuche die Anmeldung oder setze dein Passwort zurück.';

    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Wähle ein stärkeres Passwort.';

    case 'auth/too-many-requests':
      return 'Zu viele Versuche. Bitte warte etwas und versuche es erneut.';

    case 'auth/network-request-failed':
      return 'Prüfe deine Internetverbindung und versuche es erneut.';

    case 'auth/operation-not-allowed':
      return 'Aktiviere in Firebase die Anmeldung mit E-Mail und Passwort.';

    case 'auth/invalid-api-key':
    case 'auth/configuration-not-found':
      return 'Prüfe die Firebase-Konfiguration in account.js.';

    default:
      return 'Die Aktion konnte nicht abgeschlossen werden. Versuche es erneut.';
  }
}

// =========================================
// STUDYPRO – ERWEITERTE KONTOVERWALTUNG
// VERSION 1.5.0
// =========================================


// =========================================
// 1. WEITERE HTML-ELEMENTE VERBINDEN
// =========================================

const field = id => document.getElementById(id);

const security = field('security-form');

const operation = field('operation');

const currentPass = field('current-pass');

const nextPass = field('new-pass');

const nextEmail = field('new-email');

const word = field('delete-word');

const sendMail = field('send-mail');

const apply = field('apply-security');


// =========================================
// 2. RÜCKMELDUNGEN IM KONTOFENSTER
// =========================================

function notify(text, kind = 'info') {

  message.dataset.kind = kind;

  message.textContent = text;

}


// =========================================
// 3. PASSWÖRTER AUSBLENDEN
// =========================================

function hidePasswords() {

  field('show-login').checked = false;

  field('show-security').checked = false;


  for (const input of [

    passwordInput,

    currentPass,

    nextPass

  ]) {

    input.type = 'password';

  }

}


// =========================================
// 4. SICHERHEITSAKTION WECHSELN
// =========================================

function updateOperation() {

  const mode = operation.value;


  // Nur die Eingabefelder der aktuell
  // ausgewählten Aktion aktivieren.

  for (const [type, row, input] of [

    ['password', 'password-row', nextPass],

    ['email', 'email-row', nextEmail],

    ['delete', 'delete-row', word]

  ]) {

    field(row).hidden = mode !== type;

    input.disabled = mode !== type;

    input.value = '';

  }


  // Vorherige Passworteingabe entfernen.

  currentPass.value = '';


  hidePasswords();


  // Button an die ausgewählte Aktion anpassen.

  apply.textContent =

    operation.selectedOptions[0].textContent;


  apply.dataset.delete =

    String(mode === 'delete');

}


// =========================================
// 5. SENSIBLE EINGABEN ZURÜCKSETZEN
// =========================================

function clearPrivateFields() {

  passwordInput.value = '';

  security.reset();

  updateOperation();

  field('security').open = false;

}


// =========================================
// 6. BENUTZERINFORMATIONEN ANZEIGEN
// =========================================

function showUser(user) {

  address.textContent = user?.email || '';


  const verified = Boolean(

    user?.emailVerified

  );


  field('mail-status').dataset.ok =

    String(verified);


  field('mail-status').textContent = verified

    ? 'E-Mail bestätigt'

    : 'E-Mail noch nicht bestätigt';


  // Bestätigte Benutzer benötigen keinen
  // weiteren Bestätigungslink.

  sendMail.hidden = verified;

}


// =========================================
// 7. ZENTRALE AUSFÜHRUNG VON KONTOAKTIONEN
// =========================================

async function perform(label, action) {

  if (!auth || busy) {

    return;

  }


  // Verhindert Änderungen während einer
  // bereits laufenden Synchronisierung.

  if (

    session.querySelector(

      ':scope > button:disabled'

    )

  ) {

    return notify(

      'Warte, bis die Synchronisierung beendet ist.'

    );

  }


  // Mehrfache Klicks verhindern.

  setBusy(true);

  form.inert = true;

  session.inert = true;


  notify(label);


  try {

    await action();


  } catch (error) {

    // =========================================
    // ERWEITERTE FIREBASE-FEHLERMELDUNGEN
    // =========================================

    const errors = {

      'auth/requires-recent-login':

        'Melde dich erneut an.',


      'auth/user-mismatch':

        'Das Konto hat gewechselt. Prüfe deine Anmeldung.',


      'auth/user-token-expired':

        'Sitzung abgelaufen. Melde dich erneut an.',


      'permission-denied':

        'Cloud-Zugriff verweigert. Konto bleibt erhalten.',


      'unavailable':

        'Cloud nicht erreichbar. Versuche es später erneut.'

    };


    notify(

      errors[error.code] || errorMessage(error),

      'error'

    );


  } finally {

    // Eingaben und Buttons wieder freigeben.

    form.inert = false;

    session.inert = false;

    setBusy(false);

  }

}


// =========================================
// 8. AKTUELLE SITZUNG ÜBERPRÜFEN
// =========================================

function assertCurrent(user) {

  if (

    !user ||

    auth.currentUser !== user

  ) {

    throw Object.assign(

      new Error(),

      {

        code: 'auth/user-mismatch'

      }

    );

  }

}


// =========================================
// 9. KONTOFENSTER ÖFFNEN
// =========================================

openButton.addEventListener('click', () => {

  dialog.showModal();


  if (!form.hidden) {

    emailInput.focus();

  }

});


// =========================================
// 10. KONTOFENSTER SCHLIESSEN
// =========================================

dialog.addEventListener(

  'close',

  clearPrivateFields

);


// =========================================
// 11. SICHERHEITSAKTION AUSWÄHLEN
// =========================================

operation.addEventListener(

  'change',

  updateOperation

);


// =========================================
// 12. PASSWORT BEIM LOGIN ANZEIGEN
// =========================================

field('show-login').onchange = event => {

  passwordInput.type = event.target.checked

    ? 'text'

    : 'password';

};


// =========================================
// 13. PASSWÖRTER IN DEN EINSTELLUNGEN
// =========================================

field('show-security').onchange = event => {

  currentPass.type = nextPass.type =

    event.target.checked

      ? 'text'

      : 'password';

};


// =========================================
// 14. REGISTRIERUNG UND ANMELDUNG WECHSELN
// =========================================

modeButton.onclick = () => {

  hidePasswords();

  message.dataset.kind = 'info';

  setMode(!registering);

};


// =========================================
// 15. ANMELDUNG UND REGISTRIERUNG
// =========================================

form.onsubmit = event => {

  event.preventDefault();


  const email = emailInput.value.trim();

  const password = passwordInput.value;

  const create = registering;


  // Mindestlänge bei Registrierung prüfen.

  if (

    create &&

    password.length < 8

  ) {

    return notify(

      'Wähle mindestens acht Zeichen.',

      'error'

    );

  }


  perform(

    create

      ? 'Konto wird erstellt …'

      : 'Anmeldung läuft …',


    async () => {


      // =========================================
      // ANMELDUNG SPEICHERN
      // =========================================

      await sdk.setPersistence(

        auth,

        rememberInput.checked

          ? sdk.browserLocalPersistence

          : sdk.browserSessionPersistence

      );


      // =========================================
      // BESTEHENDES KONTO ANMELDEN
      // =========================================

      if (!create) {

        await sdk.signInWithEmailAndPassword(

          auth,

          email,

          password

        );

        return;

      }


      // =========================================
      // NEUES BENUTZERKONTO ERSTELLEN
      // =========================================

      const { user } =

        await sdk.createUserWithEmailAndPassword(

          auth,

          email,

          password

        );


      assertCurrent(user);


      // =========================================
      // AUTOMATISCHE BESTÄTIGUNGSMAIL
      // =========================================

      try {

        await sdk.sendEmailVerification(user);


        if (auth.currentUser === user) {

          notify(

            'Konto erstellt. Prüfe dein Postfach.',

            'success'

          );

        }


      } catch {

        // Die Registrierung kann erfolgreich
        // gewesen sein, obwohl der Versand
        // der Bestätigungsmail fehlschlägt.

        notify(

          'Konto erstellt. Sende den Bestätigungslink später erneut.',

          'error'

        );

      }

    }

  );

};


// =========================================
// 16. PASSWORT ZURÜCKSETZEN
// =========================================

resetButton.onclick = () => {

  if (!emailInput.reportValidity()) {

    return;

  }


  perform(

    'Anfrage wird gesendet …',

    async () => {

      try {

        await sdk.sendPasswordResetEmail(

          auth,

          emailInput.value.trim()

        );


      } catch (error) {

        // Keine unnötige Auskunft darüber,
        // ob ein bestimmtes Konto existiert.

        if (

          error.code !== 'auth/user-not-found'

        ) {

          throw error;

        }

      }


      notify(

        'Falls ein Konto besteht, erhältst du eine E-Mail zum Zurücksetzen.'

      );

    }

  );

};


// =========================================
// 17. BESTÄTIGUNGSMAIL ERNEUT SENDEN
// =========================================

sendMail.onclick = () => perform(

  'Sende Bestätigungslink …',

  async () => {

    const user = auth.currentUser;


    assertCurrent(user);


    await sdk.sendEmailVerification(user);


    notify(

      'Bestätigungslink gesendet. Prüfe auch den Spamordner.',

      'success'

    );

  }

);


// =========================================
// 18. E-MAIL-VERIFIZIERUNG ÜBERPRÜFEN
// =========================================

field('check-mail').onclick = () => perform(

  'Prüfe E-Mail …',

  async () => {

    const user = auth.currentUser;


    assertCurrent(user);


    // Aktuelle Benutzerinformationen
    // direkt von Firebase neu laden.

    await sdk.reload(user);


    assertCurrent(user);


    showUser(user);


    notify(

      user.emailVerified

        ? 'Bestätigung erfolgreich.'

        : 'Bestätigung steht noch aus.'

    );

  }

);


// =========================================
// 19. BENUTZER ABMELDEN
// =========================================

logoutButton.onclick = () => perform(

  'Abmeldung läuft …',

  async () => {

    await sdk.signOut(auth);


    notify(

      'Abgemeldet. Lokale Lernstände bleiben im Browser.'

    );

  }

);


// =========================================
// 20. BENUTZERKONTO LÖSCHEN
// =========================================

async function removeAccount(user) {

  // =========================================
  // FIRESTORE LADEN
  // =========================================

  const fs = await import(

    'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'

  );


  assertCurrent(user);


  // Nach der erneuten Passwortprüfung
  // einen aktuellen Anmeldetoken anfordern.

  await user.getIdToken(true);


  assertCurrent(user);


  // =========================================
  // PERSÖNLICHES CLOUD-DOKUMENT ERMITTELN
  // =========================================

  const db = fs.getFirestore(auth.app);


  const ref = fs.doc(

    db,

    'studyproSync',

    user.uid

  );


  // =========================================
  // CLOUD-LERNSTAND ENTFERNEN
  // =========================================

  // Bei einem fehlgeschlagenen Cloud-Zugriff
  // wird die Kontolöschung abgebrochen.

  await fs.runTransaction(

    db,

    async tx => {

      const snap = await tx.get(ref);


      assertCurrent(user);


      if (snap.exists()) {

        tx.delete(ref);

      }

    }

  );


  // =========================================
  // FIREBASE-ANMELDEKONTO LÖSCHEN
  // =========================================

  try {

    assertCurrent(user);


    await sdk.deleteUser(user);


  } catch {

    return notify(

      'Cloud-Dokument entfernt oder leer. Kontolöschung nicht bestätigt. Lokale Daten bleiben erhalten.',

      'error'

    );

  }


  // =========================================
  // ZUGEHÖRIGE LOKALE DATEN ENTFERNEN
  // =========================================

  const key = 'studypro-v2:konto:' + user.uid;


  try {

    // Ausschließlich die Daten dieses Kontos
    // entfernen. Gastprofile und andere Konten
    // bleiben erhalten.

    for (const entry of [

      key,

      key + ':sync-v1',

      'studypro:before-v1:' + key

    ]) {

      localStorage.removeItem(entry);

    }


    notify(

      'Konto und lokale Kontodaten dieses Browsers gelöscht.',

      'success'

    );


  } catch {

    notify(

      'Konto gelöscht. Lokale Daten konnten nicht vollständig entfernt werden.',

      'error'

    );

  }

}


// =========================================
// 21. SICHERHEITSÄNDERUNGEN AUSFÜHREN
// =========================================

security.onsubmit = event => {

  event.preventDefault();


  const user = auth.currentUser;


  if (!user || busy) {

    return;

  }


  const mode = operation.value;

  const password = currentPass.value;

  const replacement = nextPass.value;

  const email = nextEmail.value.trim();


  // =========================================
  // NEUES PASSWORT ÜBERPRÜFEN
  // =========================================

  if (

    mode === 'password' &&

    (

      replacement.length < 8 ||

      replacement === password

    )

  ) {

    return notify(

      'Nutze ein anderes Passwort mit mindestens acht Zeichen.',

      'error'

    );

  }


  // =========================================
  // KONTOLÖSCHUNG BESTÄTIGEN
  // =========================================

  if (mode === 'delete') {

    if (word.value.trim() !== 'LÖSCHEN') {

      return notify(

        'Gib LÖSCHEN ein.',

        'error'

      );

    }


    if (

      !confirm(

        'Konto ' +

        user.email +

        ' und alle zugehörigen Lernprofile in der Cloud und diesem Browser endgültig löschen?'

      )

    ) {

      return;

    }

  }


  perform(

    'Prüfe aktuelles Passwort …',

    async () => {


      // =========================================
      // ERNEUTE AUTHENTIFIZIERUNG
      // =========================================

      const credential =

        sdk.EmailAuthProvider.credential(

          user.email,

          password

        );


      currentPass.value = '';

      nextPass.value = '';

      word.value = '';


      hidePasswords();


      await sdk.reauthenticateWithCredential(

        user,

        credential

      );


      assertCurrent(user);


      // =========================================
      // KONTO LÖSCHEN
      // =========================================

      if (mode === 'delete') {

        if (!dialog.open) {

          return;

        }


        notify(

          'Kontodaten werden gelöscht …'

        );


        const close = dialog.querySelector(

          'form[method="dialog"] button'

        );


        const preventClose = event =>

          event.preventDefault();


        close.disabled = true;


        dialog.addEventListener(

          'cancel',

          preventClose

        );


        try {

          await removeAccount(user);


        } finally {

          close.disabled = false;


          dialog.removeEventListener(

            'cancel',

            preventClose

          );

        }


      // =========================================
      // PASSWORT ÄNDERN
      // =========================================

      } else if (mode === 'password') {

        await sdk.updatePassword(

          user,

          replacement

        );


        notify(

          'Passwort geändert.',

          'success'

        );


      // =========================================
      // E-MAIL-ADRESSE ÄNDERN
      // =========================================

      } else if (mode === 'email') {

        await sdk.verifyBeforeUpdateEmail(

          user,

          email

        );


        notify(

          'Bestätige die neue Adresse über den Link. Melde dich danach gegebenenfalls neu an.'

        );

      }

    }

  );

};


// =========================================
// 22. FIREBASE INITIALISIEREN
// =========================================

async function startAccounts() {

  notify(

    'Kontosystem wird geladen …'

  );


  try {

    // =========================================
    // FIREBASE-MODULE LADEN
    // =========================================

    const [

      appSdk,

      authSdk

    ] = await Promise.all([

      import(

        'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'

      ),

      import(

        'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'

      )

    ]);


    sdk = authSdk;


    // Bestehende Firebase-Konfiguration
    // aus dem Dateianfang verwenden.

    const app = appSdk.initializeApp(

      firebaseConfig

    );


    // =========================================
    // ANMELDESITZUNG INITIALISIEREN
    // =========================================

    auth = sdk.initializeAuth(

      app,

      {

        persistence: [

          sdk.browserLocalPersistence,

          sdk.browserSessionPersistence

        ]

      }

    );


    // Deutsche Firebase-Nachrichten verwenden.

    auth.languageCode = 'de';


    // =========================================
    // ANMELDESTATUS ÜBERWACHEN
    // =========================================

    sdk.onAuthStateChanged(

      auth,

      user => {

        // Sensible Eingaben zurücksetzen.

        clearPrivateFields();


        // Benutzerinformationen aktualisieren.

        showUser(user);


        rememberInput.checked = false;


        // Anmeldung und Kontoverwaltung
        // abhängig vom aktuellen Status anzeigen.

        form.hidden = Boolean(user);

        session.hidden = !user;


        openButton.textContent = user

          ? 'Mein Konto'

          : 'Anmelden';


        notify('');


        if (!user) {

          emailInput.value = '';

          setMode(false);

        }


        // =========================================
        // SCRIPT.JS UND SYNC.JS INFORMIEREN
        // =========================================

        // Die bestehende Schnittstelle bleibt
        // vollständig erhalten.

        window.dispatchEvent(

          new CustomEvent(

            'studypro-account-changed',

            {

              detail: {

                uid: user?.uid || null

              }

            }

          )

        );

      }

    );


  } catch (error) {

    notify(

      error.code

        ? errorMessage(error)

        : 'Kontosystem nicht erreichbar. Prüfe deine Verbindung und lade neu.',

      'error'

    );

  }

}


// =========================================
// 23. KONTOSYSTEM STARTEN
// =========================================

startAccounts();
