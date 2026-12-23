# blooMoon water tec website

Single-page corporate homepage for blooMoon water tec, built from PRD v1.0 (18 Dec 2026). This branch (`v4`) is the parallax version in the Soft dusk colours: same flow and layout as `parallax`, lighter palette. Colours live in `assets/js/themes.js` (scene) and `assets/css/themes.css` (page); the branch default is set by `DEFAULT` in `themes.js`.

Two versions are kept for the client demo: `main` is the corporate layout with the looping hero animation, and this branch (`parallax`) is the scroll-driven version in the brand colours. It is a static site: plain HTML, CSS and JavaScript with no build step.

## Run it

Open `index.html` in a browser, or serve the folder:

```
npx http-server .
```

## Structure

```
index.html                 The page: 10 sections in PRD order, each one a chapter of the water journey
assets/css/parallax.css    Brand tokens, chapters, glass panels, responsive rules
assets/js/scene.js         The scroll-driven scene (canvas 2D) and the page chrome that follows it
assets/js/site.js          Mobile menu, panel reveals, enquiry form states
assets/img/                Brand logo (PNG), mock illustrations and placeholder client logos (SVG)
```

Section order and anchors: Header, Hero (`#top`), About & Process (`#about`), Services & Solutions (`#services`), Products & Filtration (`#products`), Industries Served (`#industries`), Why blooMoon (`#why`), Projects, Logos & Testimonials (`#projects`), Contact & Enquiry (`#contact`), Footer.

## Scroll journey

One fixed canvas sits behind the page. Scrolling moves a camera down the treatment line, and each chapter holds the camera on its stage while its content scrolls past:

| Chapter | Stage shown | What moves with the scroll |
| --- | --- | --- |
| Hero | Rooftop tank under a blue moon | Skyline layers drift at different speeds |
| About & Process | Raw water test | Scan line sweeps, readout bars fill |
| Services | Sediment filter | Settled layer builds on the sand bed |
| Products | Activated carbon | Adsorption front moves down the bed |
| Industries | RO membrane | Pressure gauge rises, salts leave by the reject line |
| Why blooMoon | UV | Lamp brightens, then the page turns from dark to light |
| Projects | Clean water storage | Tank fills |
| Contact | Your tap | Glass fills |

- Background glows, the grid, bubbles and foreground drops move at different speeds for depth; the pointer adds a small look-around on desktop.
- Each chapter is marked with `data-stage` and `data-side` (which side the stage sits on). `scene.js` reads the chapter positions, so adding copy or cards needs no change to the script.
- On phones the stage shows in the gap above each panel, then the panel scrolls over it.
- Visitors with reduced motion turned on get the same stages without the drifting, flow and easing.
- The four stages are a typical RO line. Confirm with blooMoon that they match their systems before go-live.
- The mock product drawings are colour-flipped in CSS for the dark chapters (`.products img` filter). Remove that rule when real photos arrive.

## Before go-live

Everything in `[SQUARE BRACKETS]` on the page is waiting on client confirmation (PRD section 04):

- Official phone, WhatsApp, email, office address and enquiry recipient. Contact links are marked with `data-contact="phone|whatsapp|email"` and currently point to `#contact`; replace them with `tel:`, `https://wa.me/` and `mailto:` links.
- About copy: the About section uses the client's own text (received 21 Dec 2026), adjusted on IDEO's instruction to say a legacy of over 10 years since 2007 and Pan-India service (both confirmed by IDEO on 21 Dec 2026).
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
