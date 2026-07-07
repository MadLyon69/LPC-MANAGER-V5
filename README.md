# LPC Manager Solo

Version ultra stable : aucun npm, aucun build, aucun package à installer.

## Déploiement Vercel

1. Envoyer ces fichiers sur GitHub :
   - index.html
   - README.md
   - dossier supabase
2. Dans Vercel, importer le dépôt.
3. Framework Preset : Other.
4. Ne pas mettre de Build Command.
5. Output Directory : laisser vide ou `.`.
6. Deploy.

## Supabase

Dans Supabase : SQL Editor → New Query → coller `supabase/schema.sql` → Run.

Le logiciel fonctionne d'abord en local dans le navigateur. Supabase est prévu pour l'étape cloud.
