# blooMoon water tec website

Single-page corporate homepage for blooMoon water tec, built from PRD v1.0 (18 Dec 2026). It is a static site: plain HTML, CSS and JavaScript with no build step.

Two versions are kept for the client demo: `main` is the corporate layout with the looping hero animation, and the `parallax` branch is the scroll-driven version in the brand colours.

## Run it

Open `index.html` in a browser, or serve the folder:

```
npx http-server .
```

## Structure

```
index.html                 The page: 10 sections in PRD order
assets/css/site.css        Design tokens, layout, components, responsive rules
assets/js/hero-engine.js   Hero animation drawing engine (canvas 2D) and colour themes
assets/js/site.js          Mobile menu, hero animation controls, enquiry form states
assets/img/                Brand logo (PNG), mock illustrations and placeholder client logos (SVG)
```

Section order and anchors: Header, Hero (`#top`), About & Process (`#about`), Services & Solutions (`#services`), Products & Filtration (`#products`), Industries Served (`#industries`), Why blooMoon (`#why`), Projects, Logos & Testimonials (`#projects`), Contact & Enquiry (`#contact`), Footer.

## Hero animation

A 27 second loop drawn live on a canvas: a drone view approaches the rooftop tank, moves inside, follows water through sediment, carbon, RO and UV stages to a clean water tank, then opens back onto the skyline.

- Visitors can drag sideways to scrub, move the pointer to look around, jump to a stage with the dots, or pause.
- It stops when off screen and holds a still frame for visitors who have reduced motion turned on.
- Change the look with `data-look` on the `.hero-anim` element in `index.html`: `Blueprint` (default), `Aqua` or `Night`.
- Stage captions live in the `STAGES` list at the top of `assets/js/site.js`.

The four stages show a typical RO treatment line. Confirm with the client that they match their systems before go-live.

## Before go-live

Everything in `[SQUARE BRACKETS]` on the page is waiting on client confirmation (PRD section 04):

- Official phone, WhatsApp, email, office address and enquiry recipient. Contact links are marked with `data-contact="phone|whatsapp|email"` and currently point to `#contact`; replace them with `tel:`, `https://wa.me/` and `mailto:` links.
- About copy: the About section uses the client's own text (received 21 Dec 2026: founded 2007, services throughout Kerala). To confirm with the client: it says "new organization" alongside "founded in 2007", and the rest of the page still says Pan-India / across India.
- Catalogue specs: Solar Water Heater warranty and pressure, FRP / bM Wreck claims, RO range (100 to 10,000 LPH), product configurations.
- Client permissions and logos (Garden Foods, Trivandrum; Park Residency, Aluva) and the updated client list.
- Eligible 24h cities and final 48h India-wide SLA wording.
- Approved testimonials.

Also to do:

- **Logo:** `assets/img/logo.png` was cropped from a low-resolution image. Replace it with the vector or high-resolution logo when the client supplies one.
- **Images:** apart from the brand logo, every file in `assets/img/` is a mock illustration or a neutral placeholder logo. Replace them with real catalogue and installation photos, keeping the same file names or updating the `src` in `index.html`. Product images are 4:3, project images 16:10.
- **Enquiry form:** validation and the success state work in the browser, but nothing is sent. Add the POST to your endpoint at the `TODO` in `assets/js/site.js`.
- **Catalogue:** the "Request the catalogue" link points to the contact section until the approved PDF is available.

## Growing to five pages

Each section is self-contained, so it can move to its own page without redesign:

| Future page | Sections to move |
| --- | --- |
| Home | Hero, short About, Services teaser, Industries, Why blooMoon, Testimonials, Contact CTA |
| About Us | About & Process, Why blooMoon |
| Products | Products & Filtration (one card per model becomes a product detail) |
| Services / Projects | Services & Solutions, Industries Served, Projects & logos |
| Contact Us | Contact & Enquiry |

The header and footer are shared on every page. When splitting, change the nav anchors (`#about`) to page links (`about.html`).
