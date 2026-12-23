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

### 2. Vercel (hosts the website)
1. Put this `app` folder in a GitHub repository.
2. On https://vercel.com, click **Add New → Project** and import the repo. The framework (Vite) is detected automatically.
3. Before you deploy, open **Environment Variables** and add the six values from `.env.example`
   (`VITE_FIREBASE_API_KEY` and the others) with the values from step 1.6. Then deploy.
4. Open `https://your-project.vercel.app/admin`, sign in, go to **Menu → Load the Malibu menu**.
5. Go to the **QR code** tab and check that the link is your Vercel address. Then download or print the QR code.

(Netlify works the same way: the `public/_redirects` file is already included.)

## Day-to-day use at the counter
- Keep `/admin` open on the counter tablet, phone or laptop. You stay signed in.
- Tap the orange **"turn on order sounds"** bar once each time you open the page. Browsers require one tap before a page can play sound.
- A new order shows a pop-up and a chime. The chime repeats every 20 seconds until someone taps **Accept**.
- Order flow: **New → Preparing → Ready → Complete**. The customer's phone shows each status live.
- **Menu tab**: change prices, mark items **Sold out**, and add or delete items. Changes go live instantly.

Notes: VAT (5%) is rounded to the nearest taka. Customers pay at the counter, so check the total
on the order card before taking payment.
