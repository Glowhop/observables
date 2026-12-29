import Observable from "./Observable";
import { emit, resolve, throwErrors } from "./utils";

interface GetEntry<T> {
  (index: number): T | undefined;
  <W>(index: number, accessor: (value: T | undefined) => W): W;
}

export default class ObservableList<T> extends Observable<Array<T>> {
  private _indexListeners: Map<number, Set<(value: T | undefined) => void>> =
    new Map();

  // Keeps the broadcast to list-wide subscribers in one place so we can ensure
  // they only fire once per mutation.
  private notifyGlobalSubscribers() {
    return emit(this._listeners, () => this.get());
  }

  private notifyIndexListeners(index: number) {
    return emit(this._indexListeners.get(index), () => this.getEntry(index));
  }

  // Emits the latest value for a particular index and mirrors the change to the
  // aggregate listeners immediately after.
  private notifyEntrySubscribers(index: number) {
    throwErrors([
      ...this.notifyIndexListeners(index),
      ...this.notifyGlobalSubscribers(),
    ]);
  }

  // Emits every tracked index from `fromIndex` on, then the list-wide
  // subscribers. Removing an entry shifts all the following ones left, so they
  // must be re-emitted for consumers tracking a given position to stay in sync.
  private notifyEntriesFrom(fromIndex = Number.NEGATIVE_INFINITY) {
    const errors: unknown[] = [];
    // Iterate over a copy: listeners may (un)subscribe while being notified.
    for (const index of [...this._indexListeners.keys()]) {
      if (index < fromIndex) continue;
      errors.push(...this.notifyIndexListeners(index));
    }
    errors.push(...this.notifyGlobalSubscribers());
    throwErrors(errors);
  }

  private ensureIndexListeners(index: number) {
    const listeners = this._indexListeners.get(index) || new Set();
    if (!this._indexListeners.has(index)) {
      this._indexListeners.set(index, listeners);
    }
    return listeners;
  }

  public getEntry: GetEntry<T> = <W>(
    index: number,
    accessor?: (value: T | undefined) => W,
  ) => {
    const value = this._value[index];
    return accessor ? accessor(value) : value;
  };

  // Replaces an entry, or appends it when `index` is the end of the list. Any
  // other index is ignored, as it would leave holes in the array.
  public setEntry(index: number, value: T | ((value: T | undefined) => T)) {
    if (!Number.isInteger(index) || index < 0 || index > this._value.length)
      return;
    this._value[index] = resolve(value, this.getEntry(index));
    this.notifyEntrySubscribers(index);
  }

  public addEntry(value: T) {
    this._value.push(value);
    this.notifyEntrySubscribers(this._value.length - 1);
  }

  public removeEntry(index: number) {
    if (!Number.isInteger(index) || index < 0 || index >= this._value.length)
      return;
    this._value.splice(index, 1);
    this.notifyEntriesFrom(index);
  }

  public clear() {
    this._value.length = 0;
    this.notify();
  }

  public notify() {
    this.notifyEntriesFrom();
  }

  public subscribeEntry(
    index: number,
    fn: (value: T | undefined) => void,
  ): () => void {
    this.ensureIndexListeners(index).add(fn);
    return () => {
      this.unsubscribeEntry(index, fn);
    };
  }

  public unsubscribeEntry(index: number, fn: (value: T | undefined) => void) {
    const listeners = this._indexListeners.get(index);
    if (!listeners) return;
    listeners.delete(fn);
    if (listeners.size === 0) this._indexListeners.delete(index);
  }

  *[Symbol.iterator]() {
    for (let i = 0; i < this._value.length; i++) {
      yield this.getEntry(i) as T;
    }
  }

  *map<W>(callback: (entry: T, index: number) => W) {
    for (const [i] of this._value.entries()) {
      yield callback(this.getEntry(i) as T, i);
    }
  }
  async *mapAsync<W>(callback: (entry: T, index: number) => Promise<W>) {
    for (const [i] of this._value.entries()) {
      yield await callback(this.getEntry(i) as T, i);
    }
  }

  get [Symbol.toStringTag]() {
    return "ObservableList";
  }
}
