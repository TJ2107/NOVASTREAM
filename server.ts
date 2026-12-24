import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { Readable } from 'stream';
import { gunzipSync } from 'zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function isSafeExternalHttpUrl(rawUrl: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80')
  ) {
    return null;
  }
  const m172 = host.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return null;
  }
  return parsed;
}

function rewriteM3u8(content: string, baseUrl: string, customHeadersStr?: string): string {
  const extraParam = customHeadersStr ? `&headers=${encodeURIComponent(customHeadersStr)}` : '';
  const lines = content.split('\n');
  let parsedBase: URL;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    parsedBase = new URL('http://localhost');
  }

  return lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return line;

    if (trimmed.startsWith('#')) {
      // Rewrite URI attributes in tags such as #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA, #EXT-X-I-FRAME-STREAM-INF
      return line.replace(/URI=(?:"([^"]+)"|([^,>\s]+))/g, (match, qUri, unqUri) => {
        const rawUri = qUri || unqUri;
        try {
          const abs = new URL(rawUri, baseUrl);
          // Inherit query parameters (auth tokens, sessions) if relative URI doesn't have its own
          if (!abs.search && parsedBase.search) {
            abs.search = parsedBase.search;
          }
          return `URI="/api/proxy?url=${encodeURIComponent(abs.href)}${extraParam}"`;
        } catch {
          return match;
        }
      });
    }

    // Segment or sub-playlist line
    try {
      const abs = new URL(trimmed, baseUrl);
      // Inherit query parameters (auth tokens, sessions) if relative segment doesn't have its own
      if (!abs.search && parsedBase.search) {
        abs.search = parsedBase.search;
      }
      return `/api/proxy?url=${encodeURIComponent(abs.href)}${extraParam}`;
    } catch {
      return line;
    }
  }).join('\n');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // CORS preflight for proxy
  app.options(['/api/proxy', '/proxy'], (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
    res.sendStatus(204);
  });

  // Header names that break iframe embedding or enforce CSP/upgrade-insecure-requests on proxied pages
  const BLOCKED_RESPONSE_HEADERS = new Set([
    'content-encoding',
    'transfer-encoding',
    'content-length',
    'x-frame-options',
    'content-security-policy',
    'content-security-policy-report-only',
    'strict-transport-security',
    'cross-origin-opener-policy',
    'cross-origin-embedder-policy',
    'cross-origin-resource-policy',
    'location',
    'set-cookie'
  ]);

  function buildMixedContentGuardScript(extraParam: string, baseOrigin: string, baseUrl: string): string {
    const safeExtra = JSON.stringify(extraParam);
    const safeOrigin = JSON.stringify(baseOrigin);
    const safeBase = JSON.stringify(baseUrl);
    return `<script>(function(){try{
var EXTRA=${safeExtra};var BASE_ORIGIN=${safeOrigin};var BASE_URL=${safeBase};
function isAlreadyProxied(s){
return s.startsWith('/api/proxy')||s.startsWith('/proxy')||s.indexOf(location.origin+'/api/proxy')===0||s.indexOf(location.origin+'/proxy')===0;
}
function toProxy(u){
if(!u||typeof u!=='string')return u;
var s=u.trim();
if(!s||s.startsWith('#')||s.startsWith('data:')||s.startsWith('blob:')||s.startsWith('javascript:')||s.startsWith('mailto:')||s.startsWith('tel:')||isAlreadyProxied(s))return u;
if(/^http:\\/\\//i.test(s))return '/api/proxy?url='+encodeURIComponent(s)+EXTRA;
if(s.indexOf(location.origin+'/')===0){
var swapped=BASE_ORIGIN+s.substring(location.origin.length);
return '/api/proxy?url='+encodeURIComponent(swapped)+EXTRA;
}
if(s.indexOf(BASE_ORIGIN+'/')===0){
return '/api/proxy?url='+encodeURIComponent(s)+EXTRA;
}
if(s.startsWith('//')){
return u;
}
if(s.startsWith('/')||s.startsWith('./')||s.startsWith('../')){
try{return '/api/proxy?url='+encodeURIComponent(new URL(s,BASE_URL).href)+EXTRA;}catch(e){}
}
return u;
}
function toProxyAbs(u){
if(!u||typeof u!=='string')return u;
var s=u.trim();
if(!s||s.startsWith('#')||s.startsWith('data:')||s.startsWith('blob:')||s.startsWith('javascript:')||isAlreadyProxied(s))return u;
if(s.indexOf(location.origin+'/')===0){
var swapped=BASE_ORIGIN+s.substring(location.origin.length);
return '/api/proxy?url='+encodeURIComponent(swapped)+EXTRA;
}
try{var abs=new URL(s,BASE_URL).href;if(/^https?:\\/\\//i.test(abs))return '/api/proxy?url='+encodeURIComponent(abs)+EXTRA;}catch(e){}
return u;
}
var origFetch=window.fetch;
if(typeof origFetch==='function'){
window.fetch=function(input,init){
try{
if(typeof input==='string'){var nu=toProxy(input);if(nu!==input)input=nu;}
else if(typeof URL!=='undefined'&&input instanceof URL){var nuu=toProxy(input.href);if(nuu!==input.href)input=nuu;}
else if(input&&typeof input.url==='string'){var nu2=toProxy(input.url);if(nu2!==input.url)input=new Request(nu2,input);}
}catch(e){}
return origFetch.call(this,input,init);
};
}
var origOpen=XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open=function(method,url){
try{if(typeof url==='string'){var nu=toProxy(url);if(nu!==url)arguments[1]=nu;}}catch(e){}
return origOpen.apply(this,arguments);
};
if(typeof navigator!=='undefined'&&typeof navigator.sendBeacon==='function'){
var origBeacon=navigator.sendBeacon.bind(navigator);
navigator.sendBeacon=function(url,data){
try{if(typeof url==='string')url=toProxy(url);}catch(e){}
return origBeacon(url,data);
};
}
function wrapSrcProp(Proto){
if(!Proto)return;
var desc=Object.getOwnPropertyDescriptor(Proto,'src');
if(!desc||!desc.set)return;
Object.defineProperty(Proto,'src',{
configurable:true,enumerable:desc.enumerable,
get:desc.get,
set:function(v){return desc.set.call(this,toProxyAbs(String(v)));}
});
}
wrapSrcProp(window.HTMLMediaElement&&HTMLMediaElement.prototype);
wrapSrcProp(window.HTMLSourceElement&&HTMLSourceElement.prototype);
wrapSrcProp(window.HTMLIFrameElement&&HTMLIFrameElement.prototype);
var origSetAttr=Element.prototype.setAttribute;
Element.prototype.setAttribute=function(name,value){
try{
var ln=String(name).toLowerCase();
if((ln==='src'||ln==='poster'||ln==='data-src')&&typeof value==='string'){
var tag=this.tagName?this.tagName.toLowerCase():'';
if(tag==='video'||tag==='audio'||tag==='source'||tag==='iframe'||/^http:\\/\\//i.test(value)){
value=toProxyAbs(value);
}
}
}catch(e){}
return origSetAttr.call(this,name,value);
};
if(typeof MutationObserver==='function'){
var obs=new MutationObserver(function(muts){
for(var i=0;i<muts.length;i++){
var nodes=muts[i].addedNodes;
for(var j=0;j<nodes.length;j++){
var n=nodes[j];
if(!n||n.nodeType!==1)continue;
var tag=n.tagName?n.tagName.toLowerCase():'';
if(tag==='video'||tag==='audio'||tag==='source'||tag==='iframe'){
var s=n.getAttribute('src');
if(s&&/^http:\\/\\//i.test(s)){origSetAttr.call(n,'src',toProxy(s));}
}
var list=n.querySelectorAll?n.querySelectorAll('video[src],audio[src],source[src],iframe[src]'):[];
for(var k=0;k<list.length;k++){
var el=list[k];var es=el.getAttribute('src');
if(es&&/^http:\\/\\//i.test(es)){origSetAttr.call(el,'src',toProxy(es));}
}
}
}
});
obs.observe(document.documentElement,{childList:true,subtree:true});
}
var lastPlaySig=0;
function notifyPortalPlaying(){
var now=Date.now();
if(now-lastPlaySig<1200)return;
lastPlaySig=now;
try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'NOVASTREAM_PORTAL_PLAYING'},'*');}}catch(e){}
}
document.addEventListener('playing',function(e){
if(e&&e.target&&(e.target.tagName==='VIDEO'||e.target.tagName==='AUDIO')){notifyPortalPlaying();}
},true);
document.addEventListener('play',function(e){
if(e&&e.target&&(e.target.tagName==='VIDEO'||e.target.tagName==='AUDIO')){notifyPortalPlaying();}
},true);
if(window.HTMLMediaElement&&HTMLMediaElement.prototype&&HTMLMediaElement.prototype.play){
var origMediaPlay=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){
notifyPortalPlaying();
return origMediaPlay.apply(this,arguments);
};
}
}catch(e){}})();</script>`;
  }

  function createProxifier(finalBaseUrl: string, customHeadersStr?: string) {
    const extra = customHeadersStr ? `&headers=${encodeURIComponent(customHeadersStr)}` : '';
    return (val: string): string => {
      const trimmed = val.trim();
      if (
        !trimmed ||
        trimmed.startsWith('#') ||
        trimmed.startsWith('data:') ||
        trimmed.startsWith('blob:') ||
        trimmed.startsWith('javascript:') ||
        trimmed.startsWith('mailto:') ||
        trimmed.startsWith('tel:') ||
        trimmed.startsWith('/api/proxy') ||
        trimmed.startsWith('/proxy')
      ) {
        return val;
      }
      try {
        const abs = new URL(trimmed, finalBaseUrl);
        if (abs.protocol === 'http:' || abs.protocol === 'https:') {
          return `/api/proxy?url=${encodeURIComponent(abs.href)}${extra}`;
        }
      } catch {}
      return val;
    };
  }

  function rewriteJsModuleForProxy(jsText: string, finalBaseUrl: string, customHeadersStr?: string): string {
    const proxifyUrl = createProxifier(finalBaseUrl, customHeadersStr);
    // Fast, zero-backtrack regexes for ES module static/dynamic relative & root-relative JS imports
    let out = jsText.replace(
      /\bfrom\s*(["'])((?:\.{1,2}\/|\/)[^"'\n\r<>]+?\.(?:m?js|cjs)(?:\?[^"'\n\r]*)?)\1/g,
      (match, q, spec) => {
        if (spec.includes('${')) return match;
        return `from ${q}${proxifyUrl(spec)}${q}`;
      }
    );
    out = out.replace(
      /\bimport\s*\(\s*(["'])((?:\.{1,2}\/|\/)[^"'\n\r<>]+?\.(?:m?js|cjs)(?:\?[^"'\n\r]*)?)\1\s*\)/g,
      (match, q, spec) => {
        if (spec.includes('${')) return match;
        return `import(${q}${proxifyUrl(spec)}${q})`;
      }
    );
    out = out.replace(
      /\bimport\s*(["'])((?:\.{1,2}\/|\/)[^"'\n\r<>]+?\.(?:m?js|cjs)(?:\?[^"'\n\r]*)?)\1/g,
      (match, q, spec) => {
        if (spec.includes('${')) return match;
        return `import ${q}${proxifyUrl(spec)}${q}`;
      }
    );
    return out;
  }

  function rewriteCssForProxy(cssText: string, finalBaseUrl: string, customHeadersStr?: string): string {
    const proxifyUrl = createProxifier(finalBaseUrl, customHeadersStr);
    return cssText.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (match, q, rawUrl) => {
      const next = proxifyUrl(rawUrl);
      return next === rawUrl ? match : `url(${q}${next}${q})`;
    });
  }

  function rewriteHtmlForProxy(htmlText: string, finalBaseUrl: string, customHeadersStr?: string): string {
    let parsedBase: URL;
    try {
      parsedBase = new URL(finalBaseUrl);
    } catch {
      parsedBase = new URL('http://localhost');
    }
    const baseOrigin = parsedBase.origin;
    const extra = customHeadersStr ? `&headers=${encodeURIComponent(customHeadersStr)}` : '';
    const proxifyUrl = createProxifier(finalBaseUrl, customHeadersStr);

    // Strip meta CSP tags that could block proxy requests or enforce upgrade-insecure-requests
    let out = htmlText.replace(/<meta[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi, '');

    // Rewrite double- and single-quoted href, src, poster, data-src, action attributes
    out = out.replace(/\b(href|src|poster|data-src|action)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi, (match, attr, dqVal, sqVal) => {
      const val = dqVal !== undefined ? dqVal : sqVal;
      const quote = dqVal !== undefined ? '"' : "'";
      const next = proxifyUrl(val);
      return next === val ? match : `${attr}=${quote}${next}${quote}`;
    });

    // Rewrite srcset entries
    out = out.replace(/\bsrcset\s*=\s*(?:"([^"]+)"|'([^']+)')/gi, (match, dqVal, sqVal) => {
      const val = dqVal !== undefined ? dqVal : sqVal;
      const quote = dqVal !== undefined ? '"' : "'";
      const rewritten = val
        .split(',')
        .map((entry: string) => {
          const parts = entry.trim().split(/\s+/);
          if (!parts[0]) return entry;
          parts[0] = proxifyUrl(parts[0]);
          return parts.join(' ');
        })
        .join(', ');
      return `srcset=${quote}${rewritten}${quote}`;
    });

    // Rewrite inline <script> ES module imports and new URL("/", location.href) base references (used by Vuma/.to portals)
    out = out.replace(/<script([^>]*)>([\s\S]*?)<\/script>/gi, (match, attrs, body) => {
      if (!body || !body.trim()) return match;
      let nextBody = rewriteJsModuleForProxy(body, finalBaseUrl, customHeadersStr);
      nextBody = nextBody.replace(
        /new\s+URL\(\s*["']\/["']\s*,\s*(?:window\.)?location\.href\s*\)/g,
        `new URL(${JSON.stringify(baseOrigin + '/')})`
      );
      return `<script${attrs}>${nextBody}</script>`;
    });

    // Rewrite CSS url(http://...) references
    out = out.replace(/url\(\s*(["']?)(http:\/\/[^"')]+)\1\s*\)/gi, (_, q, rawUrl) => {
      return `url(${q}${proxifyUrl(rawUrl)}${q})`;
    });

    // Inject runtime Mixed Content & relative-API guard script as early as possible
    const guardScript = buildMixedContentGuardScript(extra, baseOrigin, finalBaseUrl);
    if (/<head[^>]*>/i.test(out)) {
      out = out.replace(/<head[^>]*>/i, (m) => `${m}${guardScript}`);
    } else if (/<html[^>]*>/i.test(out)) {
      out = out.replace(/<html[^>]*>/i, (m) => `${m}<head>${guardScript}</head>`);
    } else {
      out = `${guardScript}${out}`;
    }

    return out;
  }

  // Universal Stream & Playlist Proxy endpoint (bypasses CORS, Mixed Content, and CDN 403 blocks with custom stream headers)
  const proxyHandler = async (req: express.Request, res: express.Response) => {
    const rawTargetUrl = req.query.url as string;
    if (!rawTargetUrl) {
      return res.status(400).send('Missing url parameter');
    }

    let targetUrl = rawTargetUrl;

    // Reconstruct full targetUrl if query parameters belonging to an unencoded stream URL were split by Express query parser
    const isProbablySplit =
      !req.originalUrl.includes('url=http%3A') &&
      !req.originalUrl.includes('url=https%3A') &&
      !req.originalUrl.includes('url=HTTP%3A') &&
      !req.originalUrl.includes('url=HTTPS%3A');
    if (isProbablySplit) {
      const urlParamIndex = req.originalUrl.indexOf('url=');
      if (urlParamIndex !== -1) {
        let rawFull = req.originalUrl.substring(urlParamIndex + 4);
        rawFull = rawFull.replace(/&test=1/g, '');
        const headersMatch = rawFull.match(/&headers=([^&]*)/);
        if (headersMatch) {
          rawFull = rawFull.replace(headersMatch[0], '');
        }
        try {
          targetUrl = decodeURIComponent(rawFull);
        } catch {
          targetUrl = rawFull;
        }
      }
    }

    try {
      let customHeaders: Record<string, string> = {};

      // 1. Support pipe syntax in URL: e.g. http://server.com/live.m3u8|User-Agent=VLC&Referer=https://tv.com
      // Handles both decoded '|' and URL-encoded '%7C' or '%7c'
      let decodedPipeCheck = targetUrl;
      try {
        if (decodedPipeCheck.includes('%7C') || decodedPipeCheck.includes('%7c')) {
          decodedPipeCheck = decodeURIComponent(decodedPipeCheck);
        }
      } catch {}

      if (decodedPipeCheck.includes('|')) {
        const pipeIdx = decodedPipeCheck.indexOf('|');
        targetUrl = decodedPipeCheck.substring(0, pipeIdx).trim();
        const pipeParams = decodedPipeCheck.substring(pipeIdx + 1).trim();
        try {
          const sp = new URLSearchParams(pipeParams);
          sp.forEach((val, key) => {
            customHeaders[key] = val;
          });
        } catch {}
      }

      // 2. Support explicit headers parameter via query: JSON or URL encoded key=value or object
      if (req.query.headers) {
        try {
          const rawH = req.query.headers;
          if (typeof rawH === 'object' && rawH !== null) {
            customHeaders = { ...customHeaders, ...(rawH as any) };
          } else if (typeof rawH === 'string') {
            if (rawH.startsWith('{')) {
              const parsed = JSON.parse(rawH);
              customHeaders = { ...customHeaders, ...parsed };
            } else {
              const sp = new URLSearchParams(rawH);
              sp.forEach((val, key) => {
                customHeaders[key] = val;
              });
            }
          }
        } catch (e) {
          console.warn('Could not parse custom headers param:', e);
        }
      }

      // Also support standalone header query parameters: userAgent, referer, origin, authorization, cookie, cookies
      if (req.query.userAgent) customHeaders['User-Agent'] = req.query.userAgent as string;
      if (req.query.referer) customHeaders['Referer'] = req.query.referer as string;
      if (req.query.origin) customHeaders['Origin'] = req.query.origin as string;
      if (req.query.authorization) customHeaders['Authorization'] = req.query.authorization as string;
      if (req.query.cookie) customHeaders['Cookie'] = req.query.cookie as string;
      if (req.query.cookies) customHeaders['Cookie'] = req.query.cookies as string;

      let parsedTarget: URL;
      try {
        parsedTarget = new URL(targetUrl);
      } catch {
        return res.status(400).send('Invalid url parameter');
      }

      if (parsedTarget.protocol !== 'http:' && parsedTarget.protocol !== 'https:') {
        return res.status(400).send('Only http and https URLs are supported');
      }

      // Build strategies: If custom headers are provided, they take priority #1
      const strategies: Array<{ headers: Record<string, string> }> = [];

      if (Object.keys(customHeaders).length > 0) {
        strategies.push({
          headers: {
            'Accept': '*/*',
            'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7',
            'Connection': 'keep-alive',
            ...customHeaders
          }
        });
      }

      // Default fallback strategies to avoid 403 Forbidden from strict CDNs (Akamai, Cloudflare, Fastly, Infomaniak)
      strategies.push(
        {
          headers: {
            'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20',
            'Accept': '*/*',
            'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7',
            'Connection': 'keep-alive'
          }
        },
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept': '*/*',
            'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
            'Referer': `${parsedTarget.origin}/`,
            'Origin': parsedTarget.origin
          }
        },
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': '*/*',
            'Referer': 'https://giniko.com/',
            'Origin': 'https://giniko.com'
          }
        },
        {
          headers: {
            'User-Agent': 'AppleCoreMedia/1.0.0.19F72 (iPad; U; CPU OS 15_5 like Mac OS X; fr_fr)',
            'Accept': '*/*'
          }
        },
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
            'Accept': '*/*'
          }
        }
      );

      // Domain-specific strategy priority overrides
      if (parsedTarget.hostname.includes('pluto.tv')) {
        strategies.unshift({
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept': '*/*',
            'Referer': 'https://pluto.tv/',
            'Origin': 'https://pluto.tv'
          }
        });
      } else if (parsedTarget.hostname.includes('euronews')) {
        strategies.unshift({
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept': '*/*',
            'Referer': 'https://www.euronews.com/',
            'Origin': 'https://www.euronews.com'
          }
        });
      } else if (parsedTarget.hostname.includes('arte')) {
        strategies.unshift({
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept': '*/*',
            'Referer': 'https://www.arte.tv/',
            'Origin': 'https://www.arte.tv'
          }
        });
      }

      let response: Response | null = null;
      let lastError: any = null;
      const clientRange = req.headers.range;
      const upstreamMethod = req.method === 'HEAD' ? 'HEAD' : req.method === 'POST' ? 'POST' : 'GET';
      const postBody =
        upstreamMethod === 'POST' && req.body && Buffer.isBuffer(req.body) && req.body.length > 0
          ? new Uint8Array(req.body)
          : undefined;
      const upstreamContentType =
        upstreamMethod === 'POST' && typeof req.headers['content-type'] === 'string'
          ? req.headers['content-type']
          : undefined;

      let networkTimeoutCount = 0;
      for (const strat of strategies) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 6500);

          const fetchHeaders: Record<string, string> = {
            ...strat.headers,
            ...(clientRange ? { Range: clientRange } : {}),
            ...(upstreamContentType ? { 'Content-Type': upstreamContentType } : {})
          };

          response = await fetch(targetUrl, {
            method: upstreamMethod,
            redirect: 'follow',
            headers: fetchHeaders,
            body: postBody,
            signal: controller.signal
          });

          clearTimeout(timeoutId);

          if (response.ok || response.status === 404 || response.status === 410) {
            break;
          }
        } catch (e: any) {
          lastError = e;
          networkTimeoutCount += 1;
          // Don't burn 5x timeouts when an upstream host is unreachable from this server
          if (networkTimeoutCount >= 2 || e?.cause?.code === 'ENOTFOUND' || e?.cause?.code === 'ECONNREFUSED') {
            break;
          }
        }
      }

      // Diagnostic probe mode: returns json report of the upstream response
      if (req.query.test === '1' || req.path === '/api/proxy/test') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Content-Type', 'application/json');
        return res.json({
          ok: !!(response && response.ok),
          status: response?.status || 502,
          statusText: response?.statusText || (lastError?.message || 'Upstream Error'),
          contentType: response?.headers.get('content-type') || 'unknown',
          contentLength: response?.headers.get('content-length') || null,
          headersSent: strategies[0]?.headers || {},
          headersReceived: response ? Object.fromEntries(response.headers.entries()) : {}
        });
      }

      if (!response || !response.ok) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        return res.status(response?.status || 502).send(`Proxy upstream fetch failed: ${lastError?.message || 'Bad Gateway'}`);
      }

      if (req.method === 'HEAD') {
        res.status(response.status);
        response.headers.forEach((value, key) => {
          if (!BLOCKED_RESPONSE_HEADERS.has(key.toLowerCase())) {
            res.setHeader(key, value);
          }
        });
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        return res.end();
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const finalBaseUrl = response.url || targetUrl;
      const lowerUrl = finalBaseUrl.toLowerCase();
      const isKnownBinaryExt = /\.(ts|m4s|mp4|mkv|webm|mov|avi|mp3|aac|ogg|flac|m4a|jpg|jpeg|png|gif|webp|woff2?|ttf|ico)(\?|$)/i.test(lowerUrl);
      const isM3u8 =
        lowerUrl.includes('.m3u8') ||
        contentType.includes('mpegurl') ||
        contentType.includes('m3u8');

      const customHeadersStr = Object.keys(customHeaders).length > 0 ? JSON.stringify(customHeaders) : undefined;

      const sendRewrittenPlaylist = (text: string) => {
        const rewritten = rewriteM3u8(text, finalBaseUrl, customHeadersStr);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        return res.send(rewritten);
      };

      if (isM3u8) {
        const text = await response.text();
        const upper = text.toUpperCase();
        if (upper.includes('#EXTM3U') || upper.includes('#EXTINF') || upper.includes('#EXT-X-')) {
          return sendRewrittenPlaylist(text);
        }
        res.setHeader('Content-Type', contentType || 'text/plain');
        res.setHeader('Access-Control-Allow-Origin', '*');
        return res.send(text);
      }

      // Handle HTML pages for web portals (both http:// and proxied https:// pages embedding http:// videos or ES modules)
      const isHtml = contentType.includes('text/html');
      if (isHtml) {
        const htmlText = await response.text();
        const rewritten = rewriteHtmlForProxy(htmlText, finalBaseUrl, customHeadersStr);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        return res.send(rewritten);
      }

      // Handle CSS files so relative font/image url(...) resolve via /api/proxy
      const isCss = contentType.includes('text/css') || /\.css(\?|$)/i.test(lowerUrl);
      if (isCss) {
        const cssText = await response.text();
        const rewritten = rewriteCssForProxy(cssText, finalBaseUrl, customHeadersStr);
        res.setHeader('Content-Type', 'text/css; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
        return res.send(rewritten);
      }

      // Handle JS/MJS ES modules so relative import("./chunk.mjs") resolve via /api/proxy
      const isJs =
        contentType.includes('javascript') ||
        contentType.includes('ecmascript') ||
        /\.(m?js|cjs)(\?|$)/i.test(lowerUrl);
      if (isJs) {
        const jsText = await response.text();
        const rewritten = rewriteJsModuleForProxy(jsText, finalBaseUrl, customHeadersStr);
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
        return res.send(rewritten);
      }

      // Sniff extensionless IPTV playlists (e.g. http://host:8080/live/user/pass/1234 returning text/plain or octet-stream)
      const mightBePlaylist =
        !isKnownBinaryExt &&
        response.body &&
        (contentType === '' || contentType.includes('text/') || contentType.includes('application/octet-stream'));

      if (mightBePlaylist && response.body) {
        const reader = response.body.getReader();
        const first = await reader.read();
        if (!first.done && first.value) {
          const headText = new TextDecoder('utf-8', { fatal: false }).decode(first.value.subarray(0, 128)).trimStart();
          if (headText.toUpperCase().startsWith('#EXTM3U')) {
            const chunks: Uint8Array[] = [first.value];
            let totalBytes = first.value.byteLength;
            while (totalBytes < 5 * 1024 * 1024) {
              const next = await reader.read();
              if (next.done || !next.value) break;
              chunks.push(next.value);
              totalBytes += next.value.byteLength;
            }
            const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
            return sendRewrittenPlaylist(merged.toString('utf8'));
          }

          // Not a playlist — stream the peeked chunk followed by the rest seamlessly
          res.status(response.status);
          response.headers.forEach((value, key) => {
            if (!BLOCKED_RESPONSE_HEADERS.has(key.toLowerCase())) {
              res.setHeader(key, value);
            }
          });
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Headers', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
          res.setHeader('Accept-Ranges', 'bytes');

          let closed = false;
          req.on('close', () => {
            closed = true;
            reader.cancel().catch(() => {});
          });
          res.on('error', () => {
            closed = true;
            reader.cancel().catch(() => {});
          });

          try {
            res.write(Buffer.from(first.value));
            while (!closed) {
              const next = await reader.read();
              if (next.done || !next.value) break;
              if (!res.write(Buffer.from(next.value))) {
                await new Promise<void>((resolve) => res.once('drain', resolve));
              }
            }
          } catch {
            // Upstream stream ended or aborted cleanly
          }
          if (!closed && !res.writableEnded) res.end();
          return;
        }
      }

      // Binary media data (video .ts, .m4s, .mp4, audio .mp3, .aac, crypto keys)
      res.status(response.status);
      response.headers.forEach((value, key) => {
        if (!BLOCKED_RESPONSE_HEADERS.has(key.toLowerCase())) {
          res.setHeader(key, value);
        }
      });

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Accept-Ranges', 'bytes');

      // Real-time zero-copy streaming for continuous live streams and large chunks
      if (response.body) {
        const nodeStream = Readable.fromWeb(response.body as any);
        nodeStream.on('error', () => {
          if (!res.writableEnded) res.end();
        });
        res.on('error', () => {
          nodeStream.destroy();
        });
        nodeStream.pipe(res);
        req.on('close', () => {
          nodeStream.destroy();
        });
      } else {
        res.end();
      }
    } catch (err: any) {
      console.error('Proxy error for URL:', targetUrl, err?.message || err);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.status(502).send(`Proxy fetch error: ${err?.message || 'Unknown error'}`);
    }
  };

  app.get(['/api/proxy', '/proxy'], proxyHandler);
  app.head(['/api/proxy', '/proxy'], proxyHandler);
  app.post(['/api/proxy', '/proxy'], express.raw({ type: '*/*', limit: '5mb' }), proxyHandler);

  // Batch Stream Health Checker (SSRF-guarded)
  app.post('/api/health-check', express.json({ limit: '100kb' }), async (req, res) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const items = rawItems.slice(0, 25) as Array<{ id?: string; url?: string }>;
    const results: Record<string, { ok: boolean; status: number; latencyMs: number; error?: string }> = {};

    const probeOne = async (item: { id?: string; url?: string }) => {
      const id = String(item?.id || '');
      const url = String(item?.url || '').split('|')[0].trim();
      if (!id || !url) return;

      const safeUrl = isSafeExternalHttpUrl(url);
      if (!safeUrl) {
        results[id] = { ok: false, status: 400, latencyMs: 0, error: 'URL invalide ou non autorisée' };
        return;
      }

      const start = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);

      try {
        let upstream = await fetch(safeUrl.href, {
          method: 'HEAD',
          redirect: 'follow',
          headers: {
            'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20',
            'Accept': '*/*'
          },
          signal: controller.signal
        });

        if (!upstream.ok && upstream.status !== 404) {
          upstream = await fetch(safeUrl.href, {
            method: 'GET',
            redirect: 'follow',
            headers: {
              'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20',
              'Accept': '*/*',
              'Range': 'bytes=0-1024'
            },
            signal: controller.signal
          });
        }

        clearTimeout(timer);
        const latencyMs = Date.now() - start;
        results[id] = {
          ok: upstream.ok || upstream.status === 206,
          status: upstream.status,
          latencyMs
        };
      } catch (err: any) {
        clearTimeout(timer);
        results[id] = {
          ok: false,
          status: 0,
          latencyMs: Date.now() - start,
          error: err?.name === 'AbortError' ? 'Timeout' : (err?.message || 'Injoignable')
        };
      }
    };

    // Process in concurrent batches of 6
    for (let i = 0; i < items.length; i += 6) {
      await Promise.all(items.slice(i, i + 6).map(probeOne));
    }

    res.json({ results });
  });

  // External XMLTV EPG Fetcher (supports .xml and .xml.gz with SSRF validation)
  app.get('/api/xmltv', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const safeUrl = isSafeExternalHttpUrl(rawUrl);
    if (!safeUrl) {
      return res.status(400).send('URL XMLTV invalide ou non autorisée');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const upstream = await fetch(safeUrl.href, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'NOVASTREAM-EPG/1.0',
          'Accept': 'application/xml, text/xml, application/gzip, */*'
        },
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        return res.status(upstream.status).send(`Erreur XMLTV distant (${upstream.status})`);
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.byteLength > 20 * 1024 * 1024) {
        return res.status(413).send('Fichier XMLTV trop volumineux (>20 Mo)');
      }

      let xmlText: string;
      const isGzip =
        safeUrl.pathname.toLowerCase().endsWith('.gz') ||
        (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b);
      if (isGzip) {
        xmlText = gunzipSync(buf).toString('utf8');
      } else {
        xmlText = buf.toString('utf8');
      }

      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      return res.send(xmlText);
    } catch (err: any) {
      clearTimeout(timer);
      return res.status(502).send(`Impossible de charger le guide XMLTV : ${err?.message || 'Erreur réseau'}`);
    }
  });

  // Live Radio ICY Metadata reader (SSRF-validated, reads only first metadata block)
  app.get('/api/radio-metadata', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const safeUrl = isSafeExternalHttpUrl(rawUrl);
    if (!safeUrl) {
      return res.status(400).json({ error: 'URL audio invalide' });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);

    try {
      const upstream = await fetch(safeUrl.href, {
        redirect: 'follow',
        headers: {
          'Icy-MetaData': '1',
          'User-Agent': 'NOVASTREAM-Radio/1.0'
        },
        signal: controller.signal
      });

      const stationName = upstream.headers.get('icy-name') || null;
      const bitrate = upstream.headers.get('icy-br') || null;
      const metaintStr = upstream.headers.get('icy-metaint');
      const metaint = metaintStr ? parseInt(metaintStr, 10) : 0;

      let streamTitle: string | null = null;

      if (metaint > 0 && metaint <= 131072 && upstream.body) {
        const reader = upstream.body.getReader();
        const chunks: Uint8Array[] = [];
        let total = 0;
        const target = metaint + 4081; // audio block + max ICY metadata chunk

        while (total < target) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          chunks.push(value);
          total += value.byteLength;
          if (total >= metaint + 1) {
            const combined = Buffer.concat(chunks);
            const metaLen = combined[metaint] * 16;
            if (metaLen === 0 || combined.length >= metaint + 1 + metaLen) {
              if (metaLen > 0) {
                const metaStr = combined
                  .subarray(metaint + 1, metaint + 1 + metaLen)
                  .toString('utf8')
                  .replace(/\0+$/g, '');
                const match = metaStr.match(/StreamTitle='([^']*)'/i);
                if (match && match[1]) {
                  streamTitle = match[1].trim();
                }
              }
              break;
            }
          }
        }
        reader.cancel().catch(() => {});
      } else {
        upstream.body?.cancel().catch(() => {});
      }

      clearTimeout(timer);
      res.setHeader('Cache-Control', 'no-cache');
      return res.json({ streamTitle, stationName, bitrate });
    } catch {
      clearTimeout(timer);
      return res.json({ streamTitle: null, stationName: null, bitrate: null });
    }
  });

  // Vite development middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true }
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NOVASTREAM Server running on http://localhost:${PORT}`);
  });
}

startServer();
