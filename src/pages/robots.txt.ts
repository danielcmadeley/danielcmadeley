import type { APIRoute } from "astro";
import { buildRobotsTxt } from "../../scripts/site-headers.mjs";

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  const body = buildRobotsTxt({
    indexable: Boolean(site),
    site,
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
