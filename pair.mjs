#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {sandbox} from './pack.mjs'
import {report,explain} from './order.mjs'

const digest = buf=>createHash('sha256').update(buf).digest('hex')

export function instant(value) {
  assert(typeof value==='string')
  const tick = Date.parse(value)
  assert(Number.isSafeInteger(tick) && new Date(tick).toISOString()===value)
  return tick
}

// Copy the two inputs once. Cite and verify the exact bytes we read.
// Bind a receipt to a physical clock only as explicitly declared by the caller.
function inspect({home,cli},slot,path,image) {
  const bytes = readFileSync(path)
  const pack = readFileSync(image)
  const copy = join(home,slot+'.json'), v5 = join(home,slot+'.v5')
  writeFileSync(copy,bytes,{flag:'wx'})
  writeFileSync(v5,pack,{flag:'wx'})
  const v = cli('receipt','verify',copy,'--pack',v5)
  assert(v.ok && v.decision==='allow' && v.integrity==='record-and-replay')
  const citation = cli('receipt','cite',copy,'--pack',v5)
  assert.equal(citation.version,'knolo-verified-answer-v1')
  assert.equal(v.byteSha256,digest(pack))
  assert.equal(citation.bundleSha256,'sha256-'+digest(bytes))
  assert.deepEqual(citation.pack,{byteSha256:v.byteSha256,stateRoot:v.stateRoot})
  const {receipt} = JSON.parse(bytes.toString('utf8'))
  assert.equal(receipt.receiptId,v.receiptId)
  const {createdAt} = receipt
  return {id:v.receiptId,citation,createdAt,ms:instant(createdAt)}
}

export async function pair(paths,model={a:'clockA',b:'clockB',links:[]}) {
  assert.equal(paths.length,4)
  assert.deepEqual(Object.keys(model).sort(),['a','b','links'])
  const [a,b] = await sandbox(ctx=>[
    inspect(ctx,'a',paths[0],paths[1]),inspect(ctx,'b',paths[2],paths[3])
  ])
  assert.notEqual(a.citation.bundleSha256,b.citation.bundleSha256)
  assert.notEqual(a.id,b.id,'Provide two distinct records')
  const row = {a:[model.a,a.ms],b:[model.b,b.ms],links:model.links}
  const result = report(row)
  return {...result,observations:[a,b],scope:'Recorded creation times under caller-supplied clock assumptions only'}
}

async function main() {
  const args = process.argv.slice(2)
  const useNotes = args[0]==='--explain'
  if (useNotes) args.shift()
  if (![4,5].includes(args.length)) throw Error('Expected bundleA packA bundleB packB [model.json]')
  const model = args.length===5 ? JSON.parse(readFileSync(args.pop(),'utf8')) : undefined
  const result = await pair(args,model)
  console.log(JSON.stringify(useNotes ? await explain(result) : result))
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  main().catch(()=>{console.error('Pair refused. Check two distinct replayable bundles, their images and the clock model.');process.exitCode=2})
