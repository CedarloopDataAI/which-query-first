// SPDX-License-Identifier: Apache-2.0
// This allowlist is the only search text sent to the MCP server.
export const topics = Object.freeze({
  offset: ['clock correction','Clock correction','поправка годинника'],
  chain:  ['relay bounds','Relay bounds','проміжна станція'],
  loose:  ['two timelines','Two timelines','обидва порядки'],
  tie:    ['zero boundary','Zero boundary','одна позначка'],
  clash:  ['impossible loop','Impossible loop','суперечливі виміри'],
  split:  ['missing bridge','Missing bridge','бракує зв’язку'],
  scope:  ['receipt scope','Receipt scope','межі квитанції']
})

export function keysFor(proof) {
  const byOrder = {
    conflict:['clash'], unbounded:['split'], either:['chain','loose'],
    'same-tick':['tie'],'a-or-tie':['chain','tie'],'b-or-tie':['chain','tie'],
    'a-first':['chain'],'b-first':['chain']
  }
  return ['offset',...byOrder[proof.order],'scope']
}
