// Every spoken or shown line (data/lines.json is the block of docs/DESIGN.md 2.5).
import data from './data/lines.json' with { type: 'json' };

export const LINES = data.lines;
export const line = (id) => LINES[id] || null;
export const textOf = (id) => LINES[id]?.text || '';

// Respellings so that the computer voice says the invented names the way the story means them.
const RESPELL = [[/\bYlva\b/g, 'Ill-vah'], [/\bTott\b/g, 'Tot'], [/\btomte\b/gi, 'tom-tuh'], [/\bKallby\b/g, 'Kall-bee'], [/\bIsby\b/g, 'Ees-bee'], [/\bTomte\b/g, 'Tom-tuh']];
export const respell = (text) => RESPELL.reduce((s, [re, to]) => s.replace(re, to), text);

export const WORDS = ['sequence', 'attribute', 'tomte', 'rosemaling', 'gear', 'idler', 'loop', 'nested', 'bug', 'if', 'ratio', 'chain', 'lacquer', 'aurora'];
export const WORD_OF_LINE = Object.fromEntries(WORDS.map((w) => [w, `w.${w}`]));
