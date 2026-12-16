# E.ON Next

Intégration Gladys pour E.ON Next (Royaume-Uni) : relevés de compteurs, solde du compte et recharge intelligente Next Drive pour véhicule électrique, lus dans le cloud E.ON Next.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le magasin d'intégrations externes, cherchez **E.ON Next** et cliquez sur **Installer**.

## Configuration

Renseignez l'**e-mail** et le **mot de passe** de votre compte en ligne E.ON Next. Le **numéro de compte** est facultatif (le premier compte est utilisé si vide). L'**intervalle de rafraîchissement** est de 30 minutes par défaut (5 minutes minimum). **Tester la connexion** vérifie vos informations. L'intégration est uniquement cloud : rien n'est installé chez vous, et votre mot de passe reste sur votre Gladys.

## Appareils

Une fois connecté, un appareil **E.ON Next <compte>** apparaît : relevé du compteur d'électricité (kWh), relevé du compteur de gaz (kWh), solde du compte (GBP, négatif = crédit), créneau de charge Next Drive actif ou non, et prochain créneau.

## Scènes et tableaux de bord

**Déclencheurs** : _Créneau de charge Next Drive démarré_ et _Nouveau relevé de compteur_ (filtre électricité ou gaz). **Action** : _Rafraîchir les données E.ON Next_, qui renvoie les relevés aux actions suivantes. **Widget** : _E.ON Next_ affiche le relevé d'électricité, le solde, le créneau Next Drive et un bouton de rafraîchissement.

## Limites

E.ON Next n'a pas de documentation publique : l'intégration utilise la même API en ligne que l'application E.ON Next. Les données absentes (pas de gaz, pas de véhicule) restent vides. Les relevés dépendent de ce que publie E.ON Next, souvent une fois par jour.

## Aide

Ouvrez un ticket sur le dépôt de l'intégration.
