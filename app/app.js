// DealBeacon app logic: hero stats computed from the data, search + filters,
// biggest-saving-first default sort, compare groups collapsed to the best
// price, and a detail view with evidence and the cross-store table.
import { DEALS, CHECKED } from './data.js';

const $ = (id) => document.getElementById(id);
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const saving = (d) => d.usual - d.sale;
const pct = (d) => Math.round((saving(d) / d.usual) * 100);
const checkedLabel = 'Checked 28 Nov 2026';

function pillClass(v) { return v === 'RECORD LOW' ? 'record' : v === 'STRONG PRICE' ? 'strong' : 'routine'; }
function pillText(v) { return v === 'RECORD LOW' ? 'RECORD LOW' : v === 'STRONG PRICE' ? 'STRONG PRICE' : 'ROUTINE SALE'; }

// Collapse compare groups: one card per product at its best price.
function bestPerProduct(list) {
  const byKey = new Map();
  for (const d of list) {
    const key = d.group || d.id;
    if (!byKey.has(key) || d.sale < byKey.get(key).sale) byKey.set(key, d);
  }
  return [...byKey.values()];
}
function groupMembers(d) {
  if (!d.group) return [d];
  return DEALS.filter((x) => x.group === d.group).slice().sort((a, b) => a.sale - b.sale);
}

function renderStats() {
  const stores = new Set(DEALS.map((d) => d.store)).size;
  const products = bestPerProduct(DEALS).length;
  const records = bestPerProduct(DEALS).filter((d) => d.verdict === 'RECORD LOW').length;
  const totalSave = bestPerProduct(DEALS).reduce((s, d) => s + saving(d), 0);
  const biggest = Math.max(...bestPerProduct(DEALS).map(saving));
  const rows = [
    [DEALS.length + ' deals', 'store listings checked'],
    [products + ' products', 'best price shown'],
    [stores + ' stores', 'Amazon to Newegg'],
    [records + ' record lows', 'lowest reported price'],
    [money(totalSave), 'total savings vs usual'],
    [money(biggest), 'biggest single saving'],
  ];
  $('stats').innerHTML = rows.map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('');
}

function fillSelect(id, values, allLabel) {
  const sel = $(id);
  sel.innerHTML = `<option value="">${allLabel}</option>` + values.map((v) => `<option value="${v}">${v}</option>`).join('');
}

function currentList() {
  const q = $('q').value.trim().toLowerCase();
  const cat = $('cat').value, store = $('store').value, verd = $('verd').value;
  const minPct = Number($('disc').value);
  let list = bestPerProduct(DEALS).filter((d) =>
    (!q || (d.product + ' ' + d.store + ' ' + d.cat).toLowerCase().includes(q)) &&
    (!cat || d.cat === cat) && (!store || d.store === store) &&
    (!verd || d.verdict === verd) && pct(d) >= minPct);
  const mode = $('sort').value;
  if (mode === 'save') list.sort((a, b) => saving(b) - saving(a));
  else if (mode === 'pct') list.sort((a, b) => pct(b) - pct(a) || saving(b) - saving(a));
  else if (mode === 'low') list.sort((a, b) => a.sale - b.sale);
  else list.sort((a, b) => b.sale - a.sale);
  return list;
}

function cardHtml(d) {
  const members = groupMembers(d);
  const note = members.length > 1
    ? `<p class="compare-note">Best price of ${members.length} stores — compare inside</p>` : '';
  return `<article class="card">
    <span class="pill ${pillClass(d.verdict)}">${pillText(d.verdict)}</span>
    <h3>${d.product}</h3>
    <div class="meta">${d.store} · ${d.cat}</div>
    <div class="prices"><span class="sale">${money(d.sale)}</span><span class="usual">${money(d.usual)}</span><span class="save">You save ${money(saving(d))} (${pct(d)}%)</span></div>
    <p class="evidence">${d.evidence}</p>
    ${note}
    <p class="checked">${checkedLabel} · Source: ${d.source}</p>
    <div class="actions"><a class="btn" href="${d.url}" target="_blank" rel="noopener">View at ${d.store}</a><button class="btn ghost" data-open="${d.id}">Details</button></div>
  </article>`;
}

function render() {
  const list = currentList();
  $('showing').textContent = `Showing ${list.length} of ${bestPerProduct(DEALS).length} products · ${DEALS.length} store listings · prices checked 28 Nov 2026`;
  $('grid').innerHTML = list.length ? list.map(cardHtml).join('') : '<p>No deals match those filters. Try clearing the search.</p>';
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => openDetail(b.dataset.open)));
}

function openDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) return;
  const members = groupMembers(d);
  const rows = members.map((m, i) => `<tr><td>${m.store}</td><td class="${i === 0 ? 'best' : ''}">${money(m.sale)}${i === 0 ? ' — best' : ''}</td><td>${money(m.usual)}</td><td>${pct(m)}% off</td><td><a href="${m.url}" target="_blank" rel="noopener">View</a></td></tr>`).join('');
  $('detail').innerHTML = `<span class="pill ${pillClass(d.verdict)}">${pillText(d.verdict)}</span>
    <h2>${d.product}</h2>
    <div class="prices"><span class="sale">${money(d.sale)}</span><span class="usual">${money(d.usual)}</span><span class="save">You save ${money(saving(d))} (${pct(d)}%)</span></div>
    <p class="evidence">${d.evidence}</p>
    <p class="checked">${checkedLabel} · Price read from: ${d.source}. Confirm the price at checkout — Black Friday prices move fast.</p>
    ${members.length > 1 ? `<h3>Same product at ${members.length} stores</h3><table><tr><th>Store</th><th>Sale price</th><th>Usual price</th><th>Discount</th><th>Link</th></tr>${rows}</table>` : ''}
    <div class="actions"><a class="btn" href="${d.url}" target="_blank" rel="noopener">View at ${d.store}</a><button class="btn ghost" id="closeBtn">Close</button></div>`;
  $('overlay').hidden = false;
  $('closeBtn').addEventListener('click', () => { $('overlay').hidden = true; });
}

fillSelect('cat', [...new Set(DEALS.map((d) => d.cat))].sort(), 'All categories');
fillSelect('store', [...new Set(DEALS.map((d) => d.store))].sort(), 'All stores');
// Default view: biggest dollar saving first (the order shoppers asked for).
renderStats();
// Deep links: ?cat=TVs&store=Amazon&q=airpods presets the filters, and
// ?open=<deal id> opens that deal's detail view — handy for sharing a deal.
const params = new URLSearchParams(location.search);
if (params.get('cat')) $('cat').value = params.get('cat');
if (params.get('store')) $('store').value = params.get('store');
if (params.get('q')) $('q').value = params.get('q');
if (params.get('verd')) $('verd').value = params.get('verd');
if (params.get('disc')) $('disc').value = params.get('disc');
render();
if (params.get('open')) openDetail(params.get('open'));
['q', 'cat', 'store', 'disc', 'verd', 'sort'].forEach((id) => $(id).addEventListener('input', render));
$('overlay').addEventListener('click', (e) => { if (e.target === $('overlay')) $('overlay').hidden = true; });
