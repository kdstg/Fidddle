/* Lightweight ES2024 Promise & AbortSignal polyfills for older iOS / Safari WebKit (iOS 16/17) */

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

if (typeof AbortSignal !== "undefined") {
  const abortSignalTarget = AbortSignal as unknown as {
    any?: (signals: Iterable<AbortSignal>) => AbortSignal;
  };

  if (typeof abortSignalTarget.any === "undefined") {
    abortSignalTarget.any = function (signals: Iterable<AbortSignal>): AbortSignal {
      const controller = new AbortController();
      const signalList = Array.from(signals);

      for (const sig of signalList) {
        if (sig.aborted) {
          controller.abort(sig.reason);
          return controller.signal;
        }
      }

      const cleanup = () => {
        for (const sig of signalList) {
          sig.removeEventListener("abort", onAbort);
        }
      };

      const onAbort = function (this: AbortSignal) {
        controller.abort(this.reason);
        cleanup();
      };

      for (const sig of signalList) {
        sig.addEventListener("abort", onAbort, { once: true });
      }

      return controller.signal;
    };
  }
}

export {};
