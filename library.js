const list = document.getElementById("list");
const search = document.getElementById("search");
let proofs = [];

// A single HTML file that can be attached to a complaint or email.
function download(proof) {
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const html = `<!DOCTYPE html><meta charset="utf-8"><title>Proof</title>
<h1>${esc(proof.title)}</h1><p>${esc(proof.url)}<br>Saved ${esc(proof.time)}<br>${esc(proof.note)}<br>SHA-256: ${proof.hash}</p>
<ul>${proof.lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul><img style="max-width:100%" src="${proof.image}">
<h2>Page text</h2><pre style="white-space:pre-wrap">${esc(proof.text)}</pre>`;
  const link = element("a");
  link.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  link.download = `proof-${proof.time.slice(0, 10)}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

function card(proof) {
  const box = element("div", "", "card");
  const link = element("a", proof.url);
  if (/^https?:|^file:/.test(proof.url)) link.href = proof.url;
  link.target = "_blank";
  link.rel = "noreferrer";
  box.append(element("h2", proof.title || "Untitled page"),
    element("p", `${new Date(proof.time).toLocaleString()}${proof.note ? " · " + proof.note : ""}`, "muted"), link);
  const details = element("div");
  details.hidden = true;
  const lines = element("ul");
  proof.lines.forEach(l => lines.append(element("li", l)));
  const image = element("img");
  image.src = proof.image;
  details.append(lines, image);
  const buttons = element("div", "", "row");
  const view = element("button", "View"), save = element("button", "Export"), remove = element("button", "Delete");
  view.onclick = () => { details.hidden = !details.hidden; view.textContent = details.hidden ? "View" : "Hide"; };
  save.onclick = () => download(proof);
  remove.onclick = async () => {
    if (!confirm("Delete this proof permanently?")) return;
    await chrome.storage.local.remove("proof:" + proof.id);
    load();
  };
  buttons.append(view, save, remove);
  box.append(buttons, details);
  return box;
}

function show() {
  const q = search.value.toLowerCase();
  const found = proofs.filter(p => [p.title, p.note, p.url, p.text].join(" ").toLowerCase().includes(q));
  list.replaceChildren(...found.map(card));
  if (!found.length) list.append(element("p", proofs.length ? "Nothing matches." : "Nothing saved yet.", "card"));
}

async function load() { proofs = await allProofs(); show(); }
search.oninput = show;
load();
