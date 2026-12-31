// Saturday platform helpers. Saturday keeps this file up to date; don't edit it.
//
//   identity(request)          who is asking: { role: 'owner' | 'member' | 'public', uid, isOwner, isMember, levels }
//   loginPath('/admin')        where to send someone to sign in
//   askAi(request, prompt)     a button that takes a prompt to the visitor's preferred AI: { label, attrs, href, copy }
//   later(env).set({ delay, path, body, id })   POST to your own route later, as the owner
//   later(env).cancel(id)
//   live(env).changed('topic') open pages listening to 'topic' reload it
//   push(env).send({ title, body, url, to, uid })    web push to people who turned it on
//   people(env)                Saturday-wide profiles: me(), getMany(uids), byUsername(name),
//                              search(q), friends(), addFriend(uid), removeFriend(uid)
//   files(env)                 photos, uploads, site images: put(key, body, { public }), serve(key, request),
//                              get(key), info(key), list({ prefix }), delete(key), url(key)
//   mergeEdit(env.DB, request, { table, id, fields, body })   save an edit field by field, so two
//                              people's edits both survive, even one made offline an hour ago

export interface SaturdayEnv {
  /** Set only in local dev (npm run dev). On Saturday the hub is at HUB_URL. */
  SATURDAY_HUB_URL?: string
  /** Tools (Google Calendar, email) go through here. Unset in local dev. */
  SATURDAY_GATEWAY_URL?: string
  /** Set only in local dev. On Saturday, people are at PEOPLE_URL. */
  SATURDAY_PEOPLE_URL?: string
  /** Set only in local dev. On Saturday, files are at FILES_URL. */
  SATURDAY_FILES_URL?: string
}

/** Someone's Saturday profile. Every Saturday app sees the same one. */
export interface Person {
  uid: string
  /** Unique, lowercase, no @. People can change it, so store uids, not usernames. */
  username: string
  name: string
  /** https URL, or null when they have no photo. */
  photo: string | null
}

export const HUB_URL = 'https://hub.saturday.internal'

export function identity(request: Request) {
  const sent = request.headers.get('x-saturday-role')
  const role: 'owner' | 'member' | 'public' =
    sent === 'owner' || sent === 'member' ? sent : 'public'
  const levels =
    role === 'public'
      ? []
      : (request.headers.get('x-saturday-levels') ?? '')
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean)
  const uid = request.headers.get('x-saturday-uid') || null
  const username = request.headers.get('x-saturday-username')
  let name = username ?? ''
  try {
    name = decodeURIComponent(request.headers.get('x-saturday-name') ?? name)
  } catch {}
  const ai = request.headers.get('x-saturday-ai')
  const person: Person | null =
    uid && username
      ? {
          uid,
          username,
          name,
          photo: request.headers.get('x-saturday-photo') || null,
        }
      : null
  return {
    role,
    uid,
    isOwner: role === 'owner',
    isMember: role !== 'public',
    /** Levels from saturday.json this person holds; the owner holds all. */
    levels,
    /** The signed-in person's Saturday profile (username, name, photo); null when signed out. */
    person,
    /** The AI they prefer, like { id: 'claude', name: 'Claude' }; null when they haven't said. */
    ai: ai
      ? { id: ai, name: request.headers.get('x-saturday-ai-name') || ai }
      : null,
  }
}

export function loginPath(returnTo = '/'): string {
  return `/_saturday/login?return=${encodeURIComponent(returnTo)}`
}

/** Longer encoded prompts than this may be cut off in a link, so they're copied instead. */
const PROMPT_LINK_MAX = 6000

export interface AskAi {
  /** "Ask Claude", "Copy prompt for Gemini", or "Ask AI" when they haven't picked one. */
  label: string
  /** That AI's logo as HTML, in the button's text color (needs Saturday UI's stylesheet). */
  icon: string
  /** Opens their AI, with the prompt filled in unless `copy` is set. */
  href: string
  /** The prompt to copy, for an AI that links can't fill in; else null. */
  copy: string | null
  /** All of it as escaped HTML attributes: `<a class="sat-btn" ${ask.attrs}>`. */
  attrs: string
}

/**
 * A button that takes `prompt` to the visitor's preferred AI:
 *
 *   const ask = askAi(request, `Help me scale this recipe: ${url}`)
 *   `<a class="sat-btn sat-btn--secondary" ${ask.attrs}>${ask.icon}${ask.label}</a>`
 *
 * Keep the prompt to the ask, the page's link and maybe the action to use: their
 * AI looks up the rest with the app's actions. Someone who hasn't picked one, or
 * is signed out, chooses on a Saturday page.
 */
export function askAi(request: Request, prompt: string): AskAi {
  // Blank lines at the end, so people can add their own words before sending.
  prompt = prompt.trimEnd() + '\n\n'
  const text = encodeURIComponent(prompt)
  const name = request.headers.get('x-saturday-ai-name')
  const home = request.headers.get('x-saturday-ai-url')
  const link = request.headers.get('x-saturday-ai-link')
  const known = name !== null && home !== null
  const id = (known && request.headers.get('x-saturday-ai')) || 'any'
  const copy = known && (!link || text.length > PROMPT_LINK_MAX) ? prompt : null
  const href = !known
    ? `https://enjoysaturday.com/ask#${text}`
    : copy === null
      ? link + text
      : home
  const attr = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return {
    label: !known
      ? 'Ask AI'
      : copy === null
        ? `Ask ${name}`
        : `Copy prompt for ${name}`,
    icon: `<span class="sat-ai" style="--ai:url(/_saturday/ai/${id}.svg)" aria-hidden="true"></span>`,
    href,
    copy,
    attrs:
      `href="${attr(href)}" target="_blank" rel="noopener"` +
      (copy === null
        ? ''
        : ` role="button" data-copy="${attr(copy)}" data-copied="Prompt copied" data-copied-open="Open ${attr(name!)}"`),
  }
}

export class HubError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(`hub call failed: ${status} ${code}`)
  }
}

async function hub<T>(
  env: SaturdayEnv,
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`${env.SATURDAY_HUB_URL || HUB_URL}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as {
    error?: { code?: string }
  } & T
  if (!res.ok) throw new HubError(res.status, json.error?.code ?? 'http_error')
  return json
}

export interface LaterOptions {
  /** When: a Date, epoch ms or ISO string. Or use `delay`. */
  at?: Date | number | string
  /** Seconds from now. */
  delay?: number
  /** Your own route to POST to then, like '/api/turkey-done'. Runs as the owner. */
  path: string
  /** JSON body for that request (up to 16 KB). */
  body?: unknown
  /** Setting a timer with the same id again moves it. */
  id?: string
}

/** One-shot timers, exact to the second. Retried on failure, so the route must be safe to run twice. */
export function later(env: SaturdayEnv) {
  return {
    set(options: LaterOptions) {
      const at = options.at instanceof Date ? options.at.getTime() : options.at
      return hub<{ id: string; at: string }>(env, 'POST', '/later', {
        ...options,
        at,
      })
    },
    cancel(id: string) {
      return hub<{ deleted: boolean }>(
        env,
        'DELETE',
        `/later/${encodeURIComponent(id)}`
      )
    },
  }
}

/**
 * After a write, say what changed. Pages that called `saturday.live.on(topic, reload)` (from
 * `<script src="/_saturday/client.js"></script>`) reload it through your own routes. Never throws.
 */
export function live(env: SaturdayEnv) {
  return {
    async changed(topic: string): Promise<void> {
      try {
        await hub(env, 'POST', '/live/changed', { topic })
      } catch (e) {
        console.warn(`live.changed(${topic}) not sent: ${e}`)
      }
    },
  }
}

export interface PushMessage {
  title: string
  body?: string
  /** A path in this app to open on tap. Default '/'. */
  url?: string
  /** Notifications with the same tag replace each other. */
  tag?: string
  /** 'everyone' who turned notifications on (default), or just the 'owner'. */
  to?: 'everyone' | 'owner'
  /** Only this signed-in person's browsers (the owner or a member). Overrides `to`. */
  uid?: string
}

/** Web push to people who turned it on with `saturday.push.enable()` on a page. */
export function push(env: SaturdayEnv) {
  return {
    send(message: PushMessage) {
      return hub<{ sent: number; failed: number; removed: number }>(
        env,
        'POST',
        '/push/send',
        message
      )
    },
  }
}

export const PEOPLE_URL = 'https://people.saturday.internal'

/**
 * Saturday-wide people. Saturday owns profiles, so keep uids in your tables and
 * look names and photos up here instead of storing your own copy. Calls act as
 * the signed-in visitor.
 */
export function people(env: SaturdayEnv) {
  const base = env.SATURDAY_PEOPLE_URL || PEOPLE_URL
  async function call<T>(method: string, path: string): Promise<T> {
    const res = await fetch(`${base}${path}`, { method })
    const json = (await res.json().catch(() => ({}))) as {
      error?: { code?: string }
    } & T
    if (!res.ok)
      throw new HubError(res.status, json.error?.code ?? 'http_error')
    return json
  }
  const id = encodeURIComponent
  return {
    /** The signed-in visitor. Throws HubError 401 when nobody is signed in. */
    me: () => call<Person>('GET', '/me'),
    /** Up to 100 uids at once; unknown ones are left out. */
    async getMany(uids: string[]): Promise<Person[]> {
      if (!uids.length) return []
      return (
        await call<{ users: Person[] }>(
          'GET',
          `/users?ids=${uids.map(id).join(',')}`
        )
      ).users
    },
    async byUsername(username: string): Promise<Person | null> {
      try {
        return await call<Person>(
          'GET',
          `/users/by-username/${id(username.replace(/^@/, ''))}`
        )
      } catch (e) {
        if (e instanceof HubError && e.status === 404) return null
        throw e
      }
    },
    /** By the start of a username or name, or an exact email (never shown back). */
    async search(query: string, limit = 20): Promise<Person[]> {
      const q = new URLSearchParams({ q: query, limit: String(limit) })
      return (await call<{ users: Person[] }>('GET', `/search?${q}`)).users
    },
    /** The visitor's friends, requests to them (incoming) and from them (outgoing). */
    friends: () =>
      call<{ friends: Person[]; incoming: Person[]; outgoing: Person[] }>(
        'GET',
        '/friends'
      ),
    /** Sends a friend request, or accepts theirs. */
    async addFriend(uid: string): Promise<'sent' | 'friends'> {
      return (
        await call<{ state: 'sent' | 'friends' }>('POST', `/friends/${id(uid)}`)
      ).state
    },
    /** Unfriend, decline, or cancel a request. */
    async removeFriend(uid: string): Promise<void> {
      await call('DELETE', `/friends/${id(uid)}`)
    },
  }
}

export const FILES_URL = 'https://files.saturday.internal'

/** A file stored with files(env).put. */
export interface StoredFile {
  /** Its name, like 'photos/3f9c.jpg'. */
  key: string
  size: number
  contentType: string
  /** Anyone who can open the app can load it at `url`. */
  public: boolean
  /** '/_saturday/files/<key>' when public, else null. */
  url: string | null
  cacheControl: string | null
  /** ISO time. */
  uploaded: string
  etag: string
}

export interface PutFileOptions {
  /** Default: the Blob's own type, else application/octet-stream. */
  contentType?: string
  /** Serve it to anyone who can open the app at /_saturday/files/<key>. Default false. */
  public?: boolean
  /** For public files, e.g. 'public, max-age=31536000, immutable' when the key changes with the content. */
  cacheControl?: string
}

/**
 * The app's file storage: photos people upload, PDFs, site images. Up to 25 MB a file. Keys look
 * like paths ('recipes/42/cover.jpg'). Public files load straight from `/_saturday/files/<key>`;
 * keep everything else private and serve it from your own route after your own access check:
 * `return files(env).serve(key, request)`. A preview reads its own files, then the live app's,
 * and writes only its own.
 */
export function files(env: SaturdayEnv) {
  const base = env.SATURDAY_FILES_URL || FILES_URL
  const path = (key: string) => key.split('/').map(encodeURIComponent).join('/')
  async function fail(res: Response): Promise<never> {
    const json = (await res.json().catch(() => ({}))) as {
      error?: { code?: string }
    }
    throw new HubError(res.status, json.error?.code ?? 'http_error')
  }
  async function serve(key: string, request?: Request): Promise<Response> {
    const headers = new Headers()
    for (const h of ['range', 'if-none-match', 'if-modified-since'])
      if (request?.headers.has(h)) headers.set(h, request.headers.get(h)!)
    const res = await fetch(`${base}/o/${path(key)}`, {
      method: request?.method === 'HEAD' ? 'HEAD' : 'GET',
      headers,
    })
    if (res.status === 404) return new Response('Not found', { status: 404 })
    return res
  }
  return {
    async put(
      key: string,
      body: Blob | ArrayBuffer | ArrayBufferView | ReadableStream | string,
      options: PutFileOptions = {}
    ): Promise<StoredFile> {
      const contentType =
        options.contentType ||
        (body instanceof Blob && body.type) ||
        (typeof body === 'string'
          ? 'text/plain; charset=utf-8'
          : 'application/octet-stream')
      const bytes = await new Response(body as BodyInit).arrayBuffer()
      const headers: Record<string, string> = {
        'content-type': contentType,
        'x-file-public': options.public ? '1' : '0',
      }
      if (options.cacheControl)
        headers['x-file-cache-control'] = options.cacheControl
      const res = await fetch(`${base}/o/${path(key)}`, {
        method: 'PUT',
        headers,
        body: bytes,
      })
      if (!res.ok) await fail(res)
      return (await res.json()) as StoredFile
    },
    /** The file as a Response with safe headers, ready to return. Ranges and caching via `request`. 404 when missing. */
    serve,
    /** The file, or null. Read it with `.arrayBuffer()`, `.text()` or `.body`. */
    async get(key: string): Promise<Response | null> {
      const res = await serve(key)
      if (res.status === 404) return null
      if (!res.ok) await fail(res)
      return res
    },
    async info(key: string): Promise<StoredFile | null> {
      const res = await fetch(`${base}/meta/${path(key)}`)
      if (res.status === 404) return null
      if (!res.ok) await fail(res)
      return (await res.json()) as StoredFile
    },
    /** One page of files, by name. Pass `cursor` back for the next page. */
    async list(
      options: { prefix?: string; cursor?: string; limit?: number } = {}
    ) {
      const q = new URLSearchParams()
      if (options.prefix) q.set('prefix', options.prefix)
      if (options.cursor) q.set('cursor', options.cursor)
      if (options.limit) q.set('limit', String(options.limit))
      const res = await fetch(`${base}/list?${q}`)
      if (!res.ok) await fail(res)
      return (await res.json()) as {
        files: StoredFile[]
        cursor: string | null
      }
    },
    /** True when it was there. */
    async delete(key: string): Promise<boolean> {
      const res = await fetch(`${base}/o/${path(key)}`, { method: 'DELETE' })
      if (!res.ok) await fail(res)
      return ((await res.json()) as { deleted: boolean }).deleted
    },
    /** Where a public file loads from: '/_saturday/files/<key>'. */
    url: (key: string) => `/_saturday/files/${path(key)}`,
  }
}

/** The part of `env.DB` that mergeEdit uses. */
interface Database {
  prepare(sql: string): Statement
  batch(statements: Statement[]): Promise<{ meta: { changes?: number } }[]>
}
interface Statement {
  bind(...values: unknown[]): Statement
  first<T>(): Promise<T | null>
  all<T>(): Promise<{ results: T[] }>
  run(): Promise<unknown>
}

/**
 * How two people's edits to one field come together:
 *
 *   latest  the edit made last wins (by when it was made, not when it arrived)
 *   text    both sets of changes to the words are kept; the later edit wins where they overlap
 *   list    a JSON list: what each person added, removed or changed. Things with an `id` are matched by it
 *   add     a number both people move up and down, like a stock count
 *
 * All but `latest` need what the field was before the edit, in the body's `base`. Without it they act as `latest`.
 */
export type MergeRule = 'latest' | 'text' | 'list' | 'add'

export interface MergeOptions {
  table: string
  id: string | number
  /** The table's id column. Default `id`. */
  key?: string
  /** The columns this edit may change, and how each merges. Anything else in the body is ignored. */
  fields: Record<string, MergeRule>
  /** The request's JSON: the new values, only what changed, and `base` with what they were before. */
  body: unknown
}

export interface MergeResult<Row> {
  /** The row as saved. */
  row: Row
  /** Fields left alone because someone changed them after this edit was made. */
  newer: string[]
}

/** When the person made this change: earlier than now if they were offline. */
export function editedAt(request: Request): Date {
  const sent = Date.parse(request.headers.get('x-saturday-edited-at') ?? '')
  return new Date(Number.isNaN(sent) ? Date.now() : Math.min(sent, Date.now()))
}

const COLUMN = /^[A-Za-z_][A-Za-z0-9_]*$/
/** When each field was last edited. Made on first use; it needs no migration. */
const EDITS = `CREATE TABLE IF NOT EXISTS saturday_edits (
  tbl TEXT NOT NULL, id TEXT NOT NULL, field TEXT NOT NULL, at TEXT NOT NULL,
  PRIMARY KEY (tbl, id, field)) WITHOUT ROWID`

/**
 * Saves an edit to one row, field by field. Null when the row is gone (answer 404). Check that the person
 * may edit it first.
 *
 *   const saved = await mergeEdit(env.DB, request, {
 *     table: 'recipes', id, fields: { title: 'latest', notes: 'text', tags: 'list' }, body: await request.json(),
 *   })
 */
export async function mergeEdit<Row = Record<string, unknown>>(
  db: Database,
  request: Request,
  options: MergeOptions
): Promise<MergeResult<Row> | null> {
  const { table, fields } = options
  const key = options.key ?? 'id'
  for (const name of [table, key, ...Object.keys(fields)])
    if (!COLUMN.test(name)) throw new Error(`mergeEdit: bad name ${name}`)
  const isObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v)
  const body = isObject(options.body) ? options.body : {}
  const base = isObject(body.base) ? body.base : {}
  const at = editedAt(request).toISOString()
  const names = Object.keys(fields).filter(
    (f) => Object.hasOwn(body, f) && body[f] !== undefined
  )
  const read = db
    .prepare(`SELECT * FROM "${table}" WHERE "${key}" = ?`)
    .bind(options.id)
  await db.prepare(EDITS).run()

  // Someone may save between the read and the write; then look again.
  for (let attempt = 0; attempt < 5; attempt++) {
    const [row, edits] = await Promise.all([
      read.first<Record<string, unknown>>(),
      db
        .prepare(
          'SELECT field, at FROM saturday_edits WHERE tbl = ? AND id = ?'
        )
        .bind(table, String(options.id))
        .all<{ field: string; at: string }>(),
    ])
    if (!row) return null
    const times = new Map(edits.results.map((e) => [e.field, e.at]))
    const newer: string[] = []
    const next: [string, unknown][] = []
    for (const f of names) {
      if (!(f in row)) throw new Error(`mergeEdit: ${table} has no ${f}`)
      const late = (times.get(f) ?? '') > at
      const value = mergeField(
        fields[f]!,
        row[f],
        stored(body[f]),
        Object.hasOwn(base, f) ? stored(base[f]) : undefined,
        late
      )
      if (value === undefined) newer.push(f)
      else next.push([f, value])
    }
    if (!next.length) return { row: row as Row, newer }
    const same = next.map(([f]) => `"${f}" IS ?`).join(' AND ')
    const [saved] = await db.batch([
      db
        .prepare(
          `UPDATE "${table}" SET ${next.map(([f]) => `"${f}" = ?`).join(', ')} WHERE "${key}" = ? AND ${same}`
        )
        .bind(
          ...next.map(([, v]) => v),
          options.id,
          ...next.map(([f]) => row[f])
        ),
      // Only if the line above saved it, and never back in time.
      ...next.map(([f, v]) =>
        db
          .prepare(
            `INSERT INTO saturday_edits (tbl, id, field, at)
             SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM "${table}" WHERE "${key}" = ? AND "${f}" IS ?)
             ON CONFLICT (tbl, id, field) DO UPDATE SET at = max(at, excluded.at)`
          )
          .bind(table, String(options.id), f, at, options.id, v)
      ),
    ])
    if (saved?.meta.changes)
      return { row: (await read.first<Row>()) ?? (row as Row), newer }
  }
  throw new Error(`mergeEdit: ${table} is too busy`)
}

/** As SQLite keeps it. */
function stored(value: unknown): unknown {
  if (typeof value === 'boolean') return value ? 1 : 0
  return typeof value === 'object' && value !== null
    ? JSON.stringify(value)
    : value
}

/** The field's new value, or undefined to leave it: a newer edit is there already. */
function mergeField(
  rule: MergeRule,
  now: unknown,
  mine: unknown,
  base: unknown,
  late: boolean
): unknown {
  if (mine === now) return mine
  // Nobody else touched it since, or there's nothing to compare with.
  if (rule === 'latest' || base === undefined) return late ? undefined : mine
  if (base === now) return mine
  if (rule === 'add') {
    const sum = Number(now ?? 0) + Number(mine ?? 0) - Number(base ?? 0)
    return Number.isFinite(sum) ? sum : late ? undefined : mine
  }
  if (rule === 'text')
    return mergeText(
      String(base ?? ''),
      String(now ?? ''),
      String(mine ?? ''),
      late ? 'now' : 'mine'
    )
  const lists = [base, now, mine].map(asList)
  return lists.every((l) => l !== null)
    ? JSON.stringify(
        mergeList(lists[0]!, lists[1]!, lists[2]!, late ? 'now' : 'mine')
      )
    : late
      ? undefined
      : mine
}

function asList(value: unknown): unknown[] | null {
  if (value === null || value === undefined || value === '') return []
  try {
    const list: unknown = JSON.parse(String(value))
    return Array.isArray(list) ? list : null
  } catch {
    return null
  }
}

type Side = 'now' | 'mine'

/** Both people's changes to a list. `wins` decides when both changed the same thing. */
export function mergeList(
  base: unknown[],
  now: unknown[],
  mine: unknown[],
  wins: Side
): unknown[] {
  const idOf = (x: unknown) =>
    typeof x === 'object' && x !== null && 'id' in x
      ? `id:${String((x as { id: unknown }).id)}`
      : JSON.stringify(x)
  const index = (list: unknown[]) => new Map(list.map((x) => [idOf(x), x]))
  const [was, theirs, ours] = [index(base), index(now), index(mine)]
  const out: { id: string; value: unknown }[] = []
  for (const x of now) {
    const id = idOf(x)
    if (!ours.has(id)) {
      // We took it off. Keep it if it's new, or if they changed it meanwhile: nothing they wrote is lost.
      if (was.has(id) && JSON.stringify(was.get(id)) === JSON.stringify(x))
        continue
      out.push({ id, value: x })
    } else
      out.push({ id, value: mergeThing(was.get(id), x, ours.get(id), wins) })
  }
  // Ours that aren't there: new ones, and ones they took off that we changed. Each goes after its neighbor.
  mine.forEach((x, i) => {
    const id = idOf(x)
    if (theirs.has(id)) return
    if (was.has(id) && JSON.stringify(was.get(id)) === JSON.stringify(x)) return
    const before = mine
      .slice(0, i)
      .map(idOf)
      .reverse()
      .find((b) => out.some((o) => o.id === b))
    out.splice(
      before === undefined && i > 0
        ? out.length
        : out.findIndex((o) => o.id === before) + 1,
      0,
      { id, value: x }
    )
  })
  return out.map((o) => o.value)
}

/** One thing in a list that both have: merged property by property. */
function mergeThing(was: unknown, now: unknown, mine: unknown, wins: Side) {
  const s = JSON.stringify
  if (s(now) === s(mine) || s(was) === s(mine)) return now
  if (s(was) === s(now)) return mine
  const plain = (x: unknown): x is Record<string, unknown> =>
    typeof x === 'object' && x !== null && !Array.isArray(x)
  if (!plain(now) || !plain(mine)) return wins === 'mine' ? mine : now
  const old = plain(was) ? was : {}
  const out: Record<string, unknown> = {}
  for (const k of new Set([...Object.keys(now), ...Object.keys(mine)])) {
    const v =
      s(mine[k]) === s(old[k])
        ? now[k]
        : s(now[k]) === s(old[k]) || wins === 'mine'
          ? mine[k]
          : now[k]
    if (v !== undefined) out[k] = v
  }
  return out
}

/** Both people's changes to a text, word by word. Where they overlap, `wins` is kept. */
export function mergeText(
  base: string,
  now: string,
  mine: string,
  wins: Side
): string {
  const words = (t: string) => t.match(/\s+|[^\s]+/g) ?? []
  const was = words(base)
  const theirs = edits(was, words(now))
  const ours = edits(was, words(mine))
  // Too long and too different to compare: one of them, whole.
  if (!theirs || !ours) return wins === 'mine' ? mine : now
  const out: string[] = []
  let at = 0
  let t = 0
  let o = 0
  while (t < theirs.length || o < ours.length) {
    const from = Math.min(
      theirs[t]?.from ?? Infinity,
      ours[o]?.from ?? Infinity
    )
    out.push(...was.slice(at, from))
    // Every change that touches this stretch, from either side.
    let to = from
    const group = { now: [] as Edit[], mine: [] as Edit[] }
    for (let grew = true; grew; ) {
      grew = false
      for (const [list, side] of [
        [theirs, 'now'],
        [ours, 'mine'],
      ] as const) {
        const e = list[side === 'now' ? t : o]
        if (!e || !(e.from < to || e.from === from)) continue
        group[side].push(e)
        to = Math.max(to, e.to)
        if (side === 'now') t++
        else o++
        grew = true
      }
    }
    const say = (side: Side) => {
      const words: string[] = []
      let i = from
      for (const e of group[side]) {
        words.push(...was.slice(i, e.from), ...e.put)
        i = e.to
      }
      return [...words, ...was.slice(i, to)]
    }
    const [a, b] = [say('now'), say('mine')]
    if (!group.mine.length) out.push(...a)
    else if (!group.now.length || a.join('') === b.join('')) out.push(...b)
    // Both only added something here: keep both.
    else if (to === from) out.push(...a, ...spaced(a, b), ...b)
    else out.push(...(wins === 'mine' ? b : a))
    at = to
  }
  return [...out, ...was.slice(at)].join('')
}

/** A space between two additions that have none. */
function spaced(a: string[], b: string[]): string[] {
  const blank = (w: string | undefined) => w === undefined || /^\s/.test(w)
  return blank(a[a.length - 1]) || blank(b[0]) ? [] : [' ']
}

/** Words `from` up to `to` of the first text became `put`. */
interface Edit {
  from: number
  to: number
  put: string[]
}

/** What changed between two texts, or null when that would take too long to work out. */
function edits(a: string[], b: string[]): Edit[] | null {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  )
    end++
  const n = a.length - start - end
  const m = b.length - start - end
  if (n * m > 4_000_000) return null
  // Longest common run of words, from the end.
  const size = new Uint32Array((n + 1) * (m + 1))
  const cell = (i: number, j: number) => i * (m + 1) + j
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      size[cell(i, j)] =
        a[start + i] === b[start + j]
          ? size[cell(i + 1, j + 1)]! + 1
          : Math.max(size[cell(i + 1, j)]!, size[cell(i, j + 1)]!)
  const out: Edit[] = []
  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && a[start + i] === b[start + j]) {
      i++
      j++
      continue
    }
    const last = out[out.length - 1]
    const edit =
      last && last.to === start + i
        ? last
        : { from: start + i, to: start + i, put: [] as string[] }
    if (edit !== last) out.push(edit)
    if (j < m && (i === n || size[cell(i, j + 1)]! >= size[cell(i + 1, j)]!))
      edit.put.push(b[start + j++]!)
    else edit.to = start + ++i
  }
  return out
}
