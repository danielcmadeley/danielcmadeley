// Personal site: static Astro portfolio + Phaser village on Cloudflare Workers.
//
// Stages:
//   preview — workers.dev URL (default for local deploys)
//   prod    — https://danielcmadeley.com (www redirects here)
//
// Deploy: npm run deploy -- --stage preview
//         npm run deploy -- --stage prod --yes
import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import { Effect } from "effect";

const ZONE = "danielcmadeley.com";

type Stage = "preview" | "prod";

const parseStage = (stage: string): Stage => {
  if (stage === "preview" || stage === "prod") return stage;
  throw new Error(
    `Unknown stage "${stage}". Use --stage preview or --stage prod.`,
  );
};

export default Alchemy.Stack(
  "danielcmadeley",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* deploy() {
    const stack = yield* Alchemy.Stack;
    const stage = parseStage(stack.stage);
    const isProd = stage === "prod";
    const origin = `https://${ZONE}`;

    const site = yield* Cloudflare.Website.Astro("Website", {
      // Production's custom domains are attached to this Worker.
      name: isProd ? "danielcmadeley" : undefined,
      assets: {
        htmlHandling: "force-trailing-slash",
        notFoundHandling: "404-page",
      },
      astro: {
        output: "static",
        site: isProd ? origin : undefined,
        trailingSlash: "always",
      },
      // Asset-only updates preserve existing domain attachments and redirect rules.
      domain: isProd && process.env.ALCHEMY_ASSETS_ONLY !== "true"
        ? {
            name: ZONE,
            redirects: [`www.${ZONE}`],
          }
        : undefined,
      memo: {
        include: [
          "src/**",
          "public/**",
          "astro.config.mjs",
          "package.json",
          "package-lock.json",
          "tsconfig.json",
          "scripts/release-gate.mjs",
          "scripts/site-headers.mjs",
        ],
        lockfile: true,
      },
      // Preview keeps workers.dev; prod serves only the custom domain.
      workersDev: !isProd,
    });

    return {
      stage,
      url: site.url,
    };
  }),
);
