/**
 * Work kept off the render path (36.8): runs `task` when the JS thread is idle after the current
 * frame (`requestIdleCallback`, or the next macrotask where it is missing). Returns a cancel.
 */
export function whenIdle(task: () => void): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(() => task());
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(task, 0);
  return () => clearTimeout(id);
}
