# SlayzCord

Application de chat en temps réel sans base de données. Chattez avec vos amis, créez des groupes, partagez votre écran et faites des appels vocaux.

## Fonctionnalités

- 💬 Chat en temps réel avec vos amis
- 👥 Création et gestion de groupes
- ➕ Ajout d'amis
- 📺 Partage d'écran (WebRTC)
- 📞 Appels vocaux avec mute/unmute micro et casque
- 🎨 Interface moderne inspirée de Discord
- 💾 Stockage en mémoire (pas de base de données)
- ✨ Animations et notifications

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
5. Utilisez le bouton 📞 pour faire un appel vocal (conversations privées uniquement)
6. Utilisez le bouton 📺 pour partager votre écran avec un ami
7. Pendant un appel, utilisez les boutons 🎤 et 🔊 pour mute/unmute le micro et l'audio

## Technologies

- Node.js
- Express
- Socket.io
- WebRTC
- HTML5/CSS3/JavaScript

## Notes

- Les données sont stockées en mémoire uniquement
- Toutes les données sont perdues au redémarrage du serveur
- Le partage d'écran et les appels vocaux fonctionnent uniquement en conversation privée
- Les appels vocaux utilisent WebRTC pour une communication peer-to-peer

## Dépôt GitHub

Ce projet est disponible sur GitHub : [https://github.com/Slayzzdevv/cordtest](https://github.com/Slayzzdevv/cordtest)

