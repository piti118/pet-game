/* Adding the game to the Home Screen. On an iPhone that is a separate app with its own storage. */
export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isPhone = () => matchMedia('(pointer: coarse)').matches;

/* Android offers a button for it; an iPhone never does, so parents get words there instead. */
let offer = null;
let tell = () => {};
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  offer = e;
  tell();
});
export const onInstallable = (f) => {
  tell = f;
};
export const install = {
  available: () => !!offer,
  async ask() {
    await offer?.prompt();
    offer = null;
  },
};
