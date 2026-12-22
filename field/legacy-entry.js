/* The workspace keeps old shared GitHub Pages deep links usable. */
function openLegacyWorkspaceLink() {
  const target = location.hash.slice(1).split("?")[0];
  const routes = new Set(["home","audit","plan","report","solar","agent","overview","forecasts","actions","simulator","import","sources","tools","choose","case"]);
  if (!routes.has(target)) return;
  const next = new URL("./workspace.html", location.href);
  next.search = location.search;
  next.hash = location.hash;
  location.replace(next.href);
}
openLegacyWorkspaceLink();
window.addEventListener("hashchange",openLegacyWorkspaceLink);
