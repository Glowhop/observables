# @glowhop/observables

Lightweight primitives for modelling observable values, lists, and maps in TypeScript. Keep your business logic framework-agnostic while still composing reactive flows easily.

## Features

- Tiny, framework-agnostic `Observable`, `ObservableList`, and `ObservableMap` classes.
- Ergonomic helpers for entry-level subscriptions and sync or async iteration.
- Fully typed ESM and CommonJS builds with sourcemaps.

## Installation

```bash
npm install @glowhop/observables
# or
yarn add @glowhop/observables
# or
pnpm add @glowhop/observables
```

The library is independent of any UI framework; use it directly or build thin adapters for your favourite renderer.

## Quick start

```ts
import { Observable } from "@glowhop/observables";

const counter = new Observable(0);

const unsubscribe = counter.subscribe((value) => {
	console.log("value changed:", value);
});

counter.set((previous) => previous + 1); // logs: value changed: 1
console.log(counter.get()); // 1

unsubscribe();
```

### Working with collections

```ts
import { ObservableList, ObservableMap } from "@glowhop/observables";

const todos = new ObservableList(["add docs"]);
todos.subscribeEntry(0, (value) => {
  console.log("first todo:", value);
});

todos.addEntry("ship release"); // nothing logged: index 0 did not change
todos.setEntry(0, "write README"); // first todo: write README

const settings = new ObservableMap([["theme", "dark"]]);
settings.subscribeEntry("theme", console.log);
settings.setEntry("theme", "light"); // light
settings.removeEntry("theme"); // undefined
```

### Reading and deriving values

`get` and `getEntry` accept an optional accessor to derive a value in a single pass:

```ts
const user = new Observable({ name: "Ada", age: 36 });
user.get((value) => value.name); // "Ada"

const scores = new ObservableMap([["ada", 10]]);
scores.getEntry("ada"); // 10
scores.getEntry("bob", (value) => value ?? 0); // 0
```

### Iterating

Lists and maps are iterable. Use `iter` and `iterAsync` to transform entries along the way; the callback receives the entry, then its index or key:

```ts
const prices = new ObservableList([10, 20]);

for (const price of prices) console.log(price); // 10, 20

const labels = [...prices.iter((price, index) => `${index}: ${price}`)];
// ["0: 10", "1: 20"]

for await (const price of prices.iterAsync(async (value) => value * 2)) {
  console.log(price); // 20, 40
}
```

Both return generators, so they are lazy: the callback only runs as you consume them. Calling `prices.iter(callback)` on its own does nothing. `iterAsync` processes entries one at a time, in order.

### Good to know

- **Collections are mutated in place.** `setEntry`, `addEntry` and `removeEntry` modify the array or `Map` you provided, and `get()` keeps returning the same reference. Copy the data yourself if you need immutability, e.g. `list.set((previous) => [...previous, item])`.
- **Use `set([])` to empty a list or a map.** It provides a new reference and leaves the previous collection untouched.
- **Entry subscribers run before collection subscribers**, whatever the mutation.
- **`set` notifies every entry subscriber**, even those whose value did not change.
- **List subscriptions follow a position, not an item.** `removeEntry(index)` shifts the following items, so subscribers to that index and all later ones are notified.
- **Subscribers always receive the latest value.** If a subscriber calls `set` while being notified, the following ones may receive the new value twice and never see the intermediate one.
- **A throwing subscriber does not prevent the others from running.** The error is rethrown once everyone has been notified; several errors are grouped in an `AggregateError`.
- **`ObservableList` ignores invalid indexes.** `setEntry(list.get().length, value)` appends; anything further is a no-op, as are negative and non-integer indexes. `removeEntry` ignores any index outside the list.

Refer to the TypeScript definitions in `dist/` or the source files in `src/` for the complete API surface. Since the API stays framework-neutral you can pair it with React, Vue, Solid, Svelte, or any custom renderer by wiring subscriptions into your own hooks/effects.

### Migrating from 1.x to 2.0

`map` and `mapAsync` were renamed to `iter` and `iterAsync` on `ObservableList` and `ObservableMap`. Arguments and behaviour are unchanged:

```diff
- [...list.map((entry, index) => entry)];
+ [...list.iter((entry, index) => entry)];
```

`clear()` was also removed from both classes, starting with 1.3.4. Use `set([])` instead:

```diff
- list.clear();
+ list.set([]);
```

On a map, `clear()` used to empty the existing `Map`, whereas `set([])` replaces it: read it again with `get()` if you kept a reference.

## Development

```bash
bun install
bun test
bun run build
```

The build produces ESM and CommonJS bundles with `.d.ts` declarations that are ready for publication to npm.

Releases are automated: every push to `main` runs the tests, builds the package, and lets semantic-release publish a new version when the conventional commit messages call for one.
