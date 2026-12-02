// Tell IndexNow search engines (Bing, Yandex, Seznam, Naver; Bing also feeds ChatGPT search and
// Copilot) which URLs changed, straight after a production deploy:
//
//   npm run indexnow              every URL in the live sitemap
//   npm run indexnow -- /writing/a-new-note/ /writing/
//
// The key is public by design: search engines fetch /<key>.txt to confirm the site owns it.
// https://www.indexnow.org/documentation
const KEY = "98f6b119f72c04aa42493d2e8cdf1344";
const HOST = "danielcmadeley.com";
const origin = `https://${HOST}`;

const paths = process.argv.slice(2);
let urls = paths.map((path) => new URL(path, origin).toString());
if (!urls.length) {
  const index = await (await fetch(`${origin}/sitemap-index.xml`)).text();
  for (const sitemap of index.match(/<loc>[^<]+<\/loc>/g) ?? []) {
    const xml = await (await fetch(sitemap.slice(5, -6))).text();
    urls.push(...(xml.match(/<loc>[^<]+<\/loc>/g) ?? []).map((loc) => loc.slice(5, -6)));
  }
}
if (!urls.length) throw new Error("No URLs to submit: is the production sitemap live?");

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${origin}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${response.status} ${response.statusText} for ${urls.length} URL(s)`);
if (!response.ok && response.status !== 202) process.exit(1);
