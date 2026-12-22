// Shared logic: finding promises, storing proofs, comparing them.
const PROMISE = /(₹|\$|€|£|\brs\.?\s?\d|\binr\b|refund|return|cancel|deliver|dispatch|ship|arriv|warranty|guarantee|renew|trial|subscri|emi\b|total|fee|charge|discount|offer)/i;

function findPromises(text) {
  const seen = new Set();
  return text.split(/\n+/)
    .map(line => line.replace(/\s+/g, " ").trim())
    .filter(line => line.length > 3 && line.length <= 300 && PROMISE.test(line))
    .filter(line => !seen.has(line) && seen.add(line))
    .slice(0, 60);
}

// The page address without tracking details, used to match a saved proof.
function pageKey(url) {
  const u = new URL(url);
  return u.origin + u.pathname;
}

function compare(oldLines, newLines) {
  const now = new Set(newLines), before = new Set(oldLines);
  return { gone: oldLines.filter(l => !now.has(l)), added: newLines.filter(l => !before.has(l)) };
}

async function fingerprint(proof) {
  const data = new TextEncoder().encode(JSON.stringify([proof.url, proof.time, proof.text, proof.image]));
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// Each proof has its own key so saving one never rewrites the others.
async function allProofs() {
  const data = await chrome.storage.local.get(null);
  return Object.entries(data).filter(([k]) => k.startsWith("proof:")).map(([, v]) => v)
    .sort((a, b) => b.time.localeCompare(a.time));
}

async function currentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function pageText(tabId) {
  const [result] = await chrome.scripting.executeScript({
    target: { tabId }, func: () => document.body.innerText
  });
  return result.result || "";
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
