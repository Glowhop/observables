interface Get<T> {
    (): T;
    <W>(accessor: (value: T) => W): W;
}
declare class Observable<T> {
    protected _listeners: Set<(value: T) => void>;
    _value: T;
    constructor(value: T);
    set(value: T | ((value: T) => T)): void;
    get: Get<T>;
    subscribe(fn: (value: T) => void): () => void;
    unsubscribe(fn: (value: T) => void): void;
    notify(): void;
    get [Symbol.toStringTag](): string;
    [Symbol.toPrimitive](hint: string): string | number | T;
}

interface GetEntry$1<T> {
    (index: number): T | undefined;
    <W>(index: number, accessor: (value: T | undefined) => W): W;
}
declare class ObservableList<T> extends Observable<Array<T>> {
    private _indexListeners;
    private notifyGlobalSubscribers;
    private notifyIndexListeners;
    private notifyEntrySubscribers;
    private notifyEntriesFrom;
    private ensureIndexListeners;
    getEntry: GetEntry$1<T>;
    setEntry(index: number, value: T | ((value: T | undefined) => T)): void;
    addEntry(value: T): void;
    removeEntry(index: number): void;
    notify(): void;
    subscribeEntry(index: number, fn: (value: T | undefined) => void): () => void;
    unsubscribeEntry(index: number, fn: (value: T | undefined) => void): void;
    [Symbol.iterator](): Generator<T, void, unknown>;
    iter<W>(callback: (entry: T, index: number) => W): Generator<W, void, unknown>;
    iterAsync<W>(callback: (entry: T, index: number) => Promise<W>): AsyncGenerator<Awaited<W>, void, unknown>;
    get [Symbol.toStringTag](): string;
}

interface GetEntry<K, T> {
    (key: K): T | undefined;
    <W>(key: K, accessor: (value: T | undefined) => W): W;
}
declare class ObservableMap<K, T> extends Observable<Map<K, T>> {
    private _keyListeners;
    private notifyGlobalSubscribers;
    private notifyKeyListeners;
    private notifyEntrySubscribers;
    private ensureKeyListeners;
    constructor(rawValue: [K, T][] | Map<K, T>);
    set(value: ([K, T][] | Map<K, T>) | ((value: Map<K, T>) => [K, T][] | Map<K, T>)): void;
    removeEntry(key: K): void;
    getEntry: GetEntry<K, T>;
    setEntry(key: K, value: T | ((value: T | undefined) => T)): void;
    notify(): void;
    subscribeEntry(key: K, fn: (value: T | undefined) => void): () => void;
    unsubscribeEntry(key: K, fn: (value: T | undefined) => void): void;
    [Symbol.iterator](): Generator<[K, T], void, unknown>;
    iter<W>(callback: (entry: T, key: K) => W): Generator<W, void, unknown>;
    iterAsync<W>(callback: (entry: T, key: K) => Promise<W>): AsyncGenerator<Awaited<W>, void, unknown>;
    get [Symbol.toStringTag](): string;
}

export { Observable, ObservableList, ObservableMap };
