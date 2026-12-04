import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const work = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/work" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    category: z.string(),
    tags: z.array(z.string()),
    order: z.number(),
    /** Search-result description, when the summary runs past about 160 characters. */
    description: z.string().max(170).optional(),
    status: z.enum(["draft", "approved"]).default("draft"),
    visual: z.enum(["network", "frame", "grid"]),
    visualCaption: z.string().optional(),
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    figure: z.enum(["wind", "extract", "frame", "house"]).optional(),
    series: z.literal("making-structures").optional(),
    /** When the note last changed in substance (not typo fixes). Shown on the page and sent to search engines. */
    updated: z.coerce.date().optional(),
    /** Search-result description, when the summary runs past about 160 characters. */
    description: z.string().max(170).optional(),
    /** Search-result and share title, when the page title is too long or not how people search. The page keeps `title`. */
    seoTitle: z.string().max(65).optional(),
    tags: z.array(z.string()),
    status: z.enum(["draft", "published"]).default("draft"),
  }),
});

export const collections = { work, writing };
