/* Small pictures used inside the care games. */
const svg = (p, c = '#e8344e') => `<svg viewBox="0 0 32 32" fill="${c}" aria-hidden="true">${p}</svg>`;
const IC = {
  pet: svg('<path d="M16 27C2 17 5 6 11 6c3 0 5 3 5 5 0-2 2-5 5-5 6 0 9 11-5 21z"/>'),
  feed: svg(
    '<path d="M16 29C7 24 4 15 8 11c3-3 13-3 16 0 4 4 1 13-8 18z"/><path d="M16 11 8 6l6 0 2-4 2 4 6 0z" fill="#6fae58"/>',
  ),
  torch: svg(
    '<path d="M16 2c6 6 8 9 8 13a8 8 0 0 1-16 0c0-4 2-7 8-13z"/><path d="M16 10c3 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1-4 4-7z" fill="#ffe27a"/><path d="M11 24h10l-2 7h-6z" fill="#b9793f"/>',
    '#ff8a1f',
  ),
  bath: svg('<path d="M16 3c6 8 9 12 9 17a9 9 0 0 1-18 0c0-5 3-9 9-17z"/>', '#3f9be0'),
  play: svg('<path d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>', '#f2a900'),
  sleep: svg('<path d="M20 3a13 13 0 1 0 9 19A12 12 0 0 1 20 3z"/>', '#6a4fb0'),
  room: svg(
    '<rect x="2" y="4" width="28" height="24" rx="6"/><path d="m11 8 1.6 3.6 4 .4-3 2.8.8 4-3.4-2-3.4 2 .8-4-3-2.8 4-.4zM22 15l1 2.2 2.4.3-1.800 1.700.5 2.400-2.100-1.200-2.100 1.200.5-2.400-1.800-1.700 2.400-.3z" fill="#ffd34d"/>',
    '#6a5bc0',
  ),
  quilt: svg(
    '<rect x="3" y="5" width="26" height="22" rx="5"/><path d="M3 12h26M3 20h26M12 5v22M20 5v22" stroke="#fff" stroke-width="2"/>',
    '#7fb2f0',
  ),
  broom: svg(
    '<path d="M22 2 14 15" stroke="#a9713f" stroke-width="4" stroke-linecap="round"/><path d="m8 13 11 7-5 10L2 23z" fill="#ffc21f"/>',
  ),
  roomy: svg(
    '<path d="M3 14h26v14H3z" fill="#8fd17a"/><path d="M7 6h18v10H7z" fill="#fff0d2" stroke="#8fd17a" stroke-width="2"/><path d="M12 20h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  ),
  tooth: svg(
    '<path d="M8 4c4-1 5 1 8 1s4-2 8-1c5 2 4 9 2 13-1 4-1 11-4 11s-2-8-6-8-3 8-6 8-3-7-4-11C4 13 3 6 8 4z" stroke="#3f9be0" stroke-width="2"/>',
    '#fff',
  ),
  book: svg(
    '<path d="M16 7C12 4 6 4 2 6v20c4-2 10-2 14 1 4-3 10-3 14-1V6c-4-2-10-2-14 1z"/><path d="M16 7v20" stroke="#fff" stroke-width="2"/>',
    '#6a5bc0',
  ),
  gift: svg(
    '<path d="M4 13h24v15H4z"/><path d="M2 8h28v6H2z" fill="#ff8fa3"/><path d="M14 8h4v20h-4z" fill="#ffd34d"/><path d="M16 8C8 8 8 1 12 2c3 .5 4 6 4 6s1-5.500 4-6c4-1 4 6-4 6z" fill="#ffd34d"/>',
  ),
  paw: svg(
    '<ellipse cx="16" cy="21" rx="8" ry="7"/><circle cx="6" cy="14" r="3.4"/><circle cx="12" cy="7" r="3.6"/><circle cx="20" cy="7" r="3.6"/><circle cx="26" cy="14" r="3.4"/>',
  ),
  cookie: svg(
    '<circle cx="16" cy="16" r="13"/><g fill="#7a4526"><circle cx="11" cy="12" r="2.4"/><circle cx="20" cy="10" r="2.2"/><circle cx="21" cy="19" r="2.6"/><circle cx="12" cy="21" r="2.2"/></g>',
    '#dfa25e',
  ),
  bell: svg(
    '<path d="M4 23a12 12 0 0 1 24 0z"/><path d="M3 25h26v3H3z"/><circle cx="16" cy="8" r="2.6"/>',
    '#fff',
  ),
  star1: svg('<path d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>', '#fff0a8'),
  sailor: svg(
    '<path d="M5 15c0-8 22-8 22 0z" fill="#fff" stroke="#3f7fd0" stroke-width="2"/><path d="M4 15h24v7H4z"/>',
    '#3f7fd0',
  ),
  wings: svg(
    '<path d="M15 24C2 24 1 12 4 6c5 1 11 7 11 18zM17 24c13 0 14-12 11-18-5 1-11 7-11 18z"/>',
    '#c9a0f0',
  ),
  flower: svg(
    '<g><circle cx="16" cy="8" r="5"/><circle cx="24" cy="14" r="5"/><circle cx="21" cy="23" r="5"/><circle cx="11" cy="23" r="5"/><circle cx="8" cy="14" r="5"/></g><circle cx="16" cy="16" r="4" fill="#ffc21f"/>',
    '#ff8fb0',
  ),
  home: svg('<path d="M16 4 3 15h4v12h7v-8h4v8h7V15h4z"/>'),
  itch: svg(
    '<path d="M16 16c0-3 5-2 5 1 0 5-9 6-10 0-1-8 11-11 15-3 4 10-6 16-14 13" fill="none" stroke="#e8344e" stroke-width="3.5" stroke-linecap="round"/>',
  ),
  soap: svg(
    '<circle cx="11" cy="19" r="8"/><circle cx="22" cy="13" r="6"/><circle cx="23" cy="24" r="4"/>',
    '#f59ab0',
  ),
  shower: svg(
    '<path d="M5 14h16l3 6H2z"/><path d="M13 13 24 2l4 3-9 9z"/><path d="M5 23v5M12 23v6M19 23v5" stroke="#3f9be0" stroke-width="2.5" stroke-linecap="round"/>',
    '#3f9be0',
  ),
  bow: svg(
    '<path d="M16 16 4 8v16zM16 16l12-8v16z" stroke="#e8344e" stroke-width="3" stroke-linejoin="round"/><circle cx="16" cy="16" r="4" fill="#ffb3c0"/>',
  ),
  specs: svg(
    '<circle cx="9" cy="16" r="6"/><circle cx="23" cy="16" r="6"/><path d="M14 15h4"/>',
    '#cbe8ff',
  ).replace('fill=', 'stroke="#6a4fb0" stroke-width="3" fill='),
  scarf: svg(
    '<path d="M4 9h24v7H4z"/><path d="M18 14h7v14h-7z"/><path d="M18 22h7" stroke="#fff" stroke-width="2.5"/>',
    '#3fa08a',
  ),
  crown: svg(
    '<path d="M4 26V9l7 7 5-11 5 11 7-7v17z"/><circle cx="16" cy="20" r="2.5" fill="#e8344e"/>',
    '#f2b300',
  ),
  wand: svg(
    '<circle cx="13" cy="11" r="8" fill="#d6f1ff" stroke="#3f9be0" stroke-width="3"/><path d="m18 18 9 11" stroke="#3f9be0" stroke-width="4" stroke-linecap="round"/>',
  ),
  rain: svg(
    '<g fill="none" stroke-width="4"><path d="M4 26a12 12 0 0 1 24 0" stroke="#f0506a"/><path d="M8 26a8 8 0 0 1 16 0" stroke="#ffc21f"/><path d="M12 26a4 4 0 0 1 8 0" stroke="#3f9be0"/></g>',
  ),
  tilt: svg('<rect x="10" y="3" width="13" height="24" rx="3" transform="rotate(18 16 15)"/>', '#6a4fb0'),
  mic: svg(
    '<path d="M3 11h15a4 4 0 1 0-4-4M3 17h22a4 4 0 1 1-4 4M3 23h11a3 3 0 1 1-3 3" fill="none" stroke="#3f9be0" stroke-width="3" stroke-linecap="round"/>',
  ),
  towel: svg(
    '<rect x="6" y="5" width="20" height="22" rx="4"/><path d="M6 20h20v3H6z" fill="#fff"/>',
    '#f2a900',
  ),
};

export { IC };
