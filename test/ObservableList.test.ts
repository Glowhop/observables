import { describe, expect, it } from "bun:test";
import ObservableList from "../src/ObservableList";

describe("ObservableList", () => {
  it("notifies list and index subscribers when values change", () => {
    const list = new ObservableList([0]);
    const listValues: number[][] = [];
    const indexValues: Array<number | undefined> = [];

    list.subscribe((value) => listValues.push([...value]));
    list.subscribeEntry(0, (value) => indexValues.push(value));

    list.set([2]);
    list.setEntry(0, (previous) => (previous ?? 0) + 3);

    expect(listValues).toEqual([[2], [5]]);
    expect(indexValues).toEqual([2, 5]);
  });

  it("adds and removes items while notifying relevant subscribers", () => {
    const list = new ObservableList<number>([]);
    const indexValues: Array<number | undefined> = [];
    const collectionSizes: number[] = [];

    list.subscribe((value) => collectionSizes.push(value.length));
    list.subscribeEntry(0, (value) => indexValues.push(value));

    list.addEntry(10);
    list.removeEntry(0);
    list.removeEntry(0); // out of range, should be ignored

    expect(indexValues).toEqual([10, undefined]);
    expect(collectionSizes).toEqual([1, 0]);
  });

  it("notifies current index listeners through notify", () => {
    const list = new ObservableList([1, 2]);
    const indexValues: Array<number | undefined> = [];

    list.subscribeEntry(0, (value) => indexValues.push(value));

    list.setEntry(0, 4);
    list.notify();

    expect(indexValues).toEqual([4, 4]);
  });

  it("clears the collection and notifies list subscribers once", () => {
    const list = new ObservableList([1, 2, 3]);
    const snapshots: number[][] = [];

    list.subscribe((value) => snapshots.push([...value]));

    list.clear();

    expect(snapshots).toEqual([[]]);
    expect(list.get()).toEqual([]);
  });

  it("iterates over items with the Symbol.iterator contract", () => {
    const list = new ObservableList([1, 2, 3]);

    expect([...list]).toEqual([1, 2, 3]);
  });

  it("maps entries using the map helper", () => {
    const list = new ObservableList(["a", "b"]);

    const mapped = [
      ...list.map((value, index) => `${index}:${value.toUpperCase()}`),
    ];

    expect(mapped).toEqual(["0:A", "1:B"]);
  });

  it("maps entries using the mapAsync helper", async () => {
    const list = new ObservableList(["x", "y"]);
    const results: string[] = [];

    for await (const value of list.mapAsync(async (entry, index) => {
      return `${index}-${entry.repeat(2)}`;
    })) {
      results.push(value);
    }

    expect(results).toEqual(["0-xx", "1-yy"]);
  });

  it("only notifies the index of the added entry", () => {
    const list = new ObservableList([1]);
    const calls: Array<[number, number | undefined]> = [];
    for (const index of [0, 1, 2]) {
      list.subscribeEntry(index, (value) => calls.push([index, value]));
    }

    list.addEntry(9);

    expect(calls).toEqual([[1, 9]]);
  });

  it("ignores setEntry and removeEntry on invalid indexes", () => {
    const list = new ObservableList([1, 2]);
    let notifications = 0;
    list.subscribe(() => notifications++);

    for (const index of [-1, 0.5, Number.NaN, 3]) {
      list.setEntry(index, 5);
      list.removeEntry(index);
    }

    expect(Object.entries(list.get())).toEqual([
      ["0", 1],
      ["1", 2],
    ]);
    expect(notifications).toBe(0);
  });

  it("appends when setEntry targets the end of the list", () => {
    const list = new ObservableList([1]);

    list.setEntry(1, 2);

    expect(list.get()).toEqual([1, 2]);
  });

  it("notifies everyone even when an index subscriber throws", () => {
    const list = new ObservableList([1, 2]);
    const received: string[] = [];
    list.subscribeEntry(0, () => {
      throw new Error("boom");
    });
    list.subscribeEntry(0, () => received.push("index 0"));
    list.subscribeEntry(1, () => received.push("index 1"));
    list.subscribe(() => received.push("list"));

    expect(() => list.setEntry(0, 5)).toThrow("boom");
    expect(received.splice(0)).toEqual(["index 0", "list"]);

    expect(() => list.removeEntry(0)).toThrow("boom");
    expect(received.splice(0)).toEqual(["index 0", "index 1", "list"]);

    expect(() => list.notify()).toThrow("boom");
    expect(received).toEqual(["index 0", "index 1", "list"]);
  });

  it("releases index listeners once the last one unsubscribes", () => {
    const list = new ObservableList([1]);
    const received: Array<number | undefined> = [];
    const offA = list.subscribeEntry(0, () => {});
    const offB = list.subscribeEntry(0, (value) => received.push(value));

    offA();
    list.setEntry(0, 2);
    offB();
    offB(); // unsubscribing twice is harmless

    expect(received).toEqual([2]);
    expect(list["_indexListeners"].size).toBe(0);
  });

  it("notifies index subscribers before list subscribers", () => {
    const list = new ObservableList([1]);
    const calls: string[] = [];
    list.subscribe(() => calls.push("list"));
    list.subscribeEntry(0, () => calls.push("index"));

    list.setEntry(0, 2);
    list.set([3]);
    list.removeEntry(0);
    list.clear();

    expect(calls).toEqual(Array(4).fill(["index", "list"]).flat());
  });

  it("clears the array in place", () => {
    const source = [1, 2];
    const list = new ObservableList(source);

    list.clear();

    expect(list.get()).toBe(source);
    expect(source).toEqual([]);
  });
});
