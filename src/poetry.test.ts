import test from 'node:test';
import assert from 'node:assert/strict';
import { assortment, layout, newCabinet, nextPlace, parseCabinet, poemText, snapPosition } from './poetry.ts';
import { dictionary } from './words.ts';
import type { Tile, Draft } from './poetry.ts';
const tile = (word: string,x:number|null,y:number):Tile=>({id:crypto.randomUUID(),word,x,y,tilt:0});
const draft=(tiles:Tile[],width=1000):Draft=>({id:'example',title:'A poem',tiles,width});

test('assortments balance rare nouns, verbs and adjectives without duplicates',()=>{
  for(let i=0;i<20;i++){
    const a=assortment(); const rare=a.filter(t=>dictionary.get(t.word)?.rare);
    assert.equal(rare.length,18); assert.equal(new Set(rare.map(t=>t.word)).size,18);
    for(const part of ['noun','adjective','verb']) assert.equal(rare.filter(t=>dictionary.get(t.word)?.part===part).length,6);
    assert.ok(a.some(t=>t.word==='the')); assert.ok(a.some(t=>t.word==='is'));
    assert.equal(new Set(a.map(t=>t.id)).size,a.length);
  }
});
test('rare-only assortments exclude connectors and words already on the paper',()=>{
  const a=assortment(false,['lambent','aubade','limn']);
  assert.ok(a.every(t=>dictionary.get(t.word)?.rare||dictionary.get(t.word)?.part==='punctuation'));
  assert.ok(a.every(t=>!['lambent','aubade','limn'].includes(t.word)));
});
test('text export reads spatial lines, joins punctuation and omits unused tiles',()=>{
  const d=draft([tile('rain',150,50),tile('.',200,53),tile('the',10,52),tile('I',0,110),tile('remember',50,112),tile('a',null,0)]);
  assert.equal(poemText(d),'A poem\n\nthe rain.\nI remember');
});
test('narrow screens reflow long lines without overlap or changing the stored layout',()=>{
  const d=draft([tile('lambent',20,24),tile('nacreous',200,24),tile('vespertine',450,24),tile('rain',50,100)]);
  const before=JSON.stringify(d); const small=layout(d,200,()=>90);
  assert.equal(JSON.stringify(d),before);
  assert.deepEqual(small.map(t=>t.y),[24,24,68,112]);
  assert.ok(small.every(t=>t.x!>=0&&t.x!+90<=200));
  assert.equal(poemText(draft(small),false),'lambent nacreous\nvespertine\nrain');
});
test('automatic placement finds room, then wraps; magnetic snapping follows neighbours',()=>{
  const tiles=[tile('the',0,24),tile('rain',67,24)];
  assert.deepEqual(nextPlace(tiles,160,'is',()=>60),{x:0,y:68});
  assert.deepEqual(snapPosition(136,32,tiles,'is',240,()=>60),{x:134,y:24});
});
test('backup validation rejects corrupt state and unsafe identifiers',()=>{
  const c=newCabinet();assert.deepEqual(parseCabinet(JSON.stringify(c)),c);
  assert.equal(parseCabinet('{broken'),null);
  c.draft.tiles[0].x=-5;assert.equal(parseCabinet(JSON.stringify(c)),null);
  c.draft.tiles[0].x=null;c.draft.tiles[0].id='invalid\"]';assert.equal(parseCabinet(JSON.stringify(c)),null);
});
