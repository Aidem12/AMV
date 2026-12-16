// The order chosen for a side menu: a list of ids (Steam's own entry keys or tab numbers, and "p:<name>"
// for a plugin). Only the items with an id in the list move, among the places those items had; anything
// else (the running game, separators) keeps its place.

export const PLUGIN_ID = "p:";

export function arrangeBy<T>(items: T[], idOf: (item: T) => string | null, order: string[]): T[] {
  if (!order.length) return items;
  const rank = new Map(order.map((id, index) => [id, index]));
  const slots: number[] = [];
  const movable: T[] = [];
  items.forEach((item, index) => {
    const id = idOf(item);
    if (id !== null && rank.has(id)) {
      slots.push(index);
      movable.push(item);
    }
  });
  if (movable.length < 2) return items;
  const sorted = [...movable].sort((a, b) => (rank.get(idOf(a) as string) ?? 0) - (rank.get(idOf(b) as string) ?? 0));
  const result = [...items];
  slots.forEach((slot, index) => { result[slot] = sorted[index]; });
  return result;
}
