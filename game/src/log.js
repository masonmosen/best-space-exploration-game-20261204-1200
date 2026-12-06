// log.js — the discovery log and the message feed.
// The log is the game's memory: every surveyed planet writes one entry, and the
// panel on the right of the screen shows it. The feed is the short-lived line at
// the bottom that answers the player's last action.

export function createLog() {
  return {
    feed: '',
    feedUntil: 0,
  };
}

export function say(log, text, nowSeconds, seconds = 4) {
  log.feed = text;
  log.feedUntil = nowSeconds + seconds;
}

export function feedText(log, nowSeconds) {
  return nowSeconds < log.feedUntil ? log.feed : '';
}

export function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(minutes)}:${pad(seconds)}`;
}
