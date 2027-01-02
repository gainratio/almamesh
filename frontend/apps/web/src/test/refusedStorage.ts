/** `localStorage` or `sessionStorage` of a browser that blocks storage: every use of it throws. */
export const refusedStorage = new Proxy({}, {
  get() {
    throw new DOMException('The operation is insecure.', 'SecurityError');
  },
});
