// Google Identity Services sign-in (basic profile only: openid, email, profile).
import { CONFIG } from './config.js';

const STORAGE_KEY = 'kasatria.user';

function decodeJwtPayload(token) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function waitForGis(timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    (function check() {
      if (window.google?.accounts?.id) return resolve(window.google);
      if (Date.now() - started > timeoutMs) {
        return reject(new Error('Google Sign-In could not be loaded. Check your connection or ad blocker.'));
      }
      setTimeout(check, 100);
    })();
  });
}

/** Returns the stored signed-in user if their ID token has not expired. */
export function getUser() {
  try {
    const user = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    return user && user.exp * 1000 > Date.now() ? user : null;
  } catch {
    return null;
  }
}

/** Renders the Google button into `buttonEl`; calls `onSignIn(user)` after a successful sign-in. */
export async function initAuth(buttonEl, onSignIn) {
  const google = await waitForGis();
  google.accounts.id.initialize({
    client_id: CONFIG.CLIENT_ID,
    auto_select: false,
    callback: ({ credential }) => {
      const p = decodeJwtPayload(credential);
      const user = { name: p.name, email: p.email, picture: p.picture, exp: p.exp };
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user)); } catch { /* private mode */ }
      onSignIn(user);
    },
  });
  google.accounts.id.renderButton(buttonEl, {
    theme: 'filled_blue',
    size: 'large',
    text: 'signin_with',
    shape: 'rectangular',
    logo_alignment: 'left',
    width: 240,
  });
}

export function signOut() {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  window.google?.accounts?.id?.disableAutoSelect();
}
