import type { Plugin } from 'vite';

// Load the heavy files (code, pictures, video, music) from this project's own
// *.pages.dev address, and keep the page itself on aakashpahuja.in.
//
// Why: many Indian internet lines reach aakashpahuja.in through Singapore and
// *.pages.dev through Mumbai. Measured 1 Jan 2027: 3-5 s against 0.3 s per file.
//
// Safety: some offices block *.pages.dev. The loader asks for the stylesheet
// there first; no good answer in WAIT ms, or a failed start → everything comes
// from the page's own address, exactly as before.

const WAIT = 2500;
// A file that is new to a Cloudflare city can hang for many seconds. Not started
// by then → ask the page's own address as well (main.tsx lets only one copy run).
const SECOND_TRY = 8000;

/** Where this build's files also live. Production: the project's fixed address.
 *  Preview: this one build's address, so a preview tests the same two-address path. */
function nearHost(): string {
  const url = process.env.CF_PAGES_URL; // https://<build>.<project>.pages.dev
  if (!url) return '';
  const { hostname, origin } = new URL(url);
  return process.env.CF_PAGES_BRANCH === 'main' ? `https://${hostname.split('.').slice(-3).join('.')}` : origin;
}

function loader(near: string, js: string, css: string[], pre: string[]): string {
  return `(function(){
var near=${JSON.stringify(near)},js=${JSON.stringify(js)},css=${JSON.stringify(css)},pre=${JSON.stringify(pre)};
window.__near='';
function link(rel,href,done){var l=document.createElement('link');l.rel=rel;l.crossOrigin='';l.href=href;if(done)l.onload=l.onerror=done;document.head.appendChild(l)}
function start(base){
window.__near=base;
pre.concat(js).forEach(function(f){link('modulepreload',base+f)});
if(base)setTimeout(function(){if(!window.__started)start('')},${SECOND_TRY});
var left=css.length;
function run(){if(--left>0)return;var s=document.createElement('script');s.type='module';s.crossOrigin='';s.src=base+js;if(base)s.onerror=function(){if(!window.__started)start('')};document.head.appendChild(s)}
css.length?css.forEach(function(f){link('stylesheet',base+f,run)}):run();
}
if(!near||near===location.origin||!window.AbortController)return start('');
pre.concat(js).forEach(function(f){link('modulepreload',near+f)});
var stop=new AbortController(),t=setTimeout(function(){stop.abort()},${WAIT});
fetch(near+css[0],{signal:stop.signal}).then(function(r){clearTimeout(t);return r.ok&&/css/.test(r.headers.get('content-type')||'')?near:''},function(){clearTimeout(t);return''}).then(start);
})()`;
}

export default function nearFiles(): Plugin {
  return {
    name: 'near-files',
    apply: 'build',
    enforce: 'post',
    config: () => ({
      // Chunks find each other next to themselves, whichever address they came from.
      experimental: {
        renderBuiltUrl: (_file, { hostType }) => (hostType === 'html' ? undefined : { relative: true }),
      },
    }),
    transform(code, id) {
      if (!/\/src\/.*\.tsx?$/.test(id) || !code.includes('/assets/')) return;
      return { code: code.replace(/(["'])(\/assets\/[\w.-]+)\1/g, '(window.__near+"$2")'), map: null };
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const pick = (re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);
        const [js] = pick(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g);
        const css = pick(/<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+)">/g);
        const pre = pick(/<link rel="modulepreload" crossorigin href="([^"]+)">/g);
        if (!js || !css.length) throw new Error('near-files: the built page looks different; check vite.nearFiles.ts');
        return html
          .replace(/\s*<script type="module"[^>]*src="[^"]+"[^>]*><\/script>/g, '')
          .replace(/\s*<link rel="(?:modulepreload|stylesheet)" crossorigin href="\/assets\/[^"]+">/g, '')
          .replace('</head>', () => `  <style>body{background:#05060b}.skip-link{position:absolute;left:-999px}</style>\n    <script>${loader(nearHost(), js, css, pre)}</script>\n  </head>`);
      },
    },
  };
}
