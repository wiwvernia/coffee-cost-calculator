// ค่าเริ่มต้นและสูตรคำนวณทั้งหมด ไม่แตะหน้าเว็บ เพื่อให้ทดสอบด้วย Node ได้

// [id, ชื่อ, จ่ายไป (บาท), ได้ปริมาณ, หน่วย, คำแนะนำ]
const INGREDIENTS = [
  ['bean', 'เมล็ดกาแฟ', 450, 1000, 'กรัม'],
  ['milk', 'นม', 50, 1000, 'มล.'],
  ['cond', 'นมข้นหวาน', 66, 1000, 'กรัม'],
  ['evap', 'นมข้นจืด', 66, 1000, 'กรัม'],
  ['tea', 'ผงชา', 280, 1000, 'กรัม'],
  ['syrup', 'น้ำแดง', 85, 1000, 'มล.'],
  ['honey', 'น้ำผึ้ง', 200, 1000, 'กรัม'],
  ['sugar', 'น้ำตาล', 25, 1000, 'กรัม'],
  ['lime', 'มะนาว', 3, 1, 'ลูก'],
  ['soda', 'โซดา', 4, 1, 'แก้ว', 'สูตรใช้ครึ่งขวดต่อแก้ว ซื้อ 1 ขวดจึงเท่ากับ 2 แก้ว'],
  ['ice', 'น้ำแข็ง', 1, 1, 'แก้ว', 'ใส่ราคาทั้งถุง แล้วนับว่าตักได้กี่แก้ว'],
  ['noodle', 'เส้นขนมจีน', 6, 200, 'กรัม'],
  ['ngiao', 'น้ำเงี้ยว', 18.5, 1, 'ชุด', 'ใส่ค่าของทั้งหม้อ (รวมเนื้อ ผัก แก๊ส) แล้วนับว่าตักได้กี่ชุด'],
  ['namya', 'น้ำยา', 19.5, 1, 'ชุด', 'ใส่ค่าของทั้งหม้อ (รวมเนื้อ ผัก แก๊ส) แล้วนับว่าตักได้กี่ชุด'],
].map(([id, name, paid, qty, unit, hint]) => ({ id, name, paid, qty, unit, hint }));

// [id, ชื่อ, ราคาหน้าร้าน, ราคาในแอป, ชนิดบรรจุภัณฑ์, สูตรต่อรายการ]
const MENU = [
  ['americano', 'อเมริกาโน่เย็น', 45, 60, 'drink', { bean: 18, ice: 1 }],
  ['latte', 'ลาเต้เย็น', 55, 75, 'drink', { bean: 18, milk: 150, sugar: 10, ice: 1 }],
  ['es', 'เอสเย็น', 50, 70, 'drink', { bean: 18, cond: 30, evap: 30, sugar: 10, ice: 1 }],
  ['honeylime', 'อเมริกาโน่น้ำผึ้งมะนาว', 55, 75, 'drink', { bean: 18, honey: 20, lime: 1, ice: 1 }],
  ['thaitea', 'ชาไทยเย็น', 40, 60, 'drink', { tea: 12, cond: 30, evap: 30, sugar: 15, ice: 1 }],
  ['limetea', 'ชามะนาว', 35, 55, 'drink', { tea: 10, lime: 1, sugar: 30, ice: 1 }],
  ['redsoda', 'แดงมะนาวโซดา', 40, 60, 'drink', { syrup: 35, lime: 1, soda: 1, ice: 1 }],
  ['pinkmilk', 'นมชมพู', 40, 60, 'drink', { syrup: 35, milk: 130, cond: 15, ice: 1 }],
  ['kjngiao', 'ขนมจีนน้ำเงี้ยว', 60, 85, 'noodle', { noodle: 200, ngiao: 1 }],
  ['kjnamya', 'ขนมจีนน้ำยา', 60, 85, 'noodle', { noodle: 200, namya: 1 }],
].map(([id, name, store, app, pack, recipe]) => ({ id, name, store, app, pack, recipe }));

// ช่องกรอกทุกช่อง: key -> { label, value เริ่มต้น, kind }
const FIELDS = {};
const field = (key, label, value, kind) => { FIELDS[key] = { label, value: String(value), kind }; };
for (const i of INGREDIENTS) {
  field(`ing.${i.id}.paid`, `${i.name} จ่ายไป`, i.paid);
  field(`ing.${i.id}.qty`, `${i.name} ได้ปริมาณ`, i.qty, 'divisor');
}
for (const m of MENU) {
  field(`menu.${m.id}.store`, `${m.name} ราคาหน้าร้าน`, m.store);
  field(`menu.${m.id}.app`, `${m.name} ราคาในแอป`, m.app);
  for (const id in m.recipe) {
    field(`menu.${m.id}.use.${id}`, `${m.name} ใช้${INGREDIENTS.find((i) => i.id === id).name}`, m.recipe[id]);
  }
}
field('pack.drink.store', 'บรรจุภัณฑ์เครื่องดื่ม หน้าร้าน', '3.50');
field('pack.drink.app', 'บรรจุภัณฑ์เครื่องดื่ม ในแอป', '4.50');
field('pack.noodle.store', 'บรรจุภัณฑ์ขนมจีน หน้าร้าน', '5.50');
field('pack.noodle.app', 'บรรจุภัณฑ์ขนมจีน ในแอป', '6.50');
field('set.gp', 'ค่า GP ของแอป', 30, 'percent');
field('set.vat', 'VAT ของค่า GP', 7, 'percent');
field('set.waste', 'ของเสีย', 8, 'percent');
field('set.target', 'เงินที่อยากให้เหลือต่อรายการ', 25);

const defaults = () => Object.fromEntries(Object.entries(FIELDS).map(([k, f]) => [k, f.value]));

// คืนข้อความผิดพลาด หรือ '' ถ้าใช้ได้
function check(text, kind) {
  const t = text.trim();
  if (t === '') return 'ยังไม่ได้กรอก';
  if (/^-[\d.,]+$/.test(t)) return 'ต้องไม่ติดลบ';
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d+)?$/.test(t)) return 'กรอกเป็นตัวเลขเท่านั้น เช่น 45 หรือ 45.50';
  const n = toNumber(t);
  if (kind === 'divisor' && n < 0.001) return 'ต้องมากกว่า 0';
  if (kind === 'percent' && n > 100) return 'ต้องไม่เกิน 100';
  if (n > 1000000) return 'ตัวเลขมากเกินไป';
  return '';
}
const toNumber = (text) => Number(text.replaceAll(',', ''));

// ช่องที่ผิดกลายเป็น NaN แล้วลามไปเฉพาะผลที่ใช้ช่องนั้น หน้าเว็บแสดง NaN เป็น "—"
function calculate(state) {
  const errors = {};
  const v = {};
  for (const key in FIELDS) {
    const error = check(state[key], FIELDS[key].kind);
    if (error) errors[key] = error;
    v[key] = error ? NaN : toNumber(state[key]);
  }

  let keep = 1 - (v['set.gp'] / 100) * (1 + v['set.vat'] / 100);
  if (keep <= 0) {
    errors['set.gp'] = 'GP รวม VAT หักหมดหรือเกินราคาขาย จึงคำนวณราคาในแอปไม่ได้ ลดค่า GP หรือ VAT';
    keep = NaN;
  }

  const unitPrice = {};
  for (const { id } of INGREDIENTS) unitPrice[id] = v[`ing.${id}.paid`] / v[`ing.${id}.qty`];

  const target = v['set.target'];
  const items = MENU.map((m) => {
    const used = Object.keys(m.recipe);
    const ingredients = used.reduce((sum, id) => sum + v[`menu.${m.id}.use.${id}`] * unitPrice[id], 0)
      * (1 + v['set.waste'] / 100);
    const channel = (name, kept) => {
      const cost = ingredients + v[`pack.${m.pack}.${name}`];
      const net = v[`menu.${m.id}.${name}`] * kept;
      const left = net - cost;
      // เผื่อ 0.006 บาท เพื่อให้ราคาแนะนำที่ปัดเป็นสตางค์แล้วยังนับว่าถึงเป้า
      const status = Number.isNaN(left - target) ? 'unknown'
        : left < -0.006 ? 'loss' : target - left > 0.006 ? 'below' : 'ok';
      return { cost, net, left, suggested: (cost + target) / kept, status };
    };
    const keys = [
      ...used.flatMap((id) => [`menu.${m.id}.use.${id}`, `ing.${id}.paid`, `ing.${id}.qty`]),
      `menu.${m.id}.store`, `menu.${m.id}.app`, `pack.${m.pack}.store`, `pack.${m.pack}.app`,
      'set.gp', 'set.vat', 'set.waste', 'set.target',
    ];
    return { id: m.id, store: channel('store', 1), app: channel('app', keep), problems: keys.filter((k) => errors[k]) };
  });
  return { errors, unitPrice, items };
}

// อ่านค่าที่บันทึกไว้ ช่องที่หายหรือผิดชนิดใช้ค่าเริ่มต้น
function parseSaved(json) {
  const state = defaults();
  if (json === null) return { state, corrupt: false };
  let saved;
  try { saved = JSON.parse(json); } catch { return { state, corrupt: true }; }
  if (saved === null || typeof saved !== 'object' || Array.isArray(saved)) return { state, corrupt: true };
  let corrupt = false;
  for (const key in FIELDS) {
    if (typeof saved[key] === 'string') state[key] = saved[key];
    else corrupt = true;
  }
  return { state, corrupt };
}

if (typeof module !== 'undefined') module.exports = { FIELDS, MENU, defaults, check, calculate, parseSaved };
