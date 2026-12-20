# Chai Khata: setup (Supabase + Vercel)

## 1. Database
Supabase -> SQL Editor -> paste all of `schema.sql` -> Run.
(It deletes old test tables and makes krishnabokefod@gmail.com the admin. That user must already exist in Authentication -> Users.)

## 2. Deploy
1. Upload this folder's contents to a GitHub repo (the files must be at the repo root, with `api/` as a folder).
2. vercel.com -> Add New Project -> import the repo -> Framework "Other" -> before Deploy, open Environment Variables and add:
   - SUPABASE_URL = https://gwbivnrzthwydlqsdiyr.supabase.co
   - SUPABASE_SERVICE_ROLE_KEY = the SECRET key (Supabase -> Project Settings -> API Keys -> secret key)
   The secret key must never go into GitHub, config.js, or a chat.
3. Deploy.

## 3. Use
- Admin: https://YOUR-SITE.vercel.app/admin.html (login with krishnabokefod@gmail.com)
  Add shopkeeper (name, login email + password, WhatsApp, UPI) -> Menu -> QR / Poster.
- Shopkeeper: https://YOUR-SITE.vercel.app/owner.html
- Customers: https://YOUR-SITE.vercel.app/?s=SHOP-LINK-NAME (this is what the poster QR opens)
