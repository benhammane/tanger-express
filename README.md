# Tanger Express

**Jouer : https://tanger-express.vercel.app**

Jeu d'arcade 3D dans le navigateur : livrer des plats en scooter sur la corniche de Tanger avant la fin du chrono.

- Three.js, sans étape de build
- Front de mer, relief et marina construits à partir d'OpenStreetMap avec Blender
- Quatre ambiances, commandes spéciales, défis, boutique
- Classement en ligne avec Supabase (scores vérifiés côté serveur)

## Lancer en local

```
python3 -m http.server 8000
```

Crédits et licences : voir `CREDITS.txt`.

## Modes de jeu

- **Histoire** : chapitre 1, six missions à trois étoiles (`histoire.js`).
- **Course libre** : quatre ambiances, défis et classement en ligne.
- **Souvenirs** : vingt objets cachés sur la corniche (`souvenirs.js`).
- **Mon snack** : stock, prix, cuisine, livraisons et améliorations (`snack.js`). S'ouvre à la fin du chapitre 1, ou avec `#snack` pour tester.
