const STORAGE_KEY = 'coffee-cost-calculator';
const $ = (id) => document.getElementById(id);
const baht = (n) => Number.isFinite(n)
  ? (Math.round(n * 100) / 100 || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  : '—';

const input = (key, describedBy, attrs = '') =>
  `<input id="${key}" data-key="${key}" type="text" inputmode="decimal" autocomplete="off" aria-describedby="${describedBy}" ${attrs}>`;
const labelled = (key, label, unit) => `<div class="field">
  <label for="${key}">${label}</label>
  <span class="with-unit">${input(key, `${key}-error`)} <span>${unit}</span></span>
  <span class="error" id="${key}-error"></span>
</div>`;

const ingredientById = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

$('ingredients').innerHTML = INGREDIENTS.map((i) => `<fieldset>
  <legend>${i.name}</legend>
  ${i.hint ? `<p class="help">${i.hint}</p>` : ''}
  <div class="pair">${labelled(`ing.${i.id}.paid`, 'จ่ายไป', 'บาท')}${labelled(`ing.${i.id}.qty`, 'ได้ปริมาณ', i.unit)}</div>
  <p class="unit-price">ตก <output id="unit-${i.id}"></output> บาท/${i.unit}</p>
</fieldset>`).join('');

const group = (title, fields) => `<fieldset><legend>${title}</legend><div class="pair">${fields.map((f) => labelled(...f)).join('')}</div></fieldset>`;
$('general').innerHTML =
  group('บรรจุภัณฑ์เครื่องดื่ม ต่อแก้ว', [['pack.drink.store', 'หน้าร้าน', 'บาท'], ['pack.drink.app', 'ในแอป', 'บาท']])
  + group('บรรจุภัณฑ์ขนมจีน ต่อชุด', [['pack.noodle.store', 'หน้าร้าน', 'บาท'], ['pack.noodle.app', 'ในแอป', 'บาท']])
  + group('ค่าที่แอปหัก', [['set.gp', 'ค่า GP', '%'], ['set.vat', 'VAT ของค่า GP', '%']])
  + group('ของเสียและเป้าหมาย', [['set.waste', 'ของเสีย', '%'], ['set.target', 'อยากให้เหลือต่อรายการ', 'บาท']]);

const channelRow = (id, channel, title) => `<tr>
  <th scope="row">${title}</th>
  <td>${input(`menu.${id}.${channel}`, `${id}-problems`, `aria-label="${FIELDS[`menu.${id}.${channel}`].label} (บาท)"`)}</td>
  <td id="${id}-${channel}-cost"></td>
  <td><strong id="${id}-${channel}-left"></strong><span class="short" id="${id}-${channel}-short"></span></td>
  <td id="${id}-${channel}-suggested"></td>
</tr>`;
$('menu').innerHTML = MENU.map((m) => `<article id="${m.id}" aria-labelledby="${m.id}-name">
  <h3 id="${m.id}-name">${m.name}</h3>
  <p class="badge" id="${m.id}-badge"></p>
  <table>
    <thead><tr><th scope="col">ช่องทาง</th><th scope="col">ราคาขาย</th><th scope="col">ต้นทุน</th><th scope="col">เหลือ</th><th scope="col">ควรตั้ง</th></tr></thead>
    <tbody>${channelRow(m.id, 'store', 'หน้าร้าน')}${channelRow(m.id, 'app', 'ในแอป')}</tbody>
  </table>
  <p class="net">เงินรับสุทธิจากแอป <span id="${m.id}-net"></span> บาท</p>
  <p class="error" id="${m.id}-problems"></p>
  <details><summary>แก้สูตร<span class="sr-only"> ${m.name}</span></summary><div class="pair">
    ${Object.keys(m.recipe).map((i) => labelled(`menu.${m.id}.use.${i}`, ingredientById[i].name, ingredientById[i].unit)).join('')}
  </div></details>
</article>`).join('');

const inputs = document.querySelectorAll('input[data-key]');
// ไม่เขียนซ้ำเมื่อข้อความเดิม เพื่อไม่ให้โปรแกรมอ่านหน้าจออ่านซ้ำทุกครั้งที่พิมพ์
const setText = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };

let state;

function render() {
  const { errors, unitPrice, items } = calculate(state);
  for (const el of inputs) {
    const key = el.dataset.key;
    el.setAttribute('aria-invalid', String(Boolean(errors[key])));
    if ($(`${key}-error`)) setText(`${key}-error`, errors[key] || '');
  }
  for (const id in unitPrice) {
    const n = unitPrice[id];
    setText(`unit-${id}`, Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 4 }) : '—');
  }

  const channels = { store: 'หน้าร้าน', app: 'ในแอป' };
  let below = 0, unknown = 0;
  for (const item of items) {
    const low = [], loss = [];
    for (const channel in channels) {
      const r = item[channel];
      const id = `${item.id}-${channel}`;
      setText(`${id}-cost`, baht(r.cost));
      setText(`${id}-left`, baht(r.left));
      setText(`${id}-suggested`, baht(r.suggested));
      const short = r.status === 'below' || r.status === 'loss';
      setText(`${id}-short`, short ? `ขาด ${baht(Number(state['set.target'].replaceAll(',', '')) - r.left)}` : '');
      if (r.status === 'below') low.push(channels[channel]);
      if (r.status === 'loss') loss.push(channels[channel]);
    }
    setText(`${item.id}-net`, baht(item.app.net));
    setText(`${item.id}-problems`, item.problems.length
      ? `คำนวณไม่ได้ครบ แก้ช่องนี้ก่อน: ${item.problems.map((k) => `${FIELDS[k].label} (${errors[k]})`).join(', ')}` : '');

    const status = loss.length ? 'loss' : low.length ? 'below' : item.problems.length ? 'unknown' : 'ok';
    const parts = [];
    if (loss.length) parts.push(`✕ ขาดทุน: ${loss.join(', ')}`);
    if (low.length) parts.push(`▼ ต่ำกว่าเป้า: ${low.join(', ')}`);
    if (item.problems.length) parts.push('? ข้อมูลไม่ครบ');
    setText(`${item.id}-badge`, parts.join(' · ') || '✓ ถึงเป้าทั้งสองช่องทาง');
    $(item.id).dataset.status = status;
    if (loss.length || low.length) below++;
    if (item.problems.length) unknown++;
  }
  setText('overview', `${below ? '▼' : unknown ? '?' : '✓'} ต่ำกว่าเป้า ${below} จาก ${items.length} เมนู${unknown ? ` · ข้อมูลไม่ครบ ${unknown} เมนู` : ''}`);
}

function show(newState) {
  state = newState;
  for (const el of inputs) el.value = state[el.dataset.key];
  render();
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setText('storage-message', '');
  } catch {
    setText('storage-message', 'เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ ที่แก้ไว้จะหายเมื่อปิดหรือโหลดหน้าใหม่');
  }
}

document.addEventListener('input', (e) => {
  if (!e.target.dataset.key) return;
  state[e.target.dataset.key] = e.target.value;
  save();
  render();
});

$('reset').addEventListener('click', () => {
  if (!confirm('ล้างทุกอย่างที่แก้ไว้ แล้วกลับเป็นค่าเริ่มต้นใช่ไหม? ย้อนกลับไม่ได้')) return;
  show(defaults());
  save();
});

let saved = null;
try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* save() จะแจ้งเมื่อแก้ครั้งแรก */ }
const loaded = parseSaved(saved);
show(loaded.state);
if (loaded.corrupt) setText('storage-message', 'ข้อมูลที่บันทึกไว้บางส่วนอ่านไม่ได้ ช่องที่อ่านไม่ได้ใช้ค่าเริ่มต้นแทน ตรวจตัวเลขอีกครั้ง');
