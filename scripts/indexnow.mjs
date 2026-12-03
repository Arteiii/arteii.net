// Sends changed pages to IndexNow (Bing, Yandex, Seznam, Naver, ...).
// Compares the text content of each page in build/sitemap.xml with the
// manifest from the previous deploy (.indexnow/manifest.json, kept in the
// GitHub Actions cache). Without a manifest every URL is sent once.
//
//   node scripts/indexnow.mjs            -> send
//   node scripts/indexnow.mjs --dry-run  -> only list the URLs
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HOST = "arteii.net";
const BUILD = "build";
const STATE_DIR = ".indexnow";
const MANIFEST = join(STATE_DIR, "manifest.json");
const dryRun = process.argv.includes("--dry-run");

// the key is the name of the <32 hex>.txt file in static/
const keyFile = readdirSync("static").find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("IndexNow key file static/<key>.txt not found");
const key = keyFile.slice(0, -4);

const sitemap = readFileSync(join(BUILD, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

// only the <main> part of a page counts, and content hashes in asset file
// names are removed, so a CSS or JS change does not mark every page as
// changed. The HTML is only hashed, never output.
function pageContent(url) {
  const path = new URL(url).pathname.replace(/^\//, "");
  const file = join(BUILD, path, path === "" || path.endsWith("/") ? "index.html" : "");
  if (!existsSync(file)) return null;
  const html = readFileSync(file, "utf8");
  const start = html.indexOf("<main");
  const end = html.lastIndexOf("</main>");
  const main = start !== -1 && end > start ? html.slice(start, end) : html;
  return main.replace(/\.[0-9a-f]{8,}\.(js|css)/g, ".$1");
}

const old = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
const now = {};
const changed = [];
for (const url of urls) {
  const text = pageContent(url);
  if (text === null) continue;
  now[url] = createHash("sha256").update(text).digest("hex");
  if (old[url] !== now[url]) changed.push(url);
}

console.log(`IndexNow: ${changed.length} of ${urls.length} URLs changed`);
for (const u of changed) console.log("  " + u);

if (!dryRun && changed.length > 0) {
  // max. 10,000 URLs per request
  for (let i = 0; i < changed.length; i += 10000) {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: HOST,
        key,
        keyLocation: `https://${HOST}/${key}.txt`,
        urlList: changed.slice(i, i + 10000),
      }),
    });
    console.log(`IndexNow answer: HTTP ${res.status}`);
    // 200/202 = accepted. Do not fail the deploy otherwise, just keep the
    // old manifest so the URLs are sent again next time.
    if (res.status !== 200 && res.status !== 202) {
      console.log(await res.text());
      process.exit(0);
    }
  }
}

if (!dryRun) {
  mkdirSync(STATE_DIR, { recursive: true });
  writeFileSync(MANIFEST, JSON.stringify(now, null, 2));
}
