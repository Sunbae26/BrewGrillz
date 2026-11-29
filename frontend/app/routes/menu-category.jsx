import { useParams } from "react-router";
import MoCoLink from "../motion/MoCoLink";
import { Button, Sticker, Flame, Arrow } from "../components/ui/ui";
import DeliveryLinks from "../components/ui/DeliveryLinks";
import Placeholder from "../components/ui/Placeholder";
import { loadOrNull, useMenu } from "../lib/queries.js";
import { seo, SITE_URL } from "../lib/seo.js";
import { CATEGORIES, catPath, itemPath, itemsOf, findCategory, hasItemPage, money, lowestPrice } from "../lib/menuSeo.js";

/* One page per menu category, e.g. /menu/pizza or /menu/steaks-mains (for Google). */

const TAG_LABEL = { "chefs-choice": "Chef’s choice", signature: "Signature", spicy: "Spicy", veg: "Veg", sharing: "Share it" };
const TAG_TONE = { "chefs-choice": "red", signature: "cream", spicy: "red", veg: "lime", sharing: "cream" };
const img = (name) => ({ xs: `/images/food/${name}-xs.webp`, sm: `/images/food/${name}-sm.webp`, src: `/images/food/${name}.webp` });

export async function loader() {
  return { menu: await loadOrNull("/menu") };
}

// Addresses that weren't pre-built (e.g. a dish renamed later) still load, and show "not on the menu".
export async function clientLoader({ serverLoader }) {
  try { return await serverLoader(); } catch { return { menu: null }; }
}

export const meta = ({ params, loaderData }) => {
  const cat = findCategory(loaderData?.menu, params.cat);
  const copy = cat && CATEGORIES[cat.id];
  if (!copy) return [{ title: "Menu | BrewGrillz Singapore" }, { name: "robots", content: "noindex" }];
  const items = itemsOf(cat);
  const path = catPath(cat.id);
  const first = items.find((i) => i.image);
  return seo({
    title: `${copy.title} | BrewGrillz Singapore`,
    description: `${copy.intro.slice(0, 120).replace(/\s+\S*$/, "")}… ${items.length} on the menu at BrewGrillz, 163 Rochor Road, Bugis.${cat.orderable ? " Order online for pickup." : ""}`,
    path,
    image: first ? `${SITE_URL}/images/food/${first.image}.webp` : undefined,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Menu", item: `${SITE_URL}/menu` },
          { "@type": "ListItem", position: 3, name: cat.name, item: `${SITE_URL}${path}` },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "MenuSection",
        name: cat.name,
        description: copy.intro,
        url: `${SITE_URL}${path}`,
        hasMenuItem: items.map((i) => ({
          "@type": "MenuItem",
          name: i.name,
          ...(i.desc ? { description: i.desc } : {}),
          ...(hasItemPage(cat.id) ? { url: `${SITE_URL}${itemPath(cat.id, i.id)}` } : {}),
          offers: { "@type": "Offer", price: String(lowestPrice(i)), priceCurrency: "SGD" },
        })),
      },
    ],
  });
};

export default function MenuCategory({ loaderData }) {
  const { cat: slug } = useParams();
  const { data: menu, isError } = useMenu(loaderData?.menu ?? undefined);
  if (!menu) return <section className="seo-page"><div className="container seo-loading"><Flame /> {isError ? "We can’t load the menu right now. Please refresh." : "Firing up the menu…"}</div></section>;

  const cat = findCategory(menu, slug);
  if (!cat) return <Placeholder notFound title="Not on the menu" blurb="We couldn’t find that part of the menu. Have a look at the full menu instead." />;

  const copy = CATEGORIES[cat.id];
  const items = itemsOf(cat);
  const others = menu.categories.filter((c) => c.id !== cat.id && CATEGORIES[c.id]);

  return (
    <section className="seo-page">
      <header className="seo-hero">
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <MoCoLink to="/">Home</MoCoLink> <span aria-hidden="true">/</span> <MoCoLink to="/menu">Menu</MoCoLink> <span aria-hidden="true">/</span> <span aria-current="page">{cat.name}</span>
          </nav>
          <span className="eyebrow">BrewGrillz menu · Bugis</span>
          <h1 className="display seo-hero__title">{copy.title}</h1>
          <p className="lead seo-hero__intro">{copy.intro}</p>
          <div className="seo-hero__meta">
            <span>{items.length} on the menu</span>
            <span>From {money(Math.min(...items.map(lowestPrice)))}</span>
            <span>{cat.orderable ? "Pickup, dine-in, GrabFood & foodpanda" : "Dine-in only"}</span>
          </div>
        </div>
      </header>

      <div className="container seo-body">
        {cat.items ? (
          <div className="dishes">
            {items.map((it) => {
              const pic = it.image && img(it.image);
              return (
                <MoCoLink key={it.id} to={itemPath(cat.id, it.id)} className="dish" data-cursor-label="View">
                  <div className={`dish__media ${pic ? "" : "dish__media--empty"}`}>
                    {pic ? (
                      <img src={pic.xs} srcSet={`${pic.xs} 520w, ${pic.sm} 900w`} sizes="(max-width: 640px) 92vw, (max-width: 1100px) 45vw, 30vw" alt={it.name} loading="lazy" decoding="async" />
                    ) : (
                      <span className="dish__placeholder" aria-hidden="true"><Flame /><span className="western">BrewGrillz</span></span>
                    )}
                    {it.available === false ? <Sticker tone="cream" rotate={-5} className="dish__sticker">Sold out</Sticker> : it.tags?.[0] && <Sticker tone={TAG_TONE[it.tags[0]]} rotate={-5} className="dish__sticker">{TAG_LABEL[it.tags[0]]}</Sticker>}
                  </div>
                  <div className="dish__body">
                    <div className="dish__top">
                      <h2 className="dish__name">{it.name}</h2>
                      <span className="dish__price">{it.variants?.length ? <small>from </small> : null}{money(lowestPrice(it))}</span>
                    </div>
                    {it.desc && <p className="dish__desc">{it.desc}</p>}
                    <span className="dish__more">View dish <Arrow /></span>
                  </div>
                </MoCoLink>
              );
            })}
          </div>
        ) : (
          <div className="board">
            {cat.sections.map((s) => (
              <div key={s.title} className="board__block">
                <div className="board__head">
                  <div>
                    <h2 className="board__title">{s.title}</h2>
                    {s.sub && <p className="board__sub">{s.sub}</p>}
                  </div>
                  {s.cols.some(Boolean) && <div className="board__cols" aria-hidden="true">{s.cols.map((c) => <span key={c}>{c}</span>)}</div>}
                </div>
                <ul className="board__rows">
                  {s.rows.map((r) => (
                    <li key={r.id} className={`board__row ${r.available === false ? "is-sold" : ""}`}>
                      <div className="board__name">
                        {hasItemPage(cat.id) ? <MoCoLink to={itemPath(cat.id, r.id)}><b>{r.name}</b></MoCoLink> : <b>{r.name}</b>}
                        {r.info && <span>{r.info}</span>}
                      </div>
                      <span className="board__dots" aria-hidden="true" />
                      <div className="board__prices">
                        {r.prices.map((p, i) => <span key={i} aria-label={s.cols[i] ? `${s.cols[i]} ${money(p)}` : undefined}>{p == null ? "—" : money(p)}</span>)}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <aside className="seo-cta">
          <div>
            <h2 className="display seo-cta__title">{cat.orderable ? "Hungry? Order for pickup" : "Come down for a drink"}</h2>
            <p>
              {cat.orderable
                ? "Order on our website and collect at 163 Rochor Road, a short walk from Bugis MRT. Open daily, 11:30am – 10:30pm."
                : "Find us at 163 Rochor Road, a short walk from Bugis MRT. Open daily, 11:30am – 10:30pm. Alcohol is served at the restaurant only."}
            </p>
          </div>
          <div className="seo-cta__actions">
            {cat.orderable ? <Button to="/menu" variant="primary" icon={<Arrow />}>Order online</Button> : <Button to="/reserve" variant="primary" icon={<Arrow />}>Book a table</Button>}
            <Button to={cat.orderable ? "/reserve" : "/bar"} variant="ghost">{cat.orderable ? "Book a table" : "See the bar"}</Button>
          </div>
          {cat.orderable && <DeliveryLinks compact />}
        </aside>

        <nav className="seo-more" aria-label="More of the menu">
          <h2 className="seo-more__title">More from the menu</h2>
          <ul>
            {others.map((c) => <li key={c.id}><MoCoLink to={catPath(c.id)}>{c.name}</MoCoLink></li>)}
            <li><MoCoLink to="/menu">Full menu</MoCoLink></li>
          </ul>
        </nav>
        {menu.notes?.prices && <p className="seo-note">{menu.notes.prices}</p>}
      </div>
    </section>
  );
}
