import { describe, expect, it } from 'vitest'
import companiesData from '../data/companies.json'
import type { Company } from './types'
import { buildSearchIndex, searchCompanies } from './search'
import { formatIncorporationDate, formatInrCompact, formatInrExact, parseCin } from './format'

const companies = companiesData as Company[]
const index = buildSearchIndex(companies)

describe('Dataset integrity', () => {
  it('contains all 600 companies from the CSV', () => {
    expect(companies).toHaveLength(600)
    expect(companies[0].companyNumber).toBe('U63241UP2023PTC100000')
    expect(companies[599].companyNumber).toBe('U33535DL1998PTC182063')
  })
})

describe('CIN / Company Number search', () => {
  it('finds an exact 21-digit CIN regardless of case or spaces', () => {
    const res = searchCompanies(index, {
      query: 'u26441rj1988plc100137',
      state: 'ALL',
      status: 'ALL',
    })
    expect(res.results.length).toBeGreaterThanOrEqual(1)
    expect(res.results[0].company.companyNumber).toBe('U26441RJ1988PLC100137')
    expect(res.results[0].matchSource).toBe('cin-exact')
  })

  it('finds companies by 6-digit registration suffix or ROC+year fragment', () => {
    const suffixRes = searchCompanies(index, {
      query: '100137',
      state: 'ALL',
      status: 'ALL',
    })
    expect(suffixRes.results[0].company.companyNumber).toBe('U26441RJ1988PLC100137')

    const fragmentRes = searchCompanies(index, {
      query: 'UP2023',
      state: 'ALL',
      status: 'ALL',
    })
    expect(fragmentRes.results.length).toBeGreaterThan(0)
    expect(
      fragmentRes.results.every((r) => r.company.companyNumber.includes('UP2023'))
    ).toBe(true)
  })

  it('handles a 1-digit typo or transposition in a CIN or registration number', () => {
    const typoCin = searchCompanies(index, {
      query: 'U63241UP2023PTC100001',
      state: 'ALL',
      status: 'ALL',
    })
    expect(typoCin.results[0].company.companyNumber).toBe('U63241UP2023PTC100000')
    expect(typoCin.results[0].matchSource).toBe('cin-fuzzy')

    const transposedSuffix = searchCompanies(index, {
      query: '100173',
      state: 'ALL',
      status: 'ALL',
    })
    expect(
      transposedSuffix.results.some((r) => r.company.companyNumber === 'U26441RJ1988PLC100137')
    ).toBe(true)
  })

  it('respects search scope (cin-only vs name-only)', () => {
    const cinOnly = searchCompanies(index, {
      query: 'Everline Foods',
      state: 'ALL',
      status: 'ALL',
      scope: 'cin',
    })
    expect(cinOnly.results).toHaveLength(0)

    const nameOnly = searchCompanies(index, {
      query: '100137',
      state: 'ALL',
      status: 'ALL',
      scope: 'name',
    })
    expect(nameOnly.results).toHaveLength(0)
  })
})

describe('Name & Old Name search with typo tolerance', () => {
  it('finds a company by its former (old) name and abbreviated Pvt Ltd suffix', () => {
    const res = searchCompanies(index, {
      query: 'Everline Foods Pvt Ltd',
      state: 'ALL',
      status: 'ALL',
    })
    expect(res.results.length).toBeGreaterThan(0)
    expect(res.results[0].company.companyNumber).toBe('U91543WB1991PTC100411')
    expect(res.results[0].company.name).toBe('Quillon Agro India Private Limited')
    expect(res.results[0].matchSource).toBe('old-name-exact')
  })

  it('finds a company by misspelled former (old) name', () => {
    const res = searchCompanies(index, {
      query: 'Harborly Electricals',
      state: 'ALL',
      status: 'ALL',
    })
    expect(res.results.length).toBeGreaterThan(0)
    expect(
      res.results.some((r) => r.company.companyNumber === 'U16488TG1997PTC100685')
    ).toBe(true)
  })

  it('handles state hints embedded in the search query', () => {
    const res = searchCompanies(index, {
      query: 'Chandika Textiles Karnataka',
      state: 'ALL',
      status: 'ALL',
    })
    expect(res.results.length).toBeGreaterThan(0)
    expect(res.results[0].company.state).toBe('Karnataka')
    expect(res.results[0].company.name).toBe('Chandika Textiles Private Limited')
  })

  it('finds misspelled company names (omissions, transpositions, phonetic, split words)', () => {
    const cases: Array<[string, string]> = [
      ['Vasundhara Chemicals', 'Vasundhra'],
      ['Kaveria Foods', 'Kaveriya'],
      ['Chnadika Textiles', 'Chandika'],
      ['Zefirus Logistics', 'Zephyrus'],
      ['Orkidale Software', 'Orchidale'],
      ['Blue Peak Infra', 'Bluepeak'],
      ['Arohan Steels', 'Aarohan'],
    ]

    for (const [query, expectedBrand] of cases) {
      const res = searchCompanies(index, { query, state: 'ALL', status: 'ALL' })
      expect(res.results.length, `Expected matches for "${query}"`).toBeGreaterThan(0)
      expect(
        res.results[0].company.name.includes(expectedBrand),
        `Expected top result for "${query}" to include "${expectedBrand}", got "${res.results[0].company.name}"`
      ).toBe(true)
    }
  })

  it('returns near-twin companies with distinct states/statuses/CINs', () => {
    const res = searchCompanies(index, {
      query: 'Chandika Textiles Private Limited',
      state: 'ALL',
      status: 'ALL',
    })
    const exactTwins = res.results.filter(
      (r) => r.company.name === 'Chandika Textiles Private Limited'
    )
    expect(exactTwins.length).toBe(3)
    const states = exactTwins.map((r) => r.company.state).sort()
    expect(states).toEqual(['Karnataka', 'Uttar Pradesh', 'West Bengal'])
  })
})

describe('Filters, empty states, wrong & very long inputs', () => {
  it('filters by state and status and reports unfiltered matches when filters hide results', () => {
    const res = searchCompanies(index, {
      query: 'Bluepeak Infra India Limited',
      state: 'Maharashtra',
      status: 'Active',
    })
    expect(res.results).toHaveLength(0)
    expect(res.totalQueryMatches).toBeGreaterThan(0)
    expect(res.hasActiveFilters).toBe(true)
  })

  it('handles empty query as browsable registry', () => {
    const res = searchCompanies(index, {
      query: '   ',
      state: 'ALL',
      status: 'ALL',
    })
    expect(res.isQueryEmpty).toBe(true)
    expect(res.results).toHaveLength(600)
  })

  it('handles punctuation-only and gibberish input gracefully with suggestions', () => {
    const punct = searchCompanies(index, {
      query: '@@@###',
      state: 'ALL',
      status: 'ALL',
    })
    expect(punct.isQueryEmpty).toBe(false)
    expect(punct.results).toHaveLength(0)
    expect(punct.suggestions.length).toBeGreaterThan(0)

    const gibberish = searchCompanies(index, {
      query: 'zzzzqwertypoiuy',
      state: 'ALL',
      status: 'ALL',
    })
    expect(gibberish.results).toHaveLength(0)
    expect(gibberish.suggestions.length).toBeGreaterThan(0)
  })

  it('handles very long inputs safely and sets isTruncatedLongQuery', () => {
    const longInput = 'Chandika Textiles '.repeat(25)
    const start = performance.now()
    const res = searchCompanies(index, {
      query: longInput,
      state: 'ALL',
      status: 'ALL',
    })
    const elapsed = performance.now() - start
    expect(res.isTruncatedLongQuery).toBe(true)
    expect(res.results.length).toBeGreaterThan(0)
    expect(elapsed).toBeLessThan(200)
  })
})

describe('Formatting & CIN parsing helpers', () => {
  it('formats INR in Crores and Lakhs accurately', () => {
    expect(formatInrCompact(14200000)).toBe('₹1.42 Cr')
    expect(formatInrCompact(8300000)).toBe('₹83.00 L')
    expect(formatInrExact(14200000)).toBe('₹1,42,00,000')
    expect(formatIncorporationDate('2023-07-22')).toBe('22 Jul 2023')
  })

  it('parses a 21-digit CIN into structured MCA segments', () => {
    const parsed = parseCin('U63241UP2023PTC100000')
    expect(parsed.isValidFormat).toBe(true)
    expect(parsed.listingStatus).toBe('Unlisted (U)')
    expect(parsed.rocStateCode).toBe('UP')
    expect(parsed.incorporationYear).toBe('2023')
    expect(parsed.companyClass).toBe('Private Limited (PTC)')
    expect(parsed.registrationNumber).toBe('100000')
  })
})
