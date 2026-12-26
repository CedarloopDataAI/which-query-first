// SPDX-License-Identifier: Apache-2.0
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {pair,instant} from './pair.mjs'
import {verify} from './engine.mjs'
import {explain,report} from './order.mjs'
const json = f=>JSON.parse(readFileSync(f,'utf8'))
const path = ['offset.receipt.json','clocks.v5','chain.receipt.json','clocks.v5']
const reference = json('outputs.json')
const live = await pair(path,json('shared.json'))
assert.equal(live.proof.order,'a-first')
assert.equal(live.rawMs,live.proof.min.gap)
assert.equal(live.rawMs,live.proof.max.gap)
assert.equal(live.rawMs,339)
assert.deepEqual(live.observations.map(o=>o.citation),[reference.offset.cite,reference.chain.cite])
const alternate = await pair(path,json('field.json'))
assert.deepEqual(alternate.observations,live.observations)
assert.equal(alternate.proof.order,'either')
assert.deepEqual([alternate.proof.min.gap,alternate.proof.max.gap],[-16,7])
assert(verify(alternate.input,alternate.proof))
assert.equal((await pair(path)).proof.order,'unbounded')
await assert.rejects(pair([...path.slice(0,2),...path.slice(0,2)]))
await assert.rejects(pair(['shared.json',...path.slice(1)]))
for (const t of ['2025-02-29T00:00:00.000Z','2001-01-01T10:33:00','2001-01-01',null,0])
  assert.throws(()=>instant(t))
console.log('Same verified records, three clock models and two refused pairs.')

const input = structuredClone(json('examples.json').overlap)
input.links.push(['desk','local_only_2026',0,0])
const result = await explain(report(input))
assert.deepEqual(result.guidance.map(g=>g.cite),
  ['offset','chain','loose','scope'].map(k=>reference[k].cite))
assert(!JSON.stringify(result.guidance).includes('local_only_2026'))
const pipe = (data,...args)=>spawnSync(process.execPath,['order.mjs',...args],
  {input:data,encoding:'utf8',timeout:10000})
const out = pipe(JSON.stringify(input)+'\n'+JSON.stringify(json('examples.json').clash))
assert.equal(out.status,0)
const checked = pipe(out.stdout,'--check')
assert.equal(checked.status,0)
assert.deepEqual(checked.stdout.trim().split('\n').map(JSON.parse),[{line:1,valid:true},{line:2,valid:true}])
result.proof.min.gap++
assert.equal(pipe(JSON.stringify(result),'--check').status,2)
assert.equal(pipe('{bad}\n').status,2)
console.log('The local trace stays out of the four public explanations. JSON Lines replay passed.')
