// SPDX-License-Identifier: Apache-2.0
import {join} from 'node:path'
import {here,released,replay,sandbox,validate} from './pack.mjs'
import {topics} from './topics.mjs'

// Build one small index per process, only after verifying the selected citations.
// The public queries are independent of the rows in the input stream.
export async function sourceIndex(keys) {
  return sandbox(async ctx=>{
    const pack = released()
    if (!keys.every(key=>Object.hasOwn(topics,key))) throw Error('Unknown topic')
    const notes = await replay(ctx,pack,keys)
    const sources = {}
    for (const [key,{query,heading,objectId}] of Object.entries(notes)) {
      const bundle = key+'.receipt.json'
      const {cite} = validate(ctx,join(here,bundle),pack,key,objectId)
      sources[key] = {heading,query,bundle,objectId,cite,body:notes[key].body}
    }
    return sources
  })
}
