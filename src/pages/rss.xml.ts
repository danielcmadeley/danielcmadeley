import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { absoluteLinks } from "../lib/markdown";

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
${post.rendered?.html ? `      <content:encoded><![CDATA[${absoluteLinks(post.rendered.html).replaceAll("]]>", "]]]]><![CDATA[>")}]]></content:encoded>` : ""}
      <author>daniel@madeleydesignstudio.com (Daniel Madeley)</author>
${post.data.tags.map((tag) => `      <category><![CDATA[${tag}]]></category>`).join("\n")}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Daniel Madeley — Writing</title>
    <image><url>${origin}/icon-512.png</url><title>Daniel Madeley — Writing</title><link>${origin}/writing/</link></image>
    <link>${origin}/writing/</link>
    <atom:link href="${origin}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Notes from a computational engineer on building software for structural engineering and construction.</description>
    <language>en-GB</language>
    <managingEditor>daniel@madeleydesignstudio.com (Daniel Madeley)</managingEditor>
    <lastBuildDate>${new Date(Math.max(...posts.map((p) => (p.data.updated ?? p.data.date).valueOf()))).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
