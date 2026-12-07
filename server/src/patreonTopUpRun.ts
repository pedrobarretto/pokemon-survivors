import { connect } from './db'
import { dueTopUps, payTopUps, type TopUp } from './patreonTopUp'

/**
 * Tops up the December 2026 gems of the patrons credited before `GEM_PATREON`
 * went up (`patreonTopUp.ts`). Run by hand, in the API's container:
 *
 *   node dist/patreonTopUpRun.js           # only lists who would get what
 *   node dist/patreonTopUpRun.js --pay     # pays them; run again, it pays only who's new
 */
const url = process.env.DATABASE_URL
if (!url) throw new Error('Missing environment variable DATABASE_URL')
const args = process.argv.slice(2)
// A mistyped flag lists nothing and pays nobody.
if (args.some((a) => a !== '--pay')) throw new Error(`Unknown argument: ${args.join(' ')} (only --pay)`)
const pay = args.includes('--pay')

const sql = connect(url, 1)
try {
  const list: TopUp[] = pay ? await payTopUps(sql) : await dueTopUps(sql)
  for (const t of list) console.log(`${t.userId}  ${t.tier}  ${t.got} + ${t.gems} = ${t.got + t.gems}`)
  console.log(`${list.length} accounts, ${list.reduce((n, t) => n + t.gems, 0)} gems ${pay ? 'paid' : 'due (nothing paid: add --pay)'}`)
} finally {
  await sql.end()
}
