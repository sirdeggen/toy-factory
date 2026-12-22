// Toy text (the Hr3f form) to a toy object and back, shared by art and scenes.
export function parseToy(text) {
  const m = /^([HRD])([.rbk])([0-8])([f-])$/.exec(text || '');
  return m ? { k: m[1], c: m[2], d: +m[3], f: m[4] === 'f' ? 1 : 0 } : null;
}
export const toyText = (t) => `${t.k}${t.c}${t.d}${t.f ? 'f' : '-'}`;
