/* Every picture the app draws: icons, furniture and rooms. */
const pic = (p, c) =>
  `<svg class="p" viewBox="0 0 32 32" fill="${c || '#d9263f'}" aria-hidden="true">${p}</svg>`;
const ICON = {
  flour: pic(
    '<path d="M8 6h16l2 22H6z" fill="#fff" stroke="#d9c4b4" stroke-width="1.5"/><path d="M8 6h16l-1 5H9z" fill="#f3dfc6"/><circle cx="16" cy="20" r="5" fill="#ffb3c0"/>',
  ),
  egg: pic(
    '<path d="M16 4c5 0 9 9 9 15a9 9 0 0 1-18 0c0-6 4-15 9-15z" fill="#ffd9b0"/><path d="M12 11c-1 2-2 4-2 7" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none"/>',
  ),
  butter: pic(
    '<path d="M3 14 9 9h20v10l-5 5H3z" fill="#ffd95c"/><path d="M3 14h21v10H3z" fill="#ffe99a"/><path d="M10 14h5v10h-5z" fill="#fff"/>',
  ),
  milk: pic(
    '<path d="M12 3h8v6l3 5v13a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V14l3-5z" fill="#fff" stroke="#b9cbe6" stroke-width="1.5"/><path d="M12 3h8v4h-8zM9 17h14v7H9z" fill="#7fb2f0"/>',
  ),
  cookies: pic(
    '<circle cx="16" cy="16" r="13" fill="#e0a05a"/><g fill="#6b3a2c"><circle cx="11" cy="11" r="2"/><circle cx="20" cy="10" r="2"/><circle cx="22" cy="19" r="2"/><circle cx="14" cy="22" r="2"/><circle cx="15" cy="16" r="1.6"/></g>',
  ),
  pancakes: pic(
    '<ellipse cx="16" cy="24" rx="13" ry="5" fill="#c98540"/><ellipse cx="16" cy="19" rx="13" ry="5" fill="#e9ab62"/><ellipse cx="16" cy="14" rx="13" ry="5" fill="#f6c987"/><path d="M12 9h8v5h-8z" fill="#ffe07a"/>',
  ),
  cupcakes: pic(
    '<path d="M7 17h18l-3 12H10z" fill="#ff8fb0"/><path d="M5 18c-1-6 5-6 5-9 2-5 10-5 12 0 0 3 6 3 5 9z" fill="#fff0d2" stroke="#e8c9a0"/><circle cx="16" cy="5" r="3"/>',
  ),
  market: pic(
    '<path d="M5 14h3v15H5zM24 14h3v15h-3z" fill="#a9713f"/><path d="M4 19h24v6H4z" fill="#ffd99a"/><path d="M4 4h24l3 9H1z"/><path d="M10 4h4v9H8zM18 4h4l2 9h-6z" fill="#fff"/><circle cx="12" cy="17" r="3" fill="#e0a05a"/><circle cx="20" cy="17" r="3" fill="#ff8fb0"/>',
  ),
  berry: pic(
    '<path d="M16 29C7 24 4 15 8 11c3-3 13-3 16 0 4 4 1 13-8 18z"/><path d="M16 11 8 6l6 0 2-4 2 4 6 0z" fill="#5d9c4a"/><g fill="#ffd9a0"><circle cx="12" cy="16" r="1"/><circle cx="19" cy="15" r="1"/><circle cx="16" cy="21" r="1"/></g>',
  ),
  rice: pic(
    '<path d="M16 4c3 0 13 16 12 20s-22 4-24 0S13 4 16 4z" fill="#fff" stroke="#d9c4b4" stroke-width="1.500"/><path d="M11 18h10v9H11z" fill="#2f4a3a"/>',
  ),
  lemon: pic(
    '<path d="M4 17c1-9 9-12 16-10 3 0 5-2 8-1 0 3 0 5-1 8-2 9-10 13-18 10-2 2-4 2-5 0 0-2 1-3 1-3z" fill="#ffd93b"/><path d="M10 13c3-3 6-3 9-2" stroke="#fff6b8" stroke-width="2.500" fill="none" stroke-linecap="round"/>',
  ),
  broc: pic(
    '<path d="M12 18h8l-1 11h-6z" fill="#b5d98c"/><g fill="#55a344"><circle cx="9" cy="14" r="6"/><circle cx="23" cy="14" r="6"/><circle cx="16" cy="9" r="7"/><circle cx="16" cy="17" r="5"/></g>',
  ),
  blue: pic(
    '<circle cx="11" cy="20" r="8" fill="#6a55c8"/><circle cx="22" cy="19" r="8" fill="#7f6be0"/><circle cx="16" cy="10" r="7" fill="#5a46b4"/><path d="m16 7 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#cfc4ff"/>',
  ),
  carrot: pic(
    '<path d="M9 10c5-4 11-1 11 4 0 6-10 14-14 15-2-2 0-14 3-19z" fill="#ff8a2b" transform="rotate(12 16 16)"/><path d="M17 11c0-5 3-8 5-8 0 3 0 4-1 5 3-2 6-2 7 0-2 2-6 4-9 5z" fill="#5d9c4a"/>',
  ),
  rain: pic(
    '<rect x="3" y="13" width="26" height="14" rx="7" fill="#ff9fc0"/><path d="M8 13h5v14H8z" fill="#ffd36b"/><path d="M13 13h5v14h-5z" fill="#a8e08f"/><path d="M18 13h5v14h-5z" fill="#9fd4ff"/><circle cx="10" cy="7" r="4" fill="#cdb4ff"/><circle cx="19" cy="6" r="3" fill="#ffd36b"/>',
  ),
  specs: pic(
    '<g fill="#cbe8ff" stroke="#6a4fb0" stroke-width="3"><circle cx="9" cy="16" r="6"/><circle cx="23" cy="16" r="6"/><path d="M14 15h4"/></g>',
  ),
  tie: pic(
    '<path d="M16 16 3 9v14zM16 16l13-7v14z" fill="#4dabf7" stroke="#4dabf7" stroke-width="3" stroke-linejoin="round"/><g fill="#fff"><circle cx="8" cy="14" r="1.5"/><circle cx="7" cy="19" r="1.5"/><circle cx="24" cy="14" r="1.5"/><circle cx="25" cy="19" r="1.5"/></g><circle cx="16" cy="16" r="4" fill="#2f86d6"/>',
  ),
  party: pic(
    '<path d="m16 5 10 23H6z" fill="#ffb3cf" stroke="#ffb3cf" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="5" r="4" fill="#ffd34d"/><circle cx="14" cy="15" r="2" fill="#9fd4ff"/><circle cx="19" cy="19" r="2" fill="#a9e6b0"/><circle cx="12" cy="23" r="2" fill="#cdb4ff"/><circle cx="20" cy="25" r="2" fill="#ffe58a"/>',
  ),
  hearts2: pic(
    '<path d="M9 23C1 17 2 10 6 10c2 0 3 1.500 3 3 0-1.500 1-3 3-3 4 0 5 7-3 13zM23 23c-8-6-7-13-3-13 2 0 3 1.500 3 3 0-1.500 1-3 3-3 4 0 5 7-3 13z" fill="#ffd3df" stroke="#ff5f8a" stroke-width="2.500"/><path d="M14 13h4" stroke="#ff5f8a" stroke-width="2.500"/>',
  ),
  ears: pic(
    '<path d="M4 29c0-14 24-14 24 0" fill="none" stroke="#ff9fc0" stroke-width="3"/><g fill="#fff" stroke="#e6cdd4"><ellipse cx="11" cy="12" rx="4.500" ry="10" transform="rotate(-8 11 12)"/><ellipse cx="21" cy="12" rx="4.500" ry="10" transform="rotate(8 21 12)"/></g><g fill="#ffb3cf"><ellipse cx="11" cy="13" rx="2" ry="6.500" transform="rotate(-8 11 13)"/><ellipse cx="21" cy="13" rx="2" ry="6.500" transform="rotate(8 21 13)"/></g>',
  ),
  phones: pic(
    '<path d="M5 20C5 1 27 1 27 20" fill="none" stroke="#6a5bc0" stroke-width="3.500"/><rect x="2" y="16" width="8" height="13" rx="4" fill="#8f7fe0"/><rect x="22" y="16" width="8" height="13" rx="4" fill="#8f7fe0"/>',
  ),
  cape: pic(
    '<path d="M9 5h14l5 22c-4 3-6-1-8 1s-6 2-8 0-4 2-8-1z" fill="#e8506a"/><circle cx="10" cy="6" r="3" fill="#ffd34d"/><circle cx="22" cy="6" r="3" fill="#ffd34d"/>',
  ),
  rwings: pic(
    '<g stroke-width="3.500" stroke-linecap="round" fill="none"><path d="M14 20 5 5M18 20l9-15" stroke="#ff9fc0"/><path d="m14 21-11-10M18 21l11-10" stroke="#ffc48a"/><path d="M14 22 2 17M18 22l12-5" stroke="#f3d24e"/><path d="M14 23 4 23M18 23h10" stroke="#8fd69a"/><path d="m14 25-7 3M18 25l7 3" stroke="#8fcbff"/></g>',
  ),
  tiara: pic(
    '<path d="M4 24c4-6 20-6 24 0" fill="none" stroke="#f2b300" stroke-width="4" stroke-linecap="round"/><path d="m16 4 2.200 5 5.500.6-4 3.700 1.100 5.400-4.800-2.700-4.800 2.700 1.100-5.400-4-3.700 5.500-.6z" fill="#ff9fc0"/><circle cx="6" cy="17" r="3" fill="#9fd4ff"/><circle cx="26" cy="17" r="3" fill="#cdb4ff"/>',
  ),
  play: pic(
    '<path d="M6 29V13a10 10 0 0 1 20 0v16z" fill="#8f7fe0"/><path d="M10 29V14a6 6 0 0 1 12 0v15z" fill="#ffe9b8"/><path d="m16 12 1.700 3.600 3.900.4-2.900 2.700.8 3.900-3.500-2-3.500 2 .8-3.900-2.900-2.700 3.900-.4z" fill="#ff8fab"/>',
  ),
  garden: pic(
    '<circle cx="16" cy="16" r="14" fill="#a8dcfb"/><path d="M3.500 22a14 14 0 0 0 25 0c-7-5-18-5-25 0z" fill="#8fd07c"/><g fill="#ff8fb0"><circle cx="16" cy="9" r="3"/><circle cx="20" cy="12" r="3"/><circle cx="18.500" cy="16.500" r="3"/><circle cx="13.500" cy="16.500" r="3"/><circle cx="12" cy="12" r="3"/></g><circle cx="16" cy="13" r="2.600" fill="#ffd34d"/><path d="M16 19v6" stroke="#5d9c4a" stroke-width="2"/>',
  ),
  sky: pic(
    '<circle cx="16" cy="16" r="14" fill="#d9c6ff"/><g fill="none" stroke-width="2.600"><path d="M7 21a9 9 0 0 1 18 0" stroke="#ff9fc0"/><path d="M9.600 21a6.400 6.400 0 0 1 12.800 0" stroke="#ffd36b"/><path d="M12.200 21a3.800 3.800 0 0 1 7.600 0" stroke="#8fcbff"/></g><g fill="#fff"><circle cx="7" cy="22" r="4"/><circle cx="12" cy="23" r="3.500"/><circle cx="25" cy="22" r="4"/><circle cx="20" cy="23" r="3.500"/></g>',
  ),
  move: pic(
    '<path d="M16 2l5 6h-3v5h5v-3l6 6-6 6v-3h-5v5h3l-5 6-5-6h3v-5H9v3l-6-6 6-6v3h5V8h-3z" fill="#6a5bc0"/>',
  ),
  bag: pic(
    '<path d="M5 12h22l-2 17H7z" fill="#e2596e"/><path d="M11 14V9a5 5 0 0 1 10 0v5" fill="none" stroke="#a83248" stroke-width="2.500"/><path d="m16 15 1.500 3.200 3.500.4-2.600 2.400.7 3.500-3.100-1.800-3.100 1.800.7-3.500-2.600-2.400 3.500-.4z" fill="#ffd34d"/>',
  ),
  paper: pic(
    '<rect x="3" y="4" width="22" height="9" rx="3" fill="#8f7fe0"/><path d="M25 8h4v8H16v4" fill="none" stroke="#8494aa" stroke-width="2.500"/><rect x="13" y="19" width="6" height="11" rx="3" fill="#f2a900"/>',
  ),
  carpet: pic(
    '<path d="M4 9h24v15H4z" fill="#ffc3d0"/><path d="M4 9h8v5H4zM20 9h8v5h-8zM12 14h8v5h-8zM4 19h8v5H4zM20 19h8v5h-8z" fill="#ff8fab"/><path d="M6 24v4M11 24v4M16 24v4M21 24v4M26 24v4" stroke="#ff8fab" stroke-width="2"/>',
  ),
  check: pic(
    '<circle cx="16" cy="16" r="14" fill="#4f9d3f"/><path d="m9 16 5 5 9-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  star1: pic('<path d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffd34d"/>'),
  sailor: pic(
    '<path d="M5 15c0-8 22-8 22 0z" fill="#fff" stroke="#3f7fd0" stroke-width="2"/><path d="M4 15h24v7H4z" fill="#3f7fd0"/>',
  ),
  wings: pic(
    '<path d="M15 24C2 24 1 12 4 6c5 1 11 7 11 18zM17 24c13 0 14-12 11-18-5 1-11 7-11 18z" fill="#c9a0f0"/>',
  ),
  flower: pic(
    '<g fill="#ff8fb0"><circle cx="16" cy="8" r="5"/><circle cx="24" cy="14" r="5"/><circle cx="21" cy="23" r="5"/><circle cx="11" cy="23" r="5"/><circle cx="8" cy="14" r="5"/></g><circle cx="16" cy="16" r="4" fill="#ffc21f"/>',
  ),
  horn: pic(
    '<circle cx="7" cy="25" r="5" fill="#ff9fc0"/><circle cx="13" cy="22" r="5" fill="#ffe58a"/><circle cx="19" cy="22" r="5" fill="#9fd4ff"/><circle cx="25" cy="25" r="5" fill="#cdb4ff"/><path d="m16 1 5 20H11z" fill="#ffe9ac"/><path d="m14 9 5 3M13 14l7 3M12 18l8 3" stroke="#f0b43c" stroke-width="1.800"/>',
  ),
  dress: pic(
    '<path d="M11 3h10l1 9H10z" fill="#fff" stroke="#e7b7d2" stroke-width="1.500"/><path d="M10 12h12l3 6H7z" fill="#ff9fc0"/><path d="M7 18h18l2 5H5z" fill="#ffe58a"/><path d="M5 23h22l2 6H3z" fill="#9fd4ff"/><path d="m16 12-4-2v4zM16 12l4-2v4z" fill="#cdb4ff"/>',
  ),
  stars: pic(
    '<rect x="2" y="4" width="28" height="24" rx="6" fill="#5a4a9c"/><path d="m11 8 1.600 3.600 4 .4-3 2.800.8 4-3.400-2-3.400 2 .8-4-3-2.800 4-.4z" fill="#ffd34d"/><circle cx="23" cy="11" r="3" fill="#fff0b8"/><circle cx="22" cy="21" r="1.500" fill="#fff"/>',
  ),
  unicorn: pic(
    '<rect x="2" y="4" width="28" height="24" rx="6" fill="#efe0ff"/><g fill="none" stroke-width="3"><path d="M6 25a10 10 0 0 1 20 0" stroke="#ff9fc0"/><path d="M9 25a7 7 0 0 1 14 0" stroke="#ffd36b"/><path d="M12 25a4 4 0 0 1 8 0" stroke="#9fd4ff"/></g><circle cx="7" cy="25" r="3.500" fill="#fff"/><circle cx="25" cy="25" r="3.500" fill="#fff"/>',
  ),
  plainroom: pic(
    '<rect x="2" y="4" width="28" height="24" rx="6" fill="#ffb9c5"/><path d="M8 4h5v24H8zM19 4h5v24h-5z" fill="#ffd9df"/>',
  ),
  brush: pic(
    '<rect x="4" y="6" width="24" height="10" rx="5" fill="#c98a4b"/><path d="M7 16v8M11 16v9M16 16v9M21 16v9M25 16v8" stroke="#ff9fb0" stroke-width="3" stroke-linecap="round"/>',
  ),
  money: pic(
    '<rect x="2" y="8" width="28" height="17" rx="4" fill="#3f8f5b"/><circle cx="16" cy="16.500" r="5" fill="#dff3e2"/>',
  ),
  soap: pic(
    '<rect x="3" y="13" width="26" height="14" rx="7" fill="#f28aa5"/><rect x="7" y="16" width="18" height="6" rx="3" fill="#ffc4d2"/><circle cx="10" cy="8" r="4" fill="#cfeaff"/><circle cx="18" cy="6" r="3" fill="#cfeaff"/><circle cx="24" cy="9" r="2" fill="#cfeaff"/>',
  ),
  power: pic('<path d="M19 2 6 18h8l-2 12 14-17h-9z" fill="#f2a900"/>'),
  bubbles: pic(
    '<circle cx="12" cy="11" r="8" fill="#d6f1ff" stroke="#3f9be0" stroke-width="2.500"/><path d="m17 17 9 12" stroke="#3f9be0" stroke-width="4" stroke-linecap="round"/><circle cx="25" cy="8" r="4" fill="#d6f1ff" stroke="#3f9be0" stroke-width="1.500"/>',
  ),
  bow: pic(
    '<path d="M16 16 4 8v16zM16 16l12-8v16z" stroke="#d9263f" stroke-width="3" stroke-linejoin="round"/><circle cx="16" cy="16" r="4" fill="#ffb3c0"/>',
  ),
  scarf: pic(
    '<path d="M4 9h24v7H4z" fill="#2f8a76"/><path d="M18 14h7v14h-7z" fill="#3fa08a"/><path d="M18 22h7" stroke="#fff" stroke-width="2.500"/>',
  ),
  crown: pic('<path d="M4 26V9l7 7 5-11 5 11 7-7v17z" fill="#f2b300"/><circle cx="16" cy="20" r="2.500"/>'),
  math: pic(
    '<rect x="3" y="3" width="26" height="26" rx="7" fill="#6a5bc0"/><path d="M8 11h7M11.500 7.500v7M18 11h6M9 20l5 5M14 20l-5 5M18 21h6M18 25h6" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>',
  ),
  read: pic(
    '<path d="M16 7C12 4 6 4 2 6v20c4-2 10-2 14 1 4-3 10-3 14-1V6c-4-2-10-2-14 1z" fill="#3f9be0"/><path d="M16 7v20" stroke="#fff" stroke-width="2"/>',
  ),
  write: pic(
    '<rect x="4" y="3" width="20" height="26" rx="4" fill="#fff" stroke="#c9b3bb" stroke-width="2"/><path d="M8 10h12M8 15h8" stroke="#c9b3bb" stroke-width="2"/><path d="m14 24 1-5L26 8l4 4-11 11z" fill="#f2a900"/>',
  ),
  tidy: pic(
    '<path d="M3 14h26v14H3z" fill="#8fd17a"/><path d="M7 6h18v10H7z" fill="#fff0d2" stroke="#6fb05c" stroke-width="2"/><path d="M12 20h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  ),
  help: pic(
    '<path d="M22 2 14 15" stroke="#a9713f" stroke-width="4" stroke-linecap="round"/><path d="m8 13 11 7-5 10L2 23z" fill="#f2a900"/>',
  ),
  shirt: pic(
    '<path d="M11 4 2 9l3 8 4-2v14h14V15l4 2 3-8-9-5c-2 4-8 4-10 0z" fill="#e2596e"/><path d="m16 14 1.500 3 3.500.4-2.500 2.300.7 3.300-3.200-1.700-3.200 1.700.7-3.300-2.500-2.300 3.500-.4z" fill="#fff"/>',
  ),
  bath: pic(
    '<path d="M3 16h26c0 8-3 12-8 12H11c-5 0-8-4-8-12z" fill="#6fb6ea"/><path d="M25 15V7a3 3 0 0 0-6 0" fill="none" stroke="#8494aa" stroke-width="2.500"/><circle cx="9" cy="13" r="4" fill="#cfeaff"/><circle cx="15" cy="11" r="4.500" fill="#cfeaff"/><rect x="2" y="15" width="28" height="4" rx="2" fill="#3f8fca"/>',
  ),
  star: pic('<path d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#f2a900"/>'),
  teeth: pic(
    '<path d="M8 4c4-1 5 1 8 1s4-2 8-1c5 2 4 9 2 13-1 4-1 11-4 11s-2-8-6-8-3 8-6 8-3-7-4-11C4 13 3 6 8 4z" fill="#fff" stroke="#3f9be0" stroke-width="2"/>',
  ),
  map: pic(
    '<path d="m3 7 8-3 10 3 8-3v21l-8 3-10-3-8 3z" fill="#fff0d2"/><path d="m11 4 10 3v21l-10-3z" fill="#bfe3a8"/><path d="M6 22c4-1 3-8 8-7s4-7 9-7" fill="none" stroke="#d9263f" stroke-width="2.500" stroke-dasharray="3 3" stroke-linecap="round"/><circle cx="24" cy="9" r="3"/>',
  ),
  home: pic('<path d="M16 3 2 15h4v14h20V15h4z"/><path d="M13 19h6v10h-6z" fill="#fff"/>'),
  shop: pic(
    '<path d="M4 14h24v15H4z" fill="#fff0d2"/><path d="M13 19h7v10h-7z" fill="#a9713f"/><path d="M3 5h26l2 9H1z"/><path d="M9 5h5v9H8zM19 5h4l1 9h-5z" fill="#fff"/>',
  ),
  plus: pic(
    '<circle cx="16" cy="16" r="14"/><path d="M16 9v14M9 16h14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  ),
  list: pic(
    '<rect x="4" y="3" width="24" height="26" rx="5" fill="#3f9be0"/><path d="m8 11 2 2 4-4M8 20l2 2 4-4M18 11h6M18 20h6" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>',
  ),
  price: pic(
    '<path d="M3 5h12l14 13-11 11L3 16z" fill="#f2a900"/><circle cx="9" cy="10" r="2.500" fill="#fff"/>',
  ),
  gift: pic(
    '<path d="M4 13h24v15H4z"/><path d="M2 8h28v6H2z" fill="#ff8fa3"/><path d="M14 8h4v20h-4z" fill="#ffd34d"/><path d="M16 8C8 8 8 1 12 2c3 .5 4 6 4 6s1-5.500 4-6c4-1 4 6-4 6z" fill="#ffd34d"/>',
  ),
  paw: pic(
    '<ellipse cx="16" cy="21" rx="8" ry="7"/><circle cx="6" cy="14" r="3.400"/><circle cx="12" cy="7" r="3.600"/><circle cx="20" cy="7" r="3.600"/><circle cx="26" cy="14" r="3.400"/>',
    '#fff',
  ),
};
const OBJ = {
  // things in the room
  fridge:
    '<svg viewBox="0 0 100 165" aria-hidden="true"><ellipse cx="50" cy="160" rx="50" ry="5" fill="#4a203022"/><g class="uni"><path d="M24 14 20-14l22 18zM76 14l4-28L58 4z" fill="#fff"/><path d="M27 6 25-6l10 8zM73 6l2-12-10 8z" fill="#ffb3cf"/><path d="m50-34 9 38H41z" fill="#ffe9ac"/><path d="m46-14 9 5M44-5l12 5" stroke="#f0b43c" stroke-width="3"/></g><rect x="4" y="2" width="92" height="156" rx="18" fill="var(--f1,#a9dccf)"/><path d="M74 2h4a18 18 0 0 1 18 18v120a18 18 0 0 1-18 18h-4z" fill="var(--f2,#8cc7b8)"/><path d="M4 60h92" stroke="var(--f3,#6fae9e)" stroke-width="4"/><path d="M18 22v24M18 74v34" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="m50 22 4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1z" fill="#ffd34d"/></svg>',
  tub: '<svg viewBox="0 0 130 100" aria-hidden="true"><ellipse cx="65" cy="94" rx="58" ry="5" fill="#4a203022"/><path d="M108 40V16a10 10 0 0 0-20 0v4" fill="none" stroke="#9aa9bd" stroke-width="7" stroke-linecap="round"/><g fill="#fff"><circle cx="30" cy="36" r="13"/><circle cx="50" cy="30" r="15"/><circle cx="72" cy="36" r="12"/></g><path d="M8 42h114c0 32-14 46-30 46H38C22 88 8 74 8 42z" fill="var(--b1,#6fb6ea)"/><path d="M92 42h30c0 32-14 46-30 46H78c12-6 16-24 14-46z" fill="var(--b2,#559fd6)"/><rect x="2" y="37" width="126" height="11" rx="5.500" fill="#d8efff"/></svg>',
  chest:
    '<svg viewBox="0 0 110 84" aria-hidden="true"><ellipse cx="55" cy="80" rx="52" ry="4" fill="#4a203022"/><circle cx="34" cy="22" r="17" fill="#f2a900"/><path d="M20 18c8 5 20 5 28 0" stroke="#fff" stroke-width="4" fill="none"/><path d="m76 6 5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="var(--d1,#8f7fe0)"/><rect x="4" y="30" width="102" height="50" rx="12" fill="var(--c1,#e2596e)"/><path d="M80 30h14a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12H80z" fill="var(--c2,#c9435a)"/><rect x="4" y="30" width="102" height="13" rx="6" fill="var(--c3,#ff93a4)"/><path d="M55 50c4-5 12 0 0 11-12-11-4-16 0-11z" fill="#fff"/></svg>',
  bed: '<svg viewBox="0 0 120 84" aria-hidden="true"><ellipse cx="60" cy="79" rx="56" ry="4" fill="#4a203022"/><path d="M4 48c0-26 112-26 112 0v16c0 18-112 18-112 0z" fill="var(--d1,#8f7fe0)"/><ellipse cx="60" cy="47" rx="45" ry="16" fill="#fff"/><path d="M22 52c12-14 64-14 78 0 0 12-78 14-78 0z" fill="#ffd34d"/><path d="M96 34c12 5 20 10 20 16v14c0 9-14 13-32 14 10-8 14-26 12-44z" fill="var(--d2,#7564c9)"/></svg>',
};

/* The door from Home to the playroom. */
const DOOR =
  '<svg viewBox="0 0 90 120" aria-hidden="true"><ellipse cx="45" cy="115" rx="42" ry="5" fill="#4a203022"/><path d="M5 114V46a40 40 0 0 1 80 0v68z" fill="#fff"/><path d="M12 114V47a33 33 0 0 1 66 0v67z" fill="var(--d1,#8f7fe0)"/><path d="M20 50a25 25 0 0 1 50 0v10H20z" fill="#ffe9b8"/><path d="m45 30 4 8.500 9.300 1.100-6.900 6.400 1.800 9.200-8.200-4.600-8.200 4.600 1.800-9.200-6.900-6.400 9.300-1.100z" fill="#ff8fab"/><circle cx="68" cy="82" r="5" fill="#ffd34d"/></svg>';

const WALL = (k) => {
  const top = {
    plain:
      '<path d="M0 0h390v430H0z" fill="#ffb9c5"/><g fill="#ffc9d2">' +
      [30, 102, 174, 246, 318].map((x) => `<path d="M${x} 0h36v430h-36z"/>`).join('') +
      '</g><rect x="236" y="96" width="118" height="118" rx="59" fill="#fff"/><rect x="246" y="106" width="98" height="98" rx="49" fill="#bfe6fa"/><circle cx="318" cy="134" r="14" fill="#ffd34d"/><path d="M250 174c14-14 30-10 38 0 12-10 34-10 50 8a49 49 0 0 1-86 8z" fill="#9ed08a"/><path d="M295 106v98M246 155h98" stroke="#fff" stroke-width="6"/>',
    stars:
      '<path d="M0 0h390v430H0z" fill="#5a4a9c"/><path d="M0 250c90-50 160 30 390-40v220H0z" fill="#6a58b0"/>' +
      [
        [40, 90, 9],
        [120, 130, 6],
        [250, 80, 7],
        [330, 210, 8],
        [200, 70, 5],
        [90, 220, 5],
        [290, 270, 6],
        [360, 120, 5],
        [20, 300, 6],
        [150, 250, 4],
      ]
        .map(
          ([x, y, r]) =>
            `<path d="m${x} ${y - r} ${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z" fill="#ffe9a0"/>`,
        )
        .join('') +
      '<circle cx="300" cy="150" r="44" fill="#fff0b8"/><circle cx="286" cy="140" r="7" fill="#f3dc94"/><circle cx="312" cy="166" r="10" fill="#f3dc94"/>',
    unicorn:
      '<defs><linearGradient id="us" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8c4ff"/><stop offset=".55" stop-color="#ffd3e6"/><stop offset="1" stop-color="#fff0d8"/></linearGradient></defs><path d="M0 0h390v430H0z" fill="url(#us)"/><g fill="none" stroke-width="17">' +
      ['#ff8fb4', '#ffb877', '#ffe27a', '#a5e3a4', '#8fcbff', '#c3a6ff']
        .map(
          (c, i) =>
            `<path d="M${22 + i * 16.5} 372a${173 - i * 16.5} ${206 - i * 16.5} 0 0 1 ${346 - i * 33} 0" stroke="${c}"/>`,
        )
        .join('') +
      '</g><g fill="#fff"><circle cx="30" cy="380" r="34"/><circle cx="70" cy="392" r="30"/><circle cx="104" cy="402" r="22"/><circle cx="360" cy="380" r="34"/><circle cx="320" cy="392" r="30"/><circle cx="286" cy="402" r="22"/><circle cx="60" cy="112" r="16"/><circle cx="80" cy="104" r="20"/><circle cx="102" cy="114" r="15"/><circle cx="300" cy="92" r="15"/><circle cx="322" cy="84" r="20"/><circle cx="344" cy="95" r="15"/></g><g fill="#fff6c8">' +
      [
        [150, 96, 9],
        [246, 130, 7],
        [40, 190, 7],
        [352, 180, 8],
        [196, 250, 8],
        [140, 300, 6],
        [256, 310, 6],
      ]
        .map(
          ([x, y, r]) =>
            `<path d="m${x} ${y - r} ${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z"/>`,
        )
        .join('') +
      '</g>',
  }[k];
  const f = {
    plain: ['#fff0d2', '#ffd9a8', '#ffe9c9', '#fff'],
    stars: ['#8f7fd0', '#6a58b0', '#a698e2', '#7d6cc4'],
    unicorn: ['#fff3fa', '#cdb4ff', '#fff', '#ffe0ef'],
  }[k];
  const rug =
    k === 'unicorn'
      ? ['#ff9fc0', '#ffd36b', '#a8e08f', '#9fd4ff', '#cdb4ff', '#fff']
          .map((c, i) => `<ellipse cx="195" cy="622" rx="${178 - i * 17}" ry="${62 - i * 7}" fill="${c}"/>`)
          .join('')
      : `<ellipse cx="195" cy="622" rx="172" ry="58" fill="${f[1]}"/><ellipse cx="195" cy="620" rx="148" ry="46" fill="${f[2]}"/>`;
  return `<svg viewBox="0 0 390 760" preserveAspectRatio="none" aria-hidden="true">${top}<path d="M0 424h390v336H0z" fill="${f[0]}"/><path d="M0 418h390v12H0z" fill="${f[3]}"/>${rug}</svg>`;
};

export { DOOR, ICON, OBJ, WALL };
