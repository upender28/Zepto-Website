# Zepto-style Quick Commerce Capstone

A polished responsive frontend capstone prototype inspired by the visual patterns of quick-commerce shopping apps. This is an independent academic demo and is not affiliated with Zepto.

## Run
1. Extract the ZIP.
2. Open `index.html` in a modern browser.
3. Keep an internet connection for product photography and Google Fonts.

## Included screens and interactions
- Premium home page and quick-category navigation
- Product catalogue with product photography
- Search and price sorting
- Add-to-cart, quantity changes, delivery and handling fee calculation
- Checkout form and simulated order confirmation
- Demo mobile sign-in
- Admin dashboard with sample KPIs and recent orders
- Responsive desktop and mobile layouts

## Stack
HTML5, CSS3, vanilla JavaScript. Sample catalogue and cart state are held in browser memory; checkout is simulated.

## Suggested production architecture
Frontend: React / Next.js
Backend: Node.js + Express
Database: PostgreSQL
Authentication: OTP provider + JWT session
Payments: Razorpay/Stripe sandbox
Maps: Google Maps/Mapbox
Deployment: Vercel (frontend) + Render/AWS (API)

## Suggested relational tables
users, addresses, categories, products, inventory, carts, cart_items, orders, order_items, payments, delivery_partners, coupons.

## Important
The product photos are loaded from Unsplash URLs. This prototype does not process actual payments, create persistent accounts, connect to a live inventory, or dispatch delivery partners. Replace sample data and connect secure backend services before production use.
