// SPDX-License-Identifier: Apache-2.0
// All times in integer ms. A correction is added to a local reading.
// Paths are sequences of [zero-based row index, +1 for upper / -1 for lower].
function requireThat(ok, why) {
  if (!ok) throw new TypeError(why)
}

const integer = (v, limit) => Number.isSafeInteger(v) && Math.abs(v) <= limit
const tuple = (v,n) => Array.isArray(v) && v.length === n
const isId = v => typeof v === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(v)

function prepare(data) {
  requireThat(data && Object.keys(data).sort().join(',') === 'a,b,links', 'Expected a, b and links')
  const {a,b,links} = data
  for (const event of [a,b]) {
    requireThat(tuple(event,2) && isId(event[0]) && integer(event[1],1e14),'Bad clock or event time')
  }
  requireThat(Array.isArray(links) && links.length <= 128,'Expected at most 128 links')
  const names = new Set([a[0],b[0]])
  const edges = []
  for (const [i,row] of links.entries()) {
    requireThat(tuple(row,4),'Bad link shape')
    const [u,v,lo,hi] = row
    requireThat(isId(u) && isId(v) && integer(lo,1e9) && integer(hi,1e9) && lo <= hi,
      'Bad clock or link bounds in row '+i)
    names.add(u).add(v)
    edges.push({u,v,w:hi,ref:[i,1]}, {u:v,v:u,w:lo === 0 ? 0 : -lo,ref:[i,-1]})
  }
  requireThat(names.size <= 32,'Expected at most 32 clocks')
  return {names:[...names], edges, start:a[0], end:b[0], raw:b[1]-a[1]}
}

// Bellman-Ford with either one source or a virtual source to every clock.
// The latter catches conflicts even in a disconnected component.
function distances({names,edges}, source) {
  const d = new Map(names.map(v=>[v,source === undefined || v === source ? 0 : Infinity]))
  const prev = new Map()
  let last
  for (let round=0; round<names.length; round++) {
    last = undefined
    for (const edge of edges) {
      const {u,v,w} = edge
      const bound = d.get(u)+w
      if (bound < d.get(v)) {
        d.set(v,bound)
        prev.set(v,edge)
        last = v
      }
    }
    if (!last) return {d,prev}
  }
  for (let i=0; i<names.length; i++) last = prev.get(last).u
  const cycle = []
  let p = last
  do {
    const edge = prev.get(p)
    cycle.push(edge.ref)
    p = edge.u
  } while (p !== last)
  return {cycle:cycle.reverse()}
}

function path(prev, end) {
  const out = []
  for (let v=end; prev.has(v); v=prev.get(v).u) out.push(prev.get(v).ref)
  return out.reverse()
}

function classify(lo, hi) {
  if (lo > 0) return 'a-first'
  if (hi < 0) return 'b-first'
  if (lo === hi) return 'same-tick'
  if (lo === 0) return 'a-or-tie'
  if (hi === 0) return 'b-or-tie'
  return 'either'
}

export function solve(input) {
  const graph = prepare(input)
  const {start,end,raw,names} = graph
  const all = distances(graph)
  if (all.cycle) return {order:'conflict',cycle:all.cycle}
  const upper = distances(graph,start)
  if (!Number.isFinite(upper.d.get(end))) {
    // Shift the whole component of B by any amount. All its internal
    // differences are preserved. A unit separation suffices to show both orders.
    const shifted = names.filter(v=>!Number.isFinite(upper.d.get(v)))
    const witness = gap => {
      const move = gap-raw-all.d.get(end)+all.d.get(start)
      return names.map(v=>all.d.get(v)+(shifted.includes(v)?move:0))
    }
    return {order:'unbounded',shifted,early:witness(-1),late:witness(1)}
  }
  const lower = distances(graph,end)
  function endpoint({d,prev},target,gap) {
    const correction = names.map(v=>Number.isFinite(d.get(v)) ? d.get(v)-d.get(start) : all.d.get(v))
    return {gap,correction,path:path(prev,target)}
  }
  const min = endpoint(lower,start,raw-lower.d.get(start))
  const max = endpoint(upper,end,raw+upper.d.get(end))
  return {order:classify(min.gap,max.gap),min,max}
}

export function clockNames(input) { return prepare(input).names }

// Proof checker. No graph search. It re-reads the original inequalities,
// sums the two chains and checks that both claimed extremes are attainable.
export function verify(input,proof) {
  const {names,start,end,raw} = prepare(input)
  const {links} = input
  const check = ok=>requireThat(ok,'Invalid order certificate')
  function witness(vector,gap) {
    check(tuple(vector,names.length) && vector.every(v=>integer(v,4e14)))
    const x = new Map(names.map((v,i)=>[v,vector[i]]))
    for (const [u,v,lo,hi] of links) {
      const delta = x.get(v)-x.get(u)
      check(lo <= delta && delta <= hi)
    }
    check(raw+x.get(end)-x.get(start) === gap)
  }
  function total(chain,from,to) {
    check(Array.isArray(chain) && chain.length <= names.length)
    let pos = from, sum = 0, first
    for (const ref of chain) {
      check(tuple(ref,2))
      const [i,dir] = ref
      check(Number.isInteger(i) && i >= 0 && i < links.length && (dir===1 || dir===-1))
      const [u,v,lo,hi] = links[i]
      const tail = dir===1 ? u : v
      if (first===undefined) first = tail
      check(pos===undefined || pos===tail)
      pos = dir===1 ? v : u
      sum += dir===1 ? hi : -lo
    }
    check(pos===(to ?? first))
    return sum
  }
  if (proof.order==='conflict') {
    check(total(proof.cycle)<0)
  } else if (proof.order==='unbounded') {
    check(Array.isArray(proof.shifted))
    const moves = new Set(proof.shifted)
    check(moves.size === proof.shifted.length && proof.shifted.every(v=>names.includes(v)))
    check(moves.has(end) && !moves.has(start))
    for (const [u,v] of links) check(moves.has(u)===moves.has(v))
    witness(proof.early,-1)
    witness(proof.late,1)
  } else {
    const {min,max} = proof
    check(min.gap===raw-total(min.path,end,start))
    check(max.gap===raw+total(max.path,start,end))
    witness(min.correction,min.gap)
    witness(max.correction,max.gap)
    check(min.gap<=max.gap && proof.order===classify(min.gap,max.gap))
  }
  return true
}

// Leave a row out, recompute and check the entire certificate. This tests
// sensitivity to that single observation, without assuming it is erroneous.
export function withoutEach(input) {
  prepare(input)
  return input.links.map((_,i)=>{
    const subset = {...input,links:input.links.filter((_,j)=>i!==j)}
    const result = solve(subset)
    verify(subset,result)
    return {row:i,order:result.order,...(result.min ? {bounds:[result.min.gap,result.max.gap]} : {})}
  })
}
