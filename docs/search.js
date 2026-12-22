const dialog = document.querySelector("dialog"),
  input = dialog.querySelector("input"),
  results = document.querySelector("#results"),
  openButton = document.querySelector("[data-open]");
let index = [];
function render() {
  const words = input.value.toLowerCase().trim().split(/\s+/);
  const filtered = index.filter((a) =>
    words.every((w) =>
      [a.title, a.kind, a.terms].join(" ").toLowerCase().includes(w),
    ),
  );
  results.replaceChildren();
  for (const a of filtered) {
    const link = document.createElement("a"),
      kind = document.createElement("small");
    kind.textContent = a.kind;
    link.append(kind, a.title);
    link.href = a.url;
    results.append(link);
  }
  if (!filtered.length)
    results.textContent = "No matches. Try “AI” or “DevRel”.";
  results.scrollTop = 0;
}
function openSearch() {
  dialog.showModal();
  input.value = "";
  render();
  input.focus();
}
dialog.querySelector("button").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
input.oninput = render;
fetch("/search.json")
  .then((r) => r.json())
  .then((data) => {
    index = data;
    openButton.hidden = false;
    openButton.onclick = openSearch;
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    });
    dialog.addEventListener("keydown", (e) => {
      const items = [input, ...results.querySelectorAll("a")];
      const at = items.indexOf(document.activeElement);
      if (e.key === "Enter" && at === 0) items[1]?.click();
      if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        items[
          (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length
        ].focus();
      }
    });
    const random = document.querySelector("[data-random]");
    if (random) {
      const pool = index.filter(
        (a) =>
          ["Articles", "DigitalOcean", "Entire"].includes(a.kind) &&
          a.url !== location.pathname,
      );
      random.hidden = false;
      random.onclick = () =>
        location.assign(pool[Math.floor(Math.random() * pool.length)].url);
    }
  })
  .catch(() => console.warn("Portfolio search is unavailable"));
