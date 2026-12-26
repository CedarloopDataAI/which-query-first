// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clockNames, solve, verify, withoutEach} from './engine.mjs'
import cases from './examples.json' with {type:'json'}

test('examples, equality boundary, path direction and row sensitivity',()=>{
  const expected = ['b-first','either','b-or-tie','conflict','unbounded','a-first']
  for (const [i,input] of Object.values(cases).entries()) {
    const proof = solve(input)
    assert.equal(proof.order,expected[i])
    assert(verify(input,JSON.parse(JSON.stringify(proof))))
  }
  assert.deepEqual(clockNames(cases.bridge),['desk','field','hub'])
  assert.deepEqual(withoutEach(cases.bridge),[
    {row:0,order:'either',bounds:[-12,27]},
    {row:1,order:'either',bounds:[-12,27]},
    {row:2,order:'b-first',bounds:[-10,-2]}
  ])
  const trace = solve(cases.bridge)
  assert.deepEqual(trace.min.path,[[1,-1],[0,-1]])
  assert.deepEqual(trace.max.path,[[0,1],[1,1]])
})

test('20,480 traces against direct enumeration of clock readings',()=>{
  const bands = [null]
  for (let l=-2;l<=2;l++) for (let h=l;h<=2;h++) bands.push([l,h])
  const ok = (delta,band)=>!band || (band[0]<=delta && delta<=band[1])
  let count = 0
  const outcomes = new Set()
  for (const u of bands) for (const v of bands) for (const w of bands) {
    const links = []
    if (u) links.push(['x','z',...u])
    if (v) links.push(['z','y',...v])
    if (w) links.push(['x','y',...w])
    // Anchor x at zero. Within a connected component each potential is
    // within two hops of an anchor. Each hop contributes at most two.
    const values = new Set()
    for (let z=-4;z<=4;z++) for (let y=-4;y<=4;y++)
      if (ok(z,u) && ok(y-z,v) && ok(y,w)) values.add(y)
    for (let delta=-2;delta<=2;delta++) {
      count++
      const data = {a:['x',10],b:['y',10+delta],links}
      const p = solve(data)
      assert(verify(data,p))
      outcomes.add(p.order)
      if (!values.size) assert.equal(p.order,'conflict')
      else if (!w && !(u && v)) assert.equal(p.order,'unbounded')
      else {
        const gaps = Array.from(values,v=>v+delta)
        assert.equal(p.min.gap,Math.min(...gaps))
        assert.equal(p.max.gap,Math.max(...gaps))
        const signs = [-1,0,1].filter(s=>gaps.some(g=>Math.sign(g)===s)).join(',')
        const label = {'-1':'b-first','0':'same-tick','1':'a-first','-1,0':'b-or-tie',
          '0,1':'a-or-tie','-1,0,1':'either'}[signs]
        assert.equal(p.order,label)
      }
    }
  }
  assert.equal(count,20480)
  assert.equal(outcomes.size,8)
})

test('unrelated contradictions, repeated observations, loops and the numeric limits',()=>{
  const clash = {...cases.shared,links:[['z','w',3,6],['w','z',-2,0]]}
  assert.equal(solve(clash).order,'conflict')
  const ext = {a:['Z',-1e14],b:['constructor',1e14],links:[['Z','constructor',-1e9,1e9]]}
  for (const input of [clash,ext,{...ext,links:[]},
    {...ext,links:[['A','A',1,1]]},{...ext,links:[['A','B',3,4],['A','B',5,5]]},
    {...ext,links:Array.from({length:128},(_,i)=>['c'+(i%30),'c'+((i+1)%30),1,1e9])}])
    assert(verify(input,solve(input)))
})

test('reject forged endpoints, swapped paths, false cycle and a false partition',()=>{
  for (const [key,mutate] of [
    ['bridge',p=>p.min.gap++],['bridge',p=>p.max.correction[2]++],
    ['bridge',p=>p.min.path.reverse()],['bridge',p=>p.max.path[0][1]=-1],
    ['bridge',p=>p.order='a-first'],['clash',p=>p.cycle.pop()],
    ['clash',p=>p.cycle=[]],['apart',p=>p.shifted.push('hub')],
    ['apart',p=>p.late=p.early],['touch',p=>p.order='b-first']
  ]) {
    const input = cases[key], cert = solve(input)
    mutate(cert)
    assert.throws(()=>verify(input,cert))
  }
})

test('refuse malformed data, extra units, fractions, reversed bounds and oversized problems',()=>{
  for (const bad of [null,{},{unit:'s',...cases.bridge},{...cases.bridge,a:['a',1.1]},
    {...cases.apart,b:['b','4']},{...cases.apart,a:['x\ny',3]},
    ...[[['u','v',2,1]],[['x','y',0,1e9+1]],Array(129).fill(['x','y',0,0]),
      Array.from({length:31},(_,i)=>['x','x'+i,0,0])].map(links=>({...cases.shared,links}))])
    assert.throws(()=>solve(bad))
})
