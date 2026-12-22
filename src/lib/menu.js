export const CATEGORIES = [
  { id: 'coffee', name: 'Coffee' },
  { id: 'noncoffee', name: 'Non Coffee' },
  { id: 'play', name: 'Malibu Play' },
];

export const VAT_RATE = 0.05;

const item = (id, name, category, sort, variants, extra = {}) => ({
  id, name, category, sort, variants,
  description: '', flavors: [], unit: '', available: true,
  ...extra,
});

const hotIced = (hot, iced) => [{ label: 'Hot', price: hot }, { label: 'Iced', price: iced }];
const single = (price) => [{ label: '', price }];

export const DEFAULT_MENU = [
  item('espresso', 'Espresso', 'coffee', 1, [{ label: 'Hot', price: 160 }]),
  item('americano', 'Americano', 'coffee', 2, hotIced(190, 230)),
  item('latte', 'Latte', 'coffee', 3, hotIced(230, 290)),
  item('cappuccino', 'Cappuccino', 'coffee', 4, hotIced(230, 290)),
  item('mocha', 'Mocha', 'coffee', 5, hotIced(340, 390)),
  item('flavored-latte', 'Flavored Latte', 'coffee', 6, hotIced(300, 320), {
    flavors: ['Hazelnut', 'Caramel', 'Vanilla', 'Spanish'],
  }),
  item('hot-chocolate', 'Hot Chocolate', 'noncoffee', 10, single(290)),
  item('matcha-latte', 'Matcha Latte', 'noncoffee', 11, single(270)),
  item('strawberry-matcha', 'Strawberry Matcha', 'noncoffee', 12, single(350)),
  item('peanut-butter-brew', 'Peanut Butter Brew', 'noncoffee', 13, single(360)),
  item('blue-lagoon', 'Blue Lagoon', 'noncoffee', 14, single(180)),
  item('ps5', 'PlayStation 5', 'play', 20, single(100), { unit: '30 min' }),
  item('arcade', 'Arcade', 'play', 21, single(100), { unit: '30 min' }),
  item('driving-simulator', 'Driving Simulator', 'play', 22, single(300), { unit: '20 min' }),
  item('board-games', 'Board Games', 'play', 23, single(100), { unit: '30 min' }),
];

export const sortMenu = (items) =>
  [...items].sort((a, b) => (a.sort ?? 999) - (b.sort ?? 999) || a.name.localeCompare(b.name));

export const minPrice = (it) => Math.min(...it.variants.map((v) => Number(v.price) || 0));

export function totals(lines) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const vat = Math.round(subtotal * VAT_RATE);
  return { subtotal, vat, total: subtotal + vat };
}
