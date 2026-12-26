#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import {pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline'
import {solve,verify,clockNames,withoutEach} from './engine.mjs'
import {keysFor} from './topics.mjs'

export function report(input) {
  const proof = solve(input)
  verify(input,proof)
  return {
    input, clocks:clockNames(input), rawMs:input.b[1]-input.a[1],
    proof, withoutOneObservation:withoutEach(input), guidance:keysFor(proof)
  }
}

export async function explain(result) {
  const {sourceIndex} = await import('./sources.mjs')
  const sources = await sourceIndex(result.guidance)
  return {...result,guidance:result.guidance.map(key=>sources[key])}
}

async function main() {
  const [flag,...rest] = process.argv.slice(2)
  if (rest.length || flag!==undefined && !['--explain','--check'].includes(flag))
    throw Error('Use --explain, --check or no flags.')
  let line = 0, seen = 0
  const cache = new Map()
  for await (const raw of createInterface({input:process.stdin, crlfDelay:Infinity})) {
    line++
    if (!raw.trim()) continue
    seen++
    try {
      const row = JSON.parse(raw)
      if (flag==='--check') {
        console.log(JSON.stringify({line,valid:verify(row.input,row.proof)}))
        continue
      }
      const r = report(row)
      if (flag==='--explain') {
        const key = r.guidance.join('.')
        if (!cache.has(key)) cache.set(key,(await explain(r)).guidance)
        r.guidance = cache.get(key)
      }
      console.log(JSON.stringify(r))
    } catch {
      process.exitCode = 2
      console.log(JSON.stringify({line,error:'Invalid trace, certificate or unavailable guidance'}))
    }
  }
  if (!seen) throw Error('Supply JSON Lines on standard input.')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) main().catch(err=>{console.error(err.message);process.exitCode=2})
