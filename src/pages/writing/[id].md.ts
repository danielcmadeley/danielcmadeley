import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { markdownResponse, postMarkdown } from "../../lib/markdown";

export const prerender = true;

export const getStaticPaths = (async () =>
  (await getCollection("writing"))
    .filter((post) => post.data.status === "published")
    .map((post) => ({ params: { id: post.id }, props: { post } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: CollectionEntry<"writing"> }> = ({ props }) => markdownResponse(postMarkdown(props.post));
