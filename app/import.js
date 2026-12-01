import { saveStudent } from './model.js';

export function csvRows(text) {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const separator = source.split('\n', 1)[0].includes(';') ? ';' : ',';
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i <= source.length; i++) {
    const char = source[i] ?? '\n';
    if (char === '"') {
      if (quoted && source[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (char === separator || char === '\n')) {
      row.push(cell); cell = '';
      if (char === '\n') { if (row.some(value => value.trim())) rows.push(row); row = []; }
    } else cell += char;
  }
  if (quoted) throw new Error('import');
  return rows;
}

const normalized = value => String(value ?? '').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const phoneKey = value => String(value ?? '').replace(/[\s()-]/g,'');
const keyOf = row => normalized(row.name) + '|' + phoneKey(row.phone);
export function planImport(account, table) {
  const [header, ...lines] = table;
  if (!header || lines.length > 1000) throw new Error('import');
  const columns = header.map(normalized);
  const find = (...names) => columns.findIndex(column => names.includes(column));
  const name = find('nombre','name'), phone = find('telefono','phone'), fee = find('tarifa','fee');
  if (name === -1) throw new Error('import');
  const seen = new Set(account.students.map(keyOf));
  const draft = { ...account, students:[...account.students] };
  return lines.map((line,i) => {
    const data = { name:line[name]?.trim(), phone:line[phone]?.trim(), fee:line[fee]?.trim(), active:true };
    const key = keyOf(data);
    let status = seen.has(key) ? 'duplicate' : 'ready';
    if (status === 'ready') {
      try {
        if ((data.name?.length ?? 0)>80 || (data.phone?.length ?? 0)>18) throw new Error('student');
        saveStudent(draft,data); seen.add(key);
      } catch (error) { status=error.message==='limit'?'limit':'invalid'; }
    }
    return { ...data, line:i+2, status };
  });
}

export function commitImport(account, table) {
  const preview = planImport(account,table);
  for (const row of preview) if (row.status==='ready') saveStudent(account,row);
  return preview.filter(row=>row.status==='ready').length;
}

// Excel stores worksheets as XML entries in a ZIP archive. Inspect only the
// workbook's shared strings and first available worksheet, with a size cap.
export async function spreadsheetRows(file) {
  if (file.size > 2_000_000) throw new Error('import');
  if (!/\.xlsx$/i.test(file.name)) return csvRows(await file.text());
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  const u16 = offset => view.getUint16(offset,true);
  const u32 = offset => view.getUint32(offset,true);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder();
  let end=buffer.byteLength-22;
  while (end>=Math.max(0,buffer.byteLength-65557) && u32(end)!==0x06054b50) end--;
  if (end<0 || u32(end)!==0x06054b50 || u16(end+10)>2000) throw new Error('import');
  let cursor=u32(end+16);
  const entries = new Map();
  for (let i=0;i<u16(end+10);i++) {
    if (u32(cursor)!==0x02014b50) throw new Error('import');
    const name=decoder.decode(bytes.subarray(cursor+46,cursor+46+u16(cursor+28)));
    entries.set(name,{ method:u16(cursor+10), compressed:u32(cursor+20), size:u32(cursor+24), offset:u32(cursor+42) });
    cursor+=46+u16(cursor+28)+u16(cursor+30)+u16(cursor+32);
  }
  const read = async name => {
    const entry=entries.get(name);
    if (!entry || entry.size>4_000_000 || ![0,8].includes(entry.method)) throw new Error('import');
    const start=entry.offset+30+u16(entry.offset+26)+u16(entry.offset+28);
    const data=bytes.subarray(start,start+entry.compressed);
    let decoded=data;
    if (entry.method===8) {
      const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const chunks=[]; let size=0;
      for (;;) {
        const {done,value}=await reader.read();
        if (done) break;
        size+=value.length;
        if (size>4_000_000) { await reader.cancel(); throw new Error('import'); }
        chunks.push(value);
      }
      decoded=new Uint8Array(await new Blob(chunks).arrayBuffer());
    }
    const doc=new DOMParser().parseFromString(decoder.decode(decoded),'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('import');
    return doc;
  };
  const sheet=[...entries.keys()].filter(name=>/^xl\/worksheets\/sheet\d+\.xml$/.test(name)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))[0];
  const strings=entries.has('xl/sharedStrings.xml') ? [...(await read('xl/sharedStrings.xml')).querySelectorAll('si')].map(node=>[...node.querySelectorAll('t')].map(t=>t.textContent).join('')) : [];
  const doc=await read(sheet);
  return [...doc.querySelectorAll('sheetData > row')].map(row=>{
    const data=[];
    for (const cell of row.querySelectorAll('c')) {
      const col=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
      const index=col ? [...col].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1 : data.length;
      if (index>100) continue;
      const value=cell.querySelector('v')?.textContent ?? '';
      data[index]=cell.getAttribute('t')==='s' ? strings[Number(value)] ?? ''
        : cell.getAttribute('t')==='inlineStr' ? [...cell.querySelectorAll('is t')].map(t=>t.textContent).join('') : value;
    }
    return data;
  }).filter(row=>row.some(Boolean));
}
