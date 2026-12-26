# Investigating a handoff

## Start with the right question

The question here is the relative order of two recorded creation ticks. A query's start, a person's decision and delivery of a response are separate events. The calculation assumes constant additive offsets over the relevant period, a common nominal time scale and integer milliseconds. Account for timestamp precision, resets and clock adjustments before using it. If the model cannot represent the uncertainty, leave the order unresolved.

For two **distinct** Knolo bundles run `node pair.mjs [--explain] A.json A.v5 B.json B.v5 [model.json]`. Each bundle must verify with record-and-replay, an allow decision, a canonical UTC creation timestamp including milliseconds, and its own corresponding image. The tool snapshots the supplied local inputs in a temporary directory inside this checkout. It checks both citations against the bytes and reports the creation readings and receipt IDs. Keep the report local if the data is sensitive.

A model such as `{"a":"desk","b":"field","links":[["desk","field",-20,10]]}` assigns clocks externally. No model means two unrelated clocks. A single clock must have the same ID on both sides. In this release both demo queries used the same machine, represented by [shared.json](shared.json). [field.json](field.json) is a fictional counterfactual. A recorded time is an input to the calculation. The software cannot certify the clock or infer its identity from a receipt.

## Check a trace without reading bundles

Send one JSON object per line. The default command has no package dependencies.

```sh
echo '{"a":["d",100],"b":["f",112],"links":[["d","h",5,8],["h","f",-27,-22]]}' | node order.mjs
echo '{"a":["d",100],"b":["f",112],"links":[["d","h",5,8],["h","f",-27,-22]]}' | node order.mjs | node order.mjs --check
```

- `a` and `b` contain the clock ID followed by its recorded tick. Use integers in ±10¹⁴ ms. Clock IDs consist of an ASCII letter and up to 31 further letters, digits, hyphens or underscores.
- Each link `[X,Y,L,H]` means `L ≤ correction(Y) − correction(X) ≤ H`. Both bounds are inclusive integers in ±10⁹ ms. There can be up to 32 clocks and 128 links. They must all apply at once. A slower clock needs a more positive correction.
- `proof.order` is `a-first`, `b-first`, `a-or-tie`, `b-or-tie`, `same-tick`, `either`, `unbounded` or `conflict`. A conflict anywhere in the input invalidates the whole model. The report also recomputes the result with each row omitted individually. This sensitivity check cannot identify a faulty instrument.
- Exit 0 means processing succeeded, including an undecided or inconsistent finding. Exit 2 means invalid input, rejected proof or processing failure. Each JSON Lines input gets its own output. The output contains the original observations.

## Read the proof

The approach uses [temporal difference constraints](https://cdn.aaai.org/AAAI/2002/AAAI02-071.pdf). Each row makes an upper-bound edge X → Y of weight H and a reverse edge Y → X of weight −L. Along a path, adjacent terms cancel. The sum bounds the endpoint difference. A negative closed walk is impossible because it implies zero is negative.

[engine.mjs](engine.mjs) first runs Bellman–Ford from a virtual source to catch such a loop. Otherwise, the shortest path from A to B gives the tightest upper bound. Distances from A supply corrections attaining it because every edge respects the triangle inequality. Reverse A and B to obtain the lower bound. Add the recorded gap to both. Components disconnected from A and B keep any feasible corrections. With no route between A and B, the group containing B can slide freely.

The report lists corrections in `clocks` order. Each proof step is `[row,direction]`, using a zero-based link index and 1 for the upper bound or −1 for the reverse. `node order.mjs --check` checks only `input` and `proof`. It independently sums the two chains and verifies a full assignment at each endpoint. For inconsistency it checks one closed loop. For disconnected clocks it checks a partition and two witnesses. The checker runs no shortest-path algorithm. To check sources, use the separate receipt commands.

## Retrieve and reproduce

- [knolo-box](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) 0.1.2 builds the files scope from the guide alone. Other roots are empty. The build runs in a fresh directory with a separate home. The matching policy grants read and query to `box:reader`.
- `npm run mount` once prints the local reader configuration. Run `npx --no-install knolo-mcp --config PATH` from a stdio host with the printed path. Search for `relay bounds` or `проміжна станція`. Keep the resulting `.reader` directory local.
- `--explain` uses only the [fixed public queries](topics.mjs). It fetches the corresponding sections through @knolo/mcp 0.2.4, checks the returned text, binds each hit to a shipped bundle and verifies the cite output. Its citations refer to the saved queries. Clock IDs and readings stay out of search text.
- `npm test` compares the solver with enumeration on 20,480 three-clock cases, rejects broken certificates, rebuilds the image byte for byte, retrieves all seven topics in both languages and exercises [receipt export, verify and cite](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) via @knolo/cli 6.2.11. It checks fresh and published bundles, the pair examples and the generated page. Fresh bundles have new times and IDs. A verified receipt for the wrong question fails the topic check.
- `node page.mjs` regenerates the self-contained browser lab from the engine, examples, guide and saved evidence. The page checks mathematical certificates live. It displays precomputed citations. Use the CLI to replay them.
