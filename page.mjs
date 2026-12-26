// SPDX-License-Identifier: Apache-2.0
// No web server or bundler. Inline only the local, pure modules and the
// published notes. Actual pack verification stays in verify.mjs.
import {readFileSync,writeFileSync} from 'node:fs'
import {topics} from './topics.mjs'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'
const file = name => new URL(name,import.meta.url)
const read = name => readFileSync(file(name),'utf8').replace(/\r\n?/g,'\n')
const source = ['engine.mjs','topics.mjs'].map(f=>read(f).replace(/^export /gm,'')).join('\n')
const notes = read('guide.md').split(/\n(?=## )/u)
const reports = JSON.parse(read('outputs.json'))
const guide = Object.fromEntries(Object.entries(reports).map(([key,r])=>{
  const [query,heading] = topics[key]
  assert.equal(r.query,query)
  const note = notes.find(s=>s.startsWith('## '+heading+' · '))
  assert(note)
  return [key,{note,query,objectId:r.objectId,cite:r.cite}]
}))
const cases = JSON.parse(read('examples.json'))
const observations = ['offset','chain'].map(key=>{
  const {receipt} = JSON.parse(read(key+'.receipt.json'))
  assert.equal(receipt.receiptId,reports[key].verify.receiptId)
  return receipt.createdAt
})
for (const key of ['shared','field']) {
  const model = JSON.parse(read(key+'.json'))
  cases[key+'Pair'] = {
    a:[model.a,Date.parse(observations[0])],
    b:[model.b,Date.parse(observations[1])],
    links:model.links
  }
}
const payload = JSON.stringify({cases,observations}).replaceAll('<','\\u003c')
const script = 'const {cases,observations} = '+payload+'\n'+source + '\nconst guide = '+JSON.stringify(guide).replaceAll('<','\\u003c')+'\n'
assert(!/<\/script/i.test(script))
const html = read('template.html').replace('/* INLINE_MODULES */',()=>script)
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length,1)
new Script(scripts[0][1],{filename:'index.html'})
if (process.argv.includes('--check')) assert.equal(html,read('index.html'))
else writeFileSync(file('index.html'),html)
