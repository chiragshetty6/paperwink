import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, example, plain, rows, checks, parse, gaps, keywords } from '../dist/resume.js'
import { layout, pdfLines, pageSize } from '../dist/files.js'

test('personal details, section aliases and list symbols are normalized', () => {
  const d = parse(
    'Dev Rao\nSoftware Engineer\ndev@example.org | +91 98765 43210 | Kochi, India\ngithub.com/example\nTechnical Skills: C++, Python, SQL\nEmployment History\nEngineer at Example\n- Built 3 APIs.\nEducation\nB.Tech.\nCertifications\nCloud essentials',
  )
  assert.equal(d.name, 'Dev Rao')
  assert.equal(d.phone, '+91 98765 43210')
  assert.equal(d.email, 'dev@example.org')
  assert.equal(d.location, 'Kochi, India')
  assert.equal(d.links, 'github.com/example')
  assert.equal(d.skills, 'C++, Python, SQL')
  assert.match(plain(d), /WORK EXPERIENCE\nEngineer at Example\n• Built 3 APIs\./)
  assert.match(plain(d), /CERTIFICATIONS\nCloud essentials/)
  assert.deepEqual(gaps(d), ['summary'])
})
test('skipping follow-ups does not add invented values', () => {
  const d = parse('Sam Lee\nSkills\nPython')
  assert.deepEqual(gaps(d), [
    'email',
    'role',
    'phone',
    'location',
    'links',
    'summary',
    'imported.education',
    'imported.projects',
  ])
  assert.equal(plain(d), 'Sam Lee\n\nSKILLS\nPython')
})
test('no work section or employment requirement for first-time applicants', () => {
  const d = { ...example(), experience: [] }
  assert.doesNotMatch(plain(d), /WORK EXPERIENCE/)
  assert.equal(checks(d).length, 0)
  assert.equal(plain(blank()), '')
})
test('the sample survives a plain-text round trip', () => {
  const original = plain(example())
  const d = parse(original)
  assert.equal(plain(d).replace(/ +/g, ' '), original.replace(/ +/g, ' '))
  assert.deepEqual(gaps(d), [])
})
test('a list has exactly one bullet per achievement', () => {
  const d = blank()
  d.projects.push({
    title: 'Catalog',
    place: 'SQL',
    date: '2026',
    details: '- Wrote queries\n• Indexed rows\nAdded filters',
  })
  assert.deepEqual(
    rows(d)
      .filter((x) => x.type === 'bullet')
      .map((x) => x.text),
    ['• Wrote queries', '• Indexed rows', '• Added filters'],
  )
})
test('job comparison keeps technical terms distinct', () => {
  const d = { ...blank(), skills: 'C++, .NET, JavaScript, Git, SQL' }
  assert.deepEqual(keywords('C++ Java SQL .NET Docker', d), {
    found: ['c++', 'sql', '.net'],
    missing: ['java', 'docker'],
  })
})
test('long resumes paginate without losing first or last lines', () => {
  const d = example()
  d.summary = Array.from({ length: 250 }, (_, i) => 'Sentence ' + i).join('\n')
  const pages = layout(d, (s, row) => s.length * row.size * 0.5)
  assert.ok(pages.length > 3)
  const all = pages.flat()
  assert.equal(all[0].text, d.name)
  assert.ok(all.some((l) => l.text === 'Sentence 249'))
  assert.equal(all.at(-1).text, d.extra.at(-1).details)
  assert.ok(all.every((l) => l.y > 0 && l.y < pageSize[1] - 32))
})
test('common PDF fragments are joined in reading order', () => {
  const word = (str, x, y, width) => ({ str, transform: [1, 0, 0, 1, x, y], height: 10, width })
  assert.deepEqual(
    pdfLines(
      [
        word('SQL', 21, 30, 20),
        word('Skills', 20, 60, 35),
        word('Python', 20, 45, 37),
        word('Git', 60, 45, 12),
      ],
      600,
    ),
    ['Skills', 'Python Git', 'SQL'],
  )
})
