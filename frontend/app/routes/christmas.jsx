import PageHero from "../components/ui/PageHero";
import MoCoLink from "../motion/MoCoLink";
import { Button, Arrow } from "../components/ui/ui";
import { place } from "../config/home";
import { seo, SITE_URL } from "../lib/seo.js";
import { catPath } from "../lib/menuSeo.js";

/* Seasonal page for Christmas and year-end parties (December push). */

const FAQ = [
  ["How many people can you seat?", "Book online for groups of up to 45. For bigger parties, or to take over a section of the restaurant, send us an events enquiry and we’ll plan it with you."],
  ["What do we eat?", "Order from the full menu on the night. Our meat and grill platters are made for sharing, and pizzas, pasta and starters keep a big table happy."],
  ["Do you serve drinks?", "Yes. Brewerkz craft beer on tap, cocktails, wine and spirits at the bar, plus mocktails, soft drinks and coffee."],
  ["Where are you?", "163 Rochor Road, Singapore 188438, a short walk from Bugis MRT. Open daily, 11:30am – 10:30pm."],
];

export const meta = () =>
  seo({
    title: "Christmas & Year-End Party Venue in Bugis | BrewGrillz Singapore",
    description: "Plan your Christmas dinner, office year-end party or team gathering at BrewGrillz in Bugis: long tables for up to 45, sharing platters, steaks, pizza and Brewerkz craft beer. Book online.",
    path: "/christmas",
    image: `${SITE_URL}/images/place/long-table.webp`,
    schema: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  });

export default function Christmas() {
  return (
    <>
      <PageHero eyebrow="Christmas & year-end parties" title="Wrap up the year" accent="together." script="long tables, cold pints" image={place("long-table")}>
        <p className="lead">Christmas dinners, office year-end parties and team nights at BrewGrillz in Bugis. Long tables, sharing platters off the grill and Brewerkz craft beer on tap.</p>
        <div className="phero__actions">
          <Button to="/reserve" variant="primary" icon={<Arrow />}>Book a table</Button>
          <Button to="/events#enquire" variant="ghost">Plan a bigger party</Button>
        </div>
      </PageHero>

      <section className="section">
        <div className="container xmas">
          <div className="xmas__grid">
            <article className="xmas__card">
              <h2 className="display xmas__title">Groups up to 45</h2>
              <p>Book online in a minute. Pick the day, the time and how many are coming. We’ll confirm by email.</p>
              <MoCoLink to="/reserve" className="xmas__link">Book a table <Arrow /></MoCoLink>
            </article>
            <article className="xmas__card">
              <h2 className="display xmas__title">Food for the table</h2>
              <p>Meat and grill platters, steaks, pizza and pasta, all ordered from the full menu on the night.</p>
              <MoCoLink to={catPath("platters")} className="xmas__link">See the platters <Arrow /></MoCoLink>
            </article>
            <article className="xmas__card">
              <h2 className="display xmas__title">Drinks at the bar</h2>
              <p>Three beers brewed for us by Brewerkz, plus cocktails, wine and spirits for the toasts.</p>
              <MoCoLink to="/bar" className="xmas__link">See the bar <Arrow /></MoCoLink>
            </article>
          </div>

          <div className="xmas__faq">
            <h2 className="display xmas__faqtitle">Good to know</h2>
            <dl>
              {FAQ.map(([q, a]) => (
                <div key={q} className="xmas__qa">
                  <dt>{q}</dt>
                  <dd>{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
