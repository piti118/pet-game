/* Starts everything. Updates come first, so a version that fails to start can still be replaced by a fixed one. */
import { $ } from './dom.js';
import { loadPacks } from './exercises.js';
import { setIdleCheck, startUpdates } from './updates.js';

startUpdates();
loadPacks()
  .then(() => import('./app.js'))
  .then((app) => {
    setIdleCheck(app.isIdle);
    document.body.dataset.ready = '1';
  })
  .catch((error) => {
    console.error(error);
    $('ui').className = 'off';
    $('say').textContent = document.createElement('canvas').getContext('webgl')
      ? 'Something went wrong. Close the game and open it again'
      : 'This phone or browser cannot show 3D';
  });
