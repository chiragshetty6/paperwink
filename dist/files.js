import { rows, plain } from './resume.js'

const scripts = new Map()
function library(file) {
  if (!scripts.has(file))
    scripts.set(
      file,
      new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = new URL('lib/' + file, import.meta.url)
        script.onload = resolve
        script.onerror = () => {
          scripts.delete(file)
          reject(Error('Could not load the document tools. Please reload the page.'))
        }
        document.head.append(script)
      }),
    )
  return scripts.get(file)
}

// Group text by baseline. Split a persistent gutter before reading each column.
export function pdfLines(items, width) {
  const words = items
    .filter((w) => w.str?.trim())
    .map((w) => ({
      text: w.str.trim(),
      x: w.transform[4],
      end: w.transform[4] + w.width,
      y: w.transform[5],
      size: Math.max(5, w.height || 10),
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x)
  const lines = []
  for (const word of words) {
    let row = lines.at(-1)
    if (!row || Math.abs(row[0].y - word.y) > Math.min(4, word.size * 0.33)) lines.push((row = []))
    row.push(word)
  }
  for (const row of lines) row.sort((a, b) => a.x - b.x)
  function combine(row) {
    let s = '',
      end = null
    for (const w of row) {
      if (end !== null && w.x - end > Math.min(1.5, w.size * 0.14)) s += w.x - end > 22 ? ' | ' : ' '
      s += w.text
      end = w.end
    }
    return s
  }
  let best = 0,
    split = 0
  if (lines.length >= 10)
    for (let x = width * 0.23; x < width * 0.74; x += 4) {
      const crossing = words.filter((w) => w.x < x + 5 && w.end > x - 5).length
      const left = words.filter((w) => w.end <= x - 5),
        right = words.filter((w) => w.x >= x + 5)
      const starts = right.filter((w) => w.x < x + 55).length
      const score = starts - crossing * 4
      if (
        score > best &&
        starts >= 6 &&
        left.length > 6 &&
        right.length > 6 &&
        crossing <= 2 &&
        left.some((w) => w.end > x - 65) &&
        right.filter((w) => w.text.length > 10).length >= 3
      ) {
        best = score
        split = x
      }
    }
  if (split) {
    const left = [],
      right = [],
      out = []
    const flush = () => {
      out.push(...left, ...right)
      left.length = right.length = 0
    }
    for (const row of lines) {
      if (row.some((w) => w.x < split && w.end > split)) {
        flush()
        out.push(combine(row))
        continue
      }
      for (const [col, parts] of [
        [left, row.filter((w) => w.x < split)],
        [right, row.filter((w) => w.x >= split)],
      ])
        if (parts.length) col.push(combine(parts))
    }
    flush()
    return out
  }
  return lines.map(combine)
}
export async function pdfText(bytes, engine) {
  const pdf = engine || (await import('./lib/pdf.min.mjs'))
  if (!engine)
    pdf.GlobalWorkerOptions.workerSrc = new URL('./lib/pdf.worker.min.mjs', import.meta.url).href
  const task = pdf.getDocument({
    data: new Uint8Array(bytes),
    isEvalSupported: false,
    useWasm: false,
    disableFontFace: true,
    standardFontDataUrl: new URL('./lib/standard_fonts/', import.meta.url).href,
  })
  try {
    const doc = await task.promise,
      all = [],
      urls = []
    if (doc.numPages > 20) throw Error('Please use a resume with 20 pages or fewer.')
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const text = await page.getTextContent()
      const lines = pdfLines(text.items, page.view[2] - page.view[0])
      all.push(...lines)
      for (const a of await page.getAnnotations()) {
        if (a.url && /^https?:/i.test(a.url)) urls.push(a.url.replace(/\/$/, ''))
      }
      page.cleanup()
    }
    let str = all.join('\n')
    if (str.trim()) {
      const extra = [...new Set(urls)].filter(
        (u) => !str.includes(u.replace(/^https?:\/\/(www\.)?/, '')),
      )
      if (extra.length) str += '\nLinks\n' + extra.join('\n')
    }
    return str
  } catch (e) {
    if (e.name === 'PasswordException')
      throw Error('This PDF needs a password. Upload an unlocked copy or paste the text.')
    if (e.message.includes('20 pages')) throw e
    throw Error('Could not read that PDF. Try a DOCX file or paste the text.')
  } finally {
    await task.destroy()
  }
}
function xmlParse(value) {
  const doc = new DOMParser().parseFromString(value, 'application/xml')
  if (doc.querySelector('parsererror') || doc.doctype) throw Error('Invalid document XML.')
  return doc
}
export async function wordText(bytes, Zip) {
  if (!Zip) await library('jszip.min.js')
  const zip = await (Zip || window.JSZip).loadAsync(bytes)
  const parts = Object.keys(zip.files).filter((n) =>
    /^word\/(document|header\d+|footer\d+)\.xml$/.test(n),
  )
  if (!parts.includes('word/document.xml')) throw Error('Missing Word document.')
  const files = [...parts, 'word/_rels/document.xml.rels'].map((x) => zip.file(x)).filter(Boolean)
  if (files.length > 50 || files.reduce((n, f) => n + (f._data?.uncompressedSize || 0), 0) > 12000000)
    throw Error('Document too complex.')
  const text = [],
    urls = []
  const rank = (n) => (n.includes('header') ? 0 : n.includes('footer') ? 2 : 1)
  for (const file of files.sort((a, b) => rank(a.name) - rank(b.name))) {
    const doc = xmlParse(await file.async('string'))
    if (file.name.endsWith('.rels')) {
      for (const rel of doc.getElementsByTagNameNS('*', 'Relationship')) {
        if (
          rel.getAttribute('Type')?.endsWith('/hyperlink') &&
          /^https?:/i.test(rel.getAttribute('Target'))
        )
          urls.push(rel.getAttribute('Target'))
      }
      continue
    }
    for (const p of doc.getElementsByTagNameNS('*', 'p')) {
      let line = ''
      for (const t of p.getElementsByTagNameNS('*', '*')) {
        if (t.localName === 't') line += t.textContent
        if (t.localName === 'tab') line += ' | '
        if (t.localName === 'br') line += '\n'
      }
      if (line.trim())
        text.push((p.getElementsByTagNameNS('*', 'numPr').length ? '• ' : '') + line.trim())
    }
  }
  const str = text.join('\n')
  const extra = [...new Set(urls)].filter((u) => !str.includes(u.replace(/^https?:\/\/(www\.)?/, '')))
  return str + (extra.length ? '\nLinks\n' + extra.join('\n') : '')
}
export async function extract(file) {
  if (!file) throw Error('Choose a file first.')
  if (file.size > 10 * 1024 * 1024) throw Error('Please choose a file under 10 MB.')
  const ext = file.name.toLowerCase().split('.').pop()
  const bytes = await file.arrayBuffer()
  if (ext === 'txt') return new TextDecoder().decode(bytes)
  if (ext === 'pdf') return pdfText(bytes)
  if (ext === 'docx') {
    try {
      return await wordText(bytes)
    } catch {
      throw Error('Could not read that Word file. Save it as an unlocked .docx or paste the text.')
    }
  }
  throw Error('Choose a PDF, DOCX or plain text file.')
}
export const pageSize = [595.28, 841.89]
const styles = {
  name: [21, 1, 0],
  role: [11, 0, 2],
  contact: [10, 0, 1],
  heading: [11.5, 1, 12],
  entry: [11, 1, 5],
  body: [11, 0, 1],
  bullet: [11, 0, 2],
}
function styled(d) {
  return rows(d).map(({ type, text }) => {
    const [size, bold, space] = styles[type]
    const accent = d.layout === 'Modern' ? '263D87' : '171717'
    return {
      type,
      text: type === 'heading' ? text.toUpperCase() : text,
      size: size - (d.compact && size > 10 ? 0.5 : 0),
      bold: !!bold,
      before: space * (d.compact ? 0.65 : 1),
      color: ['heading', 'role'].includes(type) ? accent : '171D2B',
      indent: type === 'bullet' ? 12 : 0,
      center: ['name', 'role', 'contact'].includes(type),
    }
  })
}
function wrap(text, limit, width) {
  const out = []
  let current = ''
  for (const word of text.split(/\s+/)) {
    if (current && width(current + ' ' + word) > limit) {
      out.push(current)
      current = ''
    }
    if (width(word) > limit) {
      for (const c of word) {
        if (width(current + c) > limit) {
          out.push(current)
          current = ''
        }
        current += c
      }
    } else current += (current ? ' ' : '') + word
  }
  if (current) out.push(current)
  return out
}
// Coordinates are in A4 points. Both the on-screen paper and the PDF use this pagination.
export function layout(d, measure) {
  const [W, H] = pageSize,
    margin = d.compact ? 33 : 41
  const pages = [[]]
  let y = margin
  for (const row of styled(d)) {
    const lines = wrap(row.text, W - 2 * margin - row.indent, (s) => measure(s, row))
    const leading = row.size * (d.compact ? 1.2 : 1.31)
    const keep = ['heading', 'entry'].includes(row.type) ? 2 : 1
    for (const [i, text] of lines.entries()) {
      let before = i === 0 ? row.before : 0
      if (y + before + leading * (i === 0 ? keep : 1) > H - margin) {
        pages.push([])
        y = margin
        before = 0
      }
      y += before
      pages.at(-1).push({ ...row, text, y: y + row.size, x: row.center ? Math.max(margin, (W - measure(text, row)) / 2) : margin + (i ? row.indent : 0) })
      y += leading
    }
  }
  return pages
}
let context
export function previewPages(d) {
  context ??= document.createElement('canvas').getContext('2d')
  return layout(d, (s, row) => {
    context.font = (row.bold ? 'bold ' : '') + row.size + 'px Paper, Arial, sans-serif'
    return context.measureText(s).width
  })
}
const xml = (s) =>
  s
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
export async function makeWord(d, Zip) {
  if (!Zip) await library('jszip.min.js')
  const zip = new (Zip || window.JSZip)()
  const body = styled(d)
    .map((r) => {
      const keep = ['name', 'role', 'heading', 'entry'].includes(r.type) ? '<w:keepNext/>' : ''
      const indent = r.indent ? '<w:ind w:left="240" w:hanging="240"/>' : ''
      const outline = r.type === 'heading' ? '<w:outlineLvl w:val="0"/>' : ''
      const align = r.center ? '<w:jc w:val="center"/>' : ''
      const spacing =
        '<w:spacing w:before="' +
        Math.round(r.before * 20) +
        '" w:after="0" w:line="' +
        Math.round(r.size * 20 * (d.compact ? 1.2 : 1.31)) +
        '" w:lineRule="atLeast"/>'
      return (
        '<w:p><w:pPr>' +
        keep +
        spacing +
        indent +
        align +
        outline +
        '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>' +
        (r.bold ? '<w:b/>' : '') +
        '<w:color w:val="' +
        r.color +
        '"/><w:sz w:val="' +
        Math.round(r.size * 2) +
        '"/></w:rPr><w:t xml:space="preserve">' +
        xml(r.text) +
        '</w:t></w:r></w:p>'
      )
    })
    .join('')
  const margin = d.compact ? 660 : 820
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  )
  zip.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  )
  zip.file(
    'word/document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="' +
      margin +
      '" w:bottom="' +
      margin +
      '" w:left="' +
      margin +
      '" w:right="' +
      margin +
      '"/></w:sectPr></w:body></w:document>',
  )
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}
let fonts
async function getFont(style) {
  const response = await fetch(new URL('fonts/LiberationSans-' + style + '.ttf', import.meta.url))
  if (!response.ok) throw Error('Could not load PDF fonts. Try again or use Word.')
  const bytes = new Uint8Array(await response.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 8000) s += String.fromCharCode(...bytes.subarray(i, i + 8000))
  return btoa(s)
}
export async function makePDF(d, engine, fontData) {
  if (!engine) await library('jspdf.umd.min.js')
  const PDF = engine || window.jspdf.jsPDF
  const doc = new PDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true })
  if (!fontData) {
    fonts ??= Promise.all(['Regular', 'Bold'].map(getFont)).catch((e) => {
      fonts = null
      throw e
    })
    fontData = await fonts
  }
  for (const [i, style] of ['normal', 'bold'].entries()) {
    doc.addFileToVFS(style + '.ttf', fontData[i])
    doc.addFont(style + '.ttf', 'Paper', style)
  }
  doc.setProperties({ title: [d.name, 'Resume'].filter(Boolean).join(' - ') })
  const pages =
    typeof document !== 'undefined' && document.fonts
      ? previewPages(d)
      : layout(d, (text, r) =>
          doc
            .setFont('Paper', r.bold ? 'bold' : 'normal')
            .setFontSize(r.size)
            .getTextWidth(text),
        )
  pages.forEach((page, i) => {
    if (i) doc.addPage()
    for (const line of page) {
      doc.setFont('Paper', line.bold ? 'bold' : 'normal').setFontSize(line.size)
      const font = doc.getFont().metadata
      if ([...line.text].some((c) => !font.characterToGlyph(c.codePointAt(0))))
        throw Error(
          'The PDF font cannot display some characters. Download Word to preserve them, or remove unsupported symbols.',
        )
      doc.setTextColor('#' + line.color).text(line.text, line.x, line.y)
    }
  })
  return new Uint8Array(doc.output('arraybuffer'))
}
export async function download(d, format) {
  const data = format === 'pdf' ? await makePDF(d) : format === 'docx' ? await makeWord(d) : plain(d)
  const types = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain;charset=utf-8',
  }
  const url = URL.createObjectURL(new Blob([data], { type: types[format] }))
  const a = document.createElement('a')
  a.href = url
  a.download = (d.name.trim() || 'My').replace(/[^\p{L}\p{N}]+/gu, '_') + '_Resume.' + format
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
