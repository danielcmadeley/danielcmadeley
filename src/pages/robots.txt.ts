import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { buildRobotsTxt } from "../../scripts/site-headers.mjs";

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  const draftWork = (await getCollection("work"))
    .filter((project) => project.data.status !== "approved")
    .map((project) => `/work/${project.id}/`);

  const body = buildRobotsTxt({
    indexable: Boolean(site),
    site,
    draftPaths: draftWork,
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
