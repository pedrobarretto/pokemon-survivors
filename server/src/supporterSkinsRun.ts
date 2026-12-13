import { connect } from './db'
import { dueKnits, parseSkinCommand, planExtra, sendExtra, sendKnits, type KnitPlan } from './supporterSkins'

/**
 * Natal 2026's skins for the supporters (`supporterSkins.ts`). Run by hand,
 * in the API's container; without `--send` it only lists, writing nothing:
 *
 *   node dist/supporterSkinsRun.js knit                         # who gets the Charmander de Tricô, or 400 gems
 *   node dist/supporterSkinsRun.js knit --send                  # sends them; run again, it sends only to who's new
 *   node dist/supporterSkinsRun.js extra <id or @handle> <skin>         # checks one account's extra skin
 *   node dist/supporterSkinsRun.js extra <id or @handle> <skin> --send  # sends it (once per account)
 *
 * Anything else (a mistyped flag, a missing argument) sends nothing.
 */
const command = parseSkinCommand(process.argv.slice(2))
if ('error' in command) throw new Error(command.error)
const url = process.env.DATABASE_URL
if (!url) throw new Error('Missing environment variable DATABASE_URL')

const line = (p: KnitPlan) => `${p.userId}  ${p.handle ? `@${p.handle}` : '-'}  ${p.gives === 'skin' ? 'charmanderKnit' : '400 gems'}`

const sql = connect(url, 1)
try {
  if (command.kind === 'knit') {
    const list = command.send ? await sendKnits(sql) : await dueKnits(sql)
    for (const p of list) console.log(line(p))
    const skins = list.filter((p) => p.gives === 'skin').length
    console.log(`${list.length} accounts: ${skins} skins, ${list.length - skins} × 400 gems ${command.send ? 'sent' : 'due (nothing sent: add --send)'}`)
  } else {
    const out = command.send ? await sendExtra(sql, command.who, command.skin) : await planExtra(sql, command.who, command.skin)
    if (!out.ok) {
      console.log(`refused: ${out.error} (nothing sent)`)
      process.exitCode = 1
    } else console.log(`${out.userId}  ${out.handle ? `@${out.handle}` : '-'}  ${out.skin}  ${command.send ? 'sent' : 'may go out (nothing sent: add --send)'}`)
  }
} finally {
  await sql.end()
}
