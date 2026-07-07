# LPC Manager Pro V1

Version stable pour Le Petit Commerce.

Fonctionne immédiatement avec sauvegarde dans le navigateur : produits, stock, achats, ventes, marges, alertes, exports JSON/CSV.

## Installation locale

```bash
npm install --legacy-peer-deps
npm run dev
```

## Vercel

Variables à ajouter :

```text
VITE_SUPABASE_URL=https://rsdcqfuccxilyytuomae.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=ta_cle_publishable
```

Réglages Vercel :

```text
Framework: Vite
Install Command: npm install --legacy-peer-deps
Build Command: npm run build
Output Directory: dist
```

## Supabase

Le fichier `supabase/schema.sql` contient les tables à créer dans Supabase > SQL Editor.
La V1 fonctionne même sans Supabase. La connexion peut être testée dans l'onglet Supabase de l'application.
