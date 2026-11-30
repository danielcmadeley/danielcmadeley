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
    tags: z.array(z.string()),
    status: z.enum(["draft", "published"]).default("draft"),
  }),
});

export const collections = { work, writing };
