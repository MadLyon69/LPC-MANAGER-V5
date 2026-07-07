# LPC Manager V5

Logiciel local pour Le Petit Commerce : produits, stocks, achats, ventes, marges et exports.

## Installation locale

```bash
npm install
npm run dev
```

Puis ouvrir l'adresse affichée, souvent :

```bash
http://localhost:5173
```

## Déploiement Vercel

1. Envoyer tous les fichiers sur GitHub.
2. Importer le dépôt dans Vercel.
3. Framework : Vite.
4. Build command : `npm run build`.
5. Output directory : `dist`.

## Important

Cette V5 fonctionne sans Supabase. Les données sont stockées dans le navigateur via localStorage.
Pense à faire régulièrement une sauvegarde JSON depuis l'onglet Sauvegarde.
