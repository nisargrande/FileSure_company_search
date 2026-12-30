import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const csvPath = path.join(rootDir, 'data', 'companies.csv')
const jsonOutPath = path.join(rootDir, 'src', 'data', 'companies.json')

const raw = fs.readFileSync(csvPath, 'utf8').trim()
const lines = raw.split(/\r?\n/)
const header = lines[0].split(',')

const expectedHeader = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
]

if (JSON.stringify(header) !== JSON.stringify(expectedHeader)) {
  throw new Error(`Unexpected CSV header: ${header.join(',')}`)
}

const companies = lines.slice(1).map((line, index) => {
  const parts = line.split(',')
  if (parts.length !== 7) {
    throw new Error(`Row ${index + 2} does not have 7 columns: ${line}`)
  }
  const [companyNumber, name, oldName, state, incorporated, status, paidUpCapitalRaw] = parts
  const paidUpCapitalInr = Number(paidUpCapitalRaw)
  if (!Number.isFinite(paidUpCapitalInr)) {
    throw new Error(`Invalid capital at row ${index + 2}: ${paidUpCapitalRaw}`)
  }

  // Parse M/D/YYYY into ISO YYYY-MM-DD for reliable sorting while preserving original display
  const [m, d, y] = incorporated.split('/').map(Number)
  const incorporatedIso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`

  // Derive entity type from CIN characters 12..15 (PTC = Private Limited, PLC = Public Limited)
  const companyClassCode = companyNumber.slice(12, 15)
  const entityType =
    companyClassCode === 'PLC'
      ? 'Public Limited'
      : companyClassCode === 'PTC'
        ? 'Private Limited'
        : 'Company'

  return {
    companyNumber: companyNumber.trim(),
    name: name.trim(),
    oldName: oldName.trim() || null,
    state: state.trim(),
    incorporated: incorporated.trim(),
    incorporatedIso,
    incorporatedYear: y,
    status: status.trim(),
    paidUpCapitalInr,
    entityType,
  }
})

// Verify integrity of the 600-company dataset
if (companies.length !== 600) {
  console.warn(`Warning: expected 600 rows, got ${companies.length}`)
}

const states = [...new Set(companies.map((c) => c.state))].sort()
const statuses = [...new Set(companies.map((c) => c.status))].sort()
const withOldName = companies.filter((c) => c.oldName !== null).length

// Check duplicate names (near-twins)
const nameCounts = new Map()
for (const c of companies) {
  nameCounts.set(c.name, (nameCounts.get(c.name) || 0) + 1)
}
const duplicateNames = [...nameCounts.entries()].filter(([, count]) => count > 1)

fs.writeFileSync(jsonOutPath, JSON.stringify(companies, null, 2) + '\n', 'utf8')

console.log(`Processed ${companies.length} companies -> ${path.relative(rootDir, jsonOutPath)}`)
console.log(`States (${states.length}): ${states.join(', ')}`)
console.log(`Statuses (${statuses.length}): ${statuses.join(', ')}`)
console.log(`With old_name: ${withOldName}`)
console.log(`Exact duplicate names (near-twins): ${duplicateNames.length}`)
