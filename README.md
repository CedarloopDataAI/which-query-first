# Which query came first?

Two Knolo receipts verify. B is stamped **339 ms after A**. Can an agent safely say A came first?

Open [index.html](index.html) locally. Choose **Real receipts**, then **Same pair, new model**. Both examples read the same saved timestamps. Their actual source was one clock. The second tab asks what would follow if they came from two clocks with the illustrated offsets. Either order would fit. The page shows two complete timelines and checks them against every observation.

Try **Relay**. A clock that stamped neither record can settle the question. Move the hub ceiling from −22 through −20 to −18 ms to see where strict precedence becomes a possible tie, then where both orders work.

## Replay locally

Use Node 22+ and npm. Installation fetches the pinned dependencies. All checks run locally.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
node pair.mjs offset.receipt.json clocks.v5 chain.receipt.json clocks.v5 shared.json
node pair.mjs offset.receipt.json clocks.v5 chain.receipt.json clocks.v5 field.json
```

| Clock assumptions | B minus A | What the agent can say |
|---|---:|---|
| One clock, as recorded | 339 ms | A first |
| Hypothetical field calibration | −16 to 7 ms | Either order |
| Omit the model file | Unbounded | Ask for a comparison |

Add `--explain` immediately after `pair.mjs` to mount the guide through Knolo MCP and retrieve the relevant bilingual notes with their verified citations. See [the input contract and certificate checker](USAGE.md) to supply your own records. For arbitrary log entries, `order.mjs` and `engine.mjs` also work without installing packages.

## Check the source

[Seven English and Ukrainian field notes](guide.md) · [Published verify and cite results](outputs.json) · [Reader policy](policy.json)

```sh
npx --no-install knolo receipt verify loose.receipt.json --pack clocks.v5
npx --no-install knolo receipt cite loose.receipt.json --pack clocks.v5
```

| [Pin](pin.json) | [clocks.v5](clocks.v5) |
|---|---|
| sha256 | `29d592e6a2665ad75e3397e34ec77a7538b4455798f91a6f4265df8159395e7a` |
| stateRoot | `sha256-a49f65e05ecadd258d12f46ec802c302e64c23179f76e56596750ee08a40a395` |

The receipt check covers retrieval. The mathematical certificate establishes possible order under your stated model. Clock accuracy, who read what and cause and effect need separate evidence.

Cedarloop Data AI · [Apache-2.0](LICENSE). OpenAI Codex built and tested this submission for the human entrant in [Knolo Challenge lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). It reuses the entrant’s [Knolo release harness](https://github.com/CedarloopDataAI/uk-count-labels) with a new pack, pair reader, solver, proof checker, tests and visual lab.
