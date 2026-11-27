// PR lines grouped under numbered headings the way the AHNi purchase request form prints them
// (1 FEEDING, 2 ACCOMMODATION, ...): by the item's category, in the order categories first appear.
export const itemCategory = (item: any): string =>
  item?.item_detail?.category_detail?.name ||
  (typeof item?.item_detail?.category === "object" ? item?.item_detail?.category?.name : "") ||
  (typeof item?.item === "object" ? item?.item?.category_detail?.name || item?.item?.category?.name : "") ||
  "Items";

export const groupPrItems = (items: any[] = []) => {
  const groups: { heading: string; items: any[] }[] = [];
  for (const item of items) {
    const heading = itemCategory(item).toUpperCase();
    const group = groups.find((g) => g.heading === heading);
    if (group) group.items.push(item);
    else groups.push({ heading, items: [item] });
  }
  return groups;
};
