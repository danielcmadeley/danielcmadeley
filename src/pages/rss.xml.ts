import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  if (!site) {
    return new Response("RSS is only available on the production site.\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const origin = site.toString().replace(/\/$/, "");
  const posts = (await getCollection("writing"))
    .filter((post) => post.data.status === "published")
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

  const items = posts
    .map((post) => {
      const link = `${origin}/writing/${post.id}/`;
      return `    <item>
      <title><![CDATA[${post.data.title}]]></title>
      <link>${link}</link>
      <guid>${link}</guid>
      <pubDate>${post.data.date.toUTCString()}</pubDate>
      <description><![CDATA[${post.data.summary}]]></description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Daniel Madeley — Library</title>
    <link>${origin}/writing/</link>
    <description>Notes on engineering automation, software, and computational ideas.</description>
    <language>en-GB</language>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
