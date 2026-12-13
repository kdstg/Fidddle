/* Polyfill ES2024 Promise methods in Web Worker scope before loading PDF.js worker */
if (typeof Promise.withResolvers === "undefined") {
  Promise.withResolvers = function withResolvers() {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

if (typeof Promise.try === "undefined") {
  Promise.try = function promiseTry(fn, ...args) {
    return new Promise((resolve, reject) => {
      try {
        Promise.resolve(fn(...args)).then(resolve, reject);
      } catch (err) {
        reject(err);
      }
    });
  };
}

await import("./pdf.worker.min.mjs");
