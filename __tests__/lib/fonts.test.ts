import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

// Mock next/font/local so it echoes the call's configuration back out.
// next/jest's default mock returns literal "variable", which strips the
// data we care about (the configured CSS variable name and the src files).
jest.mock('next/font/local', () => ({
  __esModule: true,
  default: (config: Record<string, unknown>) => ({
    className: 'mock-className',
    style: { fontFamily: 'mock-family' },
    variable: config.variable,
    src: config.src,
    display: config.display,
  }),
}))

import * as fonts from '../../src/lib/fonts'

const ROOT = join(__dirname, '..', '..')
const SRC_DIR = join(ROOT, 'src')
const MODULE_FILE = join(ROOT, 'src/lib/fonts.ts')
// next/font/local resolves each `path` relative to the calling module.
const MODULE_DIR = dirname(MODULE_FILE)

type LocalSrc = { path: string; weight: string; style: string }
type MockFont = { variable?: string; src?: LocalSrc[]; display?: string }
type Expected = {
  variable: string | null
  subset: string
  weights: Record<string, string[]>
}

// Every family the site used with next/font/google, with the CSS variable,
// subset and weights/styles it asked Google for.
const EXPECTED: Record<string, Expected> = {
  faustina: {
    variable: '--font-faustina',
    subset: 'latin',
    weights: {
      normal: ['400', '500', '600'],
    },
  },
  lato: {
    variable: '--font-lato',
    subset: 'latin',
    weights: {
      normal: ['400', '700'],
    },
  },
  cantataOne: {
    variable: '--font-cantata-one',
    subset: 'latin',
    weights: {
      normal: ['400'],
    },
  },
}

const allFonts = fonts as unknown as Record<string, MockFont>
const srcOf = (font: MockFont) => font.src ?? []

// A `weight` is either one weight ('400', a static file) or a range
// ('300 800', a variable file covering every weight in between).
const covers = (weight: string, w: string) => {
  const [lo, hi = lo] = weight.split(' ').map(Number)
  return Number(w) >= lo && Number(w) <= hi
}

describe('self-hosted fonts module', () => {
  it('exports exactly the expected font instances', () => {
    expect(Object.keys(allFonts).sort()).toEqual(Object.keys(EXPECTED).sort())
  })

  it('keeps every CSS variable name and swap display', () => {
    for (const [name, exp] of Object.entries(EXPECTED)) {
      const font = allFonts[name]
      expect({ name, variable: font.variable ?? null, display: font.display }).toEqual({
        name,
        variable: exp.variable,
        display: 'swap',
      })
    }
  })

  it('covers every weight and style the Google definition had', () => {
    for (const [name, exp] of Object.entries(EXPECTED)) {
      const src = srcOf(allFonts[name])
      for (const [style, weights] of Object.entries(exp.weights)) {
        const missing = weights.filter(
          (w) => !src.some((s) => s.style === style && covers(s.weight, w))
        )
        expect({ name, style, missing }).toEqual({ name, style, missing: [] })
      }
    }
  })

  it('points every source at a committed woff2 file that exists', () => {
    for (const [name, exp] of Object.entries(EXPECTED)) {
      const src = srcOf(allFonts[name])
      expect(src.length).toBeGreaterThan(0)
      for (const { path } of src) {
        const abs = resolve(MODULE_DIR, path)
        expect({ name, path, subset: path.includes(`-${exp.subset}-`) }).toEqual({
          name,
          path,
          subset: true,
        })
        expect({ name, path, exists: existsSync(abs) }).toEqual({ name, path, exists: true })
        // woff2 magic number: the file is a real font, not an LFS pointer or stub.
        expect(readFileSync(abs).subarray(0, 4).toString('latin1')).toBe('wOF2')
      }
    }
  })

  it('ships the Open Font License alongside every self-hosted family', () => {
    const dirs = new Set(
      Object.values(allFonts).flatMap((f) => srcOf(f).map((s) => resolve(MODULE_DIR, s.path, '..')))
    )
    for (const dir of dirs) {
      const license = join(dir, 'LICENSE')
      expect({ dir, exists: existsSync(license) }).toEqual({ dir, exists: true })
      expect(readFileSync(license, 'utf8')).toMatch(/Open Font License/)
    }
  })
})

describe('no Google-hosted fonts', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const full = join(dir, n)
      return statSync(full).isDirectory() ? walk(full) : [full]
    })

  // An import, re-export, dynamic import or require of the module counts;
  // naming it in a comment does not.
  const NEXT_FONT_GOOGLE =
    /\b(?:from|import|require)\s*\(?\s*(?:\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/\s*)*(['"])next\/font\/google(?:\/[^'"]*)?\1/g
  // One pass that tracks strings and url(...), so a `//` or `/*` inside a
  // string is not a comment.
  const commentSpans = (body: string) => {
    const spans: Array<[number, number]> = []
    let i = 0
    while (i < body.length) {
      const ch = body[i]
      if (ch === '"' || ch === "'" || ch === '`') {
        i++
        while (i < body.length && body[i] !== ch && (ch === '`' || body[i] !== '\n')) {
          i += body[i] === '\\' ? 2 : 1
        }
        i++
      } else if (/^url\(/i.test(body.slice(i, i + 4))) {
        const end = body.indexOf(')', i)
        i = end === -1 ? body.length : end + 1
      } else if (ch === '/' && (body[i + 1] === '*' || body[i + 1] === '/')) {
        const end = body[i + 1] === '*' ? body.indexOf('*/', i + 2) : body.indexOf('\n', i)
        const stop = end === -1 ? body.length : body[i + 1] === '*' ? end + 2 : end
        spans.push([i, stop])
        i = stop
      } else i++
    }
    return spans
  }
  const inComment = (code: string, at: number) =>
    commentSpans(code).some(([start, stop]) => at >= start && at < stop)
  const flagged = (code: string) =>
    [...code.matchAll(NEXT_FONT_GOOGLE)].some((m) => !inComment(code, m.index ?? 0))

  it('never imports next/font/google anywhere under src/', () => {
    const offenders = walk(SRC_DIR)
      .filter((f) => /\.(tsx?|jsx?|mjs|cjs)$/.test(f))
      .filter((f) => flagged(readFileSync(f, 'utf8')))
      .map((f) => f.slice(ROOT.length + 1))
    expect(offenders).toEqual([])
  })

  it('applies that rule to imports but not to comments', () => {
    expect(flagged("import { Lato } from 'next/font/google'")).toBe(true)
    expect(flagged("await import(/* webpackPrefetch: true */ 'next/font/google')")).toBe(true)
    expect(flagged("// import { Lato } from 'next/font/google'")).toBe(false)
    expect(flagged("const s = '/*'; import('next/font/google')")).toBe(true)
    expect(flagged("/*\n import { Lato } from 'next/font/google'\n*/")).toBe(false)
  })

  it('imports next/font/local in the fonts module', () => {
    expect(readFileSync(MODULE_FILE, 'utf8')).toMatch(/from\s+['"]next\/font\/local['"]/)
  })
})
