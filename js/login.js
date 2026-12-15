// Sign-in page (index.html).

import { DEMO, getUser, signIn } from './data.js';
import { showDemoBanner } from './common.js';

// Already signed in? Go straight to the log page.
if (await getUser()) location.replace('log.html');

showDemoBanner();

const form = document.getElementById('login-form');
const status = document.getElementById('status');
const button = form.querySelector('button');

if (DEMO) status.textContent = 'Demo mode: any email and password will work.';

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  button.disabled = true;
  status.className = 'status';
  status.textContent = 'Signing in…';
  try {
    await signIn(form.email.value.trim(), form.password.value);
    location.replace('log.html');
  } catch (err) {
    status.className = 'status error';
    status.textContent = err.message === 'Invalid login credentials'
      ? 'Wrong email or password.'
      : `Couldn't sign in: ${err.message}`;
    button.disabled = false;
  }
});
