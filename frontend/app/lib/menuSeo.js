// Search pages for the menu: one page per category and one per dish / non-alcoholic drink.
// Address: /menu/<category>/<dish>. Alcohol (beer, cocktails, wine, spirits) gets a category page only.

export const CATEGORIES = {
  starters: {
    slug: "starters",
    title: "Starters & Bar Bites in Bugis",
    intro:
      "Start the table off right: signature chicken wings with our fiery house chilli, truffle fries, salt & pepper squid, nachos, sliders and fresh salads. Made for sharing with a cold pint.",
  },
  soups: {
    slug: "soups",
    title: "Soups",
    intro: "Warm, simple and made in-house: a creamy mushroom soup and a classic Italian minestrone, served with bread.",
  },
  skewers: {
    slug: "skewers-kebabs",
    title: "Skewers & Kebabs off the Grill",
    intro: "Shish tawook and lamb kofte, charred over the grill and served with sides and sauce. Smoky, juicy and easy to share.",
  },
  pizza: {
    slug: "pizza",
    title: "Pizza in Bugis",
    intro:
      "Ten pizzas, from a classic margherita to BBQ meat lover, honey garlic chicken, spicy seafood and pesto. Stretchy cheese, crisp crust, sized for one or for the table.",
  },
  pasta: {
    slug: "pasta-risotto",
    title: "Pasta & Risotto in Bugis",
    intro:
      "Carbonara, aglio olio, bolognaise, vongole, seafood linguini, creamy alfredo and risotto. Italian comfort food, cooked to order.",
  },
  burgers: {
    slug: "burgers",
    title: "Signature Burgers",
    intro: "A stacked beef burger and a crispy chicken burger, served with fries. Built big, made to be eaten with both hands.",
  },
  grill: {
    slug: "steaks-mains",
    title: "Steaks, Ribs & Grills in Bugis",
    intro:
      "The heart of BrewGrillz: flame-grilled tenderloin, ribeye and sirloin cooked how you like them, BBQ pork ribs, salmon, pork chop, chicken chop, fish & chips and schnitzel.",
  },
  platters: {
    slug: "platters",
    title: "Meat & Grill Platters for Sharing",
    intro:
      "Big wooden boards piled with grilled meats, sides and sauces, made for groups and nights out with the crew. The easiest way to feed the whole table.",
  },
  sides: {
    slug: "sides",
    title: "Sides",
    intro: "Mash, gratin, German potato, sweet potato, corn, coleslaw, spinach, grilled vegetables and baked potato. Add one to any steak or main.",
  },
  desserts: {
    slug: "desserts",
    title: "Desserts",
    intro: "Finish sweet: tiramisu, panna cotta, a warm chocolate lava cake and ice cream.",
  },
  beer: {
    slug: "craft-beer",
    title: "Craft Beer on Tap in Bugis",
    intro:
      "Three beers specially brewed for BrewGrillz by Brewerkz, poured fresh by the pint, plus chilled bottles and buckets of five. Dine-in only.",
  },
  cocktails: {
    slug: "cocktails",
    title: "Cocktails in Bugis",
    intro: "Classic cocktails mixed at the bar, from refreshing long drinks to stronger after-dinner pours. Dine-in only.",
  },
  wine: {
    slug: "wine",
    title: "Wine",
    intro: "House pours and bottles from Italy, Spain, France, Argentina and North Macedonia, chosen to go with grilled meat. Dine-in only.",
  },
  spirits: {
    slug: "spirits",
    title: "Spirits",
    intro: "House pours and premium whisky, gin, vodka, rum and tequila, served neat, on the rocks or with a mixer. Dine-in only.",
  },
  softdrinks: {
    slug: "mocktails-soft-drinks",
    title: "Mocktails, Iced Drinks & Soft Drinks",
    intro: "Non-alcoholic iced drinks, mocktails, juices and soft drinks. Order them with your food for pickup, or enjoy them at the bar.",
  },
  coffee: {
    slug: "coffee-tea",
    title: "Coffee, Chocolate & Tea",
    intro: "Espresso-based coffees from our La Cimbali machine, hot chocolate and hot tea. A good way to end a meal.",
  },
};

const BY_SLUG = Object.fromEntries(Object.entries(CATEGORIES).map(([id, c]) => [c.slug, id]));

// Which categories get a page for every item (food + non-alcoholic drinks).
const ITEM_PAGES = new Set(["starters", "soups", "skewers", "pizza", "pasta", "burgers", "grill", "platters", "sides", "desserts", "softdrinks", "coffee"]);

export const catPath = (catId) => `/menu/${CATEGORIES[catId]?.slug ?? catId}`;
export const itemPath = (catId, itemId) => `${catPath(catId)}/${itemId}`;
export const hasItemPage = (catId) => ITEM_PAGES.has(catId);

/** Items of a category in one flat list (drinks keep their section and size columns). */
export function itemsOf(cat) {
  if (cat.items) return cat.items.map((i) => ({ ...i, kind: "dish" }));
  return (cat.sections ?? []).flatMap((s) =>
    s.rows.map((r) => ({
      id: r.id,
      name: r.name,
      desc: r.info ?? "",
      available: r.available,
      kind: "drink",
      section: s.title,
      sectionSub: s.sub,
      sizes: s.cols.map((c, i) => ({ name: c || null, price: r.prices[i] })).filter((x) => x.price != null),
    })),
  );
}

export function findCategory(menu, slug) {
  const id = BY_SLUG[slug];
  return id ? menu?.categories?.find((c) => c.id === id) ?? null : null;
}

export function findItem(menu, catSlug, itemId) {
  const cat = findCategory(menu, catSlug);
  if (!cat || !hasItemPage(cat.id)) return null;
  const item = itemsOf(cat).find((i) => i.id === itemId);
  return item ? { cat, item } : null;
}

/** Every search page, for pre-building and the sitemap. */
export function allMenuPaths(menu) {
  const paths = [];
  for (const cat of menu?.categories ?? []) {
    if (!CATEGORIES[cat.id]) continue;
    paths.push(catPath(cat.id));
    if (hasItemPage(cat.id)) for (const item of itemsOf(cat)) paths.push(itemPath(cat.id, item.id));
  }
  return paths;
}

export const money = (n) => (n == null ? "" : `$${Number(n).toFixed(2)}`);
export const lowestPrice = (item) =>
  item.variants?.length ? Math.min(...item.variants.map((v) => v.price)) : item.sizes?.length ? Math.min(...item.sizes.map((s) => s.price)) : item.price;
