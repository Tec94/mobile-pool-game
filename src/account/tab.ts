// /play open in two tabs: when the other tab saves (demo/fs.js sends runout:stale), this tab's files are old and it
// reloads, but only on a menu and while visible. A reload under a table loses the match, and a hidden tab that reloads
// opens the other tab's open match and scores it as left (src/progress.ts matchLeft). A hidden stale tab stays quiet:
// it cannot write. A visible stale tab at a table can: old() says its files are old, so a save made at every strike
// holds back (App.tsx playStage). src/account/device.ts wires it to the page; tab.test.mjs tests it.
export function staleTab(reload: () => void, visible: () => boolean) {
  let menu = false, stale = false;
  const check = () => { if (menu && stale && visible()) reload(); };
  return { stale: () => { stale = true; check(); }, menu: (on: boolean) => { menu = on; check(); }, shown: check, old: () => stale };
}
