# Alert & Wishlist Sharing — implementation review

## What is already implemented in the current app/backend (reviewed in source)

- **Restock alert (mobile):** Product screen validates selected size/colour and calls `POST /api/customer/stock-alerts`. The customer endpoint persists a `stock_alerts` row. Variant-level stock handling and stock-alert notifications exist in the backend routes.
- **Wishlist price drops:** The backend product admin PATCH route detects a lower price, calls `notifyPriceDrop`, sends email to wishlisters whose saved price is above the new price, updates their last-known price and creates an in-app notification. Wishlist screen tells signed-in users these price alerts are enabled.
- **Wishlist sharing:** The app already had native share functionality, but it shared item names/prices without clickable product links. This branch upgrades it to include direct storefront product URLs for every saved item and the store URL.
- **Push:** User push-token registration and notification infrastructure are present; push delivery still needs real-device end-to-end verification.

## Change in this branch

- `app/(tabs)/wishlist.tsx`: share message now includes each item’s product page URL and a storefront URL.

## Important verification limits

- No live restock, price-drop, email, push, or database event was simulated in production.
- Stock-alert persistence depends on the deployed DB schema and endpoint availability.
- Wishlist price-drop notifications are currently wishlist-driven; they are not a separate arbitrary target-price subscription.
- Share links are direct storefront product URLs. This is link sharing, not a hosted public wishlist page.
- Backend files were not changed in this branch because the inspected backend already contains the core restock and wishlist price-drop paths.

## QA next

1. Test stock alert on signed-in account, selected variant, duplicate subscription and actual restock.
2. Test price drop after lowering a product price via admin, including email and in-app notification.
3. Test shared links from Android apps (WhatsApp, Messages, etc.) and verify destination product page.
4. Validate price-drop email sending configuration and Expo push on physical device.
