import type { ActionId } from "./types";

type ActionHandler = () => void;

const handlers = new Map<ActionId, ActionHandler>();

/**
 * Registers the handler for `id`, called by each feature's own module at
 * import time so it "self-registers" rather than being wired up by whatever
 * UI happens to trigger it. Re-registering the same id (e.g. on Vite HMR)
 * replaces the previous handler.
 */
export function registerAction(id: ActionId, handler: ActionHandler): void {
  handlers.set(id, handler);
}

/** Dispatches `id` to its registered handler, if any. */
export function runAction(id: ActionId): void {
  const handler = handlers.get(id);
  if (!handler) {
    console.warn(`No handler registered for action "${id}"`);
    return;
  }
  handler();
}
