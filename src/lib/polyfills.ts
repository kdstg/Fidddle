/* Lightweight ES2024 Promise polyfills for older iOS / Safari WebKit (iOS 16/17) */

interface PromiseWithResolversResult<T> {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
}

const promiseTarget = Promise as unknown as {
  withResolvers?: <T>() => PromiseWithResolversResult<T>;
  try?: <T, Args extends unknown[]>(
    fn: (...args: Args) => T | PromiseLike<T>,
    ...args: Args
  ) => Promise<Awaited<T>>;
};

if (typeof promiseTarget.withResolvers === "undefined") {
  promiseTarget.withResolvers = function <T>(): PromiseWithResolversResult<T> {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

if (typeof promiseTarget.try === "undefined") {
  promiseTarget.try = function <T, Args extends unknown[]>(
    fn: (...args: Args) => T | PromiseLike<T>,
    ...args: Args
  ): Promise<Awaited<T>> {
    return new Promise<Awaited<T>>((resolve, reject) => {
      try {
        Promise.resolve(fn(...args)).then(
          (val) => resolve(val as Awaited<T>),
          reject
        );
      } catch (err) {
        reject(err);
      }
    });
  };
}

export {};
