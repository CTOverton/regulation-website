// npm run check: TypeScript, the migration rules in CLAUDE.md, and saturday.json (description,
// accent, actions and who may do them).
// Saturday keeps this file up to date; don't edit it.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { accessProblems, describeRules } from './access.mjs'

let ok = true
// The browser's components (src/client) are checked on their own: they have a page, the Worker doesn't.
const projects = ['tsconfig.json']
if (existsSync('src/client/index.tsx')) projects.push('tsconfig.client.json')
for (const project of projects)
  try {
    execFileSync('tsc', ['-p', project], { stdio: 'inherit' })
  } catch {
    ok = false
  }

const files = readdirSync('migrations')
  .filter((f) => f.endsWith('.sql'))
  .sort()
files.forEach((f, i) => {
  const want = String(i + 1).padStart(4, '0')
  if (!/^\d{4}_[a-z0-9_]+\.sql$/.test(f) || !f.startsWith(want)) {
    console.error(
      `migrations/${f}: expected ${want}_<name>.sql (numbered, no gaps)`
    )
    ok = false
  }
  const sql = readFileSync(`migrations/${f}`, 'utf8').replace(/--.*$/gm, '')
  if (
    /\bDROP\s+(TABLE|COLUMN|INDEX|VIEW|TRIGGER)\b/i.test(sql) ||
    /\bRENAME\b/i.test(sql)
  ) {
    console.error(
      `migrations/${f}: no DROP or RENAME (migrations are additive only)`
    )
    ok = false
  }
  for (const m of sql.matchAll(/ADD\s+COLUMN\s+([^,;]+)/gi)) {
    const col = m[1]
    if (
      /\b(PRIMARY\s+KEY|UNIQUE)\b/i.test(col) ||
      (/\bNOT\s+NULL\b/i.test(col) && !/\bDEFAULT\b/i.test(col))
    ) {
      console.error(
        `migrations/${f}: ADD COLUMN must be nullable or have a DEFAULT, no PRIMARY KEY/UNIQUE: ${col.trim()}`
      )
      ok = false
    }
  }
})
// Existing migrations are frozen: nothing committed may change.
try {
  const changed = execFileSync(
    'git',
    ['diff', '--name-only', '--diff-filter=MDR', 'HEAD', '--', 'migrations'],
    { encoding: 'utf8' }
  ).trim()
  if (changed) {
    console.error(`committed migrations changed:\n${changed}`)
    ok = false
  }
} catch {}
// Every app offers its routes as saturday.json `actions` (agent native), so people can
// use it from Claude, ChatGPT and the Saturday CLI (see CLAUDE.md, Actions).
let manifest = {}
try {
  manifest = JSON.parse(readFileSync('saturday.json', 'utf8'))
} catch (e) {
  console.error(`saturday.json: not valid JSON (${e.message})`)
  ok = false
}
if (
  typeof manifest.description !== 'string' ||
  !manifest.description.trim() ||
  manifest.description.length > 300
) {
  console.error(
    'saturday.json: add a `description`, one sentence (up to 300 characters) on what the app is for, so assistants pick the right app. See Agent native: actions in CLAUDE.md.'
  )
  ok = false
}
// Saturday makes every app installable from saturday.json (see CLAUDE.md,
// Instant and in touch): the accent colors the Home Screen icon, and the
// front door adds the manifest and icon tags, so pages mustn't add their own.
if (
  typeof manifest.accent !== 'string' ||
  !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(manifest.accent.trim())
) {
  console.error(
    'saturday.json: add an `accent`, the app\'s accent color as hex (like "#e8590c"), used for its Home Screen icon.'
  )
  ok = false
}
function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? sources(`${dir}/${d.name}`)
      : /\.(ts|tsx|js|mjs|html)$/.test(d.name)
        ? [`${dir}/${d.name}`]
        : []
  )
}
for (const f of sources('src')) {
  const text = readFileSync(f, 'utf8')
  if (/rel=["']?(manifest|apple-touch-icon)\b/i.test(text)) {
    console.error(
      `${f}: remove the app's own <link rel="manifest"> and apple-touch-icon. Saturday adds them to every page from saturday.json (name, icon, accent), with a PNG icon iPhone accepts.`
    )
    ok = false
  }
}
const actions = manifest.actions
if (
  !actions ||
  typeof actions !== 'object' ||
  Array.isArray(actions) ||
  !Object.keys(actions).length
) {
  console.error(
    "saturday.json: add `actions` for the app's /api routes (everything a person can read or change in the app), so their agents can use it from Claude, ChatGPT and the Saturday CLI. See Agent native: actions in CLAUDE.md."
  )
  ok = false
} else {
  for (const [name, a] of Object.entries(actions)) {
    const bad = (why) => {
      console.error(`saturday.json actions.${name}: ${why}`)
      ok = false
    }
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(name))
      bad('name must be letters, digits, _ or -, like add_item')
    if (!a || typeof a !== 'object') {
      bad('must be an object with description, method, path and input')
      continue
    }
    if (typeof a.description !== 'string' || !a.description.trim())
      bad('say what it does in `description`')
    const method = String(a.method ?? 'GET').toUpperCase()
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method))
      bad('`method` must be GET, POST, PUT, PATCH or DELETE')
    if (
      typeof a.path !== 'string' ||
      !a.path.startsWith('/') ||
      a.path.startsWith('//') ||
      a.path.toLowerCase().startsWith('/_saturday')
    ) {
      bad(
        "`path` must be one of the app's own routes, like /api/items/{itemId}"
      )
      continue
    }
    const input = a.input ?? { type: 'object', properties: {} }
    if (!input || input.type !== 'object') {
      bad('`input` must be a JSON Schema with "type": "object"')
      continue
    }
    for (const m of a.path.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g))
      if (!input.properties || !Object.hasOwn(input.properties, m[1]))
        bad(`add ${m[1]} to input.properties (it's used in the path)`)
  }
  // Who may do each one: Saturday checks it before the app's code runs.
  const problems = accessProblems(manifest)
  for (const p of problems) console.error(`saturday.json ${p}`)
  if (problems.length) ok = false
  else console.log(`who may do what:\n${describeRules(manifest).join('\n')}`)
}

console.log(ok ? 'check passed' : 'check failed')
process.exit(ok ? 0 : 1)
