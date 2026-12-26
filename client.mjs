// SPDX-License-Identifier: Apache-2.0
// A sequential Knolo stdio client for the demo, with one outstanding call.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'

export async function usingServer(config, env, action) {
  const bin = fileURLToPath(new URL('./node_modules/@knolo/mcp/bin/knolo-mcp.mjs',import.meta.url))
  const child = spawn(process.execPath,[bin,'--config',config],{
    env, stdio:['pipe','pipe','inherit'],timeout:30000
  })
  const done = once(child,'exit')
  const lines = createInterface({input:child.stdout,crlfDelay:Infinity})
  const replies = lines[Symbol.asyncIterator]()
  let next = 1
  function send(msg) {
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',...msg})+'\n')
  }
  async function request(method, params) {
    const id = next++
    send({id,method,params})
    for (;;) {
      const {done,value} = await replies.next()
      assert(!done,'Knolo exited before replying to '+method)
      const reply = JSON.parse(value)
      if (reply.id === undefined) continue // server notification
      assert.equal(reply.id,id)
      if (reply.error) throw new Error(reply.error.message)
      return reply.result
    }
  }
  try {
    const hello = await request('initialize',{
      protocolVersion:'2025-11-25',capabilities:{},
      clientInfo:{name:'which-query-first',version:'1.0.0'}
    })
    assert(hello.capabilities.tools)
    send({method:'notifications/initialized',params:{}})
    const call = async (name,args={}) => {
      const reply = await request('tools/call',{name,arguments:args})
      const text = reply.content?.find(c=>c.type === 'text')?.text
      if (reply.isError) throw new Error(name+' failed. '+text)
      return reply.structuredContent ?? JSON.parse(text)
    }
    return await action(call)
  } finally {
    child.stdin.end()
    lines.close()
    const [code] = await done
    assert.equal(code,0,'Knolo stdio returned an error')
  }
}
