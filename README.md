# Cafe Malibu: QR menu and ordering

- **Customer menu:** `https://YOUR-SITE/`. This is the page the QR code opens.
- **Admin:** `https://YOUR-SITE/admin`. Live orders with sound alerts, menu editor and QR code generator.

## Try it on your computer (demo mode)
```bash
npm install
npm run dev
```
Open http://localhost:5173 (menu) and http://localhost:5173/admin (password `malibu123`)
in two tabs of the same browser. In demo mode, orders are stored only in that browser.

## Go live (about 15 minutes, free)

### 1. Firebase (stores the menu and orders)
1. Go to https://console.firebase.google.com and click **Add project** (e.g. `malibu-cafe`). Analytics is not needed.
2. **Build → Firestore Database → Create database**. Choose **production mode** and location `asia-south1` (Mumbai, close to Dhaka).
3. **Build → Authentication → Get started → Email/Password → Enable**.
   Then **Users → Add user** with the admin email and a strong password.
   Then **Settings → User actions**: untick **Enable create (sign-up)**, so nobody else can make an account.
4. **Firestore → Data → Start collection** `admins`. Add one document per admin: the **Document ID**
   is the admin's **User UID** (copy it from Authentication → Users). Add any field, e.g. `email`.
5. **Firestore → Rules**: paste the contents of `firestore.rules` and click **Publish**.
6. **Project settings (gear icon) → Your apps → Web (</>)**: register an app and copy the config values.

### 2. Firebase Hosting (hosts the website)
1. Put the six values from step 1.6 in a `.env` file (copy `.env.example`). It is git-ignored.
2. Install the Firebase CLI and sign in with the account that owns the project:
   `npm i -g firebase-tools` then `firebase login`.
3. Build and deploy: `npm run build` then `firebase deploy --only hosting,firestore:rules`.
   The site is live at `https://malibu-cafe.web.app` (and `/admin` for the admin).
4. Open `https://malibu-cafe.web.app/admin`, sign in, go to **Menu → Load the Malibu menu** (first time only).
5. Go to the **QR code** tab and check that the link is `https://malibu-cafe.web.app/`. Then download or print the QR code.

## Day-to-day use at the counter
- Keep `/admin` open on the counter tablet, phone or laptop. You stay signed in.
- Tap the orange **"turn on order sounds"** bar once each time you open the page. Browsers require one tap before a page can play sound.
- A new order shows a pop-up and a chime. The chime repeats every 20 seconds until someone taps **Accept**.
- Order flow: **New → Preparing → Ready → Complete**. The customer's phone shows each status live.
- **Menu tab**: change prices, mark items **Sold out**, and add or delete items. Changes go live instantly.
- **Sales tab**: daily totals, best sellers, busiest hours, CSV export.

Notes: VAT (5%) is rounded to the nearest taka. Customers pay at the counter, so check the total
on the order card before taking payment.
