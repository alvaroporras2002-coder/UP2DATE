import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { motionCatalog, soundCatalog } from '../app/assets.js';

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
