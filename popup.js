const $ = id => document.getElementById(id);
const say = text => ($("status").textContent = text);

async function guarded(button, job) {
  button.disabled = true;
  $("result").textContent = "";
  try { await job(); }
  catch (error) {
    say("Chrome doesn't allow this on the current page, or saving failed: " + error.message);
  }
  button.disabled = false;
}

$("save").onclick = () => guarded($("save"), async () => {
  const tab = await currentTab();
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 80 });
  const text = await pageText(tab.id);
  const proof = {
    id: crypto.randomUUID(), url: tab.url, title: tab.title, note: $("note").value.trim(),
    time: new Date().toISOString(), lines: findPromises(text), text: text.slice(0, 100000), image
  };
  proof.hash = await fingerprint(proof);
  await chrome.storage.local.set({ ["proof:" + proof.id]: proof });
  say(`Saved. ${proof.lines.length} lines about money, delivery or returns.`);
});

function section(title, lines, className) {
  const box = element("div", "", "card " + className);
  box.append(element("h2", `${title} (${lines.length})`));
  const list = element("ul");
  lines.slice(0, 8).forEach(line => list.append(element("li", line)));
  box.append(list);
  return box;
}

$("compare").onclick = () => guarded($("compare"), async () => {
  const tab = await currentTab();
  const key = pageKey(tab.url);
  const saved = (await allProofs()).find(p => pageKey(p.url) === key);
  if (!saved) return say("No saved proof for this page yet.");
  const { gone, added } = compare(saved.lines, findPromises(await pageText(tab.id)));
  say("Compared with " + new Date(saved.time).toLocaleString());
  if (!gone.length && !added.length) return say($("status").textContent + ": no changes found.");
  $("result").append(section("No longer shown", gone, "gone"), section("New on the page", added, "added"));
});

$("library").onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL("library.html") });
