import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { MaterialSurface } from './Materials';
import { Insignia } from './Insignia';
import { dictionary } from './words';
import { assortment, clamp, layout, newCabinet, newDraft, nextPlace, parseCabinet, poemText, snapPosition, STORAGE_KEY } from './poetry';
import type { Cabinet, Draft, Poem, Settings, Tile } from './poetry';

type View = 'compose' | 'poems' | 'settings';
type Drag = { tile: Tile; pointer: number; startX: number; startY: number; x: number; y: number; offsetX: number; offsetY: number; width: number; active: boolean };

function readCabinet() {
  try {
    const raw=localStorage.getItem(STORAGE_KEY);
    const saved=parseCabinet(raw);
    if (raw && !saved) localStorage.setItem(`${STORAGE_KEY}.unreadable`,raw);
    return saved || newCabinet();
  } catch { return newCabinet(); }
}
function Flourish({ className = '' }: { className?: string }) {
  return <svg className={`flourish ${className}`} viewBox="0 0 220 50" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth=".85">
    <path d="M12 30c28-25 41 17 67-4s39-21 62 0 39-21 67 4M28 28c-5-15 23-21 25-7 3 14-25 12-22 3m158 4c5-15-23-21-25-7-3 14 25 12 22 3M55 29c10 18 29 5 30-3m80 3c-10 18-29 5-30-3M88 24q22 25 44 0M98 26q12 32 24 0"/>
    <path d="M110 30c-15-1-18-16-7-14-8-12 2-17 7-5 5-12 15-7 7 5 11-2 8 13-7 14ZM63 25q-18-17-20-10 8 3 20 10Zm94 0q18-17 20-10-8 3-20 10Z"/>
    <circle cx="110" cy="21" r="2.7"/><circle cx="17" cy="27" r="1.5"/><circle cx="203" cy="27" r="1.5"/>
  </svg>;
}
function Paper({ settings }: { settings: Settings }) {
  return <><MaterialSurface kind="paper" paper={settings.paper}/><MaterialSurface kind="frame"/></>;
}
function download(name: string, text: string, type = 'text/plain;charset=utf-8') {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a'); a.href=url; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function filename(title: string) { return (title.trim() || 'Untitled').replace(/[^a-zA-Z0-9 _-]/g,'').slice(0,80) || 'Poem'; }
function archive(poems: Poem[], draft: Draft): Poem[] {
  const kept: Poem={...draft,keptAt:new Date().toISOString()};
  return [kept,...poems.filter(p=>p.id!==draft.id)];
}

export default function App() {
  const [cabinet,setCabinet]=useState<Cabinet>(readCabinet);
  const [view,setView]=useState<View>('compose');
  const [selection,setSelection]=useState<string|null>(null);
  const [ghost,setGhost]=useState<Drag|null>(null);
  const [width,setWidth]=useState(1000);
  const [fontReady,setFontReady]=useState(false);
  const [notice,setNotice]=useState('');
  const [storageError,setStorageError]=useState(false);
  const [historyVersion,setHistoryVersion]=useState(0);
  const board=useRef<HTMLDivElement>(null);
  const tray=useRef<HTMLDivElement>(null);
  const definition=useRef<HTMLElement>(null);
  const drag=useRef<Drag|null>(null);
  const suppressClick=useRef(false);
  const undo=useRef<Draft[]>([]), redo=useRef<Draft[]>([]);
  const measuring=useRef<CanvasRenderingContext2D|null>(null);
  const noticeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const state=useRef(cabinet); state.current=cabinet;
  const {draft,settings}=cabinet;

  function measure(word: string) {
    if (!measuring.current) measuring.current=document.createElement('canvas').getContext('2d');
    if (!measuring.current) return word.length*11+24;
    measuring.current.font='400 21px "Petit Formal Script"';
    return Math.max(32,Math.ceil(measuring.current.measureText(word).width)+24);
  }
  // Font readiness triggers one layout pass after the local typeface has loaded.
  void fontReady; void historyVersion;
  const tiles=layout(draft,width,measure);
  const placed=tiles.filter(t=>t.x!==null);
  const selected=tiles.find(t=>t.id===selection);
  const word=selected ? dictionary.get(selected.word) : undefined;
  const boardHeight=Math.max(240,...placed.map(t=>t.y+72));
  const latest=useRef({tiles,width}); latest.current={tiles,width};
  const hasPoem=placed.length>0;

  useEffect(()=>{ document.fonts.ready.then(()=>setFontReady(true)); },[]);
  useEffect(()=>{
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(cabinet)); setStorageError(false); }
    catch { setStorageError(true); }
  },[cabinet]);
  useEffect(()=>{
    if (view!=='compose' || !board.current) return;
    const element=board.current;
    const observer=new ResizeObserver(()=>setWidth(Math.max(100,element.clientWidth)));
    observer.observe(element); setWidth(Math.max(100,element.clientWidth));
    return ()=>observer.disconnect();
  },[view]);
  useEffect(()=>{
    const close=(e:globalThis.PointerEvent)=>{
      const target=e.target as Element;
      if (!definition.current?.contains(target) && !target.closest('.word-tile')) setSelection(null);
    };
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
  },[]);
  useEffect(()=>()=>{if(noticeTimer.current) clearTimeout(noticeTimer.current);},[]);
  const isDragging=Boolean(ghost);
  useEffect(()=>{
    if(!isDragging)return;
    let frame=0;
    const scroll=()=>{
      const current=drag.current;
      if(!current?.active)return;
      const edge=65;
      const step=current.y<edge?-Math.ceil((edge-current.y)/5):current.y>innerHeight-edge?Math.ceil((current.y-innerHeight+edge)/5):0;
      if(step)window.scrollBy(0,clamp(step,-16,16));
      frame=requestAnimationFrame(scroll);
    };
    frame=requestAnimationFrame(scroll);
    return ()=>cancelAnimationFrame(frame);
  },[isDragging]);

  function announce(message: string) {
    if(noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(message); noticeTimer.current=setTimeout(()=>setNotice(''),2800);
  }
  function commit(next: Draft) {
    undo.current=[...undo.current.slice(-49),state.current.draft]; redo.current=[];
    setCabinet(c=>({...c,draft:next})); setHistoryVersion(v=>v+1);
  }
  function history(direction: 'undo'|'redo') {
    const source=direction==='undo'?undo:redo, target=direction==='undo'?redo:undo;
    const previous=source.current.pop(); if(!previous) return;
    target.current.push(state.current.draft);
    setCabinet(c=>({...c,draft:previous})); setHistoryVersion(v=>v+1); setSelection(null);
    announce(direction==='undo'?'Undone.':'Redone.');
  }
  function materialized(): Draft { return {...state.current.draft,tiles:latest.current.tiles,width:latest.current.width}; }
  function put(tile: Tile, position?: {x:number;y:number}) {
    const current=materialized();
    const point=position || nextPlace(current.tiles,current.width,tile.word,measure);
    commit({...current,tiles:current.tiles.map(t=>t.id===tile.id?{...t,...point,tilt:0}:t)});
    setSelection(null); announce(`${tile.word} placed.`);
    requestAnimationFrame(()=>{
      const button=document.querySelector<HTMLButtonElement>(`[data-tile-id="${tile.id}"]`);
      button?.focus({preventScroll:true});
      if(!position)button?.scrollIntoView({block:'nearest',inline:'nearest'});
    });
  }
  function returnTile(tile: Tile) {
    const current=materialized();
    commit({...current,tiles:current.tiles.map(t=>t.id===tile.id?{...t,x:null,y:0}:t)});
    setSelection(null); announce(`${tile.word} returned to the tray.`);
  }
  function startDrag(e: ReactPointerEvent<HTMLButtonElement>, tile: Tile) {
    if(e.button!==0 || drag.current) return;
    const rect=e.currentTarget.getBoundingClientRect();
    e.currentTarget.focus({preventScroll:true}); e.currentTarget.setPointerCapture(e.pointerId);
    suppressClick.current=false;
    drag.current={tile,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,offsetX:e.clientX-rect.left,offsetY:e.clientY-rect.top,width:rect.width,active:false};
  }
  function moveDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    const d=drag.current; if(!d||d.pointer!==e.pointerId) return;
    d.x=e.clientX; d.y=e.clientY;
    if(!d.active && Math.hypot(d.x-d.startX,d.y-d.startY)>5) {d.active=true;setSelection(null);}
    if(d.active) {e.preventDefault();setGhost({...d});}
  }
  function endDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    const d=drag.current; if(!d||d.pointer!==e.pointerId) return;
    if(e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    drag.current=null;setGhost(null);
    if(!d.active) return;
    suppressClick.current=true;
    const rect=board.current?.getBoundingClientRect(), trayRect=tray.current?.getBoundingClientRect();
    if(rect && e.clientX>=rect.left-8&&e.clientX<=rect.right+8&&e.clientY>=rect.top-8&&e.clientY<=rect.bottom+8) {
      let point={x:clamp(e.clientX-rect.left-d.offsetX,0,width-measure(d.tile.word)),y:clamp(e.clientY-rect.top-d.offsetY,0,rect.height-40)};
      if(settings.snap) point=snapPosition(point.x,point.y,tiles.filter(t=>t.id!==d.tile.id),d.tile.word,width,measure);
      put(d.tile,point);
    } else if (trayRect&&e.clientY>=trayRect.top&&e.clientY<=trayRect.bottom&&e.clientX>=trayRect.left&&e.clientX<=trayRect.right&&d.tile.x!==null) returnTile(d.tile);
  }
  function cancelDrag() { drag.current=null;setGhost(null);suppressClick.current=true; }
  function keyTile(e: KeyboardEvent<HTMLButtonElement>, tile: Tile) {
    if(e.key==='Escape') {cancelDrag();setSelection(null);return;}
    if((e.key==='Delete'||e.key==='Backspace')&&tile.x!==null) {e.preventDefault();returnTile(tile);return;}
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if(tile.x===null) {put(tile);return;}
    const step=e.shiftKey?20:5;
    put(tile,{x:clamp(tile.x+(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0),0,width-measure(tile.word)),y:clamp(tile.y+(e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0),0,5000)});
  }
  function tileButton(tile: Tile) {
    const rare=dictionary.get(tile.word)?.rare;
    const style: CSSProperties=tile.x===null?{transform:`rotate(${tile.tilt}deg)`}:{left:tile.x,top:tile.y};
    return <button key={tile.id} type="button" className={`word-tile ${rare?'rare':'common'} ${tile.x!==null?'placed':''} ${ghost?.tile.id===tile.id?'being-dragged':''} ${selection===tile.id?'selected':''}`}
      style={style} data-tile-id={tile.id} data-word={tile.word} aria-label={`${tile.word} — ${rare?'rare word; ':''}show meaning`} aria-expanded={selection===tile.id} aria-describedby="tile-help"
      onPointerDown={e=>startDrag(e,tile)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={cancelDrag} onKeyDown={e=>keyTile(e,tile)}
      onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}setSelection(selection===tile.id?null:tile.id);}}>{tile.word}</button>;
  }
  function keep() {
    setCabinet(c=>({...c,poems:archive(c.poems,c.draft)})); announce('Poem kept in your collection.');
  }
  function fresh() {
    setCabinet(c=>({...c,poems:c.draft.tiles.some(t=>t.x!==null)?archive(c.poems,c.draft):c.poems,draft:newDraft(c.settings.connectors)}));
    undo.current=[];redo.current=[];setHistoryVersion(v=>v+1);setSelection(null);setView('compose');
    announce(hasPoem?'Previous poem kept. A fresh sheet is ready.':'A fresh sheet is ready.');
  }
  function refill() {
    const current=materialized();
    const used=current.tiles.filter(t=>t.x!==null);
    commit({...current,tiles:[...used,...assortment(settings.connectors,used.map(t=>t.word))]});
    setSelection(null); announce('A new assortment. Placed words remain on the paper.');
  }
  function openPoem(poem: Poem) {
    setCabinet(c=>({...c,poems:c.draft.tiles.some(t=>t.x!==null)&&c.draft.id!==poem.id?archive(c.poems,c.draft):c.poems,draft:{id:poem.id,title:poem.title,tiles:poem.tiles,width:poem.width}}));
    undo.current=[];redo.current=[];setView('compose');setSelection(null);
  }
  function changeSetting<K extends keyof Settings>(key: K,value: Settings[K]) {setCabinet(c=>({...c,settings:{...c.settings,[key]:value}}));}
  function appKeys(e: KeyboardEvent<HTMLDivElement>) {
    if(e.key==='Escape'){cancelDrag();setSelection(null);}
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!(e.target instanceof HTMLInputElement)) {e.preventDefault();history(e.shiftKey?'redo':'undo');}
  }
  const currentKept=cabinet.poems.find(p=>p.id===draft.id);
  const keptUnchanged=currentKept && JSON.stringify(currentKept.tiles)===JSON.stringify(draft.tiles)&&currentKept.title===draft.title;

  return <div className="cabinet" data-paper={settings.paper} onKeyDown={appKeys}>
    <MaterialSurface kind="fabric" floral={settings.floral}/><MaterialSurface kind="lace"/>
    <a className="skip-link" href="#main">Skip to the poem</a>
    <div className="app-shell">
      <header className="masthead">
        <button className="brand" aria-label="The Word Cabinet — compose" onClick={()=>setView('compose')}><Insignia/></button>
        <nav aria-label="Main navigation">{(['compose','poems','settings'] as View[]).map(item=><button key={item} className={view===item?'active':''} aria-current={view===item?'page':undefined} onClick={()=>{setView(item);setSelection(null);}}>{item==='compose'?'Compose':item==='poems'?'Poems':'Settings'}</button>)}</nav>
      </header>
      {storageError&&<p className="storage-warning" role="alert">Browser saving is unavailable. Export your poems before closing this page.</p>}
      <main id="main" tabIndex={-1}>
        <div className="framed-workspace"><Paper settings={settings}/>
        {view==='compose'&&<section className={`poetry-paper ${ghost?'dragging':''}`} aria-label="Poem sheet">
            <div className="sheet-content">
              <div className="sheet-topline"><span className="eyebrow">Magnetic poetry</span><button className="text-button" onClick={fresh}>New poem</button></div>
              <label className="sr-only" htmlFor="poem-title">Poem title</label>
              <input id="poem-title" className="poem-title" placeholder="Untitled" value={draft.title} maxLength={200} autoComplete="off" onChange={e=>setCabinet(c=>({...c,draft:{...c.draft,title:e.target.value}}))}/>
              <Flourish/>
              <div ref={board} className="poem-board" role="group" aria-label="Poem arrangement" style={{minHeight:`max(var(--board-height, 260px), ${boardHeight}px)`}}>
                {!hasPoem&&<div className="empty-paper"><span>Arrange your words here</span></div>}
                {placed.map(tileButton)}
              </div>
          <section className={`word-drawer ${ghost?'dragging':''}`} aria-labelledby="drawer-title" ref={tray}>
            <div className="drawer-heading"><h2 id="drawer-title" className="sr-only">Word assortment</h2><span className="drawer-hint">Click a word for its meaning</span><button className="text-button" onClick={refill}>New assortment</button></div>
            <div className="word-tray">{tiles.filter(t=>t.x===null).map(tileButton)}</div>
            <div className="drawer-foot"><span>{storageError?'Not saved':'Saved in this browser'}</span></div>
          </section>

              <footer className="paper-footer">
                <div className="history-controls"><button disabled={!undo.current.length} onClick={()=>history('undo')}>Undo</button><button disabled={!redo.current.length} onClick={()=>history('redo')}>Redo</button></div>
                <div className="poem-actions"><button disabled={!hasPoem} onClick={()=>download(`${filename(draft.title)}.txt`,poemText(draft))}>Export</button><button className="keep-button" disabled={!hasPoem||Boolean(keptUnchanged)} onClick={keep}>{keptUnchanged?'Kept':'Keep poem'}</button></div>
              </footer>
            </div>
          </section>}
        {view==='poems'&&<section className="collection-paper ornate-panel"><div className="panel-content">
          <div className="view-heading"><div><span className="eyebrow">Your collection</span><h1>Poems</h1></div><button className="text-button" onClick={fresh}>New poem</button></div><Flourish/>
          {cabinet.poems.length===0?<div className="empty-collection"><p>No poems kept yet.</p><button className="text-button" onClick={()=>setView('compose')}>Return to the paper</button></div>:<div className="poem-collection">{cabinet.poems.map(poem=><article className="poem-card" key={poem.id}>
            <h2>{poem.title||'Untitled'}</h2><p className="kept-date">{new Date(poem.keptAt).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}</p>
            <p className="poem-preview">{poemText(poem,false)}</p><div className="card-actions"><button className="text-button" onClick={()=>openPoem(poem)}>Open poem</button><button className="text-button" onClick={()=>download(`${filename(poem.title)}.txt`,poemText(poem))}>Export</button></div>
          </article>)}</div>}
          {cabinet.poems.length>0&&<button className="text-button collection-export" onClick={()=>download('The Word Cabinet.txt',cabinet.poems.map(p=>poemText(p)).join('\n\n———\n\n'))}>Export collection</button>}
        </div></section>}
        {view==='settings'&&<section className="settings-paper ornate-panel"><div className="panel-content">
          <span className="eyebrow">The cabinet</span><h1>Settings</h1><Flourish/>
          <div className="settings-grid"><div><fieldset><legend>Paper</legend><div className="paper-options">{(['vellum','cotton','parchment'] as const).map(p=><label key={p} className={`paper-option ${settings.paper===p?'chosen':''}`}><input type="radio" name="paper" value={p} checked={settings.paper===p} onChange={()=>changeSetting('paper',p)}/><span className={`paper-chip ${p}`}/><span>{p[0].toUpperCase()+p.slice(1)}</span></label>)}</div></fieldset>
            <label className="check-setting"><input type="checkbox" checked={settings.floral} onChange={e=>changeSetting('floral',e.target.checked)}/><span>Floral linen</span></label>
            <label className="check-setting"><input type="checkbox" checked={settings.snap} onChange={e=>changeSetting('snap',e.target.checked)}/><span>Gently align nearby words</span></label>
          </div><div><fieldset><legend>Word assortments</legend><label className="check-setting"><input type="checkbox" checked={settings.connectors} onChange={e=>changeSetting('connectors',e.target.checked)}/><span>Include common connectors</span></label><p className="setting-note">Applies to the next assortment.</p></fieldset>
            <details className="keyboard-notes"><summary>Keyboard controls</summary><p>Tab to a word. Enter opens its definition. An arrow key places it on the paper; arrows then move it. Hold Shift for larger steps. Delete returns it to the assortment. Escape closes the definition.</p><p>Undo with Ctrl / ⌘ Z. Add Shift to redo.</p></details>
            <button className="text-button" onClick={()=>download('word-cabinet-backup.json',JSON.stringify(cabinet,null,2),'application/json')}>Export a backup</button>
            <label className="import-link">Import a backup<input type="file" accept=".json,application/json" onChange={async e=>{
              const input=e.currentTarget,file=input.files?.[0];if(!file)return;
              try {if(file.size>10000000)throw new Error();const restored=parseCabinet(await file.text());if(!restored)throw new Error();
                setCabinet(c=>{const incoming=restored.draft.tiles.some(t=>t.x!==null)?archive(restored.poems,restored.draft):restored.poems;return {...c,poems:[...c.poems,...incoming.filter(p=>!c.poems.some(old=>old.id===p.id))]};});announce('Backup poems added to your collection.');
              } catch {announce('This file is not a valid Word Cabinet backup.');} input.value='';
            }}/></label>
          </div></div>
          <p className="settings-footnote">Your poems stay in this browser.</p>
        </div></section>}
        </div>

      </main>
    </div>
    <p className="sr-only" id="tile-help">Enter shows the definition. Arrow keys place and move a word. Shift moves farther. Delete returns a word to the assortment.</p>
    {selected&&word&&<aside ref={definition} className="definition-card" role="dialog" aria-label={`Meaning of ${word.text}`}>
      <button className="close-definition" aria-label="Close definition" onClick={()=>setSelection(null)}>×</button>
      <span className="eyebrow">{word.part}</span><h2>{word.text}</h2><p>{word.definition}</p>
      {word.source&&<a className="dictionary-link" href={word.source} target="_blank" rel="noreferrer">Merriam-Webster</a>}
      <button className="definition-action" onClick={()=>selected.x===null?put(selected):returnTile(selected)}>{selected.x===null?'Add to poem':'Return to assortment'}</button>
    </aside>}
    {ghost&&<div aria-hidden="true" className={`word-tile floating-tile ${dictionary.get(ghost.tile.word)?.rare?'rare':'common'}`} style={{left:ghost.x-ghost.offsetX,top:ghost.y-ghost.offsetY,width:ghost.width}}>{ghost.tile.word}</div>}
    <div className={`notice ${notice?'visible':''}`} role="status" aria-live="polite">{notice}</div>
  </div>;
}
