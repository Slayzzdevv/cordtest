# SlayzCord

Application de chat en temps réel sans base de données. Chattez avec vos amis, créez des groupes et partagez votre écran.

## Fonctionnalités

- Chat en temps réel avec vos amis
- Création et gestion de groupes
- Ajout d'amis
- Partage d'écran (WebRTC)
- Interface moderne inspirée de Discord
- Stockage en mémoire (pas de base de données)

## Installation

1. Installez les dépendances:
```bash
npm install
```

2. Démarrez le serveur:
```bash
npm start
```

3. Accédez à l'application:
```
http://localhost:3000
```

## Utilisation

1. Connectez-vous avec un nom d'utilisateur
2. Ajoutez des amis en cliquant sur le bouton "+" dans l'onglet Amis
3. Créez des groupes en cliquant sur le bouton "+" dans l'onglet Groupes
4. Sélectionnez une conversation pour commencer à chatter
5. Utilisez le bouton de partage d'écran pour partager votre écran avec un ami

## Technologies

- Node.js
- Express
- Socket.io
- WebRTC
- HTML5/CSS3/JavaScript

## Notes

- Les données sont stockées en mémoire uniquement
- Toutes les données sont perdues au redémarrage du serveur
- Le partage d'écran fonctionne uniquement en conversation privée

