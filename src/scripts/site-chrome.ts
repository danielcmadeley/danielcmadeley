type Post = {
  title: string;
  href: string;
  date: string;
  tags: string[];
};

type Project = {
  title: string;
  href: string;
  category: string;
  status: string;
};

type Catalog = { posts: Post[]; projects: Project[] };

const routes: Record<string, string> = {
  v: "/village/",
  w: "/work/",
  r: "/writing/",
  c: "/contact/",
};

import { commandRank } from "../lib/command-search";

function typingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

function readCatalog(data?: string): Catalog {
  if (!data) return { posts: [], projects: [] };
  try {
    return JSON.parse(data) as Catalog;
  } catch {
    return { posts: [], projects: [] };
  }
}

export function mountSiteChrome() {
  const layer = document.getElementById("site-console");
  const log = document.getElementById("console-log");
  const form = document.getElementById("console-form");
  const input = document.getElementById("console-input");
  if (!(layer instanceof HTMLDialogElement) || !log || !form || !(input instanceof HTMLInputElement)) return;

  let catalog: Catalog | undefined;
  const getCatalog = () => catalog ??= readCatalog(layer.dataset.catalog);
  const history: string[] = [];
  let historyIndex = 0;

  const write = (text: string, kind = "out") => {
    const line = document.createElement("p");
    line.className = `console-line console-line-${kind}`;
    line.textContent = text;
    log.append(line);
    log.scrollTop = log.scrollHeight;
  };

  const writeLink = (title: string, href: string, meta: string) => {
    const line = document.createElement("p");
    line.className = "console-result";
    const link = document.createElement("a");
    link.href = href;
    link.textContent = title;
    const label = document.createElement("small");
    label.textContent = meta;
    line.append(link, label);
    log.append(line);
  };

  const go = (href: string) => {
    window.location.assign(href);
  };

  const findEntry = (query: string) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return null;
    const catalog = getCatalog();
    const entries = [
      ...catalog.posts.map((post) => ({ title: post.title, href: post.href, keywords: post.tags })),
      ...catalog.projects.map((project) => ({ title: project.title, href: project.href, keywords: [project.category] })),
    ];
    return entries.map(entry => ({ ...entry, rank: commandRank(entry.title, needle, entry.keywords) }))
      .filter(entry => entry.rank > 0).sort((a, b) => b.rank - a.rank);
  };

  const run = (raw: string) => {
    const line = raw.trim();
    if (!line) return;
    write(`$ ${line}`, "cmd");
    history.push(line);
    historyIndex = history.length;
    const [command, ...rest] = line.split(/\s+/);
    const arg = rest.join(" ");
    const name = command.toLowerCase();

    if (name === "help") {
      write("help                 list commands");
      write("home                 the field book");
      write("village              the pixel village         [V]");
      write("studio               madeleydesignstudio.com");
      write("notes                studio notes home");
      write("work                 workshop index            [W]");
      write("writing              library index             [R]");
      write("contact              post office               [C]");
      write("posts                list published notes");
      write("projects             list case studies");
      write("open <name>          open a note or project");
      write("email                show the studio address");
      write("time                 local time");
      write("clear                clear the screen");
      return;
    }
    if (name === "clear") {
      log.replaceChildren();
      return;
    }
    if (name === "studio") {
      write("Opening madeleydesignstudio.com…");
      go("https://madeleydesignstudio.com/");
      return;
    }
    if (name === "welcome" || name === "notes") {
      write("Opening the notes…");
      go("/studio/");
      return;
    }
    if (name === "home" || name === "start") {
      write("Opening the field book…");
      go("/");
      return;
    }
    if (name === "village" || name === "v") {
      write("Opening the village…");
      go("/village/");
      return;
    }
    if (name === "work" || name === "w" || name === "workshop") {
      write("Opening the workshop…");
      go("/work/");
      return;
    }
    if (name === "writing" || name === "r" || name === "blog" || name === "read") {
      write("Opening the library…");
      go("/writing/");
      return;
    }
    if (name === "contact" || name === "c" || name === "mail") {
      write("Opening the post office…");
      go("/contact/");
      return;
    }
    if (name === "posts" || name === "ls" || name === "notes") {
      const { posts } = getCatalog();
      if (posts.length === 0) {
        write("The shelf is empty.");
        return;
      }
      for (const post of posts) {
        const date = post.date.slice(0, 10);
        writeLink(post.title, post.href, date);
      }
      return;
    }
    if (name === "projects" || name === "worklist") {
      for (const project of getCatalog().projects) {
        writeLink(project.title, project.href, `${project.category} / ${project.status}`);
      }
      return;
    }
    if (name === "email" || name === "whoami") {
      write("Daniel Madeley");
      write("daniel@madeleydesignstudio.com");
      return;
    }
    if (name === "time") {
      write(new Date().toLocaleString("en-GB", { hour12: false }));
      return;
    }
    if (name === "open" || name === "goto") {
      const matches = findEntry(arg);
      if (!matches || matches.length === 0) {
        write(arg ? `No note or project matches “${arg}”.` : "Usage: open <name>");
        return;
      }
      const [entry, second] = matches;
      if (second && entry.rank === second.rank) {
        write("More than one match. Choose a result:");
        for (const match of matches) writeLink(match.title, match.href, "Match");
        return;
      }
      write(`Opening ${entry.title}…`);
      go(entry.href);
      return;
    }
    write(`Unknown command: ${name}. Type 'help'.`, "err");
  };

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
  layer.querySelectorAll<HTMLButtonElement>("[data-console-command]").forEach((button) => {
    button.addEventListener("click", () => run(button.dataset.consoleCommand ?? ""));
  });
  layer.addEventListener("click", (event) => {
    if (event.target === layer) layer.close();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = "";
    run(value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (historyIndex === 0) return;
      historyIndex -= 1;
      input.value = history[historyIndex] ?? "";
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyIndex >= history.length) return;
      historyIndex += 1;
      input.value = history[historyIndex] ?? "";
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
    go(href);
  });
}
