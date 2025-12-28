# WhatsApp Focus - Productivity Booster 🎯

**Créé avec ❤️ par Christ APETOGBO**

Transform WhatsApp Web into a productivity powerhouse with advanced contact filtering, VIP mode, gamification, and distraction control.
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## 📋 Description

**WhatsApp Focus** est une extension Chrome premium qui vous aide à rester concentré et productif sur WhatsApp Web. Avec des fonctionnalités avancées de filtrage, de gamification et de contrôle, reprenez le contrôle de votre temps et minimisez les distractions.

## ✨ Fonctionnalités Principales

### 🎯 Gestion Intelligente des Contacts
- **Whitelist/Blacklist**: Filtrez les conversations par contact ou groupe
- **Mode VIP**: N'affichez que vos contacts prioritaires
- **Détection automatique**: Scanne et catégorise vos contacts

### 🔔 Contrôle Total des Notifications
- **Blocage visuel**: Masquez les badges et compteurs
- **Blocage sonore**: Désactivez les sons de notification
- **Planification intelligente**: Configurez des plages horaires personnalisées

### 👁️ Masquage des Statuts
- **Contrôle complet**: Cachez la section statuts
- **Planification horaire**: Activez/désactivez selon vos besoins
- **Mode temporaire**: Masquez pour une durée définie

### 📊 Gamification & Productivité
- **Système de points**: Gagnez des points en restant concentré
- **9 Achievements**: Débloquez des badges de productivité
- **Niveaux**: Progressez et améliorez votre score
- **Séries quotidiennes**: Maintenez votre streak de concentration
- **Objectifs personnalisés**: Définissez vos limites de temps

### 🔐 Sécurité & Confidentialité
- **Protection par mot de passe**: Verrouillez vos paramètres
- **Sessions déverrouillées**: Accès temporaire sécurisé
- **Données locales**: Tout est stocké localement dans votre navigateur

### 📈 Statistiques Détaillées
- **Temps passé**: Suivi quotidien, hebdomadaire, mensuel
- **Score de productivité**: Visualisez vos progrès
- **Graphiques interactifs**: Analysez vos habitudes
- **Historique complet**: Consultez votre évolution

## 🚀 Installation

### Méthode 1: Chrome Web Store (Bientôt disponible)
1. Visitez la page de l'extension sur Chrome Web Store
2. Cliquez sur "Ajouter à Chrome"
3. Confirmez l'installation

### Méthode 2: Installation Manuelle (Développement)

1. **Téléchargez le code**
   ```bash
   git clone https://github.com/votre-repo/whatsapp-focus.git
   cd whatsapp-focus
   ```

2. **Ouvrez Chrome Extensions**
   - Naviguez vers `chrome://extensions/`
   - Activez le "Mode développeur" (coin supérieur droit)

3. **Chargez l'extension**
   - Cliquez sur "Charger l'extension non empaquetée"
   - Sélectionnez le dossier `whatsapp-focus`

4. **Prêt !** 🎉
   - L'icône de l'extension apparaîtra dans votre barre d'outils
   - Ouvrez WhatsApp Web pour commencer

## 📖 Guide d'Utilisation

### Premier Lancement

1. **Ouvrez WhatsApp Web** (https://web.whatsapp.com)
2. L'extension scannera automatiquement vos contacts
3. Cliquez sur l'icône de l'extension pour accéder au popup
4. Explorez les paramètres via le bouton "Paramètres"

### Configuration Rapide

#### Mode Focus
1. Ouvrez les paramètres
2. Allez dans "Contacts"
3. Créez votre Whitelist/Blacklist
4. Activez le Mode Focus dans le popup

#### Mode VIP
1. Sélectionnez vos contacts VIP dans "Contacts"
2. Activez le Mode VIP
3. Seuls les contacts VIP seront visibles

#### Masquage des Statuts
1. Accédez à "Statuts" dans les paramètres
2. Activez le masquage
3. Configurez optionnellement des horaires

#### Gamification
1. Définissez votre objectif quotidien
2. Utilisez WhatsApp en mode Focus
3. Gagnez des points et débloquez des achievements !

### Protection par Mot de Passe

1. Allez dans "Sécurité"
2. Activez "Protection par mot de passe"
3. Définissez votre mot de passe
4. Vos paramètres sont maintenant protégés

## 🎮 Système de Gamification

### Points
- **Message envoyé**: +1 point
- **Conversation bloquée**: +2 points
- **Mode Focus activé**: +10 points
- **Objectif quotidien atteint**: +10 points

### Achievements

| Achievement | Description | Points |
|------------|-------------|--------|
| 🎯 Premiers Pas | Activer le mode focus | 10 |
| 💎 Gourou VIP | Utiliser le mode VIP 24h | 50 |
| 🔥 Guerrier des Séries | Série de 14 jours | 150 |
| 🏆 Maître du Focus | Série de 7 jours | 100 |
| 👑 Roi de la Productivité | 30 objectifs atteints | 200 |
| 🥷 Ninja des Notifications | 1000 conversations bloquées | 75 |
| 👁️ Tueur de Statuts | 30 jours de masquage | 120 |
| 💯 Centurion | Atteindre 100 points | - |
| ⭐ Légende | Atteindre le niveau 10 | - |

### Niveaux
- Le système de niveaux est basé sur vos points
- Formule: `Niveau = floor(sqrt(points / 10)) + 1`
- Chaque niveau requiert plus de points que le précédent

## 🛠️ Architecture Technique

```
whatsapp-focus/
├── manifest.json              # Configuration de l'extension
├── background/
│   ├── background.js          # Service worker principal
│   ├── gamification.js        # Système de gamification
│   └── stats-tracker.js       # Suivi des statistiques
├── content/
│   ├── content.js             # Script principal WhatsApp
│   ├── content.css            # Styles injectés
│   ├── contact-manager.js     # Gestion des contacts
│   └── dom-observer.js        # Observer des changements DOM
├── popup/
│   ├── popup.html             # Interface popup
│   ├── popup.css              # Styles popup
│   └── popup.js               # Logique popup
├── settings/
│   ├── settings.html          # Page de paramètres
│   ├── settings.css           # Styles paramètres
│   └── settings.js            # Logique paramètres
├── utils/
│   ├── storage.js             # Gestionnaire de stockage
│   ├── scheduler.js           # Planification horaires
│   └── password.js            # Gestion mot de passe
├── styles/
│   └── global.css             # Styles globaux
└── assets/
    └── icons/                 # Icônes de l'extension
```

## 🔧 Technologies Utilisées

- **Manifest V3**: Dernière version de Chrome Extensions
- **Vanilla JavaScript**: Pas de frameworks lourds
- **Chart.js**: Graphiques de statistiques
- **Web Crypto API**: Hashing sécurisé des mots de passe
- **Chrome Storage API**: Stockage local des données
- **MutationObserver**: Détection des changements DOM

## 🎨 Design System

- **Primary**: `hsl(140, 65%, 45%)` - Vert WhatsApp
- **Accent**: `hsl(270, 65%, 55%)` - Violet gamification
- **Dark Theme**: Thème sombre par défaut
- **Glassmorphism**: Effets de transparence modernes
- **Animations**: Transitions fluides à 300ms

## 📊 Permissions

L'extension demande les permissions suivantes :

- **storage**: Pour sauvegarder vos paramètres localement
- **alarms**: Pour les tâches programmées (réinitialisation quotidienne)
- **notifications**: Pour les achievements et alertes
- **host_permissions**: Accès à `web.whatsapp.com` uniquement

## 🔒 Confidentialité

- ✅ **Aucune donnée envoyée** vers des serveurs externes
- ✅ **Stockage 100% local** dans votre navigateur
- ✅ **Open Source** - Code vérifiable
- ✅ **Pas de tracking** ni d'analytics
- ✅ **Pas de publicités**

## 🐛 Résolution de Problèmes

### L'extension ne détecte pas mes contacts
1. Rafraîchissez la page WhatsApp Web
2. Cliquez sur "Scanner Contacts" dans les paramètres
3. Assurez-vous que WhatsApp Web est complètement chargé

### Les filtres ne s'appliquent pas
1. Vérifiez que le Mode Focus ou VIP est activé
2. Actualisez WhatsApp Web
3. Cliquez sur "Actualiser" dans le popup

### J'ai oublié mon mot de passe
Malheureusement, le mot de passe ne peut pas être récupéré pour des raisons de sécurité. Vous devrez réinstaller l'extension (ce qui effacera toutes les données).

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à :

1. Fork le projet
2. Créer une branche (`git checkout -b feature/AmazingFeature`)
3. Commit vos changements (`git commit -m 'Add AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 👨‍💻 Auteur

Créé avec ❤️ pour aider à rester concentré et productif.

## 🙏 Remerciements

- Icônes emoji pour le design
- Chart.js pour les graphiques
- La communauté Chrome Extensions

---

**Avertissement**: Cette extension n'est pas affiliée à WhatsApp ou Meta. C'est un projet indépendant créé pour améliorer la productivité.

## 📞 Support

Pour toute question ou problème :
- Ouvrez une issue sur GitHub
- Consultez la documentation
- Vérifiez les questions fréquentes

---

Made with 🎯 for productivity enthusiasts
