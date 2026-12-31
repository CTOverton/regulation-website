// npm run dev: a scratch local database (migrations + seed.sql), wrangler dev, and two front doors that
// set the identity headers Saturday sets in production: one as the owner, one as a public visitor.
// It also runs a stand-in for Saturday's hub, so later(), live() and push() work locally:
// timers really fire, live updates reach open pages, and pushes are printed to the log.
// people(env) gets a few sample Saturday people; the owner (owner-1, @sam) is the visitor.
// files(env) stores files in .dev/files (kept between runs); public ones load from /_saturday/files/.
// `access` in saturday.json is checked before the app runs, as Saturday does (scripts/access.mjs).
// Saturday keeps this file up to date; don't edit it.
import { spawn, execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import http from 'node:http'
import { createRequire } from 'node:module'
import { checkRules, rulesFrom } from './access.mjs'

// The app's components, when it has them: built again on every load, so a reload shows the last save.
const CLIENT = 'src/client/index.tsx'
const CLIENT_URL = '/_app/dev.js'
async function clientScript() {
  const near = createRequire(import.meta.url)
  // esbuild comes with wrangler.
  const { build } = createRequire(near.resolve('wrangler/package.json'))(
    'esbuild'
  )
  const { clientBuild } = await import('enjoysaturday/build')
  try {
    return (await build(clientBuild(CLIENT, true))).outputFiles[0].text
  } catch (e) {
    console.error(`[client] ${e.message}`)
    return `console.error(${JSON.stringify(`The app's components didn't build. ${e.message}`)})`
  }
}

const WORKER = 8787
const OWNER = Number(process.env.OWNER_PORT ?? 8788)
const PUBLIC = Number(process.env.PUBLIC_PORT ?? 8789)
const HUB = Number(process.env.HUB_PORT ?? 8790)
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }
const wrangler = (args) =>
  execFileSync('wrangler', args, { stdio: 'inherit', env })

rmSync('.wrangler/state', { recursive: true, force: true })
wrangler(['d1', 'migrations', 'apply', 'DB', '--local'])
if (existsSync('seed.sql'))
  wrangler(['d1', 'execute', 'DB', '--local', '--file', 'seed.sql'])

const dev = spawn(
  'wrangler',
  [
    'dev',
    '--port',
    String(WORKER),
    '--ip',
    '127.0.0.1',
    '--show-interactive-dev-session=false',
    '--var',
    `SATURDAY_HUB_URL:http://127.0.0.1:${HUB}`,
    '--var',
    `SATURDAY_PEOPLE_URL:http://127.0.0.1:${HUB}/people`,
    '--var',
    `SATURDAY_FILES_URL:http://127.0.0.1:${HUB}/files`,
    ...(existsSync(CLIENT)
      ? ['--define', `SATURDAY_CLIENT:"${CLIENT_URL}"`]
      : []),
  ],
  { stdio: 'inherit', env }
)
dev.on('exit', (code) => process.exit(code ?? 1))

// ---- sample Saturday people ------------------------------------------------------------------
const PEOPLE = [
  { uid: 'owner-1', username: 'sam', name: 'Sam Owner', photo: null },
  { uid: 'person-2', username: 'alex', name: 'Alex Rivera', photo: null },
  { uid: 'person-3', username: 'jordan', name: 'Jordan Lee', photo: null },
  { uid: 'person-4', username: 'taylor_k', name: 'Taylor Kim', photo: null },
]
const friendState = new Map([
  ['person-2', 'friends'],
  ['person-3', 'received'],
])
function peopleRoute(req, url, res) {
  const path = url.pathname.slice('/people'.length)
  const byUid = (uid) => PEOPLE.find((p) => p.uid === uid)
  if (req.method === 'GET' && path === '/me') return json(res, 200, PEOPLE[0])
  if (req.method === 'GET' && path === '/users') {
    const ids = (url.searchParams.get('ids') ?? '').split(',')
    return json(res, 200, { users: ids.map(byUid).filter(Boolean) })
  }
  if (req.method === 'GET' && path.startsWith('/users/by-username/')) {
    const name = decodeURIComponent(path.split('/').pop()).toLowerCase()
    const p = PEOPLE.find((x) => x.username === name)
    return p
      ? json(res, 200, p)
      : json(res, 404, { error: { code: 'not_found' } })
  }
  if (req.method === 'GET' && path === '/search') {
    const q = (url.searchParams.get('q') ?? '').toLowerCase().replace(/^@/, '')
    if (q.length < 2) return json(res, 200, { users: [] })
    const users = PEOPLE.filter(
      (p) => p.username.startsWith(q) || p.name.toLowerCase().startsWith(q)
    )
    return json(res, 200, { users })
  }
  if (req.method === 'GET' && path === '/friends') {
    const list = (state) =>
      [...friendState].filter(([, s]) => s === state).map(([uid]) => byUid(uid))
    return json(res, 200, {
      friends: list('friends'),
      incoming: list('received'),
      outgoing: list('sent'),
    })
  }
  const friend = /^\/friends\/([^/]+)$/.exec(path)
  if (friend && byUid(decodeURIComponent(friend[1]))) {
    const uid = decodeURIComponent(friend[1])
    if (req.method === 'DELETE') {
      friendState.delete(uid)
      return json(res, 200, { state: null })
    }
    if (req.method === 'POST') {
      const now =
        friendState.get(uid) === 'received' ||
        friendState.get(uid) === 'friends'
          ? 'friends'
          : 'sent'
      friendState.set(uid, now)
      return json(res, 200, { state: now })
    }
  }
  return json(res, 404, { error: { code: 'not_found' } })
}

// ---- file storage stand-in (files(env)) -------------------------------------------------------
const FILES_DIR = '.dev/files'
const FILES_META = '.dev/files.json'
const MAX_FILE = 25 * 1024 * 1024
const fileMeta = existsSync(FILES_META)
  ? JSON.parse(readFileSync(FILES_META, 'utf8'))
  : {}
const saveMeta = () =>
  writeFileSync(FILES_META, JSON.stringify(fileMeta, null, 2))
const badKey = (k) =>
  !k ||
  k.startsWith('/') ||
  /[\u0000-\u001f\\]/.test(k) ||
  k.split('/').some((p) => !p || p === '.' || p === '..')
const keyAfter = (pathname, base) => {
  try {
    const k = pathname
      .slice(base.length)
      .split('/')
      .map(decodeURIComponent)
      .join('/')
    return badKey(k) ? null : k
  } catch {
    return null
  }
}
const encodeKey = (k) => k.split('/').map(encodeURIComponent).join('/')
function fileInfo(key) {
  const m = fileMeta[key]
  if (!m || !existsSync(join(FILES_DIR, key))) return null
  return {
    key,
    size: statSync(join(FILES_DIR, key)).size,
    contentType: m.contentType,
    public: m.public,
    url: m.public ? `/_saturday/files/${encodeKey(key)}` : null,
    cacheControl: m.cacheControl ?? null,
    uploaded: m.uploaded,
    etag: `"${m.uploaded}"`,
  }
}
const FILE_SAFE = {
  'x-content-type-options': 'nosniff',
  'content-security-policy':
    "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox",
}
function sendFile(req, res, key, extra = {}) {
  const info = fileInfo(key)
  if (!info) return json(res, 404, { error: { code: 'not_found' } })
  res.writeHead(200, {
    'content-type': info.contentType,
    'content-length': info.size,
    etag: info.etag,
    'cache-control': info.cacheControl ?? 'no-cache',
    'x-file-public': info.public ? '1' : '0',
    ...FILE_SAFE,
    ...extra,
  })
  res.end(
    req.method === 'HEAD' ? undefined : readFileSync(join(FILES_DIR, key))
  )
}
async function filesRoute(req, url, res) {
  const path = url.pathname.slice('/files'.length)
  if (req.method === 'GET' && path === '/list') {
    const prefix = url.searchParams.get('prefix') ?? ''
    const files = Object.keys(fileMeta)
      .sort()
      .filter((k) => k.startsWith(prefix))
      .map(fileInfo)
      .filter(Boolean)
    return json(res, 200, { files, cursor: null })
  }
  if (req.method === 'GET' && path.startsWith('/meta/')) {
    const info = fileInfo(keyAfter(path, '/meta/') ?? '')
    return info
      ? json(res, 200, info)
      : json(res, 404, { error: { code: 'not_found' } })
  }
  const key = keyAfter(path, '/o/')
  if (!key) return json(res, 400, { error: { code: 'bad_key' } })
  if (req.method === 'GET' || req.method === 'HEAD')
    return sendFile(req, res, key)
  if (req.method === 'PUT') {
    const chunks = []
    for await (const c of req) chunks.push(c)
    const body = Buffer.concat(chunks)
    if (body.length > MAX_FILE)
      return json(res, 413, { error: { code: 'too_large' } })
    mkdirSync(dirname(join(FILES_DIR, key)), { recursive: true })
    writeFileSync(join(FILES_DIR, key), body)
    fileMeta[key] = {
      contentType: req.headers['content-type'] || 'application/octet-stream',
      public: req.headers['x-file-public'] === '1',
      cacheControl: req.headers['x-file-cache-control'] || null,
      uploaded: new Date().toISOString(),
    }
    saveMeta()
    console.log(
      `[files] stored ${key} (${body.length} bytes${fileMeta[key].public ? ', public' : ''})`
    )
    return json(res, 200, fileInfo(key))
  }
  if (req.method === 'DELETE') {
    const had = Boolean(fileInfo(key))
    if (had) rmSync(join(FILES_DIR, key), { force: true })
    delete fileMeta[key]
    saveMeta()
    return json(res, 200, { deleted: had })
  }
  return json(res, 405, { error: { code: 'method' } })
}

// ---- the hub stand-in -------------------------------------------------------------------------
const listeners = new Set() // { res, topics }
const timers = new Map() // id -> timeout
const json = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}
const readBody = (req) =>
  new Promise((resolve) => {
    let b = ''
    req.on('data', (c) => (b += c))
    req.on('end', () => {
      try {
        resolve(b ? JSON.parse(b) : {})
      } catch {
        resolve(null)
      }
    })
  })

function runTimer(id, path, body, attempt = 0) {
  timers.delete(id)
  const req = http.request(
    {
      host: '127.0.0.1',
      port: WORKER,
      path,
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-saturday-role': 'owner',
        'x-saturday-uid': 'owner-1',
        'x-saturday-timer': id,
      },
    },
    (r) => {
      r.resume()
      console.log(`[hub] timer ${id} -> POST ${path}: ${r.statusCode}`)
      if (r.statusCode >= 300 && attempt < 2)
        setTimeout(() => runTimer(id, path, body, attempt + 1), 5000)
    }
  )
  req.on('error', (e) => console.log(`[hub] timer ${id} failed: ${e.message}`))
  req.end(JSON.stringify(body ?? {}))
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://hub')
    if (url.pathname.startsWith('/people/')) return peopleRoute(req, url, res)
    if (url.pathname.startsWith('/files/')) return filesRoute(req, url, res)
    const body = req.method === 'GET' ? {} : await readBody(req)
    if (body === null) return json(res, 400, { error: { code: 'bad_json' } })
    if (req.method === 'POST' && url.pathname === '/later') {
      if (typeof body.path !== 'string' || !body.path.startsWith('/'))
        return json(res, 400, { error: { code: 'invalid_path' } })
      const at =
        body.delay !== undefined
          ? Date.now() + Number(body.delay) * 1000
          : new Date(body.at ?? NaN).getTime()
      if (!Number.isFinite(at))
        return json(res, 400, { error: { code: 'invalid_time' } })
      const id = body.id ?? crypto.randomUUID()
      clearTimeout(timers.get(id))
      timers.set(
        id,
        setTimeout(
          () => runTimer(id, body.path, body.body),
          Math.max(0, at - Date.now())
        )
      )
      console.log(
        `[hub] timer ${id} set for ${new Date(at).toISOString()} -> ${body.path}`
      )
      return json(res, 200, { id, at: new Date(at).toISOString() })
    }
    if (req.method === 'DELETE' && url.pathname.startsWith('/later/')) {
      const id = decodeURIComponent(url.pathname.slice(7))
      const had = timers.has(id)
      clearTimeout(timers.get(id))
      timers.delete(id)
      return json(res, 200, { deleted: had })
    }
    if (req.method === 'POST' && url.pathname === '/live/changed') {
      for (const l of listeners)
        if (l.topics.includes(body.topic))
          l.res.write(`data: ${body.topic}\n\n`)
      console.log(`[hub] live changed: ${body.topic}`)
      return json(res, 200, { ok: true })
    }
    if (req.method === 'POST' && url.pathname === '/push/send') {
      console.log(
        `[hub] push to ${body.to ?? 'everyone'}: ${body.title} ${body.body ?? ''}`
      )
      return json(res, 200, { sent: 0, failed: 0, removed: 0 })
    }
    json(res, 404, { error: { code: 'not_found' } })
  })
  .listen(HUB, '127.0.0.1')

// What /_saturday/client.js gives pages, with live updates over server-sent events.
const CLIENT_JS = `(() => {
  if (window.saturday && window.saturday.live) return;
  const listeners = new Map(); let source = null;
  function connect() {
    if (source) source.close();
    const topics = [...listeners.keys()];
    if (!topics.length) return;
    source = new EventSource('/_saturday/live?topics=' + encodeURIComponent(topics.join(',')));
    source.onmessage = (e) => { for (const cb of listeners.get(e.data) || []) { try { cb(e.data) } catch (err) { console.error(err) } } };
  }
  let push = 'off';
  window.saturday = {
    live: { on(topic, cb) {
      if (!listeners.has(topic)) listeners.set(topic, new Set());
      listeners.get(topic).add(cb); queueMicrotask(connect);
      return () => { listeners.get(topic)?.delete(cb); queueMicrotask(connect); };
    } },
    push: {
      supported: () => true,
      async state() { return push },
      async enable() { push = 'on'; console.log('[saturday] notifications on (local dev)') },
      async disable() { push = 'off' },
    },
  };
})();`

// Saturday UI (DESIGN.md): the same /_saturday/ui.css and ui.js the app gets when deployed, fetched from
// Saturday once per run.
const UI_ORIGIN = process.env.SATURDAY_UI_ORIGIN ?? 'https://enjoysaturday.com'
const UI_FILES = {
  '/_saturday/ui.css': 'text/css; charset=utf-8',
  '/_saturday/ui.js': 'text/javascript; charset=utf-8',
  // The logos askAi() buttons use: the owner's AI (Claude here) and nobody's.
  '/_saturday/ai/claude.svg': 'image/svg+xml',
  '/_saturday/ai/any.svg': 'image/svg+xml',
}
const uiCache = new Map()
const lastChange = new Map() // a device's queue -> when its last change was made
function uiFile(path) {
  if (!uiCache.has(path))
    uiCache.set(
      path,
      fetch(UI_ORIGIN + path)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          return r.text()
        })
        .catch((e) => {
          uiCache.delete(path)
          throw e
        })
    )
  return uiCache.get(path)
}

// ---- who may do what: `access` in saturday.json, read again on every request ------------------
function refusal(method, pathname, role) {
  let manifest
  try {
    manifest = JSON.parse(readFileSync('saturday.json', 'utf8'))
  } catch {
    return null
  }
  const rules = rulesFrom(manifest)
  if (!rules) return null
  const owner = role === 'owner'
  const result = checkRules(rules, method, pathname, {
    uid: owner ? 'owner-1' : null,
    role,
    levels: owner ? Object.keys(manifest.levels ?? { member: '' }) : [],
  })
  if (result === 'ok') return null
  const [status, code, message] =
    result === 'undeclared'
      ? [
          403,
          'undeclared_action',
          `No action in saturday.json covers ${method} ${pathname}, so Saturday refused it. Add one with its \`access\`.`,
        ]
      : [401, 'sign_in_required', 'Sign in to do this.']
  console.log(`[access] refused ${method} ${pathname} (${role}): ${message}`)
  return [status, { error: { code, message } }]
}

// ---- the two front doors ----------------------------------------------------------------------
function door(port, role) {
  http
    .createServer((req, res) => {
      const url = new URL(req.url, 'http://x')
      if (url.pathname === '/_saturday/login') {
        const ret = url.searchParams.get('return') ?? '/'
        res.writeHead(200, { 'content-type': 'text/html' })
        return res.end(
          `<p>Saturday sign-in. Open <a href="http://127.0.0.1:${OWNER}${ret}">${ret} as the owner</a>.</p>`
        )
      }
      if (url.pathname === CLIENT_URL && existsSync(CLIENT)) {
        clientScript().then((code) => {
          res.writeHead(200, {
            'content-type': 'text/javascript; charset=utf-8',
            'cache-control': 'no-store',
          })
          res.end(code)
        })
        return
      }
      if (url.pathname === '/_saturday/client.js') {
        res.writeHead(200, { 'content-type': 'text/javascript' })
        return res.end(CLIENT_JS)
      }
      if (url.pathname === '/_saturday/live') {
        res.writeHead(200, {
          'content-type': 'text/event-stream',
          'cache-control': 'no-store',
        })
        res.write(': connected\n\n')
        const l = {
          res,
          topics: (url.searchParams.get('topics') ?? '').split(','),
        }
        listeners.add(l)
        req.on('close', () => listeners.delete(l))
        return
      }
      if (UI_FILES[url.pathname]) {
        uiFile(url.pathname).then(
          (body) => {
            res.writeHead(200, { 'content-type': UI_FILES[url.pathname] })
            res.end(body)
          },
          (e) => {
            console.log(
              `[saturday] couldn't load ${url.pathname}: ${e.message}`
            )
            res.writeHead(502)
            res.end('')
          }
        )
        return
      }
      if (url.pathname.startsWith('/_saturday/files/')) {
        const key = keyAfter(url.pathname, '/_saturday/files/')
        if (key && fileInfo(key)?.public) return sendFile(req, res, key)
        res.writeHead(404)
        return res.end('not found')
      }
      if (url.pathname.startsWith('/_saturday/')) {
        res.writeHead(404)
        return res.end('not found')
      }
      const refused = refusal(req.method, url.pathname, role)
      if (refused) return json(res, ...refused)
      const headers = { ...req.headers, host: `127.0.0.1:${WORKER}` }
      for (const h of Object.keys(headers))
        if (h.startsWith('x-saturday-')) delete headers[h]
      headers['x-saturday-role'] = role
      // When the change was made: earlier than now if it waited on the device (mergeEdit reads it).
      const age = Number(req.headers['x-saturday-change-age'] ?? 0) || 0
      const from = req.headers['x-saturday-change-from']
      let madeAt = Date.now() - Math.max(0, age)
      if (from) {
        madeAt = Math.max(madeAt, (lastChange.get(from) ?? 0) + 1)
        lastChange.set(from, madeAt)
      }
      headers['x-saturday-edited-at'] = new Date(madeAt).toISOString()
      if (role === 'owner') {
        headers['x-saturday-uid'] = 'owner-1'
        headers['x-saturday-username'] = PEOPLE[0].username
        headers['x-saturday-name'] = encodeURIComponent(PEOPLE[0].name)
        headers['x-saturday-ai'] = 'claude'
        headers['x-saturday-ai-name'] = 'Claude'
        headers['x-saturday-ai-url'] = 'https://claude.ai/new'
        headers['x-saturday-ai-link'] = 'https://claude.ai/new?q='
      }
      const up = http.request(
        {
          host: '127.0.0.1',
          port: WORKER,
          path: req.url,
          method: req.method,
          headers,
        },
        (r) => {
          res.writeHead(r.statusCode ?? 502, r.headers)
          r.pipe(res)
        }
      )
      up.on('error', (e) => {
        res.writeHead(502)
        res.end(`worker not ready: ${e.message}`)
      })
      req.pipe(up)
    })
    .listen(port, '127.0.0.1')
}
door(OWNER, 'owner')
door(PUBLIC, 'public')
console.log(
  `\nOwner:  http://127.0.0.1:${OWNER}/\nPublic: http://127.0.0.1:${PUBLIC}/\n`
)
