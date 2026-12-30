import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  Copy,
  History,
  IndianRupee,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { Company } from '../lib/types'
import {
  formatIncorporationDate,
  formatInrCompact,
  formatInrExact,
  parseCin,
} from '../lib/format'
import { StatusBadge } from './StatusBadge'

interface CompanyDetailModalProps {
  company: Company | null
  allCompanies: Company[]
  onClose: () => void
  onSelectCompany: (company: Company) => void
}

const STATUS_ADVISORY: Record<string, { tone: string; message: string }> = {
  Active: {
    tone: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    message:
      'Active on the MCA Register. Verify latest annual filings (AOC-4, MGT-7) and active charges before onboarding or lending.',
  },
  'Strike Off': {
    tone: 'bg-rose-50 border-rose-200 text-rose-900',
    message:
      'Struck off from the Register of Companies. Entity cannot legally execute fresh contracts or carry on business unless restored by NCLT.',
  },
  'Under Liquidation': {
    tone: 'bg-amber-50 border-amber-200 text-amber-900',
    message:
      'Under Liquidation proceedings. Confirm appointed Liquidator details and NCLT order status before any transaction.',
  },
  Amalgamated: {
    tone: 'bg-sky-50 border-sky-200 text-sky-900',
    message:
      'Amalgamated / merged into another corporate entity. Verify the transferee company under the approved scheme of amalgamation.',
  },
}

export const CompanyDetailModal: React.FC<CompanyDetailModalProps> = ({
  company,
  allCompanies,
  onClose,
  onSelectCompany,
}) => {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!company) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [company, onClose])

  if (!company) return null

  const parsedCin = parseCin(company.companyNumber)
  const advisory = STATUS_ADVISORY[company.status]
  const nearTwins = allCompanies.filter(
    (c) =>
      c.name === company.name && c.companyNumber !== company.companyNumber
  )

  const handleCopy = () => {
    navigator.clipboard?.writeText(company.companyNumber).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9242BD]">
                MCA Master Data
              </span>
              <StatusBadge status={company.status} size="sm" />
            </div>
            <h2
              id="detail-modal-title"
              className="text-lg sm:text-xl font-bold text-slate-900 leading-snug break-words"
            >
              {company.name}
            </h2>
            {company.oldName && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#5b1d80] bg-[#f6effb] border border-[#e3cef0] rounded-md px-2 py-0.5">
                <History className="h-3.5 w-3.5 text-[#9242BD]" aria-hidden="true" />
                <span>Formerly known as:</span>
                <strong className="font-semibold">{company.oldName}</strong>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close master data panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-6">
          {/* Status Advisory */}
          {advisory && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${advisory.tone}`}
            >
              {company.status === 'Active' ? (
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <span className="font-semibold">Due Diligence Note: </span>
                {advisory.message}
              </div>
            </div>
          )}

          {/* Core Master Data Grid */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Company Particulars
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Corporate Identification Number (CIN)
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-slate-900">
                    {company.companyNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Paid-up Capital
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="inline-flex items-center gap-1 text-base font-bold text-slate-900">
                    <IndianRupee className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    {formatInrCompact(company.paidUpCapitalInr).replace('₹', '')}
                  </span>
                  <span className="text-xs text-slate-500">
                    ({formatInrExact(company.paidUpCapitalInr)})
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Registered ROC State
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <MapPin className="h-4 w-4 text-[#9242BD]" aria-hidden="true" />
                  {company.state}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Date of Incorporation
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Calendar className="h-4 w-4 text-[#9242BD]" aria-hidden="true" />
                  {formatIncorporationDate(company.incorporatedIso)}
                </div>
              </div>
            </div>
          </section>

          {/* CIN Anatomy Decoder */}
          {parsedCin.isValidFormat && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                CIN Structure Breakdown
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-slate-400">Listing Status</div>
                  <div className="mt-0.5 font-semibold text-slate-800">
                    {parsedCin.listingStatus}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-slate-400">NIC Industry Code</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-800">
                    {parsedCin.industryCode}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-slate-400">ROC State Code</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-800">
                    {parsedCin.rocStateCode}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-slate-400">Incorporation Year</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-800">
                    {parsedCin.incorporationYear}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-slate-400">Company Class</div>
                  <div className="mt-0.5 font-semibold text-slate-800">
                    {parsedCin.companyClass}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-slate-400">ROC Registration No.</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-800">
                    {parsedCin.registrationNumber}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Near-twin companies */}
          {nearTwins.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-700 mb-2.5 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Other Entities Sharing This Exact Name ({nearTwins.length})
              </h3>
              <div className="space-y-2">
                {nearTwins.map((twin) => (
                  <button
                    key={twin.companyNumber}
                    type="button"
                    onClick={() => onSelectCompany(twin)}
                    className="w-full text-left rounded-xl border border-purple-200/80 bg-purple-50/40 hover:bg-purple-50 p-3 transition-colors flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {twin.companyNumber}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        {twin.state} · Inc. {formatIncorporationDate(twin.incorporatedIso)} ·{' '}
                        {formatInrCompact(twin.paidUpCapitalInr)}
                      </div>
                    </div>
                    <StatusBadge status={twin.status} size="sm" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
