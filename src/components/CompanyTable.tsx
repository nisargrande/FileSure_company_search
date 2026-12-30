import React, { useState } from 'react'
import {
  Check,
  ChevronRight,
  Copy,
  GitCompareArrows,
  History,
  Sparkles,
} from 'lucide-react'
import type { Company, SearchMatch } from '../lib/types'
import {
  formatIncorporationDate,
  formatInrCompact,
  formatInrExact,
} from '../lib/format'
import { HighlightText } from './HighlightText'
import { StatusBadge } from './StatusBadge'

interface CompanyTableProps {
  matches: SearchMatch[]
  nameFrequency: Record<string, number>
  compareList: Company[]
  onSelect: (company: Company) => void
  onToggleCompare: (company: Company) => void
}

export const CompanyTable: React.FC<CompanyTableProps> = ({
  matches,
  nameFrequency,
  compareList,
  onSelect,
  onToggleCompare,
}) => {
  const [copiedCin, setCopiedCin] = useState<string | null>(null)

  const handleCopyCin = (e: React.MouseEvent, cin: string) => {
    e.stopPropagation()
    navigator.clipboard?.writeText(cin).then(() => {
      setCopiedCin(cin)
      window.setTimeout(() => setCopiedCin(null), 1500)
    })
  }

  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
            <th className="py-3 pl-5 pr-3">Company</th>
            <th className="py-3 px-3 whitespace-nowrap">Incorporated</th>
            <th className="py-3 px-3 whitespace-nowrap">State</th>
            <th className="py-3 px-3 whitespace-nowrap">Status</th>
            <th className="py-3 px-3 whitespace-nowrap text-right">Capital</th>
            <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {matches.map((match) => {
            const { company, matchSource, matchLabel, matchedTerms, isFuzzyMatch } = match
            const nearTwinCount = nameFrequency[company.name] || 1
            const isCompared = compareList.some(
              (c) => c.companyNumber === company.companyNumber
            )
            const compareDisabled = !isCompared && compareList.length >= 3
            const matchedOldName = matchSource.startsWith('old-name')
            const matchedCin = matchSource.startsWith('cin')
            const matchedCurrentName = matchSource.startsWith('name')
            const shortClass =
              company.entityType === 'Public Limited' ? 'LTD' : 'PVT LTD'

            return (
              <tr
                key={company.companyNumber}
                onClick={() => onSelect(company)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(company)
                  }
                }}
                className={`group cursor-pointer transition-colors focus:outline-none focus:bg-[#f6effb]/70 ${
                  isCompared ? 'bg-[#f6effb]/60' : 'hover:bg-slate-50/90'
                }`}
              >
                {/* Company + CIN + PVT LTD chip + Old Name + Near-Twin indicator */}
                <td className="py-3.5 pl-5 pr-3 align-top max-w-[360px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-semibold text-slate-900 group-hover:text-[#9242BD] transition-colors leading-snug">
                      {matchedCurrentName ? (
                        <HighlightText text={company.name} terms={matchedTerms} />
                      ) : (
                        company.name
                      )}
                    </span>

                    {nearTwinCount > 1 && (
                      <span
                        className="inline-flex items-center rounded bg-fuchsia-50 px-1.5 py-0.5 text-[10px] font-medium text-fuchsia-800 border border-fuchsia-200"
                        title={`${nearTwinCount} companies share this exact name`}
                      >
                        Near-twin ×{nearTwinCount}
                      </span>
                    )}
                  </div>

                  {/* CIN + PVT LTD tag row matching filesure.in table */}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`font-mono text-[11px] ${
                        matchedCin
                          ? 'bg-[#f6effb] text-[#7d34a8] font-semibold px-1 rounded'
                          : 'text-slate-500'
                      }`}
                    >
                      {matchedCin ? (
                        <HighlightText text={company.companyNumber} terms={matchedTerms} />
                      ) : (
                        company.companyNumber
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => handleCopyCin(e, company.companyNumber)}
                      aria-label={`Copy CIN ${company.companyNumber}`}
                      title="Copy CIN"
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      {copiedCin === company.companyNumber ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>

                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-600">
                      {shortClass}
                    </span>

                    {matchSource !== 'browse' && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          matchedOldName
                            ? 'bg-[#f6effb] text-[#7d34a8] border border-[#e3cef0]'
                            : isFuzzyMatch
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isFuzzyMatch && <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />}
                        {matchLabel}
                      </span>
                    )}
                  </div>

                  {company.oldName && (
                    <div
                      className={`mt-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] ${
                        matchedOldName
                          ? 'bg-[#f6effb] text-[#6d2496] border border-[#e3cef0]'
                          : 'text-slate-500'
                      }`}
                    >
                      <History className="h-3 w-3 text-[#9242BD] shrink-0" aria-hidden="true" />
                      <span>Formerly:</span>
                      <span className="font-medium">
                        {matchedOldName ? (
                          <HighlightText text={company.oldName} terms={matchedTerms} />
                        ) : (
                          company.oldName
                        )}
                      </span>
                    </div>
                  )}
                </td>

                {/* Incorporated */}
                <td className="py-3.5 px-3 align-top whitespace-nowrap text-slate-700 font-medium">
                  {formatIncorporationDate(company.incorporatedIso)}
                </td>

                {/* State */}
                <td className="py-3.5 px-3 align-top whitespace-nowrap">
                  <div className="font-medium text-slate-800">{company.state}</div>
                  <div className="text-[11px] text-slate-400">
                    ROC {company.companyNumber.slice(6, 8)}
                  </div>
                </td>

                {/* Status */}
                <td className="py-3.5 px-3 align-top whitespace-nowrap">
                  <StatusBadge status={company.status} size="sm" />
                </td>

                {/* Paid-up Capital */}
                <td className="py-3.5 px-3 align-top text-right whitespace-nowrap">
                  <div className="font-semibold text-slate-900">
                    {formatInrCompact(company.paidUpCapitalInr)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {formatInrExact(company.paidUpCapitalInr)}
                  </div>
                </td>

                {/* Actions */}
                <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleCompare(company)
                      }}
                      disabled={compareDisabled}
                      aria-pressed={isCompared}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        isCompared
                          ? 'border-[#9242BD] bg-[#9242BD] text-white'
                          : compareDisabled
                            ? 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                            : 'border-[#e3cef0] bg-white text-[#7d34a8] hover:bg-[#f6effb]'
                      }`}
                    >
                      <GitCompareArrows className="h-3 w-3" aria-hidden="true" />
                      {isCompared ? 'Added' : 'Compare'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelect(company)
                      }}
                      aria-label={`Inspect master data for ${company.name}`}
                      className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#e3cef0] hover:text-[#7d34a8] hover:bg-[#f6effb]/60 transition-colors"
                    >
                      View
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
