// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import {copyFileSync,writeFileSync,readFileSync,constants,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {topics} from './topics.mjs'
import {build,here,released,replay,sandbox,validate,mount} from './pack.mjs'

const names = Object.keys(topics)
const receipt = key=>key+'.receipt.json'
const copy = (src,name)=>copyFileSync(src,join(here,name),constants.COPYFILE_EXCL)
const save = (name,obj)=>writeFileSync(join(here,name),JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
const mode = process.argv[2] ?? 'verify'
assert(['release','verify','mount'].includes(mode))

if (mode==='mount') {
  const dir = join(here,'.reader')
  mkdirSync(dir)
  console.log(mount(released(),dir))
} else {
  await sandbox(async ctx=>{
    const pack = build(ctx)
    const report = {}
    const fresh = await replay(ctx,pack,names,{bilingual:true,exportTo:ctx.home})
    for (const key of names) {
      const {query,objectId,verify,cite} = fresh[key]
      report[key] = {query,objectId,verify,cite}
    }
    if (mode==='release') {
      const namesOut=['pin.json','clocks.v5','policy.json','outputs.json',...names.map(receipt)]
      for (const name of namesOut) assert(!existsSync(join(here,name)),name+' already exists')
      save('pin.json',pack.pin)
      copy(pack.image,'clocks.v5')
      copy(pack.policy,'policy.json')
      for (const key of names) copy(join(ctx.home,receipt(key)),receipt(key))
      save('outputs.json',report)
    }
    const saved = released()
    assert.deepEqual(pack.pin,saved.pin)
    assert.deepEqual(readFileSync(pack.image),readFileSync(saved.image))
    assert.deepEqual(JSON.parse(readFileSync(pack.policy)),JSON.parse(readFileSync(saved.policy)))
    const file = JSON.parse(readFileSync(join(here,'outputs.json')))
    for (const key of names) {
      const {query,objectId} = fresh[key]
      const {verify,cite} = validate(ctx,join(here,receipt(key)),saved,key,objectId)
      // Fresh IDs and times vary. The saved verify and cite results must
      // reproduce exactly for the saved bundles.
      assert.deepEqual({query,objectId,verify,cite},file[key])
      console.log(key.padEnd(8),query.padEnd(22),verify.decision,verify.integrity)
    }
    // Even a perfectly valid bundle for another query is the wrong source.
    assert.throws(()=>validate(ctx,join(here,receipt('loose')),saved,'offset',fresh.offset.objectId),
      /different query/)
    console.log('Rebuilt the same image, retrieved all seven sections in two languages,')
    console.log('verified and cited all seven fresh and seven saved receipts.')
    console.log('The deliberately mismatched citation was refused.')
  })
}
