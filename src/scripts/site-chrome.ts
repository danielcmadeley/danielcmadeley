import { normalize, prepare, score, snippet } from "../lib/command-search";
import { evaluate, simplySupportedBeam, tidy } from "../lib/console-math";

type Post = { title: string; href: string; date: string; tags: string[]; summary: string };
type Project = { title: string; href: string; category: string; status: string; tags: string[]; summary: string };
type Profile = { name: string; role: string; tagline: string; location: string; email: string; links: [string, string][] };
type Catalog = { posts: Post[]; projects: Project[]; profile?: Profile };
type DeepIndex = { docs: Record<string, string>; sections: { href: string; parent: string; title: string; text: string }[] };

/** A row in a numbered list; `open 2` or `goto 2` picks it. */
type Item = { title: string; href: string; meta?: string; detail?: string; run?: string };
type Group = "Navigate" | "Read" | "This page" | "Studio" | "Tools" | "Session";
type Command = {
  name: string;
  aliases?: string[];
  group: Group;
  usage?: string;
  summary: string;
  /** Tab completes these after the command name. */
  complete?: () => string[];
  run: (arg: string) => void | Promise<void>;
};

const routes: Record<string, string> = { v: "/village/", w: "/work/", r: "/writing/", c: "/contact/" };
const historyKey = "field-book:console-history";
const groups: Group[] = ["Navigate", "Read", "This page", "Studio", "Tools", "Session"];
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function typingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable;
}

function readCatalog(data?: string): Catalog {
  try {
    return data ? (JSON.parse(data) as Catalog) : { posts: [], projects: [] };
  } catch {
    return { posts: [], projects: [] };
  }
}

/** Plain edit distance, for “did you mean”. */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

let deepIndex: Promise<DeepIndex | null> | undefined;
const loadDeepIndex = () =>
  (deepIndex ??= fetch("/search-index.json")
    .then((response) => (response.ok ? (response.json() as Promise<DeepIndex>) : null))
    .catch(() => null)
    .then((index) => {
      if (!index) deepIndex = undefined;
      return index;
    }));

export function mountSiteChrome() {
  const layer = document.getElementById("site-console");
  const log = document.getElementById("console-log");
  const form = document.getElementById("console-form");
  const input = document.getElementById("console-input");
  const suggest = document.getElementById("console-suggest");
  if (!(layer instanceof HTMLDialogElement) || !log || !form || !(input instanceof HTMLInputElement) || !suggest) return;
  const ghostTyped = layer.querySelector<HTMLElement>("[data-ghost-typed]");
  const ghostRest = layer.querySelector<HTMLElement>("[data-ghost-rest]");

  let catalog: Catalog | undefined;
  const getCatalog = () => (catalog ??= readCatalog(layer.dataset.catalog));
  let history: string[] = [];
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(historyKey) ?? "[]");
    if (Array.isArray(saved)) history = saved.filter((line): line is string => typeof line === "string").slice(-50);
  } catch { /* History is a nicety; the console works without storage. */ }
  let historyIndex = history.length;
  let lastItems: Item[] = [];
  let ans = 0;

  /* ---------- Output ---------- */
  let block: HTMLElement = log;
  const scroll = () => (log.scrollTop = log.scrollHeight);
  const say = (text: string, kind: "out" | "err" | "note" | "ok" = "out") => {
    block.append(el("p", `console-line console-line-${kind}`, text));
    scroll();
  };
  const link = (text: string, href: string) => {
    const anchor = el("a", undefined, text);
    anchor.href = href;
    if (/^https?:/.test(href) && !href.startsWith(location.origin)) anchor.rel = "noopener";
    return anchor;
  };
  const list = (items: Item[], { numbered = true } = {}) => {
    const ol = el("ol", "console-list");
    items.forEach((item, index) => {
      const li = el("li");
      if (numbered) li.append(el("span", "console-list-n", String(index + 1).padStart(2, "0")));
      const copy = el("span", "console-list-copy");
      if (item.run) {
        const button = el("button", "console-list-title", item.title);
        button.type = "button";
        button.addEventListener("click", () => run(item.run!));
        copy.append(button);
      } else {
        const title = link(item.title, item.href);
        title.className = "console-list-title";
        copy.append(title);
      }
      if (item.meta) copy.append(el("span", "console-list-meta", item.meta));
      if (item.detail) copy.append(el("span", "console-list-detail", item.detail));
      li.append(copy);
      ol.append(li);
    });
    block.append(ol);
    if (numbered) lastItems = items;
    scroll();
  };
  const table = (rows: [string, string, string?][]) => {
    const dl = el("dl", "console-table");
    for (const [key, value, href] of rows) {
      const dd = el("dd");
      dd.append(href ? link(value, href) : value);
      dl.append(el("dt", undefined, key), dd);
    }
    block.append(dl);
    scroll();
  };
  const working = (lines: string[]) => {
    block.append(el("pre", "console-working", lines.join("\n")));
    scroll();
  };

  /* ---------- Actions ---------- */
  const go = (href: string, label: string) => {
    say(`Opening ${label}…`, "note");
    const url = new URL(href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
      layer.close();
      requestAnimationFrame(() => {
        window.history.pushState(null, "", url.hash);
        document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView({ block: "start" });
      });
      return;
    }
    window.location.assign(href);
  };
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      say(`Copied ${what}: ${text}`, "ok");
    } catch {
      say(`Couldn’t reach the clipboard. Here it is to copy by hand: ${text}`, "err");
    }
  };

  const docs = () => {
    const { posts, projects } = getCatalog();
    return [
      ...posts.map((post) => ({ title: post.title, href: post.href, keywords: post.tags, description: post.summary, kind: "Writing" })),
      ...projects.map((project) => ({ title: project.title, href: project.href, keywords: [project.category, ...project.tags], description: project.summary, kind: "Work" })),
    ];
  };
  const headings = () =>
    [...document.querySelectorAll<HTMLElement>("main h2[id], main h3[id], article h2[id], article h3[id]")]
      .filter((heading, index, all) => all.indexOf(heading) === index && !heading.closest("dialog, nav, [hidden]") && heading.getClientRects().length);
  const tags = () => {
    const counts = new Map<string, number>();
    for (const post of getCatalog().posts) for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  /** A number picks from the last list; anything else is matched against `pool`. */
  const pick = <T extends { title: string }>(arg: string, pool: T[], keywords: (item: T) => string[] = () => []) => {
    const ranked = pool
      .map((item) => ({ item, rank: score(prepare({ title: item.title, keywords: keywords(item) }), arg) }))
      .filter(({ rank }) => rank > 0)
      .sort((a, b) => b.rank - a.rank);
    return ranked;
  };
  const postItems = (posts: Post[]): Item[] =>
    posts.map((post) => ({ title: post.title, href: post.href, meta: `${dateFormat.format(new Date(post.date))} · ${post.tags.join(", ")}` }));

  /* ---------- Commands ---------- */
  const page = (name: string, href: string, label: string, summary: string, aliases: string[] = []): Command => ({
    name, aliases, group: "Navigate", summary, run: () => go(href, label),
  });
  const commands: Command[] = [
    page("home", "/", "the Field Book", "A history of computational design", ["start", "~"]),
    page("about", "/about/", "About Daniel Madeley", "Background, work and writing", ["daniel"]),
    page("studio", "/studio/", "the studio", "Practice and working methods"),
    page("work", "/work/", "the workshop", "Case studies and tools  [W]", ["w", "workshop"]),
    page("writing", "/writing/", "the library", "Notes and chapters  [R]", ["r", "library", "blog"]),
    page("village", "/village/", "the village", "The places I’ve lived, in pixels  [V]", ["v"]),
    page("contact", "/contact/", "the post office", "Get in touch  [C]", ["c", "mail"]),
    page("colophon", "/colophon/", "the colophon", "How this site is made"),
    {
      name: "practice", aliases: ["mds"], group: "Navigate", summary: "Madeley Design Studio, the practice site",
      run: () => go(getCatalog().profile?.links.find(([name]) => name === "Studio")?.[1] ?? "https://madeleydesignstudio.com/", "madeleydesignstudio.com"),
    },
    { name: "back", group: "Navigate", summary: "The previous page", run: () => { say("Going back…", "note"); window.history.back(); } },

    {
      name: "posts", aliases: ["ls", "notes"], group: "Read", usage: "posts [tag]", summary: "List notes, optionally by tag",
      complete: () => tags().map(([tag]) => tag),
      run: (arg) => {
        const all = getCatalog().posts;
        const wanted = arg ? all.filter((post) => post.tags.some((tag) => normalize(tag) === normalize(arg) || normalize(tag).startsWith(normalize(arg)))) : all;
        if (!wanted.length) return say(arg ? `No notes tagged “${arg}”. Try ‘tags’.` : "The shelf is empty.", "err");
        say(arg ? `${wanted.length} tagged “${arg}”:` : `${wanted.length} notes, newest first:`, "note");
        list(postItems(wanted));
      },
    },
    {
      name: "projects", aliases: ["cases"], group: "Read", summary: "List case studies",
      run: () => list(getCatalog().projects.map((project) => ({
        title: project.title, href: project.href, meta: `${project.category} · ${project.status === "approved" ? "published" : "draft"}`,
      }))),
    },
    {
      name: "tags", group: "Read", summary: "Topics I write about",
      run: () => list(tags().map(([tag, count]) => ({ title: tag, href: "#", meta: `${count} ${count === 1 ? "note" : "notes"}`, run: `posts ${tag}` })), { numbered: false }),
    },
    {
      name: "search", aliases: ["find", "grep", "?"], group: "Read", usage: "search <words>", summary: "Search the full text of every note",
      run: async (arg) => {
        if (!arg) return say("Usage: search <words>   e.g. search load path", "err");
        say("Reading the index…", "note");
        const index = await loadDeepIndex();
        const pool = docs();
        const titles = new Map(pool.map((doc) => [doc.href, doc]));
        const results = [
          ...pool.map((doc) => {
            const text = index?.docs[doc.href];
            return { title: doc.title, href: doc.href, kind: doc.kind, text, rank: score(prepare({ ...doc, text }, 0.6), arg) };
          }),
          ...(index?.sections ?? []).map((section) => ({
            title: `${titles.get(section.parent)?.title ?? ""} › ${section.title}`, href: section.href, kind: "Section", text: section.text,
            rank: score(prepare({ title: section.title, text: section.text }, 1.2), arg) * 0.9,
          })),
        ].filter(({ rank }) => rank > 0).sort((a, b) => b.rank - a.rank).slice(0, 8);
        block.lastElementChild?.remove();
        if (!results.length) return say(`Nothing mentions “${arg}”.${index ? "" : " (Only titles were searched; the full-text index didn’t load.)"}`, "err");
        list(results.map((result) => ({ title: result.title, href: result.href, meta: result.kind, detail: result.text ? snippet(result.text, arg, 130) : undefined })));
        say("Type ‘open <number>’ to go to one.", "note");
      },
    },
    {
      name: "open", aliases: ["cd"], group: "Read", usage: "open <title | number>", summary: "Open a note, project or listed result",
      complete: () => docs().map((doc) => doc.title),
      run: (arg) => {
        if (!arg) return say("Usage: open <title | number>", "err");
        if (/^\d+$/.test(arg)) {
          const item = lastItems[Number(arg) - 1];
          if (!item) return say(lastItems.length ? `Pick a number from 1 to ${lastItems.length}.` : "List something first, e.g. ‘posts’ or ‘search wind’.", "err");
          return item.run ? run(item.run) : go(item.href, item.title);
        }
        const matches = pick(arg, docs(), (doc) => doc.keywords);
        if (!matches.length) return say(`No note or project matches “${arg}”. Try ‘search ${arg}’.`, "err");
        const [first, second] = matches;
        if (second && second.rank >= first.rank * 0.9) {
          say("More than one match:", "note");
          return list(matches.slice(0, 6).map(({ item }) => ({ title: item.title, href: item.href, meta: item.kind })));
        }
        go(first.item.href, first.item.title);
      },
    },
    {
      name: "random", aliases: ["surprise"], group: "Read", summary: "Open a note at random",
      run: () => {
        const posts = getCatalog().posts.filter((post) => post.href !== location.pathname);
        const post = posts[Math.floor(Math.random() * posts.length)];
        if (post) go(post.href, post.title);
        else say("Nothing else on the shelf.", "err");
      },
    },
    { name: "rss", aliases: ["feed"], group: "Read", summary: "The writing feed", run: () => go("/rss.xml", "the RSS feed") },
    { name: "llms", group: "Read", summary: "Plain-text copy for language models", run: () => go("/llms.txt", "llms.txt") },

    {
      name: "toc", aliases: ["contents", "headings"], group: "This page", summary: "Headings on this page",
      run: () => {
        const found = headings();
        if (!found.length) return say("This page has no sections to jump to.", "note");
        list(found.map((heading) => ({ title: (heading.textContent ?? "").trim(), href: `#${heading.id}`, meta: heading.tagName === "H3" ? "subsection" : undefined })));
        say("Type ‘goto <number>’ or click a heading.", "note");
      },
    },
    {
      name: "goto", aliases: ["jump"], group: "This page", usage: "goto <heading | number>", summary: "Jump to a heading on this page",
      complete: () => headings().map((heading) => (heading.textContent ?? "").trim()),
      run: (arg) => {
        const found = headings().map((heading) => ({ title: (heading.textContent ?? "").trim(), href: `#${heading.id}` }));
        if (/^\d+$/.test(arg)) {
          const item = lastItems[Number(arg) - 1];
          return item ? go(item.href, item.title) : say("No such number. Run ‘toc’ first.", "err");
        }
        const [match] = pick(arg, found);
        if (!match) return say(arg ? `No heading matches “${arg}”. Try ‘toc’.` : "Usage: goto <heading | number>", "err");
        go(match.item.href, match.item.title);
      },
    },
    {
      name: "top", group: "This page", summary: "Back to the top of the page",
      run: () => { layer.close(); requestAnimationFrame(() => window.scrollTo({ top: 0 })); },
    },
    {
      name: "copy", group: "This page", usage: "copy [link | email]", summary: "Copy this page’s link or my email",
      complete: () => ["link", "email"],
      run: (arg) => {
        if (/^e/i.test(arg)) return void copy(getCatalog().profile?.email ?? "", "the email address");
        void copy(location.href.split("#")[0], "the link");
      },
    },
    {
      name: "share", group: "This page", summary: "Share this page",
      run: async () => {
        const url = location.href.split("#")[0];
        if (navigator.share) {
          try { await navigator.share({ title: document.title, url }); say("Shared.", "ok"); } catch { say("Sharing cancelled.", "note"); }
        } else void copy(url, "the link");
      },
    },

    {
      name: "whoami", aliases: ["me", "who"], group: "Studio", summary: "Who wrote all this",
      run: () => {
        const profile = getCatalog().profile;
        if (!profile) return say("Daniel Madeley");
        block.append(el("p", "console-card-title", profile.name));
        say(`${profile.role}. ${profile.tagline}.`);
        table([["Based", profile.location], ["Email", profile.email, `mailto:${profile.email}`]]);
      },
    },
    {
      name: "email", group: "Studio", summary: "Show and copy my email address",
      run: () => {
        const email = getCatalog().profile?.email ?? "";
        table([["Email", email, `mailto:${email}`]]);
        void copy(email, "the address");
      },
    },
    {
      name: "links", aliases: ["social"], group: "Studio", summary: "Where else to find me",
      run: () => table((getCatalog().profile?.links ?? []).map(([name, href]) => [name, href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href])),
    },

    {
      name: "calc", aliases: ["="], group: "Tools", usage: "calc <expression>", summary: "Arithmetic: + − × ÷ ^, sqrt, sin (degrees)…",
      run: (arg) => {
        if (!arg) return say("Usage: calc 5 * 6^2 / 8   (functions: sqrt abs sin cos tan ln log round; pi, e, ans)", "err");
        try {
          ans = evaluate(arg, { ans });
          working([`${arg} = ${tidy(ans, 10)}`]);
        } catch (error) {
          say(`Can’t calculate that: ${(error as Error).message}.`, "err");
        }
      },
    },
    {
      name: "beam", group: "Tools", usage: "beam <span m> <udl kN/m> [point kN]", summary: "Simply supported beam: reactions and moment",
      run: (arg) => {
        const parts = arg.split(/[\s,]+/).filter(Boolean);
        if (parts.length < 2) return say("Usage: beam <span m> <udl kN/m> [point load kN at midspan]   e.g. beam 6 5 10", "err");
        try {
          // Units are optional (6m, 5kN/m): strip them, and allow arithmetic such as 1.35*5.
          const values = parts.map((value) => evaluate(value.replace(/(kn\/m|kn|m)$/i, ""), { ans }));
          const [span, udl, point = 0] = values;
          const beam = simplySupportedBeam(span, udl, point);
          say(`Simply supported, L = ${tidy(span)} m, w = ${tidy(udl)} kN/m${point ? `, P = ${tidy(point)} kN at midspan` : ""}`);
          working(beam.working);
          table([["Reactions", `${tidy(beam.reaction, 4)} kN each end`], ["Max shear", `${tidy(beam.shear, 4)} kN`], ["Max moment", `${tidy(beam.moment, 4)} kNm at midspan`]]);
          say("Unfactored, as entered. Apply your own load factors and combinations.", "note");
          ans = beam.moment;
        } catch (error) {
          say(`Can’t check that beam: ${(error as Error).message}.`, "err");
        }
      },
    },

    {
      name: "help", aliases: ["man"], group: "Session", usage: "help [command]", summary: "List commands, or explain one",
      complete: () => commands.map((command) => command.name),
      run: (arg) => {
        if (arg) {
          const command = find(arg);
          if (!command) return say(`No command called “${arg}”.`, "err");
          table([["Usage", command.usage ?? command.name], ["Does", command.summary], ...(command.aliases?.length ? [["Also", command.aliases.join(", ")] as [string, string]] : [])]);
          return;
        }
        const wrap = el("div", "console-help");
        for (const group of groups) {
          const section = el("section");
          section.append(el("h3", undefined, group));
          const dl = el("dl");
          for (const command of commands.filter((c) => c.group === group)) {
            const dt = el("dt");
            const button = el("button", undefined, command.usage ?? command.name);
            button.type = "button";
            button.addEventListener("click", () => fill(command.usage ? `${command.name} ` : command.name, !command.usage));
            dt.append(button);
            dl.append(dt, el("dd", undefined, command.summary));
          }
          section.append(dl);
          wrap.append(section);
        }
        block.append(wrap);
        scroll();
      },
    },
    {
      name: "history", group: "Session", summary: "Commands you’ve run",
      run: () => {
        const recent = history.slice(-15, -1);
        if (!recent.length) return say("Nothing yet.", "note");
        list(recent.map((line) => ({ title: line, href: "#", run: line })), { numbered: false });
      },
    },
    { name: "clear", aliases: ["cls"], group: "Session", summary: "Clear the screen  [Ctrl L]", run: () => { log.replaceChildren(); lastItems = []; } },
    { name: "time", aliases: ["date"], group: "Session", summary: "Local date and time", run: () => say(new Date().toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short" })) },
    { name: "exit", aliases: ["quit", "q"], group: "Session", summary: "Close the console  [Esc]", run: () => layer.close() },
  ];
  const find = (name: string) => {
    const wanted = name.toLowerCase();
    return commands.find((command) => command.name === wanted || command.aliases?.includes(wanted));
  };

  /* ---------- Running ---------- */
  const run = async (raw: string) => {
    const line = raw.trim();
    if (!line) return;
    if (history[history.length - 1] !== line) history.push(line);
    history = history.slice(-50);
    historyIndex = history.length;
    try { localStorage.setItem(historyKey, JSON.stringify(history)); } catch { /* see above */ }

    const [first, ...rest] = line.split(/\s+/);
    // “= 2+2” and “? wind” work without a space too.
    const symbol = /^[=?]/.exec(first);
    const name = symbol ? symbol[0] : first;
    const arg = symbol ? [first.slice(1), ...rest].join(" ").trim() : rest.join(" ");
    block = el("section", "console-entry");
    const echo = el("p", "console-line-cmd");
    echo.append(el("span", "console-chevron", "›"), document.createTextNode(` ${line}`));
    block.append(echo);
    log.append(block);
    const command = find(name);
    if (command) {
      try {
        await command.run(arg);
      } catch (error) {
        say(`Something went wrong: ${(error as Error).message}`, "err");
      }
    } else {
      const near = commands.flatMap((c) => [c.name, ...(c.aliases ?? [])]).filter((n) => n.length > 1)
        .map((n) => ({ n, d: distance(name.toLowerCase(), n) })).sort((a, b) => a.d - b.d)[0];
      say(`Unknown command “${name}”.${near && near.d <= 2 ? ` Did you mean ‘${near.n}’?` : ""} Type ‘help’ for the list.`, "err");
    }
    block = log;
    scroll();
  };

  /* ---------- Completion ---------- */
  type Candidate = { value: string; label: string; hint?: string };
  const candidates = (value: string): Candidate[] => {
    const space = value.indexOf(" ");
    if (space < 0) {
      const typed = value.toLowerCase();
      if (!typed) return [];
      // Names before aliases, so “he” completes to help rather than toc (alias “headings”).
      const byName = commands.filter((command) => command.name.startsWith(typed));
      const byAlias = commands.filter((command) => !byName.includes(command) && command.aliases?.some((alias) => alias.length > 1 && alias.startsWith(typed)));
      return [...byName, ...byAlias]
        .map((command) => ({ value: command.usage || command.complete ? `${command.name} ` : command.name, label: command.usage ?? command.name, hint: command.summary }));
    }
    const command = find(value.slice(0, space));
    const arg = value.slice(space + 1);
    if (!command?.complete) return [];
    const typed = normalize(arg);
    const options = command.complete();
    const starts = options.filter((option) => normalize(option).startsWith(typed));
    const contains = typed ? options.filter((option) => !starts.includes(option) && normalize(option).includes(typed)) : [];
    return [...starts, ...contains].map((option) => ({ value: `${value.slice(0, space)} ${option}`, label: option }));
  };
  let cycle: { base: string; list: Candidate[]; index: number } | null = null;
  const paintGhost = () => {
    if (!ghostTyped || !ghostRest) return;
    const value = input.value;
    const [top] = candidates(value);
    const rest = top && top.value.toLowerCase().startsWith(value.toLowerCase()) && input.selectionStart === value.length ? top.value.slice(value.length) : "";
    ghostTyped.textContent = value;
    ghostRest.textContent = rest;
  };
  const paintSuggest = () => {
    const list = input.value ? candidates(input.value).slice(0, 6) : [];
    suggest.hidden = !list.length;
    suggest.replaceChildren(...list.map((candidate, index) => {
      const button = el("button", cycle && cycle.list[cycle.index]?.value === candidate.value ? "is-active" : undefined);
      button.type = "button";
      button.tabIndex = -1;
      button.append(el("span", "console-suggest-label", candidate.label));
      if (candidate.hint) button.append(el("span", "console-suggest-hint", candidate.hint));
      if (index === 0 && !cycle) button.append(el("kbd", undefined, "Tab"));
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => fill(candidate.value, false));
      return button;
    }));
  };
  const refresh = () => { paintGhost(); paintSuggest(); };
  const fill = (value: string, submit: boolean) => {
    cycle = null;
    if (submit) {
      input.value = "";
      refresh();
      void run(value);
    } else {
      input.value = value;
      input.focus();
      refresh();
    }
  };

  /* ---------- Opening and closing ---------- */
  const viewport = window.visualViewport;
  const syncViewport = () => {
    if (!viewport || !layer.open) return;
    layer.style.setProperty("--console-height", `${viewport.height}px`);
    layer.style.setProperty("--console-top", `${viewport.offsetTop}px`);
  };
  const open = () => {
    if (layer.open || document.querySelector("dialog[open]")) return;
    layer.showModal();
    document.body.classList.add("console-open");
    syncViewport();
    void loadDeepIndex();
    // Touch readers can use command buttons without immediately opening the keyboard.
    if (matchMedia("(pointer: fine)").matches) input.focus();
  };
  viewport?.addEventListener("resize", syncViewport);
  viewport?.addEventListener("scroll", syncViewport);
  layer.addEventListener("close", () => document.body.classList.remove("console-open"));
  document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("[data-console-open]")) open();
  });
  layer.querySelector("[data-console-close]")?.addEventListener("click", () => layer.close());
  layer.addEventListener("click", (event) => {
    if (event.target === layer) return layer.close();
    const target = event.target instanceof Element ? event.target : null;
    const command = target?.closest<HTMLElement>("[data-console-command]")?.dataset.consoleCommand;
    if (command !== undefined) return fill(command, !command.endsWith(" "));
    // Links to headings on this page close the console first, so the jump isn't hidden behind it.
    const anchor = target?.closest<HTMLAnchorElement>(".console-screen a[href]");
    if (anchor && !(event as MouseEvent).metaKey && !(event as MouseEvent).ctrlKey) {
      const url = new URL(anchor.href);
      if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
        event.preventDefault();
        go(url.href, anchor.textContent ?? "the section");
      }
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    fill(input.value, true);
  });
  input.addEventListener("input", () => { cycle = null; refresh(); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Tab" && !event.shiftKey && input.value) {
      const base = cycle?.base ?? input.value;
      const list = cycle?.list ?? candidates(base);
      if (!list.length) return;
      event.preventDefault();
      const index = cycle ? (cycle.index + 1) % list.length : 0;
      cycle = { base, list, index };
      input.value = list[index].value;
      paintGhost();
      paintSuggest();
    } else if (event.key === "ArrowRight" && ghostRest?.textContent && input.selectionStart === input.value.length) {
      event.preventDefault();
      input.value += ghostRest.textContent;
      refresh();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      historyIndex = Math.max(0, Math.min(history.length, historyIndex + (event.key === "ArrowUp" ? -1 : 1)));
      input.value = history[historyIndex] ?? "";
      cycle = null;
      refresh();
    } else if (event.key.toLowerCase() === "l" && event.ctrlKey) {
      event.preventDefault();
      log.replaceChildren();
      lastItems = [];
    }
  });

  document.addEventListener("keydown", (event) => {
    if (document.documentElement.hasAttribute("data-search-open")) return;
    if (!layer.open && document.querySelector("dialog[open]")) return;
    if (event.key === "`" && !typingTarget(event.target) && !event.repeat) {
      event.preventDefault();
      if (!layer.open) open();
      else layer.close();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (typingTarget(event.target) || layer.open || !layer.hasAttribute("data-route-shortcuts")) return;
    const href = routes[event.key.toLowerCase()];
    if (!href) return;
    event.preventDefault();
    window.location.assign(href);
  });
}
