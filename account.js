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

openButton.addEventListener('click', () => {
  dialog.showModal();
  if (!form.hidden) emailInput.focus();
});

dialog.addEventListener('close', () => {
  passwordInput.value = '';
});

modeButton.addEventListener('click', () => {
  setMode(!registering);
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!auth || busy) return;

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  setBusy(true);
  message.textContent = registering
    ? 'Konto wird erstellt …'
    : 'Anmeldung läuft …';

  try {ü
       await sdk.setPersistence(
  auth,
  rememberInput.checked
    ? sdk.browserLocalPersistence
    : sdk.browserSessionPersistence
);
    if (registering) {
      await sdk.createUserWithEmailAndPassword(auth, email, password);
    } else {
      await sdk.signInWithEmailAndPassword(auth, email, password);
    }

    passwordInput.value = '';
    message.textContent = 'Du bist angemeldet.';
  } catch (error) {
    message.textContent = errorMessage(error);
  } finally {
    setBusy(false);
  }
});

resetButton.addEventListener('click', async () => {
  if (!auth || busy || !emailInput.reportValidity()) return;

  setBusy(true);
  try {
    await sdk.sendPasswordResetEmail(auth, emailInput.value.trim());
    message.textContent =
      'Wenn ein Konto zu dieser Adresse existiert, erhältst du eine E-Mail zum Zurücksetzen.';
  } catch (error) {
    message.textContent = error.code === 'auth/user-not-found'
      ? 'Wenn ein Konto zu dieser Adresse existiert, erhältst du eine E-Mail zum Zurücksetzen.'
      : errorMessage(error);
  } finally {
    setBusy(false);
  }
});

logoutButton.addEventListener('click', async () => {
  if (!auth || busy) return;

  setBusy(true);
  try {
    await sdk.signOut(auth);
    message.textContent = 'Du bist abgemeldet.';
  } catch (error) {
    message.textContent = errorMessage(error);
  } finally {
    setBusy(false);
  }
});

async function startAccounts() {
  if (firebaseConfig.apiKey === 'DEIN_API_KEY') {
    message.textContent =
      'Die Anmeldung ist noch nicht eingerichtet. Trage die Firebase-Web-Konfiguration in account.js ein.';
    return;
  }

  message.textContent = 'Kontosystem wird geladen …';

  try {
    const [appSdk, authSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')
    ]);

    sdk = authSdk;
    const app = appSdk.initializeApp(firebaseConfig);

    auth = sdk.initializeAuth(app, {
     persistence: [
  sdk.browserLocalPersistence,
  sdk.browserSessionPersistence
]
    });

    auth.languageCode = 'de';

    sdk.onAuthStateChanged(auth, user => {
      passwordInput.value = '';
      address.textContent = user?.email || '';
      rememberInput.checked = false;
      form.hidden = Boolean(user);
      session.hidden = !user;
      openButton.textContent = user ? 'Mein Konto' : 'Anmelden';

      if (user) {
        message.textContent = '';
      } else {
        emailInput.value = '';
        setMode(false);
      }

      window.dispatchEvent(new CustomEvent('studypro-account-changed', {
        detail: { uid: user?.uid || null }
      }));
    });
  } catch (error) {
    message.textContent = error.code
      ? errorMessage(error)
      : 'Das Kontosystem konnte nicht geladen werden. Prüfe deine Internetverbindung und lade die Seite erneut.';
  }
}

startAccounts();
