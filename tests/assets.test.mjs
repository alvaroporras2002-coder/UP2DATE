import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { motionCatalog, soundCatalog } from '../app/assets.js';
import { landing } from '../app/public.js';
import { selectGallery } from '../app/gallery.js';
import { prefixLinks } from '../app/ui.js';

test('500 connected animation variants have different keyframes or timing',async()=>{
  assert.equal(motionCatalog.length,500);
  assert.equal(new Set(motionCatalog.map(row=>row.id)).size,500);
  assert.equal(new Set(motionCatalog.map(row=>JSON.stringify([row.frames,row.duration]))).size,500);
  const sources=await Promise.all(['main','public','screens'].map(file=>readFile(`app/${file}.js`,'utf8')));
  const source=sources.join('\n');
  for (const family of new Set(motionCatalog.map(row=>row.family))) {
    assert.match(source,new RegExp(`(?:["']|data-enter="|data-motion=")${family}["']`),family);
  }
});

test('100 Web Audio cues have unique rhythms or tones',()=>{
  assert.equal(soundCatalog.length,100);
  assert.equal(new Set(soundCatalog.map(row=>row.id)).size,100);
  assert.equal(new Set(soundCatalog.map(row=>JSON.stringify([row.wave,row.pace,row.tones]))).size,100);
  assert.ok(soundCatalog.every(row=>row.tones.length>=2 && row.tones.every(tone=>tone>50&&tone<2800)));
});

test('200 local WebP photographs have unique bytes, descriptions and source metadata',async()=>{
  const photos=JSON.parse(await readFile('public/photos.json','utf8'));
  assert.equal(photos.length,200);
  assert.equal(new Set(photos.map(row=>row.id)).size,200);
  assert.equal(new Set(photos.map(row=>row.es)).size,200);
  assert.equal(new Set(photos.map(row=>row.en)).size,200);
  const files=await Promise.all(photos.map(row=>readFile('public/'+row.file)));
  assert.ok(photos.every(row=>row.source&&row.license&&row.licenseUrl&&row.section));
  assert.ok(files.every(file=>file.subarray(8,12).toString()==='WEBP'&&file.length<45000));
  assert.equal(new Set(files.map(file=>createHash('sha256').update(file).digest('hex'))).size,200);
});

test('landing photos offer three local resolutions on the GitHub Pages path',async()=>{
  const gallery=selectGallery(JSON.parse(await readFile('public/photos.json','utf8')));
  for (const lang of ['es','en']) {
    const html=prefixLinks(landing(lang,gallery),'/UP2DATE');
    assert.equal(prefixLinks(html,'/UP2DATE'),html);
    const photos=[...html.matchAll(/srcset="([^"]*)" sizes="[^"]*" alt="[^"]+"[\s\S]*?data-landing-photo/g)];
    assert.equal(photos.length,4);
    const sources=photos.flatMap(match=>match[1].split(', '));
    assert.equal(new Set(sources).size,12);
    await Promise.all(sources.map(async source=>{
      const [path,width]=source.split(' ');
      assert.match(path,/^\/UP2DATE\/landing\/[a-z]+-(400|800|1200)\.webp$/);
      assert.ok(path.endsWith('-'+width.slice(0,-1)+'.webp'));
      const image=await readFile('public'+path.slice('/UP2DATE'.length));
      assert.equal(image.subarray(8,12).toString(),'WEBP');
      assert.ok(image.length<260000);
    }));
  }
});

test('both landing pages show exactly 100 different gallery photos inline',async()=>{
  const gallery=selectGallery(JSON.parse(await readFile('public/photos.json','utf8')));
  assert.equal(gallery.length,10);
  assert.ok(gallery.every(group=>group.photos.length===10));
  for (const lang of ['es','en']) {
    const html=prefixLinks(landing(lang,gallery),'/UP2DATE');
    const galleryHtml=html.split('id="galeria"')[1].split('</section>')[0];
    const photos=[...galleryHtml.matchAll(/<img src="([^"]+)" alt="([^"]+)"/g)];
    assert.equal(photos.length,100);
    assert.equal(new Set(photos.map(match=>match[1])).size,100);
    assert.ok(photos.every(match=>match[1].startsWith('/UP2DATE/photos/')));
    assert.doesNotMatch(html,/href="[^"]*\/catalog"/);
  }
});
