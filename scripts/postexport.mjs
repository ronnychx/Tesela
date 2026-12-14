// Ajusta dist/ tras `expo export`: rutas relativas, fuentes, manifest, arranque, iconos y service worker.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dist = process.argv[2] || 'dist';
const p = (...a) => path.join(dist, ...a);
let html = fs.readFileSync(p('index.html'), 'utf8');

html = html.replace('<html lang="en">', '<html lang="es">');
html = html.replace('<title>Tesela</title>', '<title>Tesela</title>\n    <meta name="claude:search" content="Prototipo funcional de Tesela, una app de hábitos y objetivos en español. Se marcan hábitos con un toque, se fija una prioridad del día, se siguen objetivos con meta o fecha límite y se genera un recap mensual o semanal para stories. Estética oscura con degradados de color, parecida a un tracker de hábitos." />');
html = html.replaceAll('src="/_expo/', 'src="./_expo/').replace('href="/favicon.ico"', 'href="./favicon.png"');
html = html.replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"');

const fontFace = (fam, file, w, it = false) =>
  `@font-face{font-family:"${fam}";src:url("./fonts/${file}") format("woff2");font-weight:${w};${it ? 'font-style:italic;' : ''}font-display:swap}`;

// Pantallas de arranque de iOS ya generadas en public/splash: ancho css, alto css, densidad
const IOS = [[430, 932, 3], [393, 852, 3], [390, 844, 3], [428, 926, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [375, 667, 2], [402, 874, 3], [440, 956, 3], [360, 780, 3]];
const splash = IOS.filter(([w, h, r]) => fs.existsSync(p('splash', `ios-${w * r}x${h * r}.png`)))
  .map(([w, h, r]) => `    <link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)" href="./splash/ios-${w * r}x${h * r}.png" />`)
  .join('\n');

const head = `
    <link rel="manifest" href="./manifest.json" />
    <link rel="preload" href="./fonts/Haskoy-ExtraBold.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="./fonts/Haskoy-Regular.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    <meta name="apple-mobile-web-app-title" content="Tesela" />
    <meta name="theme-color" content="#0a0a0a" />
    <meta name="description" content="Marca tus hábitos y objetivos cada día y recibe el recap de tu mes." />
${splash}
    <style id="tesela">
      ${fontFace('Haskoy', 'Haskoy-Regular.woff2', 400)}
      ${fontFace('Haskoy', 'Haskoy-Medium.woff2', 500)}
      ${fontFace('Haskoy', 'Haskoy-Bold.woff2', 700)}
      ${fontFace('Haskoy', 'Haskoy-ExtraBold.woff2', 800)}
      ${fontFace('Haskoy', 'Haskoy-LightItalic.woff2', 300, true)}
      html,body{background:#0a0a0a;color:#f4f2ec;-webkit-tap-highlight-color:transparent;overflow:hidden;overscroll-behavior:none}
      #root{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);box-sizing:border-box}
      input,textarea{outline:none}
      :focus-visible{outline:2px solid #f4f2ec;outline-offset:2px}
      input:focus-visible,textarea:focus-visible{outline:none}
      #boot{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;background:#0a0a0a;display:flex;align-items:center;justify-content:center;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);box-sizing:border-box;transition:opacity .45s ease}
      #boot.out{opacity:0}
      #boot.out img{transform:scale(1.06);transition:transform .45s ease}
      /* Arranque: el bonsái aparece desde su centro hacia fuera (empieza antes de que cargue la app) */
      @property --r{syntax:'<percentage>';inherits:false;initial-value:0%}
      #boot img{width:96px;height:80px;--r:0%;-webkit-mask-image:radial-gradient(circle at 50% 50%,#000 var(--r),transparent calc(var(--r) + 18%));mask-image:radial-gradient(circle at 50% 50%,#000 var(--r),transparent calc(var(--r) + 18%));animation:tgrow 1.4s cubic-bezier(.3,.1,.2,1) .15s forwards,tscale 1.4s cubic-bezier(.2,.8,.2,1) .15s both}
      @keyframes tgrow{to{--r:88%}}
      @keyframes tscale{from{transform:scale(.9)}to{transform:scale(1)}}
      /* Primera apertura del día: el bonsái espera a la frase */
      #boot.wait img{animation:none;opacity:0}
      #boot.wait.go img{opacity:1;animation:tgrow .65s cubic-bezier(.3,.1,.2,1) forwards,tscale .65s cubic-bezier(.2,.8,.2,1) both}
      #boot .msg{position:absolute;left:30px;right:30px;top:50%;transform:translateY(-50%);text-align:center;font-family:Haskoy,system-ui,sans-serif;opacity:0;pointer-events:none}
      #boot .msg b{display:block;font-weight:800;font-size:31px;line-height:1.1;letter-spacing:-.03em;color:#f4f2ec;text-wrap:balance}
      #boot .msg span{display:block;margin-top:12px;font-size:16px;font-weight:500;line-height:1.35;color:#8f8f8f}
      #boot .msg.in{animation:msgin .45s cubic-bezier(.2,.8,.2,1) forwards}
      #boot .msg.out{animation:msgout .4s ease-in forwards}
      @keyframes msgin{from{opacity:0;transform:translateY(calc(-50% + 14px));filter:blur(6px)}to{opacity:1;transform:translateY(-50%);filter:blur(0)}}
      @keyframes msgout{from{opacity:1;transform:translateY(-50%);filter:blur(0)}to{opacity:0;transform:translateY(calc(-50% - 10px));filter:blur(6px)}}
      @media (prefers-reduced-motion:reduce){#boot img,#boot.wait.go img{animation:none;-webkit-mask-image:none;mask-image:none}#boot .msg.in{animation:none;opacity:1}#boot .msg.out{animation:none;opacity:0}}
    </style>
`;
html = html.replace('</head>', head + '</head>');
if (!html.includes('<div id="root"></div>')) throw new Error('No encuentro #root');
html = html.replace('<div id="root"></div>', '<div id="root"></div>\n    <div id="boot" aria-hidden="true"><img src="./tree.png" alt="" /></div>\n    <script>/* ¿Primera apertura del día? El bonsái espera a la frase (se decide antes de cargar la app) */try{var b=document.getElementById("boot"),o=JSON.parse(localStorage.getItem("tesela:v1")||"null"),p=JSON.parse(localStorage.getItem("tesela:open")||"{}"),n=new Date(),d=n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0");if(o&&o.onboarded&&(p.last!==d||/[?&]apertura/.test(location.search)))b.classList.add("wait")}catch(e){}</script>');

// El prefijo «_» está reservado en el alojamiento de artifacts: el bundle pasa a ./js/
const webJs = p('_expo', 'static', 'js', 'web');
fs.mkdirSync(p('js'), { recursive: true });
for (const f of fs.existsSync(webJs) ? fs.readdirSync(webJs) : []) {
  if (!f.endsWith('.js')) continue;
  fs.renameSync(path.join(webJs, f), p('js', f));
  html = html.replace(`./_expo/static/js/web/${f}`, `./js/${f}`);
}
fs.rmSync(p('_expo'), { recursive: true, force: true });
fs.writeFileSync(p('index.html'), html);

fs.writeFileSync(p('manifest.json'), JSON.stringify({
  name: 'Tesela', short_name: 'Tesela',
  description: 'Marca tus hábitos y objetivos cada día y recibe el recap de tu mes.',
  lang: 'es', start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
  background_color: '#0a0a0a', theme_color: '#0a0a0a',
  icons: [
    { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: './icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: './icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2));

// Service worker: abre sin conexión. El nombre de caché cambia con cada versión del bundle.
const bundle = fs.readdirSync(p('js')).filter((f) => f.endsWith('.js')).sort();
const stamp = crypto.createHash('sha1').update(bundle.join('')).digest('hex').slice(0, 10);
const fonts = fs.readdirSync(p('fonts')).filter((f) => f.endsWith('.woff2')).sort().map((f) => `./fonts/${f}`);
const shell = ['./', './manifest.json', './tree.png', './icon-192.png', './apple-touch-icon.png', ...bundle.map((b) => `./js/${b}`), ...fonts];
fs.writeFileSync(p('sw.js'), `const CACHE = 'tesela-${stamp}';
const SHELL = ${JSON.stringify(shell)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    // La página, primero de la red (para recibir versiones nuevas); sin conexión, la guardada.
    e.respondWith(fetch(r).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put('./', cp)); return res; })
      .catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)); }
    return res;
  })));
});
// Recordatorios: «Hoy toca Correr.» Al tocar, abre Tesela.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Tesela', { body: d.body || '', icon: './icon-192.png', badge: './icon-192.png', tag: d.tag || 'tesela', data: { url: './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return self.clients.openWindow('./');
  }));
});
`);

const left = html.match(/(?:src|href)="\/(?!\/)/g) || [];
console.log('rutas absolutas restantes:', left.length);
