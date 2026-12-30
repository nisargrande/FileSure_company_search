import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Filter,
  GitCompareArrows,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import companiesData from './data/companies.json'
import type { Company, SearchScope, SortOption } from './lib/types'
import { buildSearchIndex, MAX_QUERY_LENGTH, searchCompanies } from './lib/search'
import { FileSureLogo } from './components/FileSureLogo'
import { CompanyTable } from './components/CompanyTable'
import { CompanyCard } from './components/CompanyCard'
import { CompanyDetailModal } from './components/CompanyDetailModal'
import { CompareModal } from './components/CompareModal'

const COMPANIES = companiesData as Company[]
const PAGE_SIZE = 20

const ALL_STATES = [...new Set(COMPANIES.map((c) => c.state))].sort()
const ALL_STATUSES = ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation']

const QUICK_EXAMPLES = [
  { label: 'Chandika Textiles', hint: 'near-twins' },
  { label: 'Everline Foods', hint: 'old name' },
  { label: 'Vasundhara Chemicals', hint: 'typo' },
  { label: '100137', hint: 'CIN' },
]

const SCOPE_OPTIONS: Array<{ value: SearchScope; label: string }> = [
  { value: 'all', label: 'All Fields' },
  { value: 'name', label: 'Name & Old Name' },
  { value: 'cin', label: 'CIN / Number' },
]

export function App() {
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<SearchScope>('all')
  const [stateFilter, setStateFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<SortOption>('relevance')
  const [page, setPage] = useState(1)

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null)
  const [compareList, setCompareList] = useState<Company[]>([])
  const [isCompareOpen, setIsCompareOpen] = useState(false)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const resultsSectionRef = useRef<HTMLDivElement>(null)

  const searchIndex = useMemo(() => buildSearchIndex(COMPANIES), [])

  const nameFrequency = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const c of COMPANIES) {
      counts[c.name] = (counts[c.name] || 0) + 1
    }
    return counts
  }, [])

  const searchResponse = useMemo(
    () =>
      searchCompanies(searchIndex, {
        query,
        state: stateFilter,
        status: statusFilter,
        sortBy,
        scope,
      }),
    [searchIndex, query, stateFilter, statusFilter, sortBy, scope]
  )

  // Reset to page 1 when search parameters change
  useEffect(() => {
    setPage(1)
  }, [query, stateFilter, statusFilter, sortBy, scope])

  // Keyboard shortcut: "/" focuses search and scrolls input into view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName
      if (
        e.key === '/' &&
        tag !== 'INPUT' &&
        tag !== 'TEXTAREA' &&
        tag !== 'SELECT' &&
        !selectedCompany &&
        !isCompareOpen
      ) {
        e.preventDefault()
        window.scrollTo({ top: 0, behavior: 'smooth' })
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedCompany, isCompareOpen])

  const totalResults = searchResponse.results.length
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedResults = searchResponse.results.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  const statusTotal = Object.values(searchResponse.statusCounts).reduce(
    (acc, n) => acc + n,
    0
  )

  const handleToggleCompare = (company: Company) => {
    setCompareList((prev) => {
      const exists = prev.some((c) => c.companyNumber === company.companyNumber)
      if (exists) {
        return prev.filter((c) => c.companyNumber !== company.companyNumber)
      }
      if (prev.length >= 3) return prev
      return [...prev, company]
    })
  }

  const handleResetFiltersOnly = () => {
    setStateFilter('ALL')
    setStatusFilter('ALL')
  }

  const handleResetAll = () => {
    setQuery('')
    setScope('all')
    setStateFilter('ALL')
    setStatusFilter('ALL')
    setSortBy('relevance')
    searchInputRef.current?.focus()
  }

  const applySuggestion = (nextQuery: string, nextScope: SearchScope = 'all') => {
    setScope(nextScope)
    setQuery(nextQuery)
    searchInputRef.current?.focus()
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAFAFC] text-slate-900">
      {/* Top Navbar — matching filesure.in */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault()
                handleResetAll()
              }}
              className="focus:outline-none focus:ring-2 focus:ring-[#9242BD]/30 rounded-md"
              title="Reset search and return to FileSure home"
            >
              <FileSureLogo />
            </a>

            <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-slate-600">
              <button
                type="button"
                onClick={() => {
                  handleResetAll()
                }}
                className="text-slate-900 font-semibold hover:text-[#9242BD] transition-colors"
              >
                Company Search
              </button>
              <button
                type="button"
                onClick={() => applySuggestion('Chandika Textiles', 'all')}
                className="hover:text-[#9242BD] transition-colors"
              >
                Near-Twins
              </button>
              <button
                type="button"
                onClick={() => applySuggestion('Everline Foods', 'name')}
                className="hover:text-[#9242BD] transition-colors"
              >
                Old Name Lookup
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' })
                searchInputRef.current?.focus()
              }}
              title="Press / anywhere to jump to search"
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 hover:border-[#d5b3e8] hover:text-slate-800 transition-colors"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>Search</span>
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                /
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#9242BD] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#7D34A8] transition-colors"
            >
              {COMPANIES.length} Companies
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section — matching filesure.in '+' grid & purple/peach gradient */}
      <section className="filesure-hero-bg border-b border-slate-200/80">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-10 pb-9 sm:pt-12 sm:pb-11 text-center">
          <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-[#131B2E] leading-[1.15]">
            India’s company filings,{' '}
            <span className="text-[#9242BD]">analysed.</span>
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed">
            Know any company before you deal with it. Search by registered name, former name,
            or 21-digit CIN — even with spelling mistakes — and tell near-twins apart.
          </p>

          {/* Signature Two-Tier FileSure Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-7 max-w-2xl mx-auto rounded-2xl border border-[#e2cceb] bg-white shadow-[0_10px_30px_-10px_rgba(146,66,189,0.16)] overflow-hidden text-left"
          >
            {/* Top Strip: Search for radio options */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs">
              <span className="text-slate-500 font-medium">Search for:</span>
              <div className="flex flex-wrap items-center gap-4" role="radiogroup" aria-label="Search scope">
                {SCOPE_OPTIONS.map((opt) => {
                  const selected = scope === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setScope(opt.value)}
                      className={`inline-flex items-center gap-1.5 font-medium transition-colors ${
                        selected ? 'text-slate-900 font-semibold' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#9242BD] bg-white'
                            : 'border-slate-300 bg-white'
                        }`}
                        aria-hidden="true"
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-[#9242BD]" />}
                      </span>
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Bottom Row: Input + Purple Search Button */}
            <div className="flex items-center gap-2 p-2 sm:p-2.5 bg-white">
              <div className="relative flex-1 flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && query) {
                      setQuery('')
                    }
                  }}
                  placeholder={
                    scope === 'cin'
                      ? 'Enter 21-digit CIN, ROC code, or 6-digit registration no. (e.g. 100137)…'
                      : scope === 'name'
                        ? 'Enter registered or former company name (typos OK)…'
                        : 'Company name, former name, or 21-digit CIN (typos OK)…'
                  }
                  aria-label="Search companies by name, old name, or CIN"
                  className="w-full bg-transparent py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {query.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      searchInputRef.current?.focus()
                    }}
                    aria-label="Clear search query"
                    className="absolute right-1 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <kbd
                    className="pointer-events-none hidden sm:inline-flex absolute right-2 items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-400"
                    title="Press / to focus search"
                  >
                    /
                  </kbd>
                )}
              </div>

              <button
                type="submit"
                className="shrink-0 rounded-xl bg-[#9242BD] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#7D34A8] transition-colors shadow-xs"
              >
                Search
              </button>
            </div>
          </form>

          {/* Try Chips — matching screenshot 1 */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Try</span>
            {QUICK_EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => applySuggestion(ex.label)}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:border-[#d5b3e8] hover:text-[#7D34A8] transition-colors"
                title={`Try ${ex.hint} search`}
              >
                {ex.label}
              </button>
            ))}
          </div>

          {/* Helper line below Try chips — matching screenshot 1 */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Need to tell similar companies apart?</span>
            <button
              type="button"
              onClick={() => {
                applySuggestion('Chandika Textiles')
                resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#9242BD] hover:text-[#7D34A8]"
            >
              Inspect near-twins <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
              No sign-in needed
            </span>
          </div>

          {/* Long Query Warning Banner */}
          {searchResponse.isTruncatedLongQuery && (
            <div
              role="status"
              className="mt-4 max-w-2xl mx-auto flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-left text-xs text-amber-900"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
              <span>
                Long input detected ({query.trim().length} characters). Matching uses the first{' '}
                <strong>{MAX_QUERY_LENGTH} characters</strong> to keep results instant — try entering just the company name or 21-digit CIN.
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Main Dashboard Container — inspired by screenshot 2 */}
      <main
        ref={resultsSectionRef}
        className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8"
      >
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Card Header + Filter Pills Row */}
          <div className="border-b border-slate-200 px-4 sm:px-5 py-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Corporate Registry Directory
                </h2>
                <p className="text-xs text-slate-500">
                  Filter by MCA status and ROC state, or click any row to inspect Master Data &amp; CIN details.
                </p>
              </div>
              {(query.trim().length > 0 || searchResponse.hasActiveFilters || scope !== 'all') && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-[#e3cef0] hover:text-[#7D34A8] hover:bg-[#f6effb]/60 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset all
                </button>
              )}
            </div>

            {/* Filter Pills Row (matching screenshot 2's pill dropdowns) */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Status pills */}
              <div
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                role="group"
                aria-label="Filter by company status"
              >
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === 'ALL'
                      ? 'border-[#131B2E] bg-[#131B2E] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  All Statuses ({statusTotal})
                </button>
                {ALL_STATUSES.map((st) => {
                  const count = searchResponse.statusCounts[st] || 0
                  const active = statusFilter === st
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(active ? 'ALL' : st)}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#9242BD] bg-[#9242BD] text-white'
                          : count === 0
                            ? 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-[#d5b3e8] hover:bg-[#f6effb]/50'
                      }`}
                    >
                      {st} ({count})
                    </button>
                  )
                })}
              </div>

              {/* State Pill Dropdown */}
              <select
                aria-label="Filter by ROC state"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:border-[#9242BD] focus:outline-none ${
                  stateFilter !== 'ALL'
                    ? 'border-[#9242BD] bg-[#f6effb] text-[#7D34A8]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <option value="ALL">State: All ({ALL_STATES.length})</option>
                {ALL_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st} ({searchResponse.stateCounts[st] || 0})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table Controls Strip (matching screenshot 2's count + pagination + sort bar) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/50 px-4 sm:px-5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-800">
                {totalResults.toLocaleString('en-IN')}{' '}
                <span className="font-normal text-slate-500">
                  {totalResults === 1 ? 'company' : 'companies'}
                </span>
              </span>
              {searchResponse.hasActiveFilters &&
                !searchResponse.isQueryEmpty &&
                searchResponse.totalQueryMatches > totalResults && (
                  <span className="text-slate-400">
                    ({searchResponse.totalQueryMatches} total across India)
                  </span>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {totalPages > 1 && (
                <div className="flex items-center gap-1.5 text-slate-600">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-1 text-xs">
                    Page <strong className="text-slate-900">{safePage}</strong> of{' '}
                    <strong className="text-slate-900">{totalPages}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <select
                aria-label="Sort results"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#9242BD] focus:outline-none"
              >
                <option value="relevance">Best match</option>
                <option value="name-asc">Name (A → Z)</option>
                <option value="capital-desc">Capital: High → Low</option>
                <option value="capital-asc">Capital: Low → High</option>
                <option value="incorporated-desc">Newest first</option>
                <option value="incorporated-asc">Oldest first</option>
              </select>
            </div>
          </div>

          {/* Results Table (Desktop) & Cards (Mobile) OR Empty States */}
          {pagedResults.length > 0 ? (
            <>
              <CompanyTable
                matches={pagedResults}
                nameFrequency={nameFrequency}
                compareList={compareList}
                onSelect={setSelectedCompany}
                onToggleCompare={handleToggleCompare}
              />

              {/* Mobile Card Stack */}
              <div className="md:hidden p-3 space-y-3 bg-slate-50/50">
                {pagedResults.map((match) => (
                  <CompanyCard
                    key={match.company.companyNumber}
                    match={match}
                    nearTwinCount={nameFrequency[match.company.name] || 1}
                    isCompared={compareList.some(
                      (c) => c.companyNumber === match.company.companyNumber
                    )}
                    compareDisabled={compareList.length >= 3}
                    onSelect={setSelectedCompany}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>

              {/* Bottom Pagination Bar */}
              {totalPages > 1 && (
                <nav
                  aria-label="Search results pagination"
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 sm:px-5 py-3 text-xs"
                >
                  <span className="text-slate-500">
                    Showing{' '}
                    <strong className="text-slate-800">
                      {(safePage - 1) * PAGE_SIZE + 1}–
                      {Math.min(safePage * PAGE_SIZE, totalResults)}
                    </strong>{' '}
                    of <strong className="text-slate-800">{totalResults}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1))
                        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                      }}
                      disabled={safePage <= 1}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPage((p) => Math.min(totalPages, p + 1))
                        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                      }}
                      disabled={safePage >= totalPages}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          ) : searchResponse.totalQueryMatches > 0 ? (
            /* Case A: Matches exist, but active State/Status filters hid them */
            <div className="p-8 sm:p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f6effb] text-[#9242BD]">
                <Filter className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base sm:text-lg font-semibold text-slate-900">
                No matches with the selected filters
              </h3>
              <p className="mt-1.5 max-w-md mx-auto text-sm text-slate-600">
                {query.trim() ? (
                  <>
                    No results for <strong className="text-slate-800">“{query.trim()}”</strong>
                  </>
                ) : (
                  'No companies match'
                )}{' '}
                {stateFilter !== 'ALL' && (
                  <>
                    in <strong className="text-slate-800">{stateFilter}</strong>
                  </>
                )}{' '}
                {statusFilter !== 'ALL' && (
                  <>
                    with status <strong className="text-slate-800">{statusFilter}</strong>
                  </>
                )}
                . However,{' '}
                <strong className="text-[#9242BD]">
                  {searchResponse.totalQueryMatches}{' '}
                  {searchResponse.totalQueryMatches === 1 ? 'company matches' : 'companies match'}
                </strong>{' '}
                across other states or statuses.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleResetFiltersOnly}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#9242BD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7D34A8] transition-colors"
                >
                  Show all {searchResponse.totalQueryMatches} matches
                </button>
                {query.trim() && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Reset everything
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Case B: Truly nothing matched the query */
            <div className="p-8 sm:p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <SearchX className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base sm:text-lg font-semibold text-slate-900">
                No matching companies found
              </h3>
              <p className="mt-1.5 max-w-lg mx-auto text-sm text-slate-600">
                We couldn’t find any company matching{' '}
                <strong className="text-slate-800 break-all">
                  “{query.trim().slice(0, 80)}
                  {query.trim().length > 80 ? '…' : ''}”
                </strong>{' '}
                {scope === 'cin'
                  ? 'in CIN / registration numbers.'
                  : scope === 'name'
                    ? 'in current or former company names.'
                    : 'across current names, former names, or 21-digit CIN numbers.'}
              </p>

              {/* What to try next */}
              <div className="mt-6 max-w-lg mx-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-600 space-y-1.5">
                <div className="font-semibold text-slate-800">What to try next:</div>
                <ul className="list-disc pl-4 space-y-1">
                  {scope !== 'all' && (
                    <li>
                      Switch search scope back to{' '}
                      <button
                        type="button"
                        onClick={() => setScope('all')}
                        className="font-semibold text-[#9242BD] underline"
                      >
                        All Fields
                      </button>
                    </li>
                  )}
                  <li>
                    Search only the core brand word (e.g.{' '}
                    <code className="font-mono text-slate-800">Kaveriya</code> instead of full legal suffix)
                  </li>
                  <li>
                    Try the company’s <strong>former name</strong> if it underwent a name change
                  </li>
                  <li>
                    Enter a <strong>21-digit CIN</strong> or its last{' '}
                    <strong>6-digit registration number</strong> (e.g.{' '}
                    <code className="font-mono text-slate-800">100137</code>)
                  </li>
                </ul>
              </div>

              {/* Did you mean / Suggested searches */}
              {searchResponse.suggestions.length > 0 && (
                <div className="mt-5">
                  <div className="text-xs font-medium text-slate-500 mb-2 flex items-center justify-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-[#9242BD]" aria-hidden="true" />
                    Did you mean one of these?
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {searchResponse.suggestions.map((sug) => (
                      <button
                        key={sug.query}
                        type="button"
                        onClick={() => applySuggestion(sug.query, 'all')}
                        title={sug.reason}
                        className="rounded-full border border-[#e3cef0] bg-[#f6effb] px-3.5 py-1.5 text-xs font-medium text-[#7D34A8] hover:bg-[#ecdaf8] transition-colors"
                      >
                        {sug.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Clear search &amp; browse all 600 companies
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Sticky Comparison Tray when user selects companies */}
      {compareList.length > 0 && (
        <div className="sticky bottom-4 z-40 mx-auto w-full max-w-2xl px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#4c1d69] bg-[#131B2E] px-4 py-3 text-white shadow-xl">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <GitCompareArrows className="h-4 w-4 text-[#c88ce8] shrink-0" aria-hidden="true" />
              <span>
                <strong>{compareList.length}</strong>{' '}
                {compareList.length === 1 ? 'entity' : 'entities'} selected for comparison
                <span className="hidden sm:inline text-slate-400"> (max 3)</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareList([])}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setIsCompareOpen(true)}
                className="rounded-lg bg-[#9242BD] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7D34A8] transition-colors"
              >
                Compare Side-by-Side
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <FileSureLogo className="scale-90 origin-left" />
            <span className="text-slate-400">· Corporate Master Data Search</span>
          </div>
          <div>
            600 synthetic Indian company records · Instant client-side fuzzy &amp; CIN search
          </div>
        </div>
      </footer>

      {/* Modals */}
      <CompanyDetailModal
        company={selectedCompany}
        allCompanies={COMPANIES}
        onClose={() => setSelectedCompany(null)}
        onSelectCompany={(c) => setSelectedCompany(c)}
      />

      <CompareModal
        companies={compareList}
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        onRemove={(cin) =>
          setCompareList((prev) => {
            const next = prev.filter((c) => c.companyNumber !== cin)
            if (next.length === 0) setIsCompareOpen(false)
            return next
          })
        }
      />
    </div>
  )
}

export default App
