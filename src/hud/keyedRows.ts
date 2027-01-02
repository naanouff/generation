/** Ce qu’une liste doit savoir faire : un `ul` de la page, ou un faux dans les tests. */
type RowList<Row> = { replaceChildren: (...rows: Row[]) => void };
type Row = { replaceWith: (row: never) => void };

export type KeyedRows<Item> = { sync: (items: readonly Item[]) => void };

/** Une ligne par élément, gardée tant que son texte ne change pas : seule la ligne touchée se réécrit. */
export function createKeyedRows<Item, Node extends Row>(
  list: RowList<Node>,
  { idOf, signOf, create }: { idOf: (item: Item) => string; signOf: (item: Item) => string; create: (item: Item) => Node }
): KeyedRows<Item> {
  let order = '';
  let rows = new Map<string, { sign: string; node: Node }>();
  return {
    sync(items) {
      const ids = items.map(idOf);
      const nextOrder = ids.join('|');
      const moved = nextOrder !== order;
      const next = new Map<string, { sign: string; node: Node }>();
      items.forEach((item, index) => {
        const id = ids[index]!;
        const sign = signOf(item);
        const shown = rows.get(id);
        if (shown?.sign === sign) return void next.set(id, shown);
        const node = create(item);
        if (shown && !moved) shown.node.replaceWith(node as never);
        next.set(id, { sign, node });
      });
      rows = next;
      if (!moved) return;
      order = nextOrder;
      list.replaceChildren(...[...rows.values()].map(({ node }) => node));
    },
  };
}
