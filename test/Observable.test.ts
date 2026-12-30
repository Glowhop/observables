import { describe, expect, it } from "bun:test";
import Observable from "../src/Observable";

describe("Observable", () => {
  it("notifies every subscriber when the value changes", () => {
    const observable = new Observable(0);
    const subscriberA: number[] = [];
    const subscriberB: number[] = [];

    observable.subscribe((value) => subscriberA.push(value));
    observable.subscribe((value) => subscriberB.push(value));

    observable.set(1);
    observable.set(2);

    expect(subscriberA).toEqual([1, 2]);
    expect(subscriberB).toEqual([1, 2]);
  });

  it("supports functional updates based on the previous value", () => {
    const observable = new Observable({ count: 1 });

    observable.set((prev) => ({ ...prev, count: prev.count + 1 }));

    expect(observable.get()).toEqual({ count: 2 });
  });

  it("invokes the get callback with the current value", () => {
    const observable = new Observable([1, 2, 3]);

    const sum = observable.get((value) =>
      value.reduce((total, item) => total + item, 0),
    );

    expect(sum).toBe(6);
    expect(observable.get()).toEqual([1, 2, 3]);
  });

  it("returns an unsubscribe function that stops notifications", () => {
    const observable = new Observable(0);
    const received: number[] = [];

    const unsubscribe = observable.subscribe((value) => received.push(value));

    observable.set(1);
    unsubscribe();
    observable.set(2);

    expect(received).toEqual([1]);
  });

  it("notifies the latest value when notify is called explicitly", () => {
    const observable = new Observable("initial");
    const received: string[] = [];

    observable.subscribe((value) => received.push(value));

    observable.notify();

    expect(received).toEqual(["initial"]);
  });

  it("behaves like the wrapped value when coerced to a primitive", () => {
    const wrap = (value: unknown) => new Observable(value) as any;

    expect(wrap(5) + 1).toBe(6);
    expect(wrap(5) == 5).toBe(true);
    expect("v:" + wrap("a")).toBe("v:a");
    expect(wrap(null) + 1).toBe(1);
    expect("v:" + wrap({ a: 1 })).toBe('v:{"a":1}');
    expect("v:" + wrap(Object.create(null))).toBe("v:{}");
    expect(Number(wrap("42"))).toBe(42);
  });

  it("renders values as strings, including Map, Set and symbols", () => {
    expect(`${new Observable("a")}`).toBe("a");
    expect(`${new Observable(null)}`).toBe("null");
    expect(`${new Observable({ a: 1 })}`).toBe('{"a":1}');
    expect(`${new Observable({ m: new Map([["a", 1]]) })}`).toBe(
      '{"m":[["a",1]]}',
    );
    expect(`${new Observable(new Set([1, 2]))}`).toBe("[1,2]");
    expect(`${new Observable(Symbol("x"))}`).toBe("Symbol(x)");
  });

  it("notifies every subscriber before rethrowing a subscriber error", () => {
    const observable = new Observable(0);
    const received: number[] = [];
    const error = new Error("boom");

    observable.subscribe(() => {
      throw error;
    });
    observable.subscribe((value) => received.push(value));

    expect(() => observable.set(1)).toThrow(error);
    expect(received).toEqual([1]);
  });

  it("groups the errors when several subscribers throw", () => {
    const observable = new Observable(0);
    const errors = [new Error("a"), new Error("b")];
    for (const error of errors) {
      observable.subscribe(() => {
        throw error;
      });
    }

    let thrown: unknown;
    try {
      observable.set(1);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(AggregateError);
    expect((thrown as AggregateError).errors).toEqual(errors);
  });

  it("calls a subscriber once when it re-subscribes itself", () => {
    const observable = new Observable(0);
    let calls = 0;
    const listener = () => {
      if (++calls > 10) return; // avoids hanging the suite on a regression
      observable.unsubscribe(listener);
      observable.subscribe(listener);
    };
    observable.subscribe(listener);

    observable.set(1);
    expect(calls).toBe(1);

    observable.set(2);
    expect(calls).toBe(2);
  });

  it("skips a subscriber removed by a previous one", () => {
    const observable = new Observable(0);
    const received: number[] = [];
    const listener = (value: number) => received.push(value);
    observable.subscribe(() => observable.unsubscribe(listener));
    observable.subscribe(listener);

    observable.set(1);

    expect(received).toEqual([]);
  });

  it("always gives the latest value when set is called by a subscriber", () => {
    const observable = new Observable(0);
    const received: number[] = [];
    observable.subscribe((value) => {
      if (value === 1) observable.set(2);
    });
    observable.subscribe((value) => received.push(value));

    observable.set(1);

    expect(received).toEqual([2, 2]);
  });
});
