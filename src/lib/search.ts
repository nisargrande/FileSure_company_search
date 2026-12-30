import type {
  Company,
  MatchSource,
  SearchFilters,
  SearchMatch,
  SearchResponse,
  SearchSuggestion,
  SortOption,
} from './types'

export const MAX_QUERY_LENGTH = 120
const MAX_TOKENS = 10

const TOKEN_ALIASES: Record<string, string> = {
  pvt: 'private',
  pv: 'private',
  ltd: 'limited',
  lmtd: 'limited',
  co: 'company',
  corp: 'corporation',
  ind: 'india',
}

const GENERIC_LEGAL_TOKENS = new Set([
  'private',
  'limited',
  'india',
  'company',
  'corporation',
  'llp',
  'and',
])

const STATE_ALIASES: Record<string, string> = {
  delhi: 'Delhi',
  dl: 'Delhi',
  gujarat: 'Gujarat',
  gj: 'Gujarat',
  karnataka: 'Karnataka',
  ka: 'Karnataka',
  kerala: 'Kerala',
  kl: 'Kerala',
  maharashtra: 'Maharashtra',
  mh: 'Maharashtra',
  rajasthan: 'Rajasthan',
  rj: 'Rajasthan',
  'tamil nadu': 'Tamil Nadu',
  tamilnadu: 'Tamil Nadu',
  tn: 'Tamil Nadu',
  telangana: 'Telangana',
  tg: 'Telangana',
  ts: 'Telangana',
  'uttar pradesh': 'Uttar Pradesh',
  uttarpradesh: 'Uttar Pradesh',
  up: 'Uttar Pradesh',
  'west bengal': 'West Bengal',
  westbengal: 'West Bengal',
  wb: 'West Bengal',
}

/**
 * Optimal string alignment (Damerau-Levenshtein) distance with early exit.
 * Treats adjacent character transpositions (e.g. "Chnadika" vs "Chandika") as 1 edit.
 */
export function damerauLevenshtein(a: string, b: string, maxDist = 4): number {
  const lenA = a.length
  const lenB = b.length
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1
  if (a === b) return 0
  if (lenA === 0) return lenB
  if (lenB === 0) return lenA

  // Guard against overly long inputs
  if (lenA > 48 || lenB > 48) return maxDist + 1

  const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
    new Array<number>(lenB + 1).fill(0)
  )

  for (let i = 0; i <= lenA; i++) dp[i][0] = i
  for (let j = 0; j <= lenB; j++) dp[0][j] = j

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let val = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      )
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1) // transposition
      }
      dp[i][j] = val
    }
  }

  return dp[lenA][lenB]
}

/**
 * Normalizes a company name or search query: lowercase, strip punctuation,
 * expand common Indian corporate abbreviations (Pvt -> Private, Ltd -> Limited).
 */
export function normalizeText(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return ''

  return cleaned
    .split(' ')
    .map((tok) => TOKEN_ALIASES[tok] ?? tok)
    .join(' ')
}

/**
 * Lightweight phonetic key for English + Indian corporate brand roots
 * (e.g. "Zefirus" -> "zephyrus", "Orkidale" -> "orchidale", "Arohan" -> "aarohan").
 */
export function phoneticKey(token: string): string {
  if (!token) return ''
  return token
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/ch/g, 'k')
    .replace(/qu/g, 'kw')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/y/g, 'i')
    .replace(/w/g, 'v')
    .replace(/(.)\1+/g, '$1')
}

interface IndexedCompany {
  company: Company
  cinUpper: string
  cinRegSuffix: string
  normName: string
  spacelessName: string
  nameTokens: string[]
  namePhoneticTokens: string[]
  normOldName: string | null
  spacelessOldName: string | null
  oldNameTokens: string[]
  oldNamePhoneticTokens: string[]
  normState: string
}

export function buildSearchIndex(companies: Company[]): IndexedCompany[] {
  return companies.map((company) => {
    const normName = normalizeText(company.name)
    const nameTokens = normName ? normName.split(' ') : []
    const normOldName = company.oldName ? normalizeText(company.oldName) : null
    const oldNameTokens = normOldName ? normOldName.split(' ') : []

    return {
      company,
      cinUpper: company.companyNumber.toUpperCase(),
      cinRegSuffix: company.companyNumber.slice(15),
      normName,
      spacelessName: normName.replace(/\s+/g, ''),
      nameTokens,
      namePhoneticTokens: nameTokens.map(phoneticKey),
      normOldName,
      spacelessOldName: normOldName ? normOldName.replace(/\s+/g, '') : null,
      oldNameTokens,
      oldNamePhoneticTokens: oldNameTokens.map(phoneticKey),
      normState: normalizeText(company.state),
    }
  })
}

function allowedMaxEdit(len: number): number {
  if (len <= 2) return 0
  if (len <= 4) return 1
  if (len <= 9) return 2
  return 3
}

interface TokenMatchScore {
  score: number
  isFuzzy: boolean
  matchedTargetToken: string
}

function scoreTokenPair(
  qTok: string,
  qPhonetic: string,
  tTok: string,
  tPhonetic: string
): TokenMatchScore {
  if (qTok === tTok) {
    return { score: 1.0, isFuzzy: false, matchedTargetToken: tTok }
  }

  // Prefix match (e.g. "kaver" -> "kaveriya")
  if (qTok.length >= 3 && tTok.startsWith(qTok)) {
    const ratio = 0.85 + 0.1 * (qTok.length / tTok.length)
    return { score: ratio, isFuzzy: false, matchedTargetToken: tTok }
  }

  // Substring match for longer query tokens (e.g. "peak" -> "bluepeak")
  if (qTok.length >= 4 && tTok.includes(qTok)) {
    const ratio = 0.76 + 0.1 * (qTok.length / tTok.length)
    return { score: ratio, isFuzzy: false, matchedTargetToken: tTok }
  }

  // Check Damerau-Levenshtein edit distance
  const maxDist = allowedMaxEdit(Math.max(qTok.length, tTok.length))
  if (maxDist > 0) {
    const dist = damerauLevenshtein(qTok, tTok, maxDist)
    if (dist <= maxDist) {
      const maxLen = Math.max(qTok.length, tTok.length)
      const sim = 1 - dist / maxLen
      // Require strong similarity so short words don't match unrelated words
      const minSim = qTok.length <= 4 ? 0.65 : 0.56
      if (sim >= minSim) {
        return {
          score: 0.55 + sim * 0.3,
          isFuzzy: true,
          matchedTargetToken: tTok,
        }
      }
    }
  }

  // Phonetic fallback (e.g. "zefirus" -> "zephyrus", "orkidale" -> "orchidale")
  if (qTok.length >= 4 && tTok.length >= 4) {
    if (qPhonetic === tPhonetic) {
      return { score: 0.82, isFuzzy: true, matchedTargetToken: tTok }
    }
    const pDist = damerauLevenshtein(qPhonetic, tPhonetic, 1)
    if (pDist <= 1 && Math.max(qPhonetic.length, tPhonetic.length) >= 5) {
      return { score: 0.7, isFuzzy: true, matchedTargetToken: tTok }
    }
  }

  return { score: 0, isFuzzy: false, matchedTargetToken: '' }
}

interface TextFieldEval {
  score: number
  matchSource: MatchSource
  isFuzzy: boolean
  matchedTerms: string[]
}

function evaluateTextField(
  normQuery: string,
  spacelessQuery: string,
  queryTokens: string[],
  coreQueryTokens: string[],
  targetNorm: string,
  targetSpaceless: string,
  targetTokens: string[],
  targetPhonetics: string[],
  targetStateNorm: string,
  isOldName: boolean
): TextFieldEval | null {
  if (!targetNorm || !normQuery) return null

  const exactSource: MatchSource = isOldName ? 'old-name-exact' : 'name-exact'
  const prefixSource: MatchSource = isOldName ? 'old-name-substring' : 'name-prefix'
  const subSource: MatchSource = isOldName ? 'old-name-substring' : 'name-substring'
  const fuzzySource: MatchSource = isOldName ? 'old-name-fuzzy' : 'name-fuzzy'

  const baseBonus = isOldName ? 0 : 28

  // 1. Exact full match
  if (targetNorm === normQuery || targetSpaceless === spacelessQuery) {
    return {
      score: 940 + baseBonus,
      matchSource: exactSource,
      isFuzzy: false,
      matchedTerms: targetTokens,
    }
  }

  // 2. Prefix match
  if (
    targetNorm.startsWith(normQuery) ||
    (spacelessQuery.length >= 4 && targetSpaceless.startsWith(spacelessQuery))
  ) {
    const tightness = Math.min(1, normQuery.length / targetNorm.length)
    return {
      score: 860 + baseBonus + Math.round(tightness * 35),
      matchSource: prefixSource,
      isFuzzy: false,
      matchedTerms: queryTokens,
    }
  }

  // 3. Contiguous substring match
  if (
    normQuery.length >= 3 &&
    (targetNorm.includes(normQuery) ||
      (spacelessQuery.length >= 4 && targetSpaceless.includes(spacelessQuery)))
  ) {
    const tightness = Math.min(1, normQuery.length / targetNorm.length)
    return {
      score: 800 + baseBonus + Math.round(tightness * 35),
      matchSource: subSource,
      isFuzzy: false,
      matchedTerms: queryTokens,
    }
  }

  // 4. Token-level & fuzzy matching
  const effectiveCoreTokens =
    coreQueryTokens.length > 0 ? coreQueryTokens : queryTokens

  // Also allow adjacent merged tokens in query (e.g. ["blue", "peak"] -> "bluepeak")
  const mergedCandidates: string[] = [...effectiveCoreTokens]
  if (effectiveCoreTokens.length === 2) {
    mergedCandidates.push(effectiveCoreTokens[0] + effectiveCoreTokens[1])
  }

  let matchedCoreCount = 0
  let totalCoreScore = 0
  let anyFuzzy = false
  const matchedTerms = new Set<string>()
  let stateMatchedInQuery = false

  for (const qt of effectiveCoreTokens) {
    const qPhonetic = phoneticKey(qt)
    let best: TokenMatchScore = { score: 0, isFuzzy: false, matchedTargetToken: '' }

    for (let i = 0; i < targetTokens.length; i++) {
      const candidate = scoreTokenPair(
        qt,
        qPhonetic,
        targetTokens[i],
        targetPhonetics[i]
      )
      if (candidate.score > best.score) {
        best = candidate
      }
    }

    // Check if token refers to the company's state (e.g. "Chandika Textiles Karnataka")
    if (best.score < 0.65 && effectiveCoreTokens.length >= 2) {
      const mappedState = STATE_ALIASES[qt]
      const stateWords = targetStateNorm.split(' ')
      const isStateToken =
        (mappedState && normalizeText(mappedState) === targetStateNorm) ||
        stateWords.some((sw) => sw.length >= 4 && damerauLevenshtein(qt, sw, 1) <= 1)

      if (isStateToken) {
        stateMatchedInQuery = true
        matchedCoreCount += 1
        totalCoreScore += 0.9
        matchedTerms.add(targetStateNorm)
        continue
      }
    }

    if (best.score >= 0.52) {
      matchedCoreCount += 1
      totalCoreScore += best.score
      if (best.isFuzzy) anyFuzzy = true
      if (best.matchedTargetToken) matchedTerms.add(best.matchedTargetToken)
    }
  }

  // Fallback check for split brand names like "Blue Peak" -> "Bluepeak"
  if (matchedCoreCount < effectiveCoreTokens.length && mergedCandidates.length > effectiveCoreTokens.length) {
    const merged = mergedCandidates[mergedCandidates.length - 1]
    const mergedPhonetic = phoneticKey(merged)
    for (let i = 0; i < targetTokens.length; i++) {
      const res = scoreTokenPair(merged, mergedPhonetic, targetTokens[i], targetPhonetics[i])
      if (res.score >= 0.68) {
        matchedCoreCount = effectiveCoreTokens.length
        totalCoreScore = effectiveCoreTokens.length * res.score
        anyFuzzy = res.isFuzzy
        matchedTerms.clear()
        matchedTerms.add(res.matchedTargetToken)
        break
      }
    }
  }

  // Require strong token coverage so partial noise doesn't flood results
  const requiredMatches =
    effectiveCoreTokens.length <= 2
      ? effectiveCoreTokens.length
      : effectiveCoreTokens.length - 1

  if (matchedCoreCount < requiredMatches || matchedCoreCount === 0) {
    return null
  }

  // Prevent pure state-only match from passing if no company name token matched
  if (stateMatchedInQuery && matchedCoreCount === 1 && effectiveCoreTokens.length > 1) {
    return null
  }

  const avgCoreScore = totalCoreScore / effectiveCoreTokens.length
  const coverageRatio = matchedCoreCount / effectiveCoreTokens.length

  // Score generic legal tokens (private, limited, india) as a small tie-breaker
  let legalBonus = 0
  const legalQueryTokens = queryTokens.filter((t) => GENERIC_LEGAL_TOKENS.has(t))
  if (legalQueryTokens.length > 0 && coreQueryTokens.length > 0) {
    let legalMatches = 0
    for (const lt of legalQueryTokens) {
      if (targetTokens.includes(lt)) legalMatches += 1
    }
    legalBonus = Math.round((legalMatches / legalQueryTokens.length) * 18)
  }

  // Bonus when query matches a higher fraction of the target's core tokens
  const targetCoreTokens = targetTokens.filter((t) => !GENERIC_LEGAL_TOKENS.has(t))
  const targetPrecision =
    targetCoreTokens.length > 0
      ? Math.min(1, matchedCoreCount / targetCoreTokens.length)
      : 0.5

  const rawScore =
    (anyFuzzy ? 560 : 720) +
    baseBonus +
    Math.round(avgCoreScore * 110) +
    Math.round(coverageRatio * 40) +
    Math.round(targetPrecision * 25) +
    legalBonus

  return {
    score: rawScore,
    matchSource: anyFuzzy ? fuzzySource : subSource,
    isFuzzy: anyFuzzy,
    matchedTerms: [...matchedTerms],
  }
}

function evaluateCin(
  rawQueryUpper: string,
  indexed: IndexedCompany
): TextFieldEval | null {
  const cinQuery = rawQueryUpper.replace(/[^A-Z0-9]/g, '')
  if (cinQuery.length < 3) return null

  const { cinUpper, cinRegSuffix } = indexed

  if (cinUpper === cinQuery) {
    return {
      score: 1000,
      matchSource: 'cin-exact',
      isFuzzy: false,
      matchedTerms: [cinUpper],
    }
  }

  const hasDigits = /\d/.test(cinQuery)
  const looksLikeCinPrefix =
    /^[UL]\d{2,}/.test(cinQuery) ||
    /^(PTC|PLC)$/.test(cinQuery) ||
    /^[A-Z]{2}\d{4}/.test(cinQuery)

  if ((hasDigits || looksLikeCinPrefix) && cinUpper.includes(cinQuery)) {
    const coverage = cinQuery.length / cinUpper.length
    return {
      score: 890 + Math.round(coverage * 70),
      matchSource: 'cin-partial',
      isFuzzy: false,
      matchedTerms: [cinQuery],
    }
  }

  // Typo in 6-digit registration suffix (e.g. "100173" instead of "100137")
  if (/^\d{5,7}$/.test(cinQuery)) {
    const dist = damerauLevenshtein(cinQuery, cinRegSuffix, 1)
    if (dist <= 1) {
      return {
        score: 770,
        matchSource: 'cin-fuzzy',
        isFuzzy: true,
        matchedTerms: [cinRegSuffix],
      }
    }
  }

  // Typo in full or near-full CIN (e.g. "U63241UP2023PTC100001")
  if (hasDigits && cinQuery.length >= 10) {
    const maxDist = cinQuery.length >= 18 ? 2 : 1
    const dist = damerauLevenshtein(cinQuery, cinUpper, maxDist)
    if (dist <= maxDist) {
      return {
        score: 810 - dist * 35,
        matchSource: 'cin-fuzzy',
        isFuzzy: true,
        matchedTerms: [cinUpper],
      }
    }
  }

  return null
}

function formatMatchLabel(source: MatchSource): string {
  switch (source) {
    case 'cin-exact':
      return 'Exact CIN match'
    case 'cin-partial':
      return 'Matched CIN'
    case 'cin-fuzzy':
      return 'Similar CIN'
    case 'name-exact':
      return 'Exact name match'
    case 'name-prefix':
      return 'Starts with query'
    case 'name-substring':
      return 'Matched name'
    case 'name-fuzzy':
      return 'Fuzzy name match'
    case 'old-name-exact':
      return 'Exact former name'
    case 'old-name-substring':
      return 'Matched former name'
    case 'old-name-fuzzy':
      return 'Fuzzy former name'
    case 'browse':
      return 'Registry record'
  }
}

function sortMatches(matches: SearchMatch[], sortBy: SortOption): SearchMatch[] {
  const copy = [...matches]
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'name-asc':
        return (
          a.company.name.localeCompare(b.company.name) ||
          a.company.state.localeCompare(b.company.state)
        )
      case 'capital-desc':
        return (
          b.company.paidUpCapitalInr - a.company.paidUpCapitalInr ||
          b.score - a.score
        )
      case 'capital-asc':
        return (
          a.company.paidUpCapitalInr - b.company.paidUpCapitalInr ||
          b.score - a.score
        )
      case 'incorporated-desc':
        return (
          b.company.incorporatedIso.localeCompare(a.company.incorporatedIso) ||
          b.score - a.score
        )
      case 'incorporated-asc':
        return (
          a.company.incorporatedIso.localeCompare(b.company.incorporatedIso) ||
          b.score - a.score
        )
      case 'relevance':
      default:
        return (
          b.score - a.score ||
          a.company.name.localeCompare(b.company.name) ||
          a.company.companyNumber.localeCompare(b.company.companyNumber)
        )
    }
  })
  return copy
}

function buildSuggestions(
  normQuery: string,
  index: IndexedCompany[]
): SearchSuggestion[] {
  if (!normQuery) {
    return [
      { label: 'Chandika Textiles', query: 'Chandika Textiles', reason: 'Compare near-twins across states' },
      { label: 'Everline Foods (old name)', query: 'Everline Foods', reason: 'Search by former company name' },
      { label: 'Vasundhara (typo)', query: 'Vasundhara', reason: 'Test spelling mistake tolerance' },
      { label: '100137 (CIN suffix)', query: '100137', reason: 'Lookup by registration number' },
    ]
  }

  const queryTokens = normQuery.split(' ').filter((t) => t.length >= 3)
  const candidates = new Map<string, { score: number; query: string; reason: string }>()

  // Collect unique root brand tokens + top full names
  for (const item of index) {
    const brandToken = item.nameTokens[0]
    if (!brandToken) continue

    for (const qt of queryTokens) {
      const dist = damerauLevenshtein(qt, brandToken, 3)
      const pDist = damerauLevenshtein(phoneticKey(qt), item.namePhoneticTokens[0], 2)
      const bestDist = Math.min(dist, pDist + 0.5)

      if (bestDist <= 3) {
        const displayWord = item.company.name.split(' ')[0]
        const prev = candidates.get(displayWord)
        if (!prev || bestDist < prev.score) {
          candidates.set(displayWord, {
            score: bestDist,
            query: displayWord,
            reason: `Closest brand match to "${qt}"`,
          })
        }
      }
    }
  }

  const sorted = [...candidates.values()]
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map(({ query, reason }) => ({
      label: query,
      query,
      reason,
    }))

  if (sorted.length > 0) return sorted

  // Generic helpful fallback suggestions if input was pure gibberish
  return [
    { label: 'Bluepeak Infra', query: 'Bluepeak Infra', reason: 'Sample active public company' },
    { label: 'Everline Foods', query: 'Everline Foods', reason: 'Search by former company name' },
    { label: 'U26441RJ1988PLC100137', query: 'U26441RJ1988PLC100137', reason: 'Sample 21-digit CIN lookup' },
  ]
}

/**
 * Searches across all companies by current name, former name, and CIN with
 * typo/phonetic tolerance, applies state/status filters, and returns facet counts
 * and actionable empty-state suggestions.
 */
export function searchCompanies(
  index: IndexedCompany[],
  filters: SearchFilters
): SearchResponse {
  const rawTrimmed = filters.query.trim()
  const isRawEmpty = rawTrimmed.length === 0
  const isTruncatedLongQuery = rawTrimmed.length > MAX_QUERY_LENGTH

  const boundedRaw = isTruncatedLongQuery
    ? rawTrimmed.slice(0, MAX_QUERY_LENGTH)
    : rawTrimmed

  const normalizedQuery = normalizeText(boundedRaw)
  const queryTokens = normalizedQuery
    ? normalizedQuery.split(' ').slice(0, MAX_TOKENS)
    : []
  const coreQueryTokens = queryTokens.filter((t) => !GENERIC_LEGAL_TOKENS.has(t))
  const spacelessQuery = queryTokens.join('')

  const stateFilter = filters.state || 'ALL'
  const statusFilter = filters.status || 'ALL'
  const hasActiveFilters = stateFilter !== 'ALL' || statusFilter !== 'ALL'
  const sortBy: SortOption = filters.sortBy || 'relevance'
  const scope = filters.scope || 'all'

  // 1. Evaluate query against all records before applying state/status filters
  let queryMatches: SearchMatch[] = []

  if (isRawEmpty) {
    queryMatches = index.map((item) => ({
      company: item.company,
      score: 100,
      matchSource: 'browse',
      matchLabel: formatMatchLabel('browse'),
      matchedTerms: [],
      isFuzzyMatch: false,
    }))
  } else if (normalizedQuery.length > 0) {
    const rawUpper = boundedRaw.toUpperCase()

    for (const item of index) {
      const candidates: TextFieldEval[] = []

      if (scope === 'all' || scope === 'cin') {
        const cinEval = evaluateCin(rawUpper, item)
        if (cinEval) candidates.push(cinEval)
      }

      if (scope === 'all' || scope === 'name') {
        const nameEval = evaluateTextField(
          normalizedQuery,
          spacelessQuery,
          queryTokens,
          coreQueryTokens,
          item.normName,
          item.spacelessName,
          item.nameTokens,
          item.namePhoneticTokens,
          item.normState,
          false
        )
        if (nameEval) candidates.push(nameEval)

        if (item.normOldName && item.spacelessOldName) {
          const oldEval = evaluateTextField(
            normalizedQuery,
            spacelessQuery,
            queryTokens,
            coreQueryTokens,
            item.normOldName,
            item.spacelessOldName,
            item.oldNameTokens,
            item.oldNamePhoneticTokens,
            item.normState,
            true
          )
          if (oldEval) candidates.push(oldEval)
        }
      }

      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score)
        const best = candidates[0]
        queryMatches.push({
          company: item.company,
          score: best.score,
          matchSource: best.matchSource,
          matchLabel: formatMatchLabel(best.matchSource),
          matchedTerms: best.matchedTerms,
          isFuzzyMatch: best.isFuzzy,
        })
      }
    }
  }

  // 2. Compute cross-filtered facet counts for State and Status dropdowns/pills
  const stateCounts: Record<string, number> = {}
  const statusCounts: Record<string, number> = {}

  for (const m of queryMatches) {
    if (statusFilter === 'ALL' || m.company.status === statusFilter) {
      stateCounts[m.company.state] = (stateCounts[m.company.state] || 0) + 1
    }
    if (stateFilter === 'ALL' || m.company.state === stateFilter) {
      statusCounts[m.company.status] = (statusCounts[m.company.status] || 0) + 1
    }
  }

  // 3. Apply State and Status filters
  const filteredMatches = queryMatches.filter((m) => {
    if (stateFilter !== 'ALL' && m.company.state !== stateFilter) return false
    if (statusFilter !== 'ALL' && m.company.status !== statusFilter) return false
    return true
  })

  // 4. Sort results
  const effectiveSort: SortOption =
    isRawEmpty && sortBy === 'relevance' ? 'name-asc' : sortBy
  const sortedResults = sortMatches(filteredMatches, effectiveSort)

  // 5. Generate suggestions when empty or nothing matched
  const suggestions =
    sortedResults.length === 0 ? buildSuggestions(normalizedQuery, index) : []

  return {
    results: sortedResults,
    totalQueryMatches: queryMatches.length,
    totalDatasetCount: index.length,
    normalizedQuery,
    isQueryEmpty: isRawEmpty,
    isTruncatedLongQuery,
    hasActiveFilters,
    stateCounts,
    statusCounts,
    suggestions,
  }
}
