import { dictionary, rareWords, commonWords } from './words.ts';

export type Tile = { id: string; word: string; x: number | null; y: number; tilt: number };
export type Draft = { id: string; title: string; tiles: Tile[]; width: number };
export type Poem = Draft & { keptAt: string };
export type Settings = { paper: 'vellum' | 'cotton' | 'parchment'; floral: boolean; snap: boolean; connectors: boolean };
export type Cabinet = { version: 1; draft: Draft; poems: Poem[]; settings: Settings };
export const STORAGE_KEY = 'the-word-cabinet.v1';
export const defaultSettings: Settings = { paper: 'vellum', floral: true, snap: true, connectors: true };
export const uid = () => globalThis.crypto.randomUUID();
export function shuffled<T>(items: T[], rng = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function assortment(connectors = true, exclude: string[] = [], rng = Math.random): Tile[] {
  const available = rareWords.filter(w => !exclude.includes(w.text));
  const chosen = ['noun','adjective','verb'].flatMap(part => shuffled(available.filter(w => w.part === part), rng).slice(0, 6));
  const linking = commonWords.filter(w => !['noun','verb','punctuation'].includes(w.part)).map(w=>w.text);
  const common = connectors ? [
    ...linking, 'the', 'the', 'a', 'and', 'of', 'is', 'are', 'was',
    ...shuffled(commonWords.filter(w=>w.part==='noun'), rng).slice(0,4).map(w=>w.text),
    ',', ',', '.', '—',
  ] : [',', '.', '—'];
  return shuffled([...chosen.map(w=>w.text),...common],rng).map(word=>({ id: uid(), word, x: null, y: 0, tilt: (rng() - .5) * 2.4 }));
}
export function newDraft(connectors = true): Draft {
  return { id: uid(), title: '', width: 1000, tiles: assortment(connectors) };
}
export function newCabinet(): Cabinet {
  return { version: 1, draft: newDraft(), poems: [], settings: { ...defaultSettings } };
}
export function rows(tiles: Tile[]): Tile[][] {
  const groups: Tile[][] = [];
  for (const tile of tiles.filter(t=>t.x!==null).sort((a,b)=>a.y-b.y || a.x!-b.x!)) {
    const group = groups.find(row => Math.abs(row[0].y - tile.y) < 21);
    if (group) group.push(tile); else groups.push([tile]);
  }
  return groups.map(group=>group.sort((a,b)=>a.x!-b.x!));
}
export function poemText(draft: Draft, withTitle = true): string {
  const text = rows(draft.tiles).map(row=>row.map(t=>t.word).join(' ').replace(/\s+([,.])/g,'$1')).join('\n');
  return withTitle ? `${draft.title.trim() || 'Untitled'}\n\n${text}` : text;
}
export function tileWidth(word: string) { return Math.max(30, word.length * 11.1 + 23); }
export const clamp = (value: number, min: number, max: number) => Math.max(min,Math.min(Math.max(min,max),value));

// Reflow long lines on a smaller sheet. The stored arrangement is untouched until
// the next edit, so opening a poem on a phone never destroys its original layout.
export function layout(draft: Draft, width: number, measure = tileWidth): Tile[] {
  width = Math.max(100,width);
  if (width >= draft.width) return draft.tiles.map(t=>t.x===null?t:{...t,x:clamp(t.x * width / draft.width,0,width-measure(t.word))});
  const placed = new Map<string,Tile>();
  let bottom = -44;
  for (const row of rows(draft.tiles)) {
    let y = Math.max(row[0].y,bottom+44);
    let right = 0;
    for (const tile of row) {
      const size = measure(tile.word);
      let x = Math.max(tile.x! * width / draft.width,right);
      if (x + size > width && right > 0) { y += 44; x = 0; }
      x = clamp(x,0,width-size);
      placed.set(tile.id,{...tile,x,y});
      right = x+size+7;
    }
    bottom = y;
  }
  return draft.tiles.map(t=>placed.get(t.id) || t);
}
export function nextPlace(tiles: Tile[], width: number, word: string, measure = tileWidth): { x: number; y: number } {
  const size = measure(word);
  for (let y=24;y<4000;y+=44) {
    const occupied = tiles.filter(t=>t.x!==null && Math.abs(t.y-y)<38).sort((a,b)=>a.x!-b.x!);
    let x=0;
    for (const tile of occupied) {
      if (x+size+7 <= tile.x!) break;
      x=Math.max(x,tile.x!+measure(tile.word)+7);
    }
    if (x+size <= width) return { x, y };
  }
  return { x:0, y:tiles.reduce((m,t)=>Math.max(m,t.y),0)+44 };
}
export function snapPosition(x: number, y: number, others: Tile[], word: string, width: number, measure = tileWidth): { x: number; y: number } {
  const size=measure(word);
  const near=others.filter(t=>t.x!==null&&Math.abs(t.y-y)<15).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y));
  if (near.length) y=near[0].y;
  for (const tile of near) {
    const after=tile.x!+measure(tile.word)+7;
    const before=tile.x!-size-7;
    if(Math.abs(x-after)<16) x=after;
    else if(Math.abs(x-before)<16) x=before;
  }
  return { x:clamp(x,0,width-size), y:Math.max(0,y) };
}

function validDraft(value: unknown): value is Draft {
  if (!value || typeof value!=='object') return false;
  const d=value as Draft;
  return typeof d.id==='string' && /^[a-zA-Z0-9_-]{1,100}$/.test(d.id) && typeof d.title==='string' && d.title.length<=200 && Number.isFinite(d.width) && d.width>=100 && d.width<=10000 && Array.isArray(d.tiles) && d.tiles.length<=1000 && new Set(d.tiles.map(t=>t?.id)).size===d.tiles.length && d.tiles.every(t=>t && typeof t.id==='string' && /^[a-zA-Z0-9_-]{1,100}$/.test(t.id) && dictionary.has(t.word) && (t.x===null || (Number.isFinite(t.x)&&t.x>=0&&t.x<=10000)) && Number.isFinite(t.y)&&t.y>=0&&t.y<=10000&&Number.isFinite(t.tilt));
}
export function parseCabinet(raw: string | null): Cabinet | null {
  try {
    const value=JSON.parse(raw || 'null');
    if (!value || value.version!==1 || !validDraft(value.draft) || !Array.isArray(value.poems) || !value.poems.every((p:Poem)=>validDraft(p)&&typeof p.keptAt==='string'&&!Number.isNaN(Date.parse(p.keptAt)))) return null;
    const s=value.settings || {};
    return {...value,settings:{paper:['vellum','cotton','parchment'].includes(s.paper)?s.paper:'vellum',floral:typeof s.floral==='boolean'?s.floral:true,snap:typeof s.snap==='boolean'?s.snap:true,connectors:typeof s.connectors==='boolean'?s.connectors:true}};
  } catch { return null; }
}
