import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const directory = join(process.cwd(), 'dist', 'years')
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Accept, Content-Type',
  'Access-Control-Expose-Headers': 'X-CorpsStats-Backend',
  'X-Content-Type-Options': 'nosniff',
  'X-CorpsStats-Backend': 'vercel'
}

function describe({ id, name, date, location, division, url }) {
  return { id, name, date, location, division: division ?? null, url }
}

function validDate(value, year) {
  return /^\d{4}-\d\d-\d\d$/.test(value) && value.startsWith(year) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

export default {
  async fetch(request) {
    const { origin, pathname, searchParams } = new URL(request.url)
    const path = pathname.replace(/\/+$/, '')
    const docs = origin + '/api.html'
    const meta = { snapshot: '2026-12-17', sources: docs + '#sources' }

    function reply(data, status = 200, extra = {}) {
      const empty = request.method === 'HEAD' || status === 204
      return new Response(empty ? null : JSON.stringify(data), {
        status,
        headers: {
          ...headers,
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': status === 200 ? 'public, max-age=3600' : 'no-store',
          ...extra
        }
      })
    }
    const fail = (error, status = 400) => reply({ error, docs }, status)
    if (request.method === 'OPTIONS') return reply(null, 204)
    if (!['GET', 'HEAD'].includes(request.method)) {
      return reply({ error: 'Read-only API' }, 405, { Allow: 'GET, HEAD, OPTIONS' })
    }

    try {
      const seasons = (await readdir(directory)).filter(f => /^\d{4}\.json$/.test(f))
        .map(f => Number(f.slice(0, 4))).sort((a, b) => b - a)
      if (!seasons.length) throw new Error('No season files bundled')
      if (path === '/api/v1/health') return reply({ backend: 'vercel', seasons: seasons.length })
      if (path === '/api/v1' || path === '/api/v1/seasons') {
        return reply({ ...meta, seasons })
      }
      const match = path.match(/^\/api\/v1\/(finals|shows|scores)\/(\d{4})(?:\/([^/]+))?$/)
      if (!match) return fail('Unknown endpoint', 404)
      const [, kind, year, key] = match
      if (!seasons.includes(Number(year))) return fail('Season unavailable', 404)
      if (key && kind !== 'shows') return fail('Unknown endpoint', 404)

      const allowed = key || kind === 'finals' ? [] : kind === 'scores' ? ['corps', 'date'] : ['date']
      for (const k of searchParams.keys()) {
        if (!allowed.includes(k) || !searchParams.get(k).trim() || searchParams.getAll(k).length !== 1) {
          return fail('Invalid parameter: ' + k)
        }
      }
      const date = searchParams.get('date')
      const corps = searchParams.get('corps')?.trim().toLowerCase()
      if (date && !validDate(date, year)) return fail('Use a valid YYYY-MM-DD in this season')

      const data = JSON.parse(await readFile(join(directory, year + '.json'), 'utf8'))
      if (key || kind === 'finals') {
        let id
        try { id = key && decodeURIComponent(key) } catch { return fail('Invalid show ID') }
        const show = data.find(s => key ? s.id === id : s.name === 'Finals')
        return show ? reply({ ...meta, ...show }) : fail('Show unavailable', 404)
      }
      const rows = data.filter(s => !date || s.date === date).sort((a, b) => a.date.localeCompare(b.date))
      const results = kind === 'shows'
        ? rows.map(s => ({ ...describe(s), entries: s.results.length }))
        : rows.flatMap(s => s.results
          .filter(r => !corps || r.corps.toLowerCase() === corps)
          .map(({ corps, place, score }) => ({ ...describe(s), corps, place, score })))
      return reply({ ...meta, year: Number(year), count: results.length, [kind]: results })
    } catch (error) {
      console.error('Archive read failed', error)
      return fail('Archive temporarily unavailable', 500)
    }
  }
}
