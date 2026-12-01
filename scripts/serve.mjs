import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const types = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp4':'video/mp4',
  '.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'
};
export const csp = "default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self'; img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

export function createStaticServer(dir = resolve('dist')) {
  return createServer(async (req,res)=>{
    let target;
    let status=200;
    try {
      const url=new URL(req.url,'http://localhost');
      const decoded=decodeURIComponent(url.pathname);
      target=resolve(dir,'.'+decoded);
      if (target!==dir&&!target.startsWith(dir+sep)) throw new Error('outside');
      if ((await stat(target)).isDirectory()) target=resolve(target,'index.html');
      else if (target.includes('/_headers')) throw new Error('configuration file');
      await stat(target);
    } catch { target=resolve(dir,'404.html'); status=404; }
    try {
      const content=await readFile(target);
      res.writeHead(status,{
        'Content-Type':types[extname(target)]??'application/octet-stream','Content-Security-Policy':csp,
        'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin',
        'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
      });
      res.end(req.method==='HEAD'?undefined:content);
    } catch { res.writeHead(500); res.end('Build the project before starting the server.'); }
  });
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT||4173);
  createStaticServer().listen(port,'0.0.0.0',()=>console.log(`UP2DATE is available at http://localhost:${port}`));
}
