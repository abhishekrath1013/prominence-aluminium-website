// Turns the Astro build (dist/) into a folder that works wherever it is put:
//   - double-clicked on a computer (file://, no server),
//   - extracted in the root of a hosting space,
//   - extracted in a sub-folder of a hosting space.
// What it does to a copy of dist/:
//   1. every root-relative address ("/media/x.jpg", "/about-us/") becomes a relative one ("../media/x.jpg", "../about-us/index.html"),
//   2. the page scripts (ES modules, which browsers refuse to run from a file) are bundled into one ordinary script per page,
//   3. the 3D files are embedded in one extra script that is loaded only when the page is opened as a file (browsers will not fetch() files then).
// Usage: node tools/make-bundle.mjs <output folder>
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { build } from "esbuild";

const dist = path.resolve("dist");
const out = path.resolve(process.argv[2] || "");
if (!process.argv[2]) throw new Error("Give the output folder: node tools/make-bundle.mjs <folder>");
if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("Run `npx astro build` first.");
if (fs.existsSync(out)) fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(dist, out, { recursive: true });

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = walk(out);
const rel = (f) => path.relative(out, f).split(path.sep).join("/");

// ---------- page names ----------
// Every page is a file named after the page ("about-us.html", "insights/aluminium-durability.html"), not a folder with an "index.html"
// inside. Only the home page keeps "index.html": hosts open that name by default.
const pageName = (r) => (r === "index.html" ? r : r.replace(/\/index\.html$/, ".html"));
const pageDirs = new Set(files.filter((f) => f.endsWith("/index.html") || rel(f).endsWith("/index.html")).map((f) => rel(f).replace(/\/index\.html$/, "")));
pageDirs.delete("index.html");
// "/about-us/" -> "about-us.html", "/" -> "index.html"
const pageHref = (p) => (p === "/" ? "index.html" : p.slice(1, -1) + ".html");

// ---------- addresses ----------
/** "/x/y" seen from a page (or file) that sits `depth` folders below the root */
function relUrl(u, depth) {
  if (!u.startsWith("/") || u.startsWith("//")) return u;
  const m = u.match(/^([^?#]*)(.*)$/);
  let p = m[1];
  const tail = m[2];
  if (p.endsWith("/")) p = "/" + pageHref(p); // a link to a page names the page file, which also works from a double-clicked folder
  const prefix = depth ? "../".repeat(depth) : "./";
  return prefix + p.slice(1) + tail;
}
const cssUrls = (css, depth) =>
  css.replace(/url\(\s*(["']?)(\/[^)"']*)\1\s*\)/g, (all, q, u) => `url(${q}${relUrl(u, depth)}${q})`);

// style sheets (they sit in _astro/, one folder down)
for (const f of files.filter((f) => f.endsWith(".css"))) {
  const depth = rel(f).split("/").length - 1;
  fs.writeFileSync(f, cssUrls(fs.readFileSync(f, "utf8"), depth));
}

// ---------- the 3D files, embedded for file:// ----------
const embedKeys = [
  ...files.filter((f) => /^(models|draco)\//.test(rel(f))),
  ...files.filter((f) => rel(f) === "media/robus40/studio.exr"),
].map(rel);
const embedShim = `(function(){
var F=${JSON.stringify(Object.fromEntries(embedKeys.map((k) => [k, fs.readFileSync(path.join(out, k)).toString("base64")])))};
function bytes(b){var s=atob(b),n=s.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=s.charCodeAt(i);return a;}
var type={glb:"model/gltf-binary",js:"text/javascript",wasm:"application/wasm",json:"application/json",exr:"application/octet-stream"};
var of=window.fetch;
window.fetch=function(input,init){
  var u=decodeURIComponent(typeof input==="string"?input:input&&input.url||String(input)).split("?")[0].split("#")[0];
  for(var k in F){ if(u.slice(-k.length-1)==="/"+k){
    return Promise.resolve(new Response(new Blob([bytes(F[k])],{type:type[k.split(".").pop()]||""}),{status:200}));
  } }
  return of.apply(this,arguments);
};
})();`;
fs.writeFileSync(path.join(out, "_astro", "file-assets.js"), embedShim);

// ---------- pages ----------
const attrRe = /(\s(?:href|src|poster|srcset|imagesrcset|content|action|data-[a-z0-9-]+)=)"([^"]*)"/g;
const fixAttrs = (html, depth) =>
  html.replace(attrRe, (all, name, val) => {
    if (/srcset=$/.test(name)) {
      return `${name}"${val
        .split(",")
        .map((part) => {
          const t = part.trim();
          const sp = t.search(/\s/);
          return sp < 0 ? relUrl(t, depth) : relUrl(t.slice(0, sp), depth) + t.slice(sp);
        })
        .join(", ")}"`;
    }
    return /^\/[^/\s]/.test(val) || val === "/" ? `${name}"${relUrl(val, depth)}"` : all;
  });

// "https://domain/about-us/" (canonical and share addresses, the sitemap) -> "https://domain/about-us.html"
const absolutePages = (text) =>
  text.replace(/(https?:\/\/[^\/"'<\s]+)(\/[a-z0-9\/-]*\/)(?=["'<\s])/g, (a, host, p) => (pageDirs.has(p.slice(1, -1)) ? `${host}/${pageHref(p)}` : a));

const tmp = fs.mkdtempSync(path.join(path.dirname(out), ".bundle-tmp-"));
const bundles = new Map(); // hash -> file name
let n3d = 0;
const pages = files.filter((f) => f.endsWith(".html") && rel(f) !== "404.html");

for (const f of pages) {
  const newRel = pageName(rel(f));
  const depth = newRel.split("/").length - 1;
  const prefix = depth ? "../".repeat(depth) : "./";
  let html = fs.readFileSync(f, "utf8");

  // 1. scripts: collect the module scripts, in order
  const entries = [];
  let first = -1;
  html = html.replace(/<script type="module"([^>]*)>([\s\S]*?)<\/script>/g, (all, attrs, code, idx) => {
    const src = attrs.match(/\ssrc="([^"]+)"/);
    entries.push(src ? { file: path.join(dist, src[1]) } : { code });
    if (first < 0) first = idx;
    return "\u0000MODULE\u0000";
  });
  html = html.replace(/<link rel="modulepreload"[^>]*>\s*/g, "");

  let bundleTag = "";
  let uses3d = false;
  if (entries.length) {
    const key = crypto
      .createHash("sha1")
      .update(entries.map((e) => e.file ?? e.code).join("\n"))
      .digest("hex")
      .slice(0, 10);
    const name = `page.${key}.js`;
    if (!bundles.has(key)) {
      const entryFile = path.join(tmp, `entry-${key}.js`);
      const lines = entries.map((e, i) => {
        if (e.file) return `import ${JSON.stringify(e.file.split(path.sep).join("/"))};`;
        const p = path.join(tmp, `inline-${key}-${i}.js`);
        fs.writeFileSync(p, e.code);
        return `import ${JSON.stringify(p.split(path.sep).join("/"))};`;
      });
      fs.writeFileSync(entryFile, lines.join("\n"));
      const res = await build({
        entryPoints: [entryFile],
        bundle: true,
        format: "iife",
        minify: true,
        target: "es2020",
        write: false,
        logLevel: "error",
        // a few libraries build file addresses from import.meta.url at load time (the 3D decoder's); in a plain script it is the page's own address
        define: { "import.meta.url": "document.baseURI" },
        plugins: [
          {
            name: "site-root",
            setup(b) {
              b.onResolve({ filter: /^\/(_astro)\// }, (a) => ({ path: path.join(dist, a.path) }));
              // Vite's "preload the chunk first" helper needs import.meta.url; everything is in the one script, so there is nothing to preload
              b.onResolve({ filter: /preload-helper\.[^/\\]*\.js$/ }, () => ({ path: "preload-helper", namespace: "stub" }));
              b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const t = (load) => load();", loader: "js" }));
            },
          },
        ],
      });
      let js = res.outputFiles[0].text;
      // the 3D loaders ask for "/models/…", "/draco/…" and "/media/robus40/…": make those relative to the page
      js = js.replace(/`\/(models|draco|media\/robus40)\//g, "`${window.__UFB}$1/");
      fs.writeFileSync(path.join(out, "_astro", name), js);
      bundles.set(key, { name, uses3d: /studio\.exr/.test(js) });
    }
    const b = bundles.get(key);
    uses3d = b.uses3d;
    bundleTag = `<script src="${prefix}_astro/${b.name}" defer></script>`;
  }
  html = html.replace(/\u0000MODULE\u0000\s*/, bundleTag).replace(/\u0000MODULE\u0000\s*/g, "");

  // 2. addresses
  // a font preload asks with CORS, which a double-clicked file is refused; the style sheet loads the font anyway
  html = html.replace(/<link rel="preload"[^>]*as="font"[^>]*>\s*/g, "");
  // a url() inside a custom property is resolved where the property is USED: the texture is used in the page's own <style> blocks,
  // so it is written out there; the grain is used in a style sheet (in _astro/), so it is written relative to that
  const texture = `#131316 url(${prefix}media/pattern-dark.jpg) 50% 0 / 100% auto repeat-y`;
  html = html.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (a, o, css, c) => o + css.replaceAll("var(--pg-texture)", texture) + c);
  html = html.replace(/--hx-grain:url\(\/_astro\//g, "--hx-grain:url(");
  html = html.replaceAll("/_astro/index.", "/_astro/home."); // the home page's style sheet
  html = fixAttrs(html, depth);
  html = absolutePages(html);
  html = html.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (a, o, css, c) => o + cssUrls(css, depth) + c);
  html = html.replace(/style="([^"]*)"/g, (a, s) => `style="${cssUrls(s, depth)}"`);

  // 3. the base for scripts, and the embedded 3D files when opened as a file
  let head = `<script>window.__UFB=${JSON.stringify(prefix)}</script>`;
  if (uses3d) {
    head += `<script>if(location.protocol==="file:")document.write('<script src="${prefix}_astro/file-assets.js"><\\/script>')</script>`;
    n3d++;
  }
  html = html.replace(/<head([^>]*)>/, (m) => m + head);
  const dest = path.join(out, ...newRel.split("/"));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
  if (dest !== f) fs.rmSync(f);
}
// folders that held only an index.html are empty now
for (const d of [...pageDirs].sort((a, b) => b.length - a.length)) {
  const dir = path.join(out, ...d.split("/"));
  if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) fs.rmSync(dir, { recursive: true });
}
// the style sheet of the home page: "index.xxxx.css" -> "home.xxxx.css"
for (const f of fs.readdirSync(path.join(out, "_astro"))) if (/^index\..*\.css$/.test(f)) fs.renameSync(path.join(out, "_astro", f), path.join(out, "_astro", f.replace(/^index\./, "home.")));

// the sitemap lists the real addresses
const sm = path.join(out, "sitemap-0.xml");
if (fs.existsSync(sm)) fs.writeFileSync(sm, absolutePages(fs.readFileSync(sm, "utf8")));
// the "page not found" page keeps its root-based links, now pointing at page files
const nf = path.join(out, "404.html");
fs.writeFileSync(nf, fs.readFileSync(nf, "utf8").replace(/href="(\/[^"#?]*\/)"/g, (a, h) => `href="${h === "/" ? "/" : "/" + pageHref(h)}"`));

// the "page not found" page: Apache hosts (the usual shared hosting) show it for any missing address with this one line
fs.writeFileSync(path.join(out, ".htaccess"), "ErrorDocument 404 /404.html\n");

// the embedded 3D script is only worth shipping if a page uses it
if (!n3d) fs.rmSync(path.join(out, "_astro", "file-assets.js"));
// the module files that nothing loads any more (their code is inside the page scripts)
const keep = new Set([...bundles.values()].map((b) => b.name).concat("file-assets.js"));
for (const f of fs.readdirSync(path.join(out, "_astro"))) if (f.endsWith(".js") && !keep.has(f)) fs.rmSync(path.join(out, "_astro", f));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${pages.length} pages, ${bundles.size} page scripts, 3D embedded on ${n3d} page(s) -> ${out}`);
