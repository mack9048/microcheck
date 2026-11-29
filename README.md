# MicroCheck website

Static multi-page site. No build tools needed beyond Python 3.

## Pages
index (home) · tests · clubs · about · contact · partner (lab registration) · join (phlebotomist) · privacy · terms · refund · disclaimer

## How it is built
- `page.html` is the home page and the source of everything shared: styles, icons, header, footer, cart, menus and the main script.
- `pages/*.html` holds each inner page's content. `{{section:ID}}` reuses a `<section id="ID">` from the home page.
- `python3 build.py` writes `index.html` and every page, plus `assets/site.css` and `assets/site.js`.

Edit `page.html` or a file in `pages/`, then run `python3 build.py`. Do not edit the generated `.html` files at the root directly.

## Still to connect
Bookings, contact, lab registration and phlebotomist forms currently hand off to WhatsApp. They move to the Next.js + Supabase backend in Phase 1.
