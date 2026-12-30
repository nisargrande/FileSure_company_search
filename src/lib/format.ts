/**
 * Formats an INR amount using Indian numbering conventions (Crores / Lakhs)
 * alongside the exact comma-separated INR string for legal/CA precision.
 */
export function formatInrCompact(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0'
  if (amount >= 1_00_00_000) {
    const cr = amount / 1_00_00_000
    return `₹${cr.toFixed(2)} Cr`
  }
  if (amount >= 1_00_000) {
    const lakh = amount / 1_00_000
    return `₹${lakh.toFixed(2)} L`
  }
  return `₹${amount.toLocaleString('en-IN')}`
}

export function formatInrExact(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0'
  return `₹${amount.toLocaleString('en-IN')}`
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export function formatIncorporationDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d || m < 1 || m > 12) return isoDate
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`
}

export interface ParsedCin {
  listingStatus: string
  industryCode: string
  rocStateCode: string
  incorporationYear: string
  companyClass: string
  registrationNumber: string
  isValidFormat: boolean
}

export function parseCin(cin: string): ParsedCin {
  const clean = cin.trim().toUpperCase()
  const match = clean.match(/^([UL])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/)
  if (!match) {
    return {
      listingStatus: '—',
      industryCode: '—',
      rocStateCode: '—',
      incorporationYear: '—',
      companyClass: '—',
      registrationNumber: '—',
      isValidFormat: false,
    }
  }
  const [, listing, indCode, stateCode, year, cls, regNo] = match
  return {
    listingStatus: listing === 'U' ? 'Unlisted (U)' : 'Listed (L)',
    industryCode: indCode,
    rocStateCode: stateCode,
    incorporationYear: year,
    companyClass:
      cls === 'PTC'
        ? 'Private Limited (PTC)'
        : cls === 'PLC'
          ? 'Public Limited (PLC)'
          : cls,
    registrationNumber: regNo,
    isValidFormat: true,
  }
}
