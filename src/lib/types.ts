export type CompanyStatus =
  | 'Active'
  | 'Strike Off'
  | 'Amalgamated'
  | 'Under Liquidation'

export interface Company {
  companyNumber: string
  name: string
  oldName: string | null
  state: string
  incorporated: string
  incorporatedIso: string
  incorporatedYear: number
  status: CompanyStatus | string
  paidUpCapitalInr: number
  entityType: string
}

export type MatchSource =
  | 'cin-exact'
  | 'cin-partial'
  | 'cin-fuzzy'
  | 'name-exact'
  | 'name-prefix'
  | 'name-substring'
  | 'name-fuzzy'
  | 'old-name-exact'
  | 'old-name-substring'
  | 'old-name-fuzzy'
  | 'browse'

export interface SearchMatch {
  company: Company
  score: number
  matchSource: MatchSource
  matchLabel: string
  matchedTerms: string[]
  isFuzzyMatch: boolean
}

export type SortOption =
  | 'relevance'
  | 'name-asc'
  | 'capital-desc'
  | 'capital-asc'
  | 'incorporated-desc'
  | 'incorporated-asc'

export type SearchScope = 'all' | 'name' | 'cin'

export interface SearchFilters {
  query: string
  state: string // 'ALL' or exact state name
  status: string // 'ALL' or exact status name
  sortBy?: SortOption
  scope?: SearchScope
}

export interface SearchSuggestion {
  label: string
  query: string
  reason: string
}

export interface SearchResponse {
  results: SearchMatch[]
  totalQueryMatches: number
  totalDatasetCount: number
  normalizedQuery: string
  isQueryEmpty: boolean
  isTruncatedLongQuery: boolean
  hasActiveFilters: boolean
  stateCounts: Record<string, number>
  statusCounts: Record<string, number>
  suggestions: SearchSuggestion[]
}
