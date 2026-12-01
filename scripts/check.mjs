import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { privateRoutes, publicRoutes } from '../app/public.js';
import { createStaticServer } from './serve.mjs';

for (const script of ['build','test']) {
  const result=spawnSync('npm',['run',script],{ stdio:'inherit' });
  if (result.status!==0) process.exit(result.status??1);
}

const server=createStaticServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
  const origin='http://127.0.0.1:'+server.address().port;
  const routes=[...publicRoutes,...privateRoutes];
  const internal = new Set();
  for (const route of routes) {
    const response=await fetch(origin+route);
    assert.equal(response.status,200,route);
    const body=await response.text();
    assert.match(body,/<title>.+· UP2DATE<\/title>/,route);
    if (privateRoutes.includes(route)) assert.match(body,/content="noindex,follow"/,route);
    for (const match of body.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)(?:[?#][^"]*)?"/g)) internal.add(match[1]);
    if (route==='/' || route==='/en') assert.match(body,/https:\/\/wa\.me\/50660698932/,route);
  }
  for (const path of internal) assert.equal((await fetch(origin+path)).status,200,path);
  const response=await fetch(origin+'/missing-example');
  assert.equal(response.status,404);
  assert.match(await response.text(),/Esta página no existe/);
  const inventory=JSON.parse(await readFile('dist/inventory.json','utf8'));
  for (const [path,type] of [['/brand.svg','image/svg+xml'],['/favicon.png','image/png'],['/touch-icon.png','image/png'],
    ['/social.png','image/png'],['/academies.mp4','video/mp4'],['/academies-poster.webp','image/webp'],['/photos.json','application/json'],['/inventory.json','application/json']]) {
    const item=await fetch(origin+path);
    assert.ok(item.ok && item.headers.get('content-type').startsWith(type),path);
  }
  const versions=JSON.parse(await readFile('dist/photos.json','utf8'));
  assert.equal(versions.length,inventory.filter(row=>row.type==='photo').length);
  assert.equal(new Set(inventory.map(row=>row.id)).size,inventory.length);
  assert.match((await fetch(origin+'/')).headers.get('content-security-policy'),/frame-ancestors 'none'/);
  console.log('Routes, linked files, 404 status, security headers, private SEO metadata and catalog inventory verified');
} finally { server.close(); }
