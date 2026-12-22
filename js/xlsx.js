(function (g) {
  // Mở ZIP (docx / xlsx): đọc thư mục trung tâm; giải nén "deflate" bằng DecompressionStream của trình duyệt
  function moZip(arrayBuffer) {
    const ab = arrayBuffer instanceof Uint8Array ? arrayBuffer.buffer.slice(arrayBuffer.byteOffset, arrayBuffer.byteOffset + arrayBuffer.byteLength) : arrayBuffer;
    const b = new Uint8Array(ab), dv = new DataView(ab), dec = new TextDecoder();
    const u16 = p => dv.getUint16(p, true), u32 = p => dv.getUint32(p, true);
    let eocd = -1;
    for (let p = b.length - 22; p >= Math.max(0, b.length - 65558); p--) if (u32(p) === 0x06054b50) { eocd = p; break; }
    if (eocd < 0) throw Error('Tệp không phải Word / Excel mới (.docx / .xlsx) – không đọc được ZIP.');
    const files = new Map(), ten = [], count = u16(eocd + 10); let p = u32(eocd + 16);
    for (let i = 0; i < count; i++) {
      if (u32(p) !== 0x02014b50) throw Error('Cấu trúc ZIP không hợp lệ.');
      const method = u16(p + 10), size = u32(p + 20), nl = u16(p + 28), el = u16(p + 30), cl = u16(p + 32), off = u32(p + 42);
      const name = dec.decode(b.subarray(p + 46, p + 46 + nl));
      const lnl = u16(off + 26), lel = u16(off + 28), data = b.subarray(off + 30 + lnl + lel, off + 30 + lnl + lel + size);
      files.set(name, {method, data}); ten.push(name); p += 46 + nl + el + cl;
    }
    async function doc(name) {
      const f = files.get(name); if (!f) return null;
      if (!f.method) return f.data;
      if (f.method !== 8 || typeof DecompressionStream === 'undefined') throw Error('Trình duyệt không giải nén được tệp này – dùng Chrome / Edge / Safari mới.');
      const stream = new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return {ten, co: name => files.has(name), doc, async chu(name) { const d = await doc(name); return d ? dec.decode(d) : ''; }};
  }
  // Ghi ZIP lưu thẳng (không nén) – Word / Excel đều mở được. tep = [[tên, Uint8Array | chuỗi], …]
  function taoZip(tep) {
    const enc = new TextEncoder();
    const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    const crc = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const phan = [], tt = []; let off = 0;
    const so = (n, b) => { const a = new Uint8Array(b); for (let i = 0; i < b; i++) a[i] = (n >>> (8 * i)) & 255; return a; };
    const noi = arr => { const l = arr.reduce((s, a) => s + a.length, 0), o = new Uint8Array(l); let p = 0; arr.forEach(a => { o.set(a, p); p += a.length; }); return o; };
    tep.forEach(([ten, nd]) => {
      const t = enc.encode(ten), d = typeof nd === 'string' ? enc.encode(nd) : nd, c = crc(d);
      const dau = noi([so(0x04034b50, 4), so(20, 2), so(0x0800, 2), so(0, 2), so(0, 4), so(c, 4), so(d.length, 4), so(d.length, 4), so(t.length, 2), so(0, 2), t]);
      phan.push(dau, d);
      tt.push(noi([so(0x02014b50, 4), so(20, 2), so(20, 2), so(0x0800, 2), so(0, 2), so(0, 4), so(c, 4), so(d.length, 4), so(d.length, 4), so(t.length, 2), so(0, 2), so(0, 2), so(0, 2), so(0, 2), so(0, 4), so(off, 4), t]));
      off += dau.length + d.length;
    });
    const tdl = tt.reduce((s, a) => s + a.length, 0);
    return noi(phan.concat(tt, [noi([so(0x06054b50, 4), so(0, 2), so(0, 2), so(tep.length, 2), so(tep.length, 2), so(tdl, 4), so(off, 4), so(0, 2)])]));
  }
  async function docXlsx(arrayBuffer, tuyChon) {
    const z = moZip(arrayBuffer), files = {has: n => z.co(n)};
    const read = name => z.chu(name);
    if (!files.has('xl/workbook.xml')) throw Error('Không tìm thấy workbook trong tệp Excel.');
    const ent = s => s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, x) => x[0] === '#' ? String.fromCodePoint(x[1].toLowerCase() === 'x' ? parseInt(x.slice(2), 16) : +x.slice(1)) : ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[x]);
    const attr = (s,k) => { const m=s.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"')); return m ? ent(m[1]) : ''; };
    const xml = await read('xl/workbook.xml'), rel = await read('xl/_rels/workbook.xml.rels');
    const rels = {}; for (const m of rel.matchAll(/<Relationship\b([^>]*)\/?\s*>/g)) rels[attr(m[1],'Id')] = attr(m[1],'Target');
    const ssx = await read('xl/sharedStrings.xml'), shared = [];
    for (const m of ssx.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) shared.push([...m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>ent(x[1])).join(''));
    const styles = await read('xl/styles.xml'), fm = {}; for (const m of styles.matchAll(/<numFmt\b([^>]*)\/?\s*>/g)) fm[attr(m[1],'numFmtId')] = attr(m[1],'formatCode');
    const cellXfs = (styles.match(/<cellXfs\b[\s\S]*?<\/cellXfs>/) || [''])[0], xfs = [...cellXfs.matchAll(/<xf\b([^>]*)\/?\s*>/g)].map(m=>+attr(m[1],'numFmtId'));
    const sheets = {}, tenSheet = [];
    for (const sm of xml.matchAll(/<sheet\b([^>]*)\/?\s*>/g)) {
      const name=attr(sm[1],'name'), target=rels[attr(sm[1],'r:id')]; if (!target) continue;
      const path=target[0]==='/'?target.slice(1):'xl/'+target.replace(/^\.\//,''); const sx=await read(path), rows=[];
      for (const rm of sx.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
        const row=[]; let next=0;
        for (const cm of rm[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const a=cm[1], body=cm[2]||'', ref=attr(a,'r'), col=ref?([...ref.match(/[A-Z]+/i)[0]].reduce((n,c)=>n*26+c.toUpperCase().charCodeAt(0)-64,0)-1):next; next=col+1;
          while(row.length<=col) row.push(''); const typ=attr(a,'t'), v=(body.match(/<v[^>]*>([\s\S]*?)<\/v>/)||[])[1]||''; let val='';
          if(typ==='s') val=shared[+v]||''; else if(typ==='inlineStr') val=[...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>ent(x[1])).join(''); else if(typ==='str') val=ent(v); else if(typ==='b') val=v==='1'?'TRUE':'FALSE'; else if(v) { val=v; const id=xfs[+attr(a,'s')]||0, fmt=fm[id]||''; if((id>=14&&id<=22)||(/d|m|y/i.test(fmt.replace(/"[^"]*"/g,'')))) { const dt=new Date(Date.UTC(1899,11,30)+Number(v)*86400000); val=String(dt.getUTCDate()).padStart(2,'0')+'/'+String(dt.getUTCMonth()+1).padStart(2,'0')+'/'+dt.getUTCFullYear(); } }
          row[col]=val;
        } rows.push(row);
      }
      while(rows.length && rows[rows.length-1].every(x=>x==='')) rows.pop(); sheets[name]=rows; tenSheet.push(name);
    }
    return {tenSheet,sheets};
  }
  // Ghi .xlsx tối giản: ZIP lưu thẳng (không nén) + chuỗi ghi trực tiếp trong ô. bang = [{ten, dong: [[...], ...]}] → Blob
  function taoXlsx(bang) {
    const enc = new TextEncoder(), x = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
    const cot = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
    const sheet = rows => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      rows.map((r, i) => '<row r="' + (i + 1) + '">' + (r || []).map((v, j) => v === '' || v == null ? '' : typeof v === 'number' && isFinite(v) ? '<c r="' + cot(j) + (i + 1) + '"><v>' + v + '</v></c>'
        : '<c r="' + cot(j) + (i + 1) + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>').join('') + '</row>').join('') + '</sheetData></worksheet>';
    const tep = [['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        bang.map((b, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        bang.map((b, i) => '<sheet name="' + x(String(b.ten || 'Trang ' + (i + 1)).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        bang.map((b, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '</Relationships>']]
      .concat(bang.map((b, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', sheet(b.dong)]));
    return new Blob([taoZip(tep)], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  if (typeof window !== 'undefined') window.DocXlsx = {docXlsx, taoXlsx, moZip, taoZip};
  if (typeof module !== 'undefined') module.exports = {docXlsx, taoXlsx, moZip, taoZip};
})(typeof globalThis !== 'undefined' ? globalThis : this);
