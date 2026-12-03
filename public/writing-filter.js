const root = document.querySelector("[data-blog]");
if (root) {
  const buttons = [...root.querySelectorAll("[data-filter]")];
  const rows = [...root.querySelectorAll("[data-tags]")];
  const empty = root.querySelector("[data-blog-empty]");
  const status = root.querySelector("[data-blog-status]");
  const picker = root.querySelector("[data-topic-picker]");
  const apply = (button, updateUrl) => {
    const filter = button.getAttribute("data-filter") || "all";
    picker.value = filter;
    if (updateUrl) {
      const url = new URL(location.href);
      if (filter === "all") url.searchParams.delete("topic");
      else url.searchParams.set("topic", filter);
      history.replaceState(history.state, "", url);
    }
    for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
    let shown = 0;
    for (const row of rows) {
      const tags = (row.getAttribute("data-tags") || "").split("|").filter(Boolean);
      const match = filter === "all" || tags.includes(filter);
      row.toggleAttribute("hidden", !match);
      if (match) shown += 1;
    }
    empty?.toggleAttribute("hidden", shown !== 0);
    if (status) {
      const count = `${shown} ${shown === 1 ? "note" : "notes"}`;
      status.textContent = `${count} / ${filter === "all" ? "Newest first" : filter}`;
    }
  };
  for (const button of buttons) button.addEventListener("click", () => apply(button, true));
  root.setAttribute("data-filter-ready", "");
  picker.addEventListener("change", () => {
    const button = buttons.find(item => item.dataset.filter === picker.value);
    if (button) apply(button, true);
  });
  const requested = new URLSearchParams(location.search).get("topic");
  const requestedButton = buttons.find((button) => button.getAttribute("data-filter") === requested);
  if (requestedButton) {
    apply(requestedButton, false);
    const filters = requestedButton.parentElement;
    if (filters && filters.scrollWidth > filters.clientWidth) {
      const filterLeft = requestedButton.getBoundingClientRect().left;
      const firstLeft = buttons[0].getBoundingClientRect().left;
      filters.scrollLeft += filterLeft - firstLeft;
    }
  }
}
