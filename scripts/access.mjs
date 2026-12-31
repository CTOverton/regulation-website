// Who may do each action, from `access` in saturday.json (CLAUDE.md, Who may do what). Saturday checks
// this before the app's code runs; npm run dev does the same here, and npm run check reads it.
// Saturday keeps this file up to date; don't edit it.
const PARAM_RE = /\{[A-Za-z_][A-Za-z0-9_]*\}/g
const split = (path) => path.split('/').filter(Boolean)
const list = (access) => (Array.isArray(access) ? access : [access])

function segment(text) {
  const source = `^${text
    .split(PARAM_RE)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('.+')}$`
  const rest = text.replace(PARAM_RE, '')
  return {
    rank: rest === text ? 2 : rest ? 1 : 0,
    exact: new RegExp(source, 's'),
    loose: new RegExp(source, 'is'),
  }
}

/** The app's rules, or null when no action says `access`. */
export function rulesFrom(manifest) {
  const actions = Object.values(manifest?.actions ?? {}).filter(
    (a) => a && typeof a === 'object' && typeof a.path === 'string'
  )
  if (!actions.some((a) => a.access !== undefined)) return null
  return actions.map((a) => ({
    method: String(a.method ?? 'GET').toUpperCase(),
    segments: split(a.path.split('?')[0]).map(segment),
    access: a.access === undefined ? ['owner'] : list(a.access),
  }))
}

const allows = (access, who) =>
  who.role === 'owner' ||
  access.some(
    (a) =>
      who.levels.includes(a) ||
      a === 'public' ||
      (a === 'signed-in' && who.uid !== null) ||
      (a === 'member' && who.role === 'member')
  )

function best(rules, method, parts, how) {
  const hits = rules
    .filter(
      (r) =>
        r.method === method &&
        r.segments.length === parts.length &&
        r.segments.every((s, i) => s[how].test(parts[i]))
    )
    .map((r) => ({ r, rank: r.segments.map((s) => s.rank).join('') }))
  const top = hits.reduce((max, h) => (h.rank > max ? h.rank : max), '')
  return hits.filter((h) => h.rank === top).map((h) => h.r)
}

/** 'ok', 'denied', or 'undeclared': the owner used a write that no action covers. */
export function checkRules(rules, method, pathname, who) {
  const asked = method.toUpperCase()
  if (asked === 'OPTIONS') return 'ok'
  const m = asked === 'HEAD' ? 'GET' : asked
  const plain = best(rules, m, split(pathname), 'exact')
  if (!plain.length && m !== 'GET')
    return who.role === 'owner' ? 'undeclared' : 'denied'
  let path = pathname
  try {
    path = decodeURIComponent(pathname)
  } catch {}
  const matched = [
    ...plain,
    ...best(rules, m, split(pathname), 'loose'),
    ...best(rules, m, split(path), 'exact'),
    ...best(rules, m, split(path), 'loose'),
  ]
  return matched.every((r) => allows(r.access, who)) ? 'ok' : 'denied'
}

const PEOPLE = {
  public: 'anyone',
  'signed-in': 'anyone signed in',
  member: 'anyone you gave access',
  owner: 'only you',
}

/** Problems with the app's `access` rules, as messages; publishing refuses the same ones. */
export function accessProblems(manifest) {
  const actions = Object.entries(manifest?.actions ?? {}).filter(
    ([, a]) => a && typeof a === 'object' && typeof a.path === 'string'
  )
  const levels = Object.keys(manifest?.levels ?? {})
  const names = [...Object.keys(PEOPLE), ...levels]
  const out = []
  const seen = new Map()
  for (const [name, a] of actions) {
    if (a.access === undefined) {
      out.push(
        `actions.${name}: add \`access\`, who may do it: ${names.join(', ')}, or a list of levels. See Who may do what in CLAUDE.md.`
      )
      continue
    }
    const access = list(a.access)
    const unknown = access.filter((x) => !names.includes(x))
    if (!access.length || unknown.length)
      out.push(
        `actions.${name}: \`access\` must be ${names.join(', ')}, or a list of them${unknown.length ? ` (not ${unknown.join(', ')})` : ''}`
      )
    const route = `${String(a.method ?? 'GET').toUpperCase()} /${split(
      a.path.split('?')[0]
    )
      .join('/')
      .replace(PARAM_RE, '{}')}`
    const same = seen.get(route)
    const key = [...access].sort().join()
    if (same && same.key !== key)
      out.push(
        `actions.${name}: ${same.name} uses the same method and path, so both need the same \`access\` (or give one its own path)`
      )
    else if (!same) seen.set(route, { name, key })
  }
  for (const l of levels)
    if (l !== 'member' && Object.hasOwn(PEOPLE, l))
      out.push(
        `levels.${l}: pick another name; ${l} already means something in \`access\``
      )
  return out
}

/** One line per kind of person: "Approve and manage stays: approve_stay, decline_stay". */
export function describeRules(manifest) {
  const by = new Map()
  for (const [name, a] of Object.entries(manifest?.actions ?? {})) {
    const who = list(a.access)
      .map((x) => manifest.levels?.[x] ?? PEOPLE[x] ?? x)
      .join(' or ')
    by.set(who, [...(by.get(who) ?? []), name])
  }
  return [...by].map(([who, names]) => `  ${who}: ${names.join(', ')}`)
}
