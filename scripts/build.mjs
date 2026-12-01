import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { motionCatalog, soundCatalog } from '../app/assets.js';
import { featurePage, home, landing, legalPage, notFound, pageInfo, privateRoutes, publicRoutes } from '../app/public.js';
import { escape, prefixLinks } from '../app/ui.js';
import { selectFeaturePhotos } from '../app/gallery.js';
import { featureForPath } from '../app/features.js';

function siteOrigin(raw) {
  if (!raw) return '';
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password || !/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(url.pathname) || url.search || url.hash) {
    throw new Error('UP2DATE_SITE_URL must be an HTTPS URL with an optional simple base path and no credentials');
  }
  return url.origin + url.pathname.replace(/\/$/,'');
}

const siteUrl = siteOrigin(process.env.UP2DATE_SITE_URL);
const config = {
  siteUrl,
  basePath: siteUrl ? new URL(siteUrl).pathname.replace(/\/$/,'') : '',
  gaId: process.env.UP2DATE_GA_ID || '',
  gaDebug: process.env.UP2DATE_GA_DEBUG === 'true',
  searchVerification: process.env.UP2DATE_SEARCH_VERIFICATION || ''
};
if (config.gaId && !/^G-[A-Z0-9]+$/.test(config.gaId)) throw new Error('Invalid UP2DATE_GA_ID');
if (config.searchVerification && !/^[a-zA-Z0-9_-]{10,120}$/.test(config.searchVerification)) {
  throw new Error('Invalid Search Console verification value');
}

const languages = path => path === '/en' || path.startsWith('/en/') ? 'en' : 'es';
const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
const htmlPath = path => path === '/' ? 'index.html' : path === '/404' ? '404.html' : path.slice(1)+'/index.html';

function document(path,lang,body) {
  const info = pageInfo(path,lang);
  const canonical = config.siteUrl && publicRoutes.includes(path) ? config.siteUrl+path : '';
  const alternativeLanguage=lang==='en'?'es':'en';
  const alternate = featureForPath(path)?.paths[alternativeLanguage] ??
    (lang==='en' ? path.slice(3)||'/' : path==='/' ? '/en' : '/en'+path);
  const landingPage = path==='/' || path==='/en';
  const schema = landingPage ? {
    '@context':'https://schema.org', '@type':'SoftwareApplication', name:'UP2DATE',
    applicationCategory:'BusinessApplication', operatingSystem:'Web', inLanguage:lang,
    description:info.description, ...(canonical ? { url:canonical, image:config.siteUrl+'/social.png' } : {}),
    offers:[9,19,39].map(price=>({ '@type':'Offer', price, priceCurrency:'USD' }))
  } : null;
  return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(info.title)} · UP2DATE</title><meta name="description" content="${escape(info.description)}">
<meta name="robots" content="${info.index&&config.siteUrl?'index,follow':'noindex,follow'}">
<meta name="theme-color" content="#075b46">
<link rel="icon" type="image/svg+xml" href="/brand.svg"><link rel="icon" sizes="32x32" href="/favicon.png">
<link rel="apple-touch-icon" href="/touch-icon.png">
<link rel="stylesheet" href="/app/style.css">
${canonical ? `<link rel="canonical" href="${escape(canonical)}"><link rel="alternate" hreflang="${lang}" href="${escape(canonical)}"><link rel="alternate" hreflang="${languages(alternate)}" href="${escape(config.siteUrl+alternate)}"><meta property="og:url" content="${escape(canonical)}">` : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="UP2DATE"><meta property="og:locale" content="${lang==='en'?'en_US':'es_CR'}">
<meta property="og:title" content="${escape(info.title)} · UP2DATE"><meta property="og:description" content="${escape(info.description)}">
<meta property="og:image" content="${escape(config.siteUrl)}/social.png"><meta property="og:image:alt" content="UP2DATE">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${config.searchVerification && landingPage ? `<meta name="google-site-verification" content="${escape(config.searchVerification)}">` : ''}
${schema ? `<script type="application/ld+json">${json(schema)}</script>` : ''}
<script type="application/json" id="runtime-config">${json(config)}</script>
<script type="module" src="/app/main.js"></script>
</head><body><a class="skip-link" href="#main">${lang==='es'?'Ir al contenido':'Skip to content'}</a><div id="root">${body}</div>
<div id="floating"><div id="toast" role="status" aria-live="polite"></div></div>
<noscript>${lang==='es'?'Activa JavaScript para usar el panel demo.':'Enable JavaScript to use the demo dashboard.'}</noscript></body></html>`;
}

const directory = resolve('dist');
await rm(directory,{ recursive:true,force:true });
await mkdir(directory,{ recursive:true });
await Promise.all([cp('public',directory,{ recursive:true }),cp('app',directory+'/app',{ recursive:true })]);
const photos=JSON.parse(await readFile('public/photos.json','utf8'));
const photoData=selectFeaturePhotos(photos);
await writeFile(directory+'/app/feature-photo-data.js','export default '+json(photoData)+';\n');
await Promise.all([...publicRoutes,...privateRoutes,'/404'].map(async path=>{
  const lang=languages(path);
  const slug=basename(path);
  const feature=featureForPath(path);
  const body=path==='/'||path==='/en'?landing(lang,photoData):feature?featurePage(lang,feature,photoData):
    ['legal','privacy'].includes(slug)?legalPage(lang,slug):path==='/404'?notFound(lang):'';
  const target=directory+'/'+htmlPath(path);
  await mkdir(resolve(target,'..'),{ recursive:true });
  await writeFile(target,prefixLinks(document(path,lang,body),config.basePath));
}));
for (const path of ['/catalog','/en/catalog']) {
  const lang=languages(path);
  const target=escape(config.basePath+home(lang)+'#producto');
  const file=directory+'/'+htmlPath(path);
  await mkdir(resolve(file,'..'),{recursive:true});
  await writeFile(file,`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>UP2DATE</title>
<meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0; url=${target}">
<a href="${target}">${lang==='en'?'Explore features':'Explorar funciones'}</a></html>`);
}
const indexable=publicRoutes.filter(path=>pageInfo(path,languages(path)).index);
await writeFile(directory+'/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  (config.siteUrl ? indexable.map(path=>`  <url><loc>${escape(config.siteUrl+path)}</loc></url>`).join('\n')+'\n' : '')+
  '</urlset>\n');
await writeFile(directory+'/robots.txt',config.siteUrl ? `User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n` : 'User-agent: *\nAllow: /\n');
const inventory=[
  ...motionCatalog.map(({ id,type,file,family,es,en })=>({ id,type,file,section:family,es,en })),
  ...soundCatalog.map(({ id,type,file,family,es,en })=>({ id,type,file,section:'catalog/sounds/'+family,es,en })),
  ...photos
];
await writeFile(directory+'/inventory.json',JSON.stringify(inventory,null,2)+'\n');
console.log(`Built ${publicRoutes.length+privateRoutes.length+1} pages and ${inventory.length} inventory entries in dist/`);
