import { cards, description, links, schedule } from './content'
import { favicon } from './icons'
import { page } from './page'
import type { SaturdayEnv } from './saturday'

export interface Env extends SaturdayEnv {
  DB: D1Database
}

// Nothing here is private or changes between visits, so browsers may keep it for a few minutes.
const cache = 'public, max-age=300, stale-while-revalidate=86400'

export default {
  async fetch(request: Request): Promise<Response> {
    const { pathname, host } = new URL(request.url)
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return Response.json(
        { error: { code: 'method_not_allowed', message: 'This site is read only.' } },
        { status: 405, headers: { allow: 'GET, HEAD' } }
      )

    switch (pathname) {
      case '/':
        return new Response(page(`https://${host}`), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache },
        })
      case '/icon.svg':
        return new Response(favicon, {
          headers: { 'content-type': 'image/svg+xml', 'cache-control': cache },
        })
      case '/api/schedule':
        return Response.json({ schedule }, { headers: { 'cache-control': cache } })
      case '/api/about':
        return Response.json(
          {
            description,
            links,
            shows: cards.map(({ name, description, href }) => ({ name, description, href })),
          },
          { headers: { 'cache-control': cache } }
        )
    }
    if (pathname.startsWith('/api/'))
      return Response.json(
        { error: { code: 'not_found', message: 'Nothing here.' } },
        { status: 404 }
      )
    return new Response(null, { status: 302, headers: { location: '/' } })
  },
} satisfies ExportedHandler<Env>
