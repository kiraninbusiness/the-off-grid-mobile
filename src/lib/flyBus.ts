// Tiny event bus: a product card says "this photo just went into the bag" and the overlay animates it.
export type FlyItem = {uri: string; x: number; y: number; w: number; h: number};
type Listener = (item: FlyItem) => void;
const listeners = new Set<Listener>();
export function onFly(fn: Listener) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function flyToBag(item: FlyItem) { listeners.forEach((fn) => { try { fn(item); } catch { /* decoration only */ } }); }
