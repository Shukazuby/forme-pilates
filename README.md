# FORMÉ Pilates Lagos

FORMÉ is a fictional premium Pilates and mindful movement studio in Lekki Phase 1, Lagos. This portfolio project pairs original campaign photography with a scroll-led movement story, an interactive class explorer, studio and instructor galleries, and a booking journey with Bachs Checkout.

## Run locally

```sh
npm install
npm run dev
```

Open [the local app](http://localhost:3000). Production checks use `npm run build` and `npm run start`.

## What the demo does

- **The Art of Movement** uses four matched campaign photographs in a sticky, scroll-controlled chapter with direct chapter navigation and reduced-motion support.
- **Class finder and schedule** match goals, experience and intensity to a class, then let guests filter upcoming sessions and review a reservation. Dates use Lagos time and prices use Nigerian Naira.
- **Membership checkout** lets visitors choose a one-time package, select preferred weekdays and pay with Bachs.
- **Studio previews** include the merchandise gallery, social previews, enquiry form and device-local newsletter signup.

## Configure Bachs Checkout

Add these server environment variables to `.env.local` for development or to your Next.js hosting environment.

```dotenv
BACHS_API_KEY=sk_sandbox_your_key
BACHS_SITE_URL=https://your-public-preview.example
MONGODB_URI=mongodb+srv://your-atlas-connection-string
MONGODB_DATABASE=forme
BACHS_WEBHOOK_SECRET=your_endpoint_signing_secret
```

Use a [Bachs sandbox key](https://docs.bachs.io/integrate/sandbox) with permission to create and retrieve checkout sessions. Keep it on the server. Bachs requires a public return URL, so use a public preview deployment or an HTTPS tunnel to your local Next.js app. Open the site through that URL when testing.

Use MongoDB Atlas or a MongoDB replica set because the app writes confirmed payments and transactions atomically. Customers can create an account or sign in from either checkout. Session cookies last seven days.

In the Bachs Developer Portal, add `https://your-public-preview.example/api/webhooks/bachs` as a webhook destination, subscribe to `collection.succeeded`, and set `BACHS_WEBHOOK_SECRET` to that endpoint's signing secret. Use the webhook and API key from the same Bachs environment. The webhook saves verified payments when the customer closes the tab before returning. The return page also verifies payment with Bachs.

The `payments` collection tracks checkout attempts and their payment status. The `transactions` collection stores one entry for each verified successful checkout. Both link to the account in `users` and store the selected booking or package, checkout reference, amount and currency. Checkout attempts from before account sign-in was added are unavailable in these collections.

Bookings and packages still require manual fulfillment. Use the Bachs sandbox for the fictional studio.

The site uses the existing Next.js App Router, React and TypeScript. Motion is implemented with CSS and a native scroll listener. Next Image handles delivery of the generated WebP photography.

## Original campaign assets

The photos in [`public/forme`](public/forme) were made with the built-in image generation tool. Multi-image contact sheets were split into individual photographs and converted to WebP. The cutout preserves alpha transparency.

<details>
<summary>Generation prompts</summary>

- **hero** — Wide landscape luxury Nigerian Pilates campaign photograph. Sun-drenched warm ochre limewash Pilates loft in Lekki, architecture crisp, fluted walnut and large bright windows, full-body beautiful athletic dark-skinned Nigerian woman with braided low bun in espresso brown activewear stretching in a kneeling side bend on a premium timber reformer on the RIGHT half, afternoon light, deep brown cinematic shadows on empty left half for white copy, real skin, tasteful premium interiors, analog fashion campaign, no text or collage.
- **movement** — Luxury FORMÉ Pilates Lagos campaign photo contact sheet made of exactly FOUR equally sized photos in a clean 2x2 grid with no gaps, borders or text. In all four the SAME Nigerian woman in deep espresso activewear, detailed skin, braids tied into low bun, SAME sunlit clay plaster and walnut Lekki Pilates studio and same premium wooden reformer, same film grade. Top left she sits on carriage to breathe, top right upright tall kneeling align pose, bottom left a controlled kneeling lunge on carriage with hands on footbar, bottom right seated side bend with arm arcing over head. Wide editorial compositions and realistic anatomy.
- **studio** — Exactly 4 separate landscape luxury editorial interior photographs in a seamless evenly divided 2x2 contact sheet, zero borders or text. A boutique Pilates studio in Lekki Lagos, consistent warm caramel plaster, walnut, travertine, linen and sunny African tropical daylight. Top left wide row of high end wood reformers, top right curved walnut reception and pottery, bottom left private changing area and oak lockers, bottom right lounge with linen couch and tropical courtyard. Architectural Digest film photography.
- **portraits** — Four evenly divided photographs in a 2x2 contact sheet with no gaps or lines or text, luxury editorial portraits of 4 distinct adult female Nigerian Pilates coaches in warm minimalist tan limewash studio, natural skin texture and real individuality. TOP LEFT Amara warm smile with sleek low bun and espresso tank, TOP RIGHT Tomi muscular woman with cornrows and olive activewear, BOTTOM LEFT Zainab woman in cocoa sports hijab and athletic zip top, BOTTOM RIGHT Eniola plus-size woman with natural afro and cream tee. Midtorso portraits centered in each quadrant, crisp 35mm sunlit photography.
- **products** — Luxury studio merchandise photographic catalog contact sheet, exactly 3 columns x 2 rows of evenly sized edge-to-edge images without gutters, each of six separate products centered and fully visible within its own cell, editorial still life on warm muted butter beige backgrounds, subtle sun shadows. Top left folded pale Pilates grip socks, top middle rolled dusty brown Pilates mat, top right olive fabric resistance bands, bottom left natural canvas tote, bottom middle espresso insulated bottle, bottom right folded chocolate activewear set. All tasteful tiny FORMÉ branding where possible.
- **cutout** — Photorealistic full body isolated transparent alpha cutout of a Nigerian adult woman with realistic dark skin texture, braided bun, dark espresso activewear, kneeling with one arm raised overhead in an elegant Pilates side stretch. Premium fashion campaign, warm natural side sunlight. Subject fully within image no props no cast floor shadow.

- **Class photography** — Three editorial photographs in one equally spaced landscape contact sheet, three columns and one row, no gutters, no text. Luxury FORMÉ Pilates Lagos campaign inside same warm ochre limewash Lekki loft, dark walnut, natural bright windows and dramatic afternoon light, diverse adult Nigerian women in espresso and olive activewear, natural skin. Left panel dynamic Pilates sculpt class, braided athletic woman standing doing a controlled shallow squat with small dumbbells. Middle panel flowing mat Pilates, woman with a natural afro in seated mermaid stretch on floor mat. Right panel reset class, woman with a low bun gently releasing into child's pose on mat. Each panel framed as its own fully visible full-body photograph, no crossover.

</details>
