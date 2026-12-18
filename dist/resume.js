// One document model feeds the editor, plain text, preview, Word and PDF.
export const sections = {
  summary: 'Professional Summary',
  skills: 'Technical Skills',
  experience: 'Work Experience',
  projects: 'Projects',
  education: 'Education',
}
export const emptyItem = () => ({ title: '', place: '', date: '', details: '' })
export function blank() {
  return {
    name: '',
    email: '',
    phone: '',
    location: '',
    links: '',
    role: '',
    summary: '',
    skills: '',
    experience: [],
    education: [],
    projects: [],
    extra: [],
    imported: {},
    origin: 'new',
    layout: 'Classic',
    compact: false,
  }
}
export const example = () => ({
  ...blank(),
  origin: 'sample',
  name: 'Avery Chen',
  role: 'Software Engineer',
  email: 'avery@example.com',
  phone: '+1 202 555 0138',
  location: 'Seattle, WA',
  links: 'github.com/avery-example | avery.example.com',
  summary:
    'Software engineer focused on building reliable APIs and accessible web applications. Experienced in Python, SQL and browser automation through internships and independent projects.',
  skills: 'Python, Flask, SQL, PostgreSQL, Git, REST APIs, HTML, CSS, Selenium',
  experience: [
    {
      title: 'Software Engineering Intern',
      place: 'Cedar Labs',
      date: 'May 2025 – Aug 2025',
      details:
        'Built three Flask endpoints to track delivery status for a team of 18 support agents.\nReduced dashboard load time from 3.2 to 1.4 seconds by indexing common SQL queries.\nWrote automated tests for signup, checkout and account recovery.',
    },
  ],
  education: [
    {
      title: 'B.S. in Computer Science',
      place: 'Soundview University',
      date: '2022 – 2026',
      details: 'Coursework in data structures, databases and software design.',
    },
  ],
  projects: [
    {
      title: 'Community Book Exchange',
      place: 'Python, Flask, PostgreSQL',
      date: '2026',
      details:
        'Created a searchable catalog with reservations and overdue reminders for a neighborhood library.\nImported 1,200 book records from spreadsheets and flagged duplicate entries.',
    },
    {
      title: 'Trail Notes',
      place: 'HTML, CSS, JavaScript',
      date: '2025',
      details: 'Built an offline hiking journal with keyboard navigation and local data storage.',
    },
  ],
  extra: [
    {
      title: 'Volunteer Experience',
      details: 'Coached 12 students in weekly Python workshops at a community center.',
    },
  ],
})
const aliases = {
  contact:
    'links|social links|contact|contact me|contact details|contact information|personal information|personal details',
  summary:
    'summary|professional summary|executive summary|profile|about me|introduction|professional profile|career profile|career objective|objective|objectives|career summary|personal statement|summary of qualifications|about|professional objective|overview',
  skills:
    'skills|skills and tools|skills and interests|technologies|technical skills|key skills|tools and technologies|technical proficiencies|tech stack|soft skills|core competencies|expertise|professional skills|core skills|technical expertise|skills and abilities|competencies|technical strengths',
  education:
    'education|educational details|academic details|educational qualifications|educational background|academic background|academic qualifications|education and training|qualifications|academics|education history',
  experience:
    'experience|work experience|work history|internship experience|professional experience|relevant experience|industry experience|employment|internships|internship|employment history|employment experience|professional background|work experiences',
  projects:
    'projects|project experience|academic projects|personal projects|selected projects|key projects|technical projects|major projects|relevant projects|project work|project details',
  Certifications:
    'certifications|certificates|licenses and certifications|certifications and courses|certifications and training|courses|certification',
  Languages: 'languages|languages known|spoken languages',
  Awards: 'awards|honors and awards|honours and awards',
  Achievements: 'achievements|accomplishments|key achievements|awards and achievements',
  'Volunteer Experience': 'volunteer work|volunteering|volunteer experience|community involvement',
  'Additional Information': 'additional information|other information|other details|additional details',
  Interests: 'hobbies|interests|hobbies and interests',
  Publications: 'publications',
  Leadership: 'leadership|leadership experience|positions of responsibility',
  Activities: 'extra curricular activities|extracurricular activities|activities',
  References: 'references',
  Declaration: 'declaration',
}
const known = new Map()
for (const [key, names] of Object.entries(aliases))
  for (const name of names.split('|')) known.set(name.replaceAll(' ', ''), key)
function heading(line) {
  const text = line.replace(/^[-•#\s]+/, '')
  const [label, ...rest] = text.split(/[:：]/)
  if (label.length > 55) return
  const key = known.get(
    label
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[\s._–—-]/g, ''),
  )
  if (key) return { key, value: rest.join(':').trim() }
}
const mail = /[\w.!#$%&'*+/=?^_{}~-]+@[\w.-]+\.[a-z]{2,}/i
const phone = /(?:\+?\d{1,3}[\s.-]*)?(?:\(\d{2,5}\)|\d{2,5})[\s.-]*\d{2,5}[\s.-]*\d{3,6}\b/
const link =
  /(?:https?:\/\/|www\.)[^\s|,•]+|(?:[a-z0-9-]+\.)+(?:com|in|org|io|net|co|me|dev|app|tech|site|xyz|design|info|pro|edu)\b(?:\/[^\s|,•]*)?/gi
const bullet = /^(?:[•●▪◦‣▸➢✓►○◆·\uf0b7\uf0a7]|[-–*]\s+)\s*/
const trimLine = (s) => s.replace(/^[\s|•·,:/–—-]+|[\s|•·,:/–—-]+$/g, '').trim()
const lines = (s) =>
  (s || '')
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
export function parse(text) {
  const d = blank(),
    groups = new Map(),
    pre = [],
    links = []
  d.origin = 'import'
  let key = 'contact'
  function put(k, value) {
    if (k === 'contact') pre.push(value)
    else {
      if (!groups.has(k)) groups.set(k, [])
      groups.get(k).push(value)
    }
  }
  const raw = lines(
    text
      .normalize('NFKC')
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u00ad]/g, ''),
  )
  for (let line of raw) {
    line = line
      .replace(/\s+/g, ' ')
      .replace(bullet, '• ')
      .replace(/[\ue000-\uf8ff]/g, '')
      .trim()
    if (/^(?:(?:my )?resum[eé]|curriculum vitae|cv|page \d+(?: of \d+)?)$/i.test(line)) continue
    const h = heading(line)
    if (h) {
      key = h.key
      if (!h.value) continue
      line = h.value
    }
    if (!d.email && mail.test(line) && (key === 'contact' || line.length < 150)) {
      d.email = line.match(mail)[0]
      line = line.replace(mail, '').replace(/\b(?:e-?mail(?: id)?)\b\s*[:\-]*/i, '')
    }
    if (!d.phone && (key === 'contact' || /^(?:mobile|phone|tel|contact|cell)\b/i.test(line))) {
      const num = line.match(phone)?.[0],
        digits = num?.replace(/\D/g, '').length
      if (digits >= 9 && digits <= 15 && !/^(?:19|20)\d\d[- ](?:19|20)\d\d/.test(num)) {
        d.phone = num.trim()
        line = line
          .replace(num, '')
          .replace(/\b(?:tel|phone|cell|contact|mob(?:ile)?)(?: no\.?| number)?\b\s*[:\-]*/i, '')
      }
    }
    if (key === 'contact') {
      line = line
        .replace(link, (url) => {
          links.push(url)
          return ''
        })
        .replace(/\b(?:linkedin|website|portfolio|github|links)\s*:\s*(?=[|•]|$)/gi, '')
      for (const part of line.split(/\s*[|•·]\s*/)) {
        const token = trimLine(part).replace(/^(?:full name|name|job title|role|title)\s*:\s*/i, '')
        if (!token || (/^(?:github|linkedin|portfolio|website)$/i.test(token) && links.length)) continue
        if (
          !d.location &&
          (/^(?:address|based in|location|city)\s*:/i.test(token) ||
            (/^[\p{L} .'-]+,\s*[\p{L} .'-]+$/u.test(token) && d.name))
        ) {
          d.location = token.replace(/^[^:]+:\s*/, '')
          continue
        }
        if (
          !d.name &&
          token.length < 70 &&
          /^[\p{L}\p{M} .'’,-]+$/u.test(token) &&
          token.split(' ').length <= 7
        ) {
          d.name = token
          continue
        }
        if (
          !d.role &&
          token.length < 72 &&
          !/[.!?]$/.test(token) &&
          token.split(' ').length < 10 &&
          !token.includes('@')
        ) {
          d.role = token
          continue
        }
        put(key, token)
      }
    } else if (line.replace(/[|•·:\s-]/g, '')) put(key, line)
  }
  d.links = [...new Set(links)].join(' | ')
  d.summary = [...pre, ...(groups.get('summary') || [])].join('\n')
  d.skills = (groups.get('skills') || []).map((s) => s.replace(bullet, '')).join('\n')
  for (const [k, values] of groups) {
    if (k === 'summary' || k === 'skills') continue
    if (Object.hasOwn(sections, k)) d.imported[k] = values.join('\n')
    else d.extra.push({ title: k, details: values.join('\n') })
  }
  return d
}
export function rows(d) {
  const result = []
  const add = (type, s) => {
    if (s?.trim()) result.push({ type, text: s.trim() })
  }
  const join = (parts) =>
    parts
      .map((s) => s?.trim())
      .filter(Boolean)
      .join('  |  ')
  function body(text, bullets = false, emphasis = false) {
    let first = emphasis
    for (const s of lines(text)) {
      const content = s.replace(bullet, '')
      if (!content) continue
      if (bullets || bullet.test(s)) add('bullet', '• ' + content)
      else add(first ? 'entry' : 'body', content)
      first = false
    }
  }
  add('name', d.name)
  add('role', d.role)
  add('contact', join([d.email, d.phone, d.location]))
  add('contact', d.links)
  for (const [key, title] of Object.entries(sections)) {
    if (['skills', 'summary'].includes(key)) {
      if (d[key].trim()) {
        add('heading', title)
        body(d[key])
      }
      continue
    }
    const list = d[key].filter((item) => Object.values(item).some((x) => x.trim()))
    if (list.length || d.imported[key]?.trim()) add('heading', title)
    body(d.imported[key], false, true)
    for (const item of list) {
      add('entry', item.title)
      add('body', join([item.place, item.date]))
      body(item.details, key !== 'education')
    }
  }
  for (const item of d.extra)
    if (item.details.trim()) {
      add('heading', item.title.trim() || 'Additional Information')
      body(item.details)
    }
  return result
}
export function plain(d) {
  return rows(d)
    .map((row) => (row.type === 'heading' ? '\n' + row.text.toUpperCase() : row.text))
    .join('\n')
    .trim()
}
export const hasContent = (d, k) =>
  !!(d.imported[k]?.trim() || d[k].some((i) => Object.values(i).some((v) => v.trim())))
export function gaps(d) {
  const missing = ['name', 'email', 'role', 'phone', 'location', 'skills', 'links', 'summary'].filter(
    (k) => !d[k].trim(),
  )
  if (!hasContent(d, 'education')) missing.push('imported.education')
  if (!hasContent(d, 'experience') && !hasContent(d, 'projects')) missing.push('imported.projects')
  return missing
}
export function checks(d) {
  const advice = []
  if (!d.name.trim()) advice.push(['Basics', 'Add your name so a recruiter can identify you.'])
  if (!/^\S+@\S+\.\S+$/.test(d.email.trim())) advice.push(['Basics', 'Include a valid contact email.'])
  if (!d.role.trim()) advice.push(['Basics', 'Include your target role near your name.'])
  if (!d.skills.trim()) advice.push(['Profile', 'List relevant tools and skills.'])
  if (!hasContent(d, 'experience') && !hasContent(d, 'projects'))
    advice.push(['Projects', 'Show your work with a job, internship or project.'])
  if (!hasContent(d, 'education'))
    advice.push(['Education', 'Include a degree, course or training program.'])
  const work = rows(d).filter((x) => x.type === 'bullet')
  if (work.length && !work.some((r) => /\d/.test(r.text)))
    advice.push([
      hasContent(d, 'experience') ? 'Experience' : 'Projects',
      'Where accurate, add a measurable result to a bullet.',
    ])
  return advice
}
const ignore = new Set(
  'the this that these those from with into for are was has have will can our your you their but all there its about that who and experience required preferred skills skill including years year work working knowledge understanding using strong good must able ability team role looking candidate job position company successful plus related such also within join need help responsibilities qualifications other designations new requirements include develop building people business would should more minimum day level have hands technical collaborate excellent seeking learn well based support any least like ideal apply opportunity proven passionate seeking hiring end what where they how comes across both consider familiarity'.split(
    ' ',
  ),
)
function tokens(text) {
  return text.toLowerCase().match(/(?:\.net|[\p{L}\d][\p{L}\d+#]*(?:[.-][\p{L}\d]+)*)/gu) || []
}
export function keywords(job, d) {
  const counts = new Map(),
    existing = new Set(tokens(plain(d)))
  for (const term of tokens(job)) {
    if (
      ignore.has(term) ||
      /^\d+[+]*$/.test(term) ||
      (term.length < 3 &&
        ![
          'go',
          'ui',
          'ux',
          'ai',
          'ml',
          'hr',
          'qa',
          'c',
          'r',
          'bi',
          'js',
          'ts',
          'ad',
          'db',
          'it',
          'pr',
          'c#',
        ].includes(term))
    )
      continue
    counts.set(term, (counts.get(term) || 0) + 1)
  }
  const terms = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 26)
    .map((x) => x[0])
  return { found: terms.filter((k) => existing.has(k)), missing: terms.filter((k) => !existing.has(k)) }
}
