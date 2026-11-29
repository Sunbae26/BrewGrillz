import { useState } from "react";
import { useParams } from "react-router";
import MoCoLink from "../motion/MoCoLink";
import { Button, Sticker, Flame, Arrow } from "../components/ui/ui";
import QtyStepper from "../components/ui/QtyStepper";
import DeliveryLinks from "../components/ui/DeliveryLinks";
import Placeholder from "../components/ui/Placeholder";
import { useCart, MAX_QTY } from "../lib/cart.jsx";
import { loadOrNull, useMenu } from "../lib/queries.js";
import { seo, SITE_URL } from "../lib/seo.js";
import { CATEGORIES, catPath, itemPath, itemsOf, findItem, findCategory, money, lowestPrice } from "../lib/menuSeo.js";

/* One page per dish and non-alcoholic drink, e.g. /menu/steaks-mains/tenderloin (for Google). */

const TAG_LABEL = { "chefs-choice": "Chef’s choice", signature: "Signature", spicy: "Spicy", veg: "Vegetarian", sharing: "Great for sharing" };
const TAG_TONE = { "chefs-choice": "red", signature: "cream", spicy: "red", veg: "lime", sharing: "cream" };
const img = (name) => ({ xs: `/images/food/${name}-xs.webp`, sm: `/images/food/${name}-sm.webp`, src: `/images/food/${name}.webp` });

// What to suggest alongside each kind of dish
const PAIRS = {
  grill: ["sides", "starters"], platters: ["sides", "softdrinks"], burgers: ["starters", "softdrinks"], pizza: ["starters", "softdrinks"],
  pasta: ["starters", "desserts"], skewers: ["sides", "softdrinks"], starters: ["platters", "pizza"], soups: ["pasta", "pizza"],
  sides: ["grill", "platters"], desserts: ["coffee"], softdrinks: ["starters", "pizza"], coffee: ["desserts"],
};

function describe(item, cat) {
  if (item.desc) return item.desc;
  return `${item.name}${item.section ? ` (${item.section.toLowerCase()})` : ""} from the ${cat.name.toLowerCase()} menu at BrewGrillz.`;
}

export async function loader() {
  return { menu: await loadOrNull("/menu") };
}

// Addresses that weren't pre-built (e.g. a dish renamed later) still load, and show "not on the menu".
export async function clientLoader({ serverLoader }) {
  try { return await serverLoader(); } catch { return { menu: null }; }
}

export const meta = ({ params, loaderData }) => {
  const found = findItem(loaderData?.menu, params.cat, params.item);
  if (!found) return [{ title: "Menu | BrewGrillz Singapore" }, { name: "robots", content: "noindex" }];
  const { cat, item } = found;
  const path = itemPath(cat.id, item.id);
  const price = lowestPrice(item);
  const text = describe(item, cat);
  const short = text.length > 115 ? `${text.slice(0, 115).replace(/\s+\S*$/, "")}…` : text;
  return seo({
    title: `${item.name} | ${cat.name} in Bugis | BrewGrillz`,
    description: `${short} ${money(price)}. Order for pickup or dine in at BrewGrillz, 163 Rochor Road, Bugis.`,
    path,
    image: item.image ? `${SITE_URL}/images/food/${item.image}.webp` : undefined,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Menu", item: `${SITE_URL}/menu` },
          { "@type": "ListItem", position: 3, name: cat.name, item: `${SITE_URL}${catPath(cat.id)}` },
          { "@type": "ListItem", position: 4, name: item.name, item: `${SITE_URL}${path}` },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "MenuItem",
        name: item.name,
        description: text,
        url: `${SITE_URL}${path}`,
        ...(item.image ? { image: `${SITE_URL}/images/food/${item.image}.webp` } : {}),
        ...(item.tags?.includes("veg") ? { suitableForDiet: "https://schema.org/VegetarianDiet" } : {}),
        offers: {
          "@type": "Offer",
          price: String(price),
          priceCurrency: "SGD",
          availability: item.available === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        },
        isPartOf: { "@type": "Restaurant", "@id": `${SITE_URL}/#restaurant`, name: "BrewGrillz" },
      },
    ],
  });
};

function BuyPanel({ item, cat }) {
  const { add, setOpen } = useCart();
  const sizes = item.variants?.length ? item.variants : item.sizes?.length > 1 ? item.sizes.map((s) => ({ name: s.name, price: s.price })) : null;
  const [size, setSize] = useState(0);
  const [choices, setChoices] = useState({});
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [missing, setMissing] = useState(null);
  const [added, setAdded] = useState(null);
  const unit = sizes ? sizes[size].price : item.price ?? item.sizes?.[0]?.price;

  const addToOrder = () => {
    const need = item.options?.find((o) => !choices[o.name]);
    if (need) return setMissing(need.name);
    add({ slug: item.id, name: item.name, image: item.image || null, variant: sizes?.[size]?.name || null, options: { ...choices }, notes: notes.trim(), unitPrice: unit, qty });
    setAdded(`${qty} × ${item.name}`);
  };

  return (
    <div className="dpage__buy">
      {sizes && (
        <div className="modal__group">
          <span className="modal__label">Size</span>
          <div className="chips">
            {sizes.map((v, i) => (
              <button key={v.name ?? i} type="button" className={`chip ${i === size ? "is-on" : ""}`} onClick={() => setSize(i)}>{v.name} · {money(v.price)}</button>
            ))}
          </div>
        </div>
      )}
      {item.options?.map((o) => (
        <div key={o.name} className="modal__group">
          <span className="modal__label">{o.name} {missing === o.name && <em className="modal__err">Please choose one</em>}</span>
          <div className="chips">
            {o.choices.map((c) => (
              <button key={c} type="button" className={`chip ${choices[o.name] === c ? "is-on" : ""}`} onClick={() => { setChoices((s) => ({ ...s, [o.name]: c })); setMissing(null); }}>{c}</button>
            ))}
          </div>
        </div>
      ))}
      {cat.orderable && (
        <>
          <label className="modal__group">
            <span className="modal__label">Notes for the kitchen (optional)</span>
            <input className="modal__notes" maxLength={140} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. no onions, sauce on the side" />
          </label>
          <div className="modal__buy">
            <span className="modal__price">{money(Math.round(unit * qty * 100) / 100)}</span>
            <QtyStepper value={qty} min={1} max={MAX_QTY} onChange={(q) => setQty(Math.max(1, Math.min(MAX_QTY, q)))} />
            {item.available === false ? <Button variant="ghost" disabled>Sold out today</Button> : <Button variant="primary" icon={<Arrow />} onClick={addToOrder}>Add to order</Button>}
          </div>
          {added && (
            <p className="dpage__added" role="status">
              Added {added}. <button type="button" className="dpage__view" onClick={() => setOpen(true)}>View your order</button> or <MoCoLink to="/checkout">go to checkout</MoCoLink>.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function MiniCard({ cat, item }) {
  const pic = item.image && img(item.image);
  return (
    <MoCoLink to={itemPath(cat.id, item.id)} className="mini">
      <span className={`mini__media ${pic ? "" : "mini__media--empty"}`}>
        {pic ? <img src={pic.xs} alt="" loading="lazy" decoding="async" /> : <Flame />}
      </span>
      <span className="mini__body">
        <b>{item.name}</b>
        <span>{money(lowestPrice(item))}</span>
      </span>
    </MoCoLink>
  );
}

export default function MenuItem({ loaderData }) {
  const { cat: catSlug, item: itemId } = useParams();
  const { data: menu, isError } = useMenu(loaderData?.menu ?? undefined);
  if (!menu) return <section className="seo-page"><div className="container seo-loading"><Flame /> {isError ? "We can’t load the menu right now. Please refresh." : "Firing up the menu…"}</div></section>;

  const found = findItem(menu, catSlug, itemId);
  if (!found) return <Placeholder notFound title="Not on the menu" blurb="We couldn’t find that dish. It may have changed name. Have a look at the full menu instead." />;
  const { cat, item } = found;
  const pic = item.image && img(item.image);
  const siblings = itemsOf(cat).filter((i) => i.id !== item.id).slice(0, 4);
  const pairs = (PAIRS[cat.id] ?? [])
    .map((id) => findCategory(menu, CATEGORIES[id]?.slug))
    .filter(Boolean)
    .flatMap((c) => itemsOf(c).filter((i) => i.available !== false).sort((x, y) => Boolean(y.image) - Boolean(x.image)).slice(0, 2).map((i) => ({ cat: c, item: i })))
    .slice(0, 4);

  return (
    <section className="seo-page">
      <div className="container dpage">
        <nav className="crumbs" aria-label="Breadcrumb">
          <MoCoLink to="/">Home</MoCoLink> <span aria-hidden="true">/</span> <MoCoLink to="/menu">Menu</MoCoLink> <span aria-hidden="true">/</span> <MoCoLink to={catPath(cat.id)}>{cat.name}</MoCoLink> <span aria-hidden="true">/</span> <span aria-current="page">{item.name}</span>
        </nav>

        <div className="dpage__grid">
          <div className={`dpage__media ${pic ? "" : "dpage__media--empty"}`}>
            {pic ? (
              <img src={pic.sm} srcSet={`${pic.sm} 900w, ${pic.src} 1400w`} sizes="(max-width: 860px) 100vw, 50vw" alt={item.name} fetchPriority="high" />
            ) : (
              <span className="dish__placeholder" aria-hidden="true"><Flame /><span className="western">BrewGrillz</span></span>
            )}
          </div>

          <div className="dpage__info">
            <span className="eyebrow">{cat.name}{item.section && item.section !== cat.name ? ` · ${item.section}` : ""}</span>
            <h1 className="display dpage__title">{item.name}</h1>
            {item.tags?.length > 0 && (
              <div className="modal__tags">{item.tags.map((t) => <Sticker key={t} tone={TAG_TONE[t]} rotate={-3}>{TAG_LABEL[t]}</Sticker>)}</div>
            )}
            <p className="dpage__price">
              {(item.variants?.length || item.sizes?.length > 1) && <small>from </small>}
              {money(lowestPrice(item))}
              {item.available === false && <span className="dpage__sold">Sold out today</span>}
            </p>
            <p className="dpage__desc">{describe(item, cat)}</p>
            {item.sectionSub && <p className="dpage__sub">{item.sectionSub}</p>}

            <BuyPanel item={item} cat={cat} />

            <ul className="dpage__how">
              <li><b>Pickup</b> Order here and collect at 163 Rochor Road, a short walk from Bugis MRT.</li>
              <li><b>Dine in</b> Open daily, 11:30am – 10:30pm. <MoCoLink to="/reserve">Book a table</MoCoLink>.</li>
              <li><b>Delivery</b> On GrabFood and foodpanda.</li>
            </ul>
            <DeliveryLinks compact />
          </div>
        </div>

        {pairs.length > 0 && (
          <section className="dpage__row">
            <h2 className="dpage__rowtitle">Goes well with</h2>
            <div className="minis">{pairs.map((p) => <MiniCard key={p.item.id} cat={p.cat} item={p.item} />)}</div>
          </section>
        )}
        {siblings.length > 0 && (
          <section className="dpage__row">
            <h2 className="dpage__rowtitle">More {cat.name.toLowerCase()}</h2>
            <div className="minis">{siblings.map((i) => <MiniCard key={i.id} cat={cat} item={i} />)}</div>
            <MoCoLink to={catPath(cat.id)} className="dpage__all">See all {cat.name.toLowerCase()} <Arrow /></MoCoLink>
          </section>
        )}
        {menu.notes?.prices && <p className="seo-note">{menu.notes.prices} {menu.notes.dietary}</p>}
      </div>
    </section>
  );
}
