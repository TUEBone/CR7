// A worker owns one complete game version. Browsers activate an update after
// the previous version's windows close, keeping running matches consistent.
const revision = new URL(self.location.href).searchParams.get('rev');
const prefix = 'cr7-offline:' + self.registration.scope + ':';
const cacheName = prefix + revision;
const base = self.registration.scope;
const runtimeFile = path => /^(index\.html|[^/]+\.(?:css|js|webmanifest|png|webp|ico)|(?:js|assets)\/.*\.(?:js|json|css|png|jpe?g|webp|avif|svg|mp3|ogg|wav|woff2?))$/.test(path) && !['sw.js','offline-files.json'].includes(path);

async function inventory() {
  if (revision === 'bundled') {
    const response = await fetch(new URL('offline-files.json', base), {cache:'reload'});
    if (!response.ok) throw Error('Dateiliste fehlt');
    return response.json();
  }
  const response = await fetch('https://api.github.com/repos/TUEBone/CR7/git/trees/' + revision + '?recursive=1');
  if (!response.ok) throw Error('Versionsliste fehlt');
  const tree = await response.json();
  if (tree.truncated || tree.sha !== revision) throw Error('Versionsliste unvollständig');
  const files = tree.tree.filter(item => item.type === 'blob' && runtimeFile(item.path));
  if (!files.some(f => f.path === 'index.html') || !files.some(f => f.path === 'js/game.js')) throw Error('Spieldateien fehlen');
  return files;
}
async function installGame() {
  const files = await inventory();
  const destination = await caches.open(cacheName);
  const oldNames = (await caches.keys()).filter(name => name.startsWith(prefix) && name !== cacheName);
  async function copy(file) {
    const url = new URL(file.path, base).href;
    for (const name of oldNames) {
      const cached = await (await caches.open(name)).match(url);
      if (cached && file.sha && cached.headers.get('x-cr7-blob') === file.sha) {
        await destination.put(url, cached);
        return;
      }
    }
    const response = await fetch(url, {cache:'reload'});
    if (response.status !== 200) throw Error(file.path);
    const bytes = await response.arrayBuffer();
    const header = new TextEncoder().encode('blob ' + bytes.byteLength + '\0');
    const blob = new Uint8Array(header.length + bytes.byteLength);
    blob.set(header); blob.set(new Uint8Array(bytes),header.length);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-1',blob));
    const hash = Array.from(digest, n=>n.toString(16).padStart(2,'0')).join('');
    if (file.sha && hash !== file.sha) throw Error('Versionskonflikt: '+file.path);
    const headers = new Headers({'Content-Type':response.headers.get('Content-Type') || 'application/octet-stream','x-cr7-blob':hash});
    await destination.put(url, new Response(bytes,{headers}));
  }
  // Limit peak memory on phones. Wait for in-flight copies before cleanup.
  let index=0, failed;
  async function next() {
    while (!failed && index < files.length) {
      const file = files[index++];
      try { await copy(file); } catch(error) { failed=error; }
    }
  }
  await Promise.all([next(),next()]);
  if(failed){await caches.delete(cacheName);throw failed;}
}
self.addEventListener('install', event => event.waitUntil(installGame()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
  await self.clients.claim();
})()));

async function serve(request,url) {
  const path = url.pathname.endsWith('/') && url.pathname === new URL(base).pathname ? 'index.html' : url.pathname;
  const cached = await (await caches.open(cacheName)).match(new URL(path,base).href);
  if (!cached) return fetch(request);
  const range = request.headers.get('range');
  if (!range) return cached;
  const body = await cached.blob(), size = body.size;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return cached;
  const start = match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]),size-1) : size-1;
  if (start>end || start>=size) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(body.slice(start,end+1),{status:206,headers:{
    'Content-Type':body.type, 'Accept-Ranges':'bytes','Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+size
  }});
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if(event.request.method==='GET' && url.href.startsWith(base)) event.respondWith(serve(event.request,url));
});
