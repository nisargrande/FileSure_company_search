import React, { useState } from 'react'
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Copy,
  GitCompareArrows,
  History,
  IndianRupee,
  MapPin,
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

interface CompanyCardProps {
  match: SearchMatch
  nearTwinCount: number
  isCompared: boolean
  compareDisabled: boolean
  onSelect: (company: Company) => void
  onToggleCompare: (company: Company) => void
}

export const CompanyCard: React.FC<CompanyCardProps> = ({
  match,
  nearTwinCount,
  isCompared,
  compareDisabled,
  onSelect,
  onToggleCompare,
}) => {
  const { company, matchSource, matchLabel, matchedTerms, isFuzzyMatch } = match
  const [copied, setCopied] = useState(false)

  const matchedOldName = matchSource.startsWith('old-name')
  const matchedCin = matchSource.startsWith('cin')
  const matchedCurrentName = matchSource.startsWith('name')

  const handleCopyCin = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard?.writeText(company.companyNumber).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  const handleCompareClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onToggleCompare(company)
  }

  return (
    <article
      onClick={() => onSelect(company)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(company)
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View master data for ${company.name}, ${company.state}`}
      className={`group relative rounded-xl border bg-white p-4 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#9242BD]/30 ${
        isCompared
          ? 'border-[#9242BD] ring-1 ring-[#9242BD]/20 shadow-sm'
          : 'border-slate-200 hover:border-[#d5b3e8] hover:shadow-sm'
      }`}
    >
      {/* Top row: Title, tags, and status */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {matchSource !== 'browse' && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  matchedOldName
                    ? 'bg-[#f6effb] text-[#7d34a8] border border-[#e3cef0]'
                    : isFuzzyMatch
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-[#f6effb] text-[#7d34a8] border border-[#e3cef0]'
                }`}
              >
                {isFuzzyMatch && <Sparkles className="h-3 w-3" aria-hidden="true" />}
                {matchLabel}
              </span>
            )}

            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              <Building2 className="h-3 w-3 text-slate-400" aria-hidden="true" />
              {company.entityType}
            </span>

            {nearTwinCount > 1 && (
              <span
                className="inline-flex items-center gap-1 rounded-md bg-fuchsia-50 px-2 py-0.5 text-[11px] font-medium text-fuchsia-800 border border-fuchsia-200"
                title={`${nearTwinCount} companies in the registry share this exact name — check CIN, State, and Status to tell them apart`}
              >
                Near-twin · {nearTwinCount} in registry
              </span>
            )}
          </div>

          <h2 className="text-base font-semibold text-slate-900 leading-snug group-hover:text-[#9242BD] transition-colors break-words">
            {matchedCurrentName ? (
              <HighlightText text={company.name} terms={matchedTerms} />
            ) : (
              company.name
            )}
          </h2>

          {company.oldName && (
            <div
              className={`inline-flex flex-wrap items-center gap-1.5 rounded-md px-2 py-1 text-xs ${
                matchedOldName
                  ? 'bg-[#f6effb] text-[#5b1d80] border border-[#e3cef0]'
                  : 'bg-slate-50 text-slate-600 border border-slate-200/80'
              }`}
            >
              <History className="h-3.5 w-3.5 shrink-0 text-[#9242BD]" aria-hidden="true" />
              <span className="font-medium text-slate-500">Formerly:</span>
              <span className="font-medium">
                {matchedOldName ? (
                  <HighlightText
                    text={company.oldName}
                    terms={matchedTerms}
                    highlightClassName="bg-[#e8cdf7] text-[#4b136b] rounded px-0.5 font-semibold"
                  />
                ) : (
                  company.oldName
                )}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 shrink-0">
          <StatusBadge status={company.status} size="md" />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCompareClick}
              disabled={!isCompared && compareDisabled}
              aria-pressed={isCompared}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                isCompared
                  ? 'border-[#9242BD] bg-[#9242BD] text-white'
                  : compareDisabled
                    ? 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                    : 'border-[#e3cef0] bg-white text-[#7d34a8] hover:bg-[#f6effb]'
              }`}
              title={
                isCompared
                  ? 'Remove from comparison'
                  : compareDisabled
                    ? 'Comparison tray full (max 3 companies)'
                    : 'Add to side-by-side comparison'
              }
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              {isCompared ? 'Comparing' : 'Compare'}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom row: 4-column key disambiguation metadata */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Company Number (CIN)
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span
              className={`font-mono text-[12px] font-medium truncate ${
                matchedCin ? 'text-[#7d34a8] bg-[#f6effb] px-1 rounded' : 'text-slate-800'
              }`}
              title={company.companyNumber}
            >
              {matchedCin ? (
                <HighlightText text={company.companyNumber} terms={matchedTerms} />
              ) : (
                company.companyNumber
              )}
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={`Copy CIN ${company.companyNumber}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              title="Copy CIN"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            ROC State
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-slate-800 font-medium">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{company.state}</span>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Incorporated
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-slate-800 font-medium">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{formatIncorporationDate(company.incorporatedIso)}</span>
          </div>
        </div>

        <div className="flex items-end justify-between sm:block">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Paid-up Capital
            </div>
            <div
              className="mt-1 flex items-center gap-1 text-slate-900 font-semibold"
              title={formatInrExact(company.paidUpCapitalInr)}
            >
              <IndianRupee className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span>{formatInrCompact(company.paidUpCapitalInr).replace('₹', '')}</span>
              <span className="text-[11px] font-normal text-slate-400 hidden lg:inline">
                ({formatInrExact(company.paidUpCapitalInr)})
              </span>
            </div>
          </div>
          <span className="sm:hidden inline-flex items-center gap-1 text-xs font-medium text-[#9242BD]">
            Details <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </article>
  )
}
