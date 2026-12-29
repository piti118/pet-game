/* The build writes the real version here: when it was made (UTC) and from which commit.
   'dev' also turns the offline copy off while working on the game. */
export const VERSION = 'dev';

/** '2026-12-29T0055-0d8977c' in words a parent can compare between phones, in the phone's own time. */
export const versionName = (version = VERSION) => {
  const [, y, m, d, hour, minute, commit] = version.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d)(\d\d)-(\w+)$/) || [];
  if (!commit) return version;
  const made = new Date(Date.UTC(y, m - 1, d, hour, minute));
  const words = made.toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${words} (${commit})`;
};
