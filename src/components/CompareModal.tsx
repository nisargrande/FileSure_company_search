import React, { useEffect } from 'react'
import { X } from 'lucide-react'
import type { Company } from '../lib/types'
import {
  formatIncorporationDate,
  formatInrCompact,
  formatInrExact,
} from '../lib/format'
import { StatusBadge } from './StatusBadge'

interface CompareModalProps {
  companies: Company[]
  isOpen: boolean
  onClose: () => void
  onRemove: (cin: string) => void
}

export const CompareModal: React.FC<CompareModalProps> = ({
  companies,
  isOpen,
  onClose,
  onRemove,
}) => {
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!isOpen || companies.length === 0) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div>
            <h2 id="compare-modal-title" className="text-lg font-bold text-slate-900">
              Side-by-Side Entity Comparison ({companies.length})
            </h2>
            <p className="text-xs text-slate-500">
              Verify CIN, state, status, and paid-up capital to distinguish near-twin companies.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-x-auto p-5 sm:p-6">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4 font-semibold text-slate-500 w-40 align-top">
                  Particulars
                </th>
                {companies.map((c) => (
                  <th key={c.companyNumber} className="py-3 px-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-slate-900 leading-snug">
                        {c.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(c.companyNumber)}
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Remove from comparison"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">CIN</td>
                {companies.map((c) => (
                  <td key={c.companyNumber} className="py-3 px-3 font-mono text-xs font-semibold text-slate-800">
                    {c.companyNumber}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Status</td>
                {companies.map((c) => (
                  <td key={c.companyNumber} className="py-3 px-3">
                    <StatusBadge status={c.status} size="sm" />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">ROC State</td>
                {companies.map((c) => (
                  <td key={c.companyNumber} className="py-3 px-3 font-medium text-slate-800">
                    {c.state}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Incorporated</td>
                {companies.map((c) => (
                  <td key={c.companyNumber} className="py-3 px-3 text-slate-700">
                    {formatIncorporationDate(c.incorporatedIso)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Paid-up Capital</td>
                {companies.map((c) => (
                  <td key={c.companyNumber} className="py-3 px-3">
                    <div className="font-semibold text-slate-900">
                      {formatInrCompact(c.paidUpCapitalInr)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatInrExact(c.paidUpCapitalInr)}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Entity Class</td>
                {companies.map((c) => (
                  <td key={c.companyNumber} className="py-3 px-3 text-slate-700">
                    {c.entityType}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Former Name</td>
                {companies.map((c) => (
                  <td key={c.companyNumber} className="py-3 px-3 text-slate-700">
                    {c.oldName ?? <span className="text-slate-400">None recorded</span>}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
