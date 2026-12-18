import {
  blank,
  example,
  emptyItem,
  parse,
  plain,
  checks,
  gaps,
  keywords,
  hasContent,
} from './resume.js'
import { extract, previewPages, download, pageSize } from './files.js'

const $ = (selector) => document.querySelector(selector)
const home = $('#home'),
  studio = $('#studio'),
  dialog = $('#dialog')
const paths = {
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.4 2.7Q12 12.5 12 14m0 3h.01',
  folder: 'M3 5q0-1 1-1h5l2.5 3H20q1.5 0 1.5 1.5v10Q21.5 20 20 20H4q-1.5 0-1.5-1.5V6q0-1 .5-1ZM3 10h18',
  upload: 'M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  pen: 'M14 5 4 15l-1 5 5-1L20 7q2-2 0-4t-4 0Zm0 0 5 5',
  lock: 'M5 10h14q1 0 1 1v9q0 1-1 1H5q-1 0-1-1v-9q0-1 1-1Zm2 0V7a5 5 0 1 1 10 0v3m-5 4v3',
  eye: 'M2 12Q5 5 12 5t10 7q-3 7-10 7T2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  plus: 'M12 5v14m7-7H5',
  close: 'M6 6l12 12M6 18 18 6',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  file: 'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h6',
  check: 'm4 12 5 5 11-11',
  download: 'M12 3v13m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  copy: 'M8 8h13v13H8zM3 16V3h13',
  text: 'M4 5h16M4 10h12M4 15h16M4 20h10',
  target: 'M22 12a10 10 0 1 1-10-10m5 10a5 5 0 1 1-5-5m0 5 9-9m-4 4V3m0 4h4',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9h.01',
  save: 'M4 3h13l4 4v14H3V3ZM8 3v5h8V3M7 21v-8h10v8',
}
const icon = (name) =>
  `<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (action, caption, symbol = '', cls = 'btn', attrs = '') =>
  `<button type="button" data-action="${action}" class="${cls}" ${attrs}>${symbol ? icon(symbol) : ''}${caption}</button>`
const tool = (action, label, symbol, attrs = '') =>
  btn(action, '', symbol, 'tool', `title="${label}" aria-label="${label}" ${attrs}`)
const note = (message, symbol = 'info') =>
  `<div class="note">${icon(symbol)}<span>${message}</span></div>`
const steps = ['Basics', 'Profile', 'Experience', 'Education', 'Projects', 'Extras', 'Review']
const key = 'paperwink.draft.'
let d = null,
  step = 0,
  mode = 'paper',
  job = '',
  jobMode = false,
  questionKeys = [],
  timer,
  sessionDrafts = {},
  saving = true
let returnToReview = false
function toast(msg) {
  clearTimeout(timer)
  $('#toast').textContent = msg
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 3500)
}
function modal(title, content, cls = '') {
  dialog.className = cls
  dialog.innerHTML = `<div class="modalHead"><h2 id="dialog-title">${esc(title)}</h2>${tool('close', 'Close', 'close')}</div>${content}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function help() {
  modal(
    'How it works',
    `<div class="guide">
    <div>${icon('upload')}<div><h3>Bring a resume or start fresh</h3><p>Import a text-based PDF, DOCX or TXT file. Skip any missing details, or build from scratch with short prompts.</p></div></div>
    <div>${icon('pen')}<div><h3>Make it yours</h3><p>Edit the single-column draft. Use plain text to check the reading order and compare your wording with a job description.</p></div></div>
    <div>${icon('download')}<div><h3>Download a copy</h3><p>Choose a searchable PDF, an editable Word document or plain text. Follow the employer’s file instructions.</p></div></div>
    </div>
    <details><summary>What does ATS-friendly mean?</summary><p>An applicant tracking system may extract your details from the file. Paperwink uses standard headings, selectable text and a single column. Each employer’s software works differently, so always review your import.</p></details>
    <details><summary>Where is my information stored?</summary><p>Files are processed in this browser. Drafts, including the extracted text, are saved on this device until you delete them or clear site data. On a shared computer, delete drafts under My resumes when you finish. Job descriptions are only held while editing.</p></details>`,
  )
}
function list() {
  let map = {}
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith(key)) {
        try {
          const v = JSON.parse(localStorage[k])
          if (v?.id && k === key + v.id) map[v.id] = v
        } catch {}
      }
  } catch {}
  return Object.values({ ...map, ...sessionDrafts }).sort((a, b) => b.updated - a.updated)
}
function save() {
  if (!d || d.origin === 'sample' || (!d.updated && !plain(d))) return
  d.updated = Date.now()
  d.stage = step
  sessionDrafts[d.id] = structuredClone(d)
  try {
    localStorage.setItem(key + d.id, JSON.stringify(d))
    saving = true
  } catch {
    saving = false
  }
  status()
}
function status() {
  const target = $('#saveState')
  if (!target || !d) return
  target.innerHTML =
    d.origin === 'sample'
      ? 'Sample resume'
      : !saving
        ? `${icon('info')} Session only · download a copy`
        : d.updated
          ? `${icon('check')} Saved on this device`
          : 'Drafts save on this device'
}
const label = (v) => v.label || [v.name, v.role].filter(Boolean).join(' · ') || 'Untitled resume'
function drafts() {
  const items = list()
  modal(
    'My resumes',
    `<p>Drafts are saved in this browser on this device.</p>
    <div class="drafts">${
      items.length
        ? items
            .map(
              (v, i) => `<div class="draft">
      ${btn('open', `<span>${esc(label(v))}<small>${new Date(v.updated).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</small></span>`, 'file', 'draftName', `data-idx="${i}"`)}
      ${tool('rename', 'Rename draft', 'pen', `data-idx="${i}"`)}${tool('duplicate', 'Duplicate draft', 'copy', `data-idx="${i}"`)}${tool('delete', 'Delete draft', 'trash', `data-idx="${i}"`)}
    </div>`,
            )
            .join('')
        : `<div class="empty"><img src="art/write.svg" alt=""><h3>No drafts yet</h3><p>Your first resume will appear here as you edit.</p></div>`
    }</div>
    <div class="end">${btn('home', 'New resume', 'plus', 'btn primary')}</div>`,
  )
  dialog.items = items
}
function storeDraft(item) {
  item.updated = Date.now()
  sessionDrafts[item.id] = structuredClone(item)
  try {
    localStorage.setItem(key + item.id, JSON.stringify(item))
  } catch {
    saving = false
    toast('Only saved for this session. Download a copy.')
  }
}
function upload() {
  modal(
    'Upload your resume',
    `<p>We’ll organize your text into editable sections and ask about anything missing.</p>
    <input type="file" id="file" accept=".pdf,.docx,.txt" hidden>
    <button class="drop" data-action="browse">${icon('upload')}<b>Drop a resume here or <u>choose a file</u></b><span>PDF, DOCX or TXT · Up to 10 MB</span></button>
    <details id="paste"><summary>Paste resume text instead</summary>
      <label class="field">Resume text<textarea id="pasteBox" rows="7" maxlength="80000" placeholder="Paste your name, contact details and resume sections here…"></textarea></label>
      ${btn('convert', 'Convert resume', '', 'btn primary wide')}</details>
    <p role="alert" id="fileIssue"></p>
    <div class="fine">${icon('lock')} Processed and saved in this browser only</div>`,
  )
  const zone = $('.drop')
  $('#file').onchange = (event) => readFile(event.target.files[0])
  zone.ondragover = (event) => {
    event.preventDefault()
    zone.classList.add('drag')
  }
  zone.ondragleave = () => zone.classList.remove('drag')
  zone.ondrop = (event) => {
    event.preventDefault()
    zone.classList.remove('drag')
    readFile(event.dataTransfer.files[0])
  }
}
async function readFile(file) {
  const zone = $('.drop'),
    issue = $('#fileIssue')
  if (!zone || zone.disabled) return
  const normal = zone.innerHTML
  zone.disabled = true
  zone.textContent = 'Reading your resume…'
  issue.textContent = ''
  try {
    const text = await extract(file)
    if (dialog.open && $('#fileIssue') === issue) convert(text)
  } catch (e) {
    issue.textContent = e.message || 'Try another file or paste your text.'
  } finally {
    zone.innerHTML = normal
    zone.disabled = false
    if ($('#file')) $('#file').value = ''
  }
}
function convert(text) {
  let error = ''
  if (text.trim().length < 15 || !/\p{L}{2}/u.test(text))
    error =
      'We couldn’t find readable text. For scanned documents, paste the text or choose a text-based file.'
  else if (text.length > 80000) error = 'Please shorten your resume to 80,000 characters or fewer.'
  if (error) {
    $('#fileIssue').textContent = error
    return
  }
  const doc = parse(text)
  if (!plain(doc)) {
    $('#fileIssue').textContent = 'Add your details below the headings, then try again.'
    return
  }
  doc.source = text
  questionKeys = gaps(doc)
  start(doc, questionKeys.length ? -1 : 6)
  save()
}
function showHome() {
  dialog.close()
  d = null
  job = ''
  studio.hidden = true
  studio.innerHTML = ''
  home.hidden = false
  document.title = 'Paperwink — ATS-friendly resume builder'
  window.scrollTo(0, 0)
}
function start(doc, stage) {
  dialog.close()
  d = doc
  d.id ??= crypto.randomUUID()
  mode = 'paper'
  job = ''
  jobMode = false
  returnToReview = false
  if (stage === -1) questionKeys = gaps(d)
  home.hidden = true
  studio.hidden = false
  go(stage === -1 && !questionKeys.length ? 6 : stage)
}
function go(index, editing = false) {
  step = index
  jobMode = false
  returnToReview = editing
  render()
  window.scrollTo(0, 0)
  if (d.updated) save()
}
function value(path) {
  return path.split('.').reduce((obj, k) => obj?.[k], d) || ''
}
const labels = {
  'imported.education': ['Education', 'Degree, school and graduation year', 2],
  'imported.projects': [
    'A project you worked on',
    'Name the project and explain what you built or achieved.',
    3,
  ],
  name: ['Full name', 'Avery Chen'],
  role: ['Target job title', 'Software Engineer'],
  email: ['Email address', 'avery@example.com'],
  phone: ['Phone number', '+91 98765 43210'],
  location: ['Location', 'Bengaluru, India'],
  links: ['LinkedIn, portfolio or GitHub', 'linkedin.com/in/yourname | yoursite.com'],
  summary: [
    'Professional summary',
    'What do you do well? Mention a strength, a recent project and the kind of role you want.',
    4,
  ],
  skills: ['Skills', 'Python, Flask, MySQL, Git, Postman', 3],
}
function field(path, config = labels[path], half = false) {
  const [title, hint, num] = config
  const required = step === 0 && d.origin === 'new' && ['name', 'email'].includes(path)
  const type = path === 'email' ? 'email' : path === 'phone' ? 'tel' : 'text'
  const attr = `data-field="${path}" placeholder="${esc(hint)}" ${required ? 'required' : ''}${path === 'name' && required ? ' pattern=".*\\S.*"' : ''}`
  return `<label class="field ${half ? 'half' : ''}"><span>${esc(title)}${required ? ' *' : ''}</span>${num ? `<textarea ${attr} rows="${num}" maxlength="80000">${esc(value(path))}</textarea>` : `<input type="${type}" ${attr} value="${esc(value(path))}" maxlength="600">`}</label>`
}
const groups = {
  experience: {
    singular: 'position',
    labels: [
      ['Job or internship title', 'Software Engineering Intern'],
      ['Company', 'Cedar Labs'],
      ['Dates', 'Jun 2025 – Aug 2025'],
      [
        'What did you achieve?',
        'Built a booking API used by 120 members.\nReduced wait time by 15%.',
        4,
      ],
    ],
  },
  education: {
    singular: 'qualification',
    labels: [
      ['Degree, course or qualification', 'B.E. in Computer Science'],
      ['School or university', 'Name of institution'],
      ['Dates or graduation year', '2022 – 2026'],
      ['Highlights, grades or coursework', 'CGPA, honors, relevant coursework', 2],
    ],
  },
  projects: {
    singular: 'project',
    labels: [
      ['Project name', 'Membership Manager'],
      ['Tools or project link', 'Python, Flask, MySQL'],
      ['Date', '2026'],
      ['What did you build?', 'Describe what you created, who used it and the result.', 4],
    ],
  },
  extra: {
    singular: 'section',
    labels: [
      ['Section heading', 'Certifications'],
      ['Details', 'Add certificates, languages, honors or volunteer work.', 4],
    ],
  },
}
function repeat(k) {
  const { singular, labels } = groups[k]
  const prior =
    k in d.imported ? field('imported.' + k, ['Imported ' + k, 'Edit the imported lines', 7]) : ''
  const keys = k === 'extra' ? ['title', 'details'] : ['title', 'place', 'date', 'details']
  const showEmpty = !d[k].length && !prior
  const items = (showEmpty ? [emptyItem()] : d[k])
    .map((item, i) => {
      return `<div class="entry"><div class="row"><h3>${singular[0].toUpperCase() + singular.slice(1)} ${i + 1}</h3>${tool('remove', 'Remove ' + singular, 'trash', `data-group="${k}" data-i="${i}"`)}</div><div class="fields">${keys.map((key, j) => field(k + '.' + i + '.' + key, labels[j], key === 'place' || key === 'date')).join('')}</div></div>`
    })
    .join('')
  return `${prior}${items}${btn('add', 'Add ' + (items ? 'another ' : '') + singular, 'plus', 'add', `data-group="${k}"`)}`
}
function panel() {
  if (step === -1)
    return `<div class="row"><span class="tag">${icon('check')} Resume converted</span>${btn('skip', 'Skip all', '', 'link')}</div>
    <h2>Fill in the gaps</h2><p>We couldn’t identify these details. Add what you like or skip straight to review.</p>
    <div class="fields">${questionKeys.map((k) => field(k)).join('')}</div>
    <div class="actions">${btn('skip', 'Skip all', '', 'btn')}${btn('finishGaps', 'Review resume', '', 'btn primary')}</div>`
  if (step === 6) return review()
  const headings = [
    'Let’s start with you',
    'Your professional profile',
    'Work experience',
    'Education',
    'Projects',
    'Anything else?',
  ]
  const prompts = [
    'Enter your name and how employers can reach you.',
    'Write a short introduction and list relevant skills.',
    'Include jobs or internships. Write one achievement per line. You can skip this if you’re just starting out.',
    'Start with your most recent qualification. A current course and expected graduation date work too.',
    'Show your skills in action. Add one achievement per line.',
    'Add certifications, languages, awards or other sections that matter for your application.',
  ]
  const fields =
    step === 0
      ? `<div class="fields">${['name', 'role', 'email', 'phone', 'location', 'links'].map((k) => field(k, labels[k], k === 'phone' || k === 'location')).join('')}</div>`
      : step === 1
        ? `<div class="fields">${field('summary')}${field('skills')}</div>${note('Use terms you can back up with real examples. You can compare them with a job posting in Review.')}`
        : repeat(['experience', 'education', 'projects', 'extra'][step - 2])
  return `<div class="progress"><span style="width:${((step + 1) / 7) * 100}%"></span></div>
    <div class="meta">Step ${step + 1} of 7 ${step === 0 && d.origin === 'new' ? ' · * Required' : ' · Optional'}</div>
    <h2>${headings[step]}</h2><p>${prompts[step]}</p>
    <form id="form" novalidate>${fields}
    <div class="actions">${btn('back', step || returnToReview ? 'Back' : 'Home', '', 'btn')}
    <div>${step && !returnToReview && !hasStepData() ? btn('next', 'Skip', '', 'link') : ''}
    <button type="submit" class="btn primary">${returnToReview || step === 5 ? 'Review resume' : 'Continue'}</button></div></div></form>`
}
function hasStepData() {
  if (step === 1) return !!(d.summary || d.skills)
  return step > 1 && hasContent(d, ['experience', 'education', 'projects', 'extra'][step - 2])
}

function review() {
  const issues = checks(d)
  if (jobMode)
    return `<div class="row"><h2>Job keywords</h2>${btn('unmatch', 'Back to review', '', 'link')}</div>
    <p>Compare the words in a job posting with your resume. Only add terms that reflect your experience.</p>
    <label class="field">Job description<textarea id="job" rows="8" maxlength="30000" placeholder="Paste a job posting here…">${esc(job)}</textarea></label>
    <div id="results"></div>${btn('unmatch', 'Done', '', 'btn primary wide')}`
  return `<h2>Review your resume</h2><p>Check the text and choose your final layout.</p>
    ${d.origin === 'import' ? note(`Check names, dates and section order against the ${btn('source', 'extracted text', '', 'link')}. Use the section tabs to make corrections.`) : ''}
    ${d.origin === 'sample' ? note('This is a fictional example. Changes are temporary unless you save a copy.') : ''}
    <div class="layoutRow">
      <div><h3>Style</h3><div class="segment">${['Modern', 'Classic'].map((style) => btn('style', style, '', '', `data-style="${style}" aria-pressed="${d.layout === style}"`)).join('')}</div></div>
      <label class="toggle"><input type="checkbox" id="compact" ${d.compact ? 'checked' : ''}>Compact spacing</label>
    </div>
    <h3 class="chTitle">Resume checks</h3>
    <div class="checklist"><div>${icon('check')}Single column with selectable text</div>
    ${issues.length ? issues.map(([name, advice]) => `<div class="advice">${icon('info')}<span>${advice}</span>${btn('edit', 'Edit', '', 'link', `data-i="${steps.indexOf(name)}" aria-label="Edit ${name}"`)}</div>`).join('') : `<div>${icon('check')}Contact, skills, education and work or projects included</div>`}
    </div>
    ${btn('match', 'Compare job description', 'target', 'btn wide')}
    <div class="actions">
      ${d.origin === 'sample' ? btn('copySample', 'Save a copy', 'save', 'btn') : btn('edit', 'Edit details', 'pen', 'btn', 'data-i="0"')}
      ${btn('export', 'Download', 'download', 'btn primary')}
    </div>`
}
function matchResults() {
  if (!$('#results')) return
  const { found, missing } = keywords(job, d)
  $('#results').innerHTML = !job.trim()
    ? ''
    : `<div class="tags">
    ${[found, missing]
      .map(
        (group, i) => `<h3>${i ? 'Not in your resume' : 'In your resume'} (${group.length})</h3>
    <div class="${i ? 'miss' : 'hit'}">${group.length ? group.map((t) => `<span>${esc(t)}</span>`).join('') : 'None found'}</div>`,
      )
      .join('')}
    <p>Up to 26 frequent terms are compared word for word. Employers may use different criteria.</p></div>`
}
function sheet() {
  if (!plain(d))
    return `<div class="paper placeholder"><div>${icon('file')}<h3>Your resume starts here</h3><p>Your details will appear as you type.</p></div></div>`
  if (mode === 'text')
    return `<div class="readout"><p>Plain text shows the reading order without formatting.</p><pre>${esc(plain(d))}</pre></div>`
  const pages = previewPages(d)
  return pages
    .map(
      (page, i) =>
        `<div class="paper" aria-label="Page ${i + 1} of ${pages.length}">${page.map((l) => `<span style="top:${((l.y - l.size * 0.91) / pageSize[1]) * 100}%;left:${(l.x / pageSize[0]) * 100}%;font-size:${(l.size / pageSize[0]) * 100}cqw;color:#${l.color};font-weight:${l.bold ? 700 : 400}">${esc(l.text)}</span>`).join('')}</div>${pages.length > 1 ? `<small>Page ${i + 1} of ${pages.length}</small>` : ''}`,
    )
    .join('')
}
function preview() {
  if (!d || !$('#papers')) return
  $('#papers').innerHTML = sheet()
  $('#views').innerHTML = ['paper', 'text']
    .map((v, i) =>
      btn(
        'view',
        i ? 'Plain text' : 'Preview',
        i ? 'text' : 'eye',
        '',
        `data-mode="${v}" aria-pressed="${mode === v}"`,
      ),
    )
    .join('')
}
function render() {
  document.title = (step < 0 ? 'Import' : steps[step]) + ' · Paperwink'
  studio.innerHTML = `<div class="studioTop"><div><h1>${d.origin === 'sample' ? 'Sample resume' : d.origin === 'import' ? 'Resume editor' : 'Resume builder'}</h1><div id="saveState"></div></div>
    <div>${btn('expand', 'Preview', 'eye', 'btn small mobile')}${step >= 0 ? btn('export', 'Download', 'download', 'btn small primary') : btn('source', 'Extracted text', 'text', 'btn small')}</div>
    </div>
    ${step >= 0 ? `<div class="steps" aria-label="Resume sections">${steps.map((s, i) => btn('step', s, '', '', `data-i="${i}" ${i === step ? 'aria-current="step"' : ''}`)).join('')}</div>` : ''}
    <div class="work"><section class="panel">${panel()}</section>
    <section class="preview"><div class="tools"><div class="segment" id="views"></div>${tool('expand', 'Enlarge preview', 'expand')}</div>
    <div class="papers" id="papers"></div></section></div>`
  status()
  preview()
  matchResults()
  if ($('#form'))
    $('#form').onsubmit = (e) => {
      e.preventDefault()
      advance()
    }
  if ($('#compact'))
    $('#compact').onchange = (e) => {
      d.compact = e.target.checked
      save()
      preview()
    }
  const nav = $('.steps'),
    current = $('[aria-current=step]')
  if (nav && current)
    nav.scrollLeft = current.offsetLeft - nav.offsetLeft - nav.clientWidth / 2 + current.offsetWidth / 2
}
function basicValid() {
  if (d.origin !== 'new') return true
  if (!d.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) {
    if (step !== 0) go(0)
    const input = $(d.name.trim() ? '[data-field=email]' : '[data-field=name]')
    input.setCustomValidity(
      d.name.trim() ? 'Enter your email, including the domain.' : 'Enter your full name.',
    )
    input.reportValidity()
    return false
  }
  return true
}
function advance() {
  if (step === 0 && !basicValid()) return
  go(returnToReview ? 6 : step + 1)
}
function zoom() {
  modal(
    'Resume preview',
    `<div class="segment">${btn('zoomPaper', 'Preview', 'eye', '', 'aria-pressed="' + (mode === 'paper') + '"')}${btn('zoomText', 'Plain text', 'text', '', 'aria-pressed="' + (mode === 'text') + '"')}</div><div class="papers">${sheet()}</div>`,
    'zoom',
  )
}
function exportsDialog() {
  if (!basicValid()) return
  if (!plain(d)) return toast('Add some details to download a resume.')
  modal(
    'Download resume',
    `<p>Choose a file type. You can keep editing after the download.</p>
    <div class="formats">${[
      ['pdf', 'PDF', 'Fixed layout with searchable text'],
      ['docx', 'Word document', 'Editable .docx file'],
      ['txt', 'Plain text', 'Simple text for application forms'],
    ]
      .map(([v, n, t]) =>
        btn(
          'file',
          `<span>${n}<small>${t}</small></span>${icon('download')}`,
          'file',
          'format',
          `data-format="${v}"`,
        ),
      )
      .join('')}</div>
    <div id="downloadStatus" role="status"></div>`,
  )
}
function repeatAction(k, i, adding) {
  if (!adding) {
    const previous = d[k][i]
    if (previous && Object.values(previous).some((v) => v.trim())) {
      modal(
        'Remove this ' + groups[k].singular + '?',
        `<p>This will remove its details from your draft.</p><div class="end">${btn('close', 'Cancel')}${btn('confirmRemove', 'Remove', '', 'btn danger')}</div>`,
      )
      $('[data-action=confirmRemove]').onclick = () => {
        dialog.close()
        d[k].splice(i, 1)
        save()
        render()
      }
      return
    }
    if (!previous) return toast('The entry is already empty.')
    d[k].splice(i, 1)
  } else {
    if (!d[k].length && !Object.hasOwn(d.imported, k)) d[k].push(emptyItem())
    d[k].push(emptyItem())
  }
  save()
  render()
  if (adding) $('[data-field="' + k + '.' + (d[k].length - 1) + '.title"]')?.focus()
}
function renameDraft(item) {
  modal(
    'Rename draft',
    `<label class="field">Draft name<input id="draftLabel" maxlength="100" value="${esc(label(item))}"></label><div class="end">${btn('drafts', 'Cancel')}${btn('doRename', 'Save', '', 'btn primary')}</div>`,
  )
  const input = $('#draftLabel')
  input.focus()
  input.select()
  $('[data-action=doRename]').onclick = () => {
    item.label = input.value.trim()
    if (d?.id === item.id) d.label = item.label
    storeDraft(item)
    drafts()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') $('[data-action=doRename]').click()
  }
}
function deleteDraft(item) {
  modal(
    'Delete draft?',
    `<p>“${esc(label(item))}” will be removed from this browser. You can’t undo this.</p><div class="end">${btn('drafts', 'Cancel')}${btn('doDelete', 'Delete', '', 'btn danger')}</div>`,
  )
  $('[data-action=doDelete]').onclick = () => {
    delete sessionDrafts[item.id]
    try {
      localStorage.removeItem(key + item.id)
    } catch {}
    if (d?.id === item.id) showHome()
    drafts()
  }
}
function actions(button) {
  const { action, i, idx, group, style, format } = button.dataset
  const item = idx === undefined ? null : dialog.items[idx]
  switch (action) {
    case 'home':
      showHome()
      break
    case 'help':
      help()
      break
    case 'drafts':
      drafts()
      break
    case 'close':
      dialog.close()
      break
    case 'upload':
      upload()
      break
    case 'browse':
      $('#file').click()
      break
    case 'convert':
      convert($('#pasteBox').value)
      break
    case 'new':
      start(blank(), 0)
      break
    case 'sample':
      start(example(), 6)
      break
    case 'copySample':
      d.origin = 'copy'
      d.id = crypto.randomUUID()
      save()
      render()
      toast('Copy saved in My resumes.')
      break
    case 'skip':
    case 'finishGaps':
      go(6)
      break
    case 'step':
      if (+i === 0 || basicValid()) go(+i, step === 6 || returnToReview)
      break
    case 'next':
      advance()
      break
    case 'back':
      if (returnToReview) {
        if (basicValid()) go(6)
      } else if (step) go(step - 1)
      else showHome()
      break
    case 'add':
    case 'remove':
      repeatAction(group, +i, action === 'add')
      break
    case 'edit':
      go(+i, true)
      break
    case 'view':
      mode = button.dataset.mode
      preview()
      break
    case 'expand':
      zoom()
      break
    case 'zoomPaper':
    case 'zoomText':
      mode = action === 'zoomPaper' ? 'paper' : 'text'
      preview()
      zoom()
      break
    case 'source':
      modal(
        'Extracted text',
        `<p>Compare this with the original file and correct any differences in the editor.</p><pre>${esc(d.source)}</pre>`,
        'source',
      )
      break
    case 'style':
      d.layout = style
      save()
      render()
      break
    case 'match':
    case 'unmatch':
      jobMode = action === 'match'
      render()
      window.scrollTo(0, 0)
      break
    case 'open':
      start(structuredClone(item), item.stage ?? 6)
      break
    case 'rename':
      renameDraft(item)
      break
    case 'duplicate':
      storeDraft({ ...structuredClone(item), id: crypto.randomUUID(), label: label(item) + ' (copy)' })
      drafts()
      break
    case 'delete':
      deleteDraft(item)
      break
    case 'export':
      exportsDialog()
      break
    case 'file':
      saveFile(format)
      break
  }
}
async function saveFile(format) {
  const message = $('#downloadStatus')
  message.textContent = 'Preparing your file…'
  const buttons = dialog.querySelectorAll('.format')
  buttons.forEach((b) => (b.disabled = true))
  try {
    await download(structuredClone(d), format)
    if (message === $('#downloadStatus')) {
      dialog.close()
      toast('Download started.')
    }
  } catch (e) {
    message.textContent = e.message || 'Try a different file type.'
  } finally {
    buttons.forEach((b) => (b.disabled = false))
  }
}
document.addEventListener('input', (event) => {
  const input = event.target
  if (input.id === 'job') {
    job = input.value
    matchResults()
    return
  }
  if (!input.dataset.field) return
  input.setCustomValidity('')
  const keys = input.dataset.field.split('.')
  if (keys.length === 3) d[keys[0]][keys[1]] ??= emptyItem()
  const target = keys.slice(0, -1).reduce((obj, k) => obj[k], d)
  target[keys.at(-1)] = input.value
  save()
  preview()
})
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]')
  if (button) actions(button)
  else if (event.target.closest('.choice'))
    event.target.closest('.choice').querySelector('button').click()
})
$('#logo').onclick = (e) => {
  e.preventDefault()
  showHome()
}
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    dialog.close()
})
document.fonts
  .load('16px Paper')
  .then(() => document.fonts.load('bold 16px Paper'))
  .then(preview)
