/* Tiny helpers for putting things on the page. */
export const $ = (id) => document.getElementById(id);
/** Make text safe to place inside HTML. Use it for anything a person typed. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
