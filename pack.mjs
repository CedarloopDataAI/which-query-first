// SPDX-License-Identifier: Apache-2.0
// Release paths stay flat so the pack works even as a collection of files.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import * as fs from 'node:fs'
import {basename,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {usingServer} from './client.mjs'
import {topics} from './topics.mjs'

export const here = fileURLToPath(new URL('.',import.meta.url))
const file = name => join(here,name)
const read = path => fs.readFileSync(path,'utf8')
const json = path => JSON.parse(read(path))
const write = (path,data) => fs.writeFileSync(path,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
const hash = path => createHash('sha256').update(fs.readFileSync(path)).digest('hex')
const entry = {
  cli: file('node_modules/@knolo/cli/bin/knolo.mjs'),
  box: file('node_modules/@knolo/box/bin/knolo-box.mjs')
}

export function sandbox(action) {
  const home = fs.mkdtempSync(file('.local-check-'))
  const env = {HOME:home,USERPROFILE:home,TMPDIR:home,TEMP:home,TMP:home,PATH:process.env.PATH}
  if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot // Windows
  const run = (bin,...args) => {
    const raw = execFileSync(process.execPath,[entry[bin],...args],{
      cwd:home,env,encoding:'utf8',timeout:15000,stdio:['ignore','pipe','pipe']
    })
    return JSON.parse(raw)
  }
  const cli = (...args) => run('cli',...args)
  return Promise.resolve().then(()=>action({home,env,run,cli})).finally(()=>{
    fs.rmSync(home,{recursive:true,force:true})
  })
}

// Rebuild in a new publishing directory containing a single guide. Explicit
// empty roots disable the box defaults for skills, memory and transcripts.
export function build({home,run,cli}) {
  const src = join(home,'handbook')
  const output = join(home,'box')
  const out = join(home,'shared')
  fs.mkdirSync(src)
  const guide = read(file('guide.md')).replace(/\r\n?/g,'\n')
  fs.writeFileSync(join(src,'guide.md'),guide)
  const config = join(home,'box.json')
  write(config,{agentId:'publisher',grokHome:home,output,scopes:{
    files:{roots:[src]},skills:{roots:[]},memory:{roots:[]},transcripts:{roots:[]}
  }})
  run('box','build','--config',config)
  const report = run('box','export','--config',config,'--out',out,'--scope','files','--license','Apache-2.0')
  assert(report.ok)
  assert.equal(report.images.length,1)
  assert.equal(report.images[0].scope,'files')
  assert.deepEqual(report.overrides,[])
  const image = join(out,'files.v5')
  const policy = join(output,'policy.json')
  const v = cli('verify',image)
  const {sha256,stateRoot} = report.images[0]
  assert(v.verified && v.version===5 && v.stateRoot===stateRoot)
  assert.equal(sha256,hash(image))
  return {image,policy,pin:{sha256,stateRoot}}
}

export function released() {
  return {image:file('clocks.v5'),policy:file('policy.json'),pin:json(file('pin.json'))}
}

export function mount(pack,folder) {
  const {image,policy,pin:{sha256,stateRoot}} = pack
  assert.equal(hash(image),sha256,'Unexpected image bytes')
  const auditDir = join(folder,'audit')
  fs.mkdirSync(auditDir,{recursive:true})
  const config = join(folder,'reader.json')
  write(config,{agentId:'reader',auditDir,mounts:[{
    id:'clocks',path:image,sha256,stateRoot,policyPath:policy,agents:['reader'],principal:'box:reader'
  }]})
  return config
}

export function validate({cli}, path, pack, key, objectId) {
  const {image,pin} = pack
  const verify = cli('receipt','verify',path,'--pack',image)
  assert(verify.ok && verify.decision==='allow' && verify.integrity==='record-and-replay')
  assert.equal(verify.byteSha256,pin.sha256)
  assert.equal(verify.stateRoot,pin.stateRoot)
  const cite = cli('receipt','cite',path,'--pack',image)
  assert.equal(cite.version,'knolo-verified-answer-v1')
  assert.equal(cite.bundleSha256,'sha256-'+hash(path))
  assert.deepEqual(cite.pack,{byteSha256:pin.sha256,stateRoot:pin.stateRoot})
  // A real, intact receipt can still concern the wrong question.
  const {receipt} = json(path)
  assert.equal(receipt.query,topics[key][0],'Receipt answers a different query')
  assert.equal(receipt.match,'all')
  assert.deepEqual(receipt.queryResult.hits.map(h=>h.objectId),[objectId])
  return {verify,cite}
}

// Confirm that the first result actually retrieves the complete source
// section. A pin alone cannot tell us if the query found the needed rule.
export async function replay(ctx, pack, keys, {bilingual=false,exportTo=null} = {}) {
  const {home,env,cli} = ctx
  const config = mount(pack,home)
  const notes = read(file('guide.md')).replace(/\r\n?/g,'\n').split(/\n(?=## )/u)
  return usingServer(config,env,async call=>{
    const {results} = await call('knolo_verify')
    assert.equal(results.length,1)
    const v = results[0]
    assert(v.valid && v.byteSha256===pack.pin.sha256 && v.stateRoot===pack.pin.stateRoot)
    const map = {}
    for (const key of keys) {
      const [query,heading,uk] = topics[key]
      const segment = notes.find(s=>s.startsWith('## '+heading+' · '))
      assert(segment)
      for (const q of bilingual ? [query,uk] : [query]) {
        const {hits} = await call('knolo_search',{query:q,limit:1,imageIds:['clocks']})
        const top = hits[0]
        assert(top && top.match==='all','No full hit for '+q)
        const {imageId,objectId,stateRoot,receiptId} = top
        assert.equal(stateRoot,pack.pin.stateRoot)
        assert.equal(imageId,'clocks')
        const item = await call('knolo_get',{imageId,objectId,stateRoot})
        assert.equal(item.objectId,objectId)
        const body = item.content.slice(item.content.indexOf('## ')).trim()
        assert.equal(body,segment.trim(),'Unexpected section for '+q)
        if (q===uk) {
          assert.equal(objectId,map[key].objectId)
          continue
        }
        const record = {objectId,query,heading,body}
        map[key]=record
        if (exportTo) {
          const path = join(exportTo,key+'.receipt.json')
          const result = cli('receipt','export',receiptId,'--config',config,'--out',path)
          assert(result.ok)
          assert(!read(path).includes(home))
          const {verify,cite} = validate(ctx,path,pack,key,objectId)
          Object.assign(record,{file:basename(path),verify,cite})
        }
      }
    }
    return map
  })
}
