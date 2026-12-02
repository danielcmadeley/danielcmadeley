type Post = {
  title: string;
  href: string;
  summary: string;
  date: string;
  tags: string[];
};

type Project = {
  title: string;
  href: string;
  summary: string;
  category: string;
};

type Catalog = { posts: Post[]; projects: Project[] };

const routes: Record<string, string> = {
  v: "/village/",
  w: "/work/",
  r: "/writing/",
  c: "/contact/",
};

const banner = [
  "        .-'\"'-.",
  "     .-'  _|_  '-.",
  "   .'   .'   '.   '.",
  "  /____/_______\\____\\",
  "  |  __   ___   __  |",
  "  | |  | |   | |  | |   daniel madeley",
  "  | |__| |___| |__| |   studio console",
  "  |_________________|",
  "",
  "Type 'help' to see available commands.",
];

function typingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

function readCatalog(): Catalog {
  const node = document.getElementById("site-catalog");
  if (!node?.textContent) return { posts: [], projects: [] };
  try {
    return JSON.parse(node.textContent) as Catalog;
  } catch {
    return { posts: [], projects: [] };
  }
}

export function mountSiteChrome() {
  const layer = document.getElementById("site-console");
  const log = document.getElementById("console-log");
  const form = document.getElementById("console-form");
  const input = document.getElementById("console-input");
  const windowEl = layer?.querySelector<HTMLElement>(".console-window");
  if (!layer || !log || !form || !(input instanceof HTMLInputElement) || !windowEl) return;

  const catalog = readCatalog();
  const history: string[] = [];
  let historyIndex = 0;
  let lastFocus: HTMLElement | null = null;
  let booted = false;

  const write = (text: string, kind = "out") => {
    const line = document.createElement("p");
    line.className = `console-line console-line-${kind}`;
    line.textContent = text;
    log.append(line);
    log.scrollTop = log.scrollHeight;
  };

  const boot = () => {
    if (booted) return;
    booted = true;
    for (const line of banner) write(line, "banner");
  };

  const open = () => {
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    layer.hidden = false;
    boot();
    input.focus();
  };

  const close = () => {
    layer.hidden = true;
    lastFocus?.focus();
  };

  const go = (href: string) => {
    window.location.assign(href);
  };

  const findEntry = (query: string) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return null;
    const entries = [
      ...catalog.posts.map((post) => ({ title: post.title, href: post.href })),
      ...catalog.projects.map((project) => ({ title: project.title, href: project.href })),
    ];
    return (
      entries.find((entry) => entry.title.toLowerCase() === needle) ??
      entries.find((entry) => entry.title.toLowerCase().includes(needle)) ??
      null
    );
  };

  const run = (raw: string) => {
    const line = raw.trim();
    write(`$ ${line}`, "cmd");
    if (!line) return;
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
      write("notes                notes home");
      write("work                 workshop index            [W]");
      write("writing              library index             [R]");
      write("contact              post office               [C]");
      write("posts                list published notes");
      write("projects             list workshop drafts");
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
      if (catalog.posts.length === 0) {
        write("The shelf is empty.");
        return;
      }
      for (const post of catalog.posts) {
        const date = post.date.slice(0, 10);
        write(`${date}  ${post.title}`);
      }
      return;
    }
    if (name === "projects" || name === "worklist") {
      for (const project of catalog.projects) {
        write(`${project.title}  —  ${project.category} (draft)`);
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
      const entry = findEntry(arg);
      if (!entry) {
        write(arg ? `No note or project matches “${arg}”.` : "Usage: open <name>");
        return;
      }
      write(`Opening ${entry.title}…`);
      go(entry.href);
      return;
    }
    write(`Unknown command: ${name}. Type 'help'.`, "err");
  };

  document.querySelectorAll<HTMLButtonElement>("[data-console-open]").forEach((button) => {
    button.addEventListener("click", open);
  });
  layer.querySelector("[data-console-close]")?.addEventListener("click", close);
  layer.addEventListener("click", (event) => {
    if (event.target === layer) close();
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

  const bar = layer.querySelector<HTMLElement>("[data-console-drag]");
  if (bar) {
    let drag: { x: number; y: number; left: number; top: number } | null = null;
    bar.addEventListener("pointerdown", (event) => {
      if (!(event.target instanceof Element) || event.target.closest("button")) return;
      const rect = windowEl.getBoundingClientRect();
      drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
      windowEl.style.position = "fixed";
      windowEl.style.margin = "0";
      windowEl.style.left = `${rect.left}px`;
      windowEl.style.top = `${rect.top}px`;
      bar.setPointerCapture(event.pointerId);
    });
    bar.addEventListener("pointermove", (event) => {
      if (!drag) return;
      windowEl.style.left = `${drag.left + event.clientX - drag.x}px`;
      windowEl.style.top = `${drag.top + event.clientY - drag.y}px`;
    });
    bar.addEventListener("pointerup", () => {
      drag = null;
    });
  }

  document.addEventListener("keydown", (event) => {
    if (document.documentElement.hasAttribute("data-search-open")) return;
    if (event.key === "Escape" && !layer.hidden) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "`" && !typingTarget(event.target) && !event.repeat) {
      event.preventDefault();
      if (layer.hidden) open();
      else close();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (typingTarget(event.target) || !layer.hidden) return;
    const href = routes[event.key.toLowerCase()];
    if (!href) return;
    event.preventDefault();
    go(href);
  });
}
