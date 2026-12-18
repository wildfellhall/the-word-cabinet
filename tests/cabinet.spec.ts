import {test,expect} from '@playwright/test';
import type {Page} from '@playwright/test';
async function ready(page:Page){
  await page.goto('/');await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.word-tile')).toHaveCount(63);
}
async function place(page:Page,word?:string){
  const tile=word?page.locator(`.word-tray [data-word="${word}"]`).first():page.locator('.word-tray .rare').first();
  const text=await tile.getAttribute('data-word');
  await tile.click();await page.getByRole('button',{name:'Add to poem'}).click();return text!;
}
test('definitions, keyboard placement, autosave, collection, and export',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await ready(page);
  const first=page.locator('.word-tray .rare').first();const word=await first.getAttribute('data-word');
  await first.click();await expect(page.getByRole('dialog')).toContainText(word!);
  await expect(page.getByRole('link',{name:'Merriam-Webster'})).toHaveAttribute('href',`https://www.merriam-webster.com/dictionary/${word}`);
  await page.getByRole('button',{name:'Add to poem'}).click();await expect(page.locator('.poem-board .word-tile')).toHaveCount(1);
  const placed=page.locator('.poem-board .word-tile');const before=await placed.boundingBox();await placed.press('Shift+ArrowRight');
  expect((await placed.boundingBox())!.x).toBeGreaterThan(before!.x);
  await page.getByLabel('Poem title').fill('An evening kept');
  await page.reload();await expect(page.locator('.poem-board .word-tile')).toHaveCount(1);await expect(page.getByLabel('Poem title')).toHaveValue('An evening kept');
  await page.getByRole('button',{name:'Keep poem',exact:true}).click();await page.getByRole('button',{name:'Poems',exact:true}).click();
  await expect(page.locator('.poem-card')).toContainText('An evening kept');await expect(page.locator('.poem-preview')).toContainText(word!);
  const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Export',exact:true}).click();
  const download=await downloaded;expect(download.suggestedFilename()).toBe('An evening kept.txt');
  const stream=await download.createReadStream();let exported='';for await(const chunk of stream!)exported+=chunk.toString();expect(exported).toContain(word);
  await page.getByRole('button',{name:'Open poem'}).click();await expect(page.getByLabel('Poem title')).toHaveValue('An evening kept');expect(errors).toEqual([]);
});
test('drag places and returns tiles, undo restores them, and shuffling preserves a poem',async({page})=>{
  await ready(page);const tile=page.locator('.word-tray .rare').first();const id=await tile.getAttribute('data-tile-id');
  await tile.scrollIntoViewIfNeeded();const from=await tile.boundingBox(),board=await page.locator('.poem-board').boundingBox();
  await page.mouse.move(from!.x+15,from!.y+15);await page.mouse.down();await page.mouse.move(board!.x+160,board!.y+90,{steps:12});await page.mouse.up();
  await expect(page.locator(`.poem-board [data-tile-id="${id}"]`)).toBeVisible();await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'New assortment'}).click();await expect(page.locator(`.poem-board [data-tile-id="${id}"]`)).toHaveCount(1);
  const placed=page.locator(`.poem-board [data-tile-id="${id}"]`);const start=await placed.boundingBox(),tray=await page.locator('.word-tray').boundingBox();
  await page.mouse.move(start!.x+15,start!.y+15);await page.mouse.down();await page.mouse.move(tray!.x+15,tray!.y+15,{steps:12});await page.mouse.up();
  await expect(page.locator('.poem-board .word-tile')).toHaveCount(0);await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('.poem-board .word-tile')).toHaveCount(1);
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(page.locator('.poem-board .word-tile')).toHaveCount(0);
});
test('new sheets keep previous work, settings persist, and backups restore the draft to collection',async({page,browser})=>{
  test.setTimeout(60000);
  await ready(page);await place(page);await page.getByLabel('Poem title').fill('First');await page.getByRole('button',{name:'New poem',exact:true}).click();
  await expect(page.locator('.poem-board .word-tile')).toHaveCount(0);await page.getByRole('button',{name:'Poems',exact:true}).click();await expect(page.locator('.poem-card')).toContainText('First');
  await page.getByRole('button',{name:'Compose',exact:true}).click();await place(page);await page.getByLabel('Poem title').fill('Draft to restore');
  await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByLabel('Cotton', {exact:true}).check();await page.getByLabel('Include common connectors').uncheck();
  await page.reload();await expect(page.getByLabel('Poem title')).toHaveValue('Draft to restore');await page.getByRole('button',{name:'Settings',exact:true}).click();await expect(page.getByLabel('Cotton',{exact:true})).toBeChecked();
  const backup=await page.evaluate(()=>localStorage.getItem('the-word-cabinet.v1')!);
  const restoreContext=await browser.newContext({baseURL:'http://127.0.0.1:5177'});const fresh=await restoreContext.newPage();await ready(fresh);await fresh.getByRole('button',{name:'Settings',exact:true}).click();
  await fresh.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await fresh.getByRole('button',{name:'Poems',exact:true}).click();await expect(fresh.locator('.poem-card')).toHaveCount(2);await expect(fresh.locator('.poem-collection')).toContainText('Draft to restore');
  await restoreContext.close();await page.getByRole('button',{name:'Compose',exact:true}).click();await page.getByRole('button',{name:'New assortment'}).click();await expect(page.locator('.word-tray .common')).toHaveCount(3);
});
test('touch placement and dragging work on a narrow screen, with no page overflow',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();await ready(page);
  const word=await place(page);const tile=page.locator(`.poem-board [data-word="${word}"]`);await tile.scrollIntoViewIfNeeded();
  const rect=await tile.boundingBox();const client=await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect!.x+15,y:rect!.y+15}]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rect!.x+45,y:rect!.y+75}]});
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  expect((await tile.boundingBox())!.y).toBeGreaterThan(rect!.y+30);
  for(const width of [320,390,768]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
  await context.close();
});
test('material failure retains usable CSS surfaces and placement',async({page})=>{
  await ready(page);await page.locator('.material-frame[data-renderer="webgl"]').waitFor();
  await page.locator('.material-frame canvas').evaluate((canvas:HTMLCanvasElement)=>{canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();});
  await expect(page.locator('.material-frame')).toHaveAttribute('data-renderer','css');await place(page);await expect(page.locator('.poem-board .word-tile')).toHaveCount(1);
});
test('dragging near the viewport edge scrolls a long sheet',async({page})=>{
  await page.setViewportSize({width:390,height:844});await ready(page);
  const tile=page.locator('.word-tray .word-tile').last();await tile.scrollIntoViewIfNeeded();
  const startScroll=await page.evaluate(()=>scrollY);expect(startScroll).toBeGreaterThan(200);
  const rect=await tile.boundingBox();await page.mouse.move(rect!.x+15,rect!.y+15);await page.mouse.down();
  await page.mouse.move(150,20,{steps:8});
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeLessThan(startScroll-160);
  await page.mouse.up();await expect(page.locator('.floating-tile')).toHaveCount(0);
});
