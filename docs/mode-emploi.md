# GesSchool — Mode d'emploi

Guide d'utilisation pas à pas, de la création de l'école à l'usage quotidien.
Application web (PWA) : utilisable sur ordinateur, tablette et téléphone, depuis un navigateur — installable comme une application.

> **Version 3.4.0 · mise à jour du 28 décembre 2026.** Cette édition intègre ce qui a été construit après la visite d'établissement : circuit du bulletin et procès-verbal du conseil de classe, suivi des acquis au préscolaire, programmation officielle de l'IEF, photos d'élèves, indicateur de paiement, paliers d'établissement, présence par séance au supérieur, paiement anticipé des parents et situation des paiements. Les **52 écrans** du menu y sont décrits, et une épreuve automatique refuse qu'un écran neuf parte en production sans sa page de manuel.
>
> **Où le retrouver** : dans l'application, lien **📖 Aide & mode d'emploi** en bas de la barre latérale (ou dans le menu **Compte** sur téléphone), qui ouvre la page d'aide — ce manuel y est le dernier lien.

> **Vous cherchez juste à faire votre travail ?** Ce manuel décrit **tous** les écrans ; votre métier n'en utilise qu'une partie. Quatre guides courts, imprimables, en extraient l'essentiel :
> **[Enseignante](guide-enseignant.html)** · **[Direction](guide-direction.html)** · **[Gestion](guide-gestion.html)** · **[Parent](guide-parent.html)**.
> Ils sont rassemblés sur la **[page d'aide](aide.html)**, c'est-à-dire exactement ce qu'ouvre le lien **📖 Aide & mode d'emploi** de l'application.

> **Vous ouvrez GesSchool pour la première fois ?** Allez directement à l'annexe **§28 — Votre première semaine, pas à pas**. Elle donne l'ordre dans lequel procéder, et les étapes qu'il ne faut pas sauter.

**📑 Accès rapide** — cliquez sur une rubrique pour y aller directement :

[SOMMAIRE]

---

## 0. Concepts de base (à lire une fois)

**GesSchool** organise le travail en **espaces** selon le métier de chaque utilisateur :

| Espace | Icône | Pour qui | Menus |
|---|---|---|---|
| **Pilotage** | 🎯 | Promoteur (accès total) | Vue consolidée de toutes ses écoles, **Mise en route**, **Passage d'année**, **Membres** |
| **Pédagogie** | 🎓 | Responsable pédagogique, enseignants, surveillants | Accueil, **Feuille de présence**, **Cahier de textes**, **Avancement du programme**, **Programmation officielle**, **Suivi des acquis**, Élèves, **Photos des élèves**, Structure, Notes, Bulletins, **Classement**, **Emploi du temps**, Vie scolaire, **Assiduité**, Fournitures, **Membres** |
| **Gestion** | 💼 | Comptable, secrétaire / caisse | Accueil, Élèves & inscriptions, **Documents officiels**, **Demandes**, Paiements, Recouvrement, **Cantine**, **Transport**, Annonces, Messagerie, **Membres**, Paramètres |
| **RH & Paie** | 🧑‍💼 | Responsable RH | Personnel & paie, Enseignants, Comptabilité, **Membres** |
| **Parent** | 👪 | Familles | Suivi de chaque enfant (voir §17) |

- Le **promoteur** (créateur de l'école) voit **tous les espaces** et configure l'établissement. Les **responsables** (pédagogique, RH, comptable) sont **cloisonnés à leur domaine** ; chacun **gère ses propres accès** (voir §4).
- Le **sélecteur d'espace** est en haut à gauche de la barre latérale (visible si vous avez accès à plusieurs). Les onglets et menus passent à la ligne pour rester visibles sur téléphone.
- Chaque **module** (Finances, Évaluations, RH, Cantine, Transport…) peut être activé/désactivé **par le promoteur** (Paramètres → Modules).
- Chaque accueil met en avant une zone **« À traiter »** (ce qui demande une action) — voir §15.
- Chacun **atterrit dans son espace** à la connexion (un enseignant arrive sur la **Feuille de présence**, un comptable sur son **tableau de bord Gestion**…).
- **Rechercher** (en haut de la barre latérale, la loupe sur téléphone, ou **Ctrl + K** depuis n'importe quel écran) : tapez un nom ou un matricule d'élève, le **nom ou le numéro de téléphone d'un parent** (les espaces ne comptent pas : « 77 123 45 67 » ou « 771234567 »), un **numéro de facture**, ou le nom d'un écran (« recouvrement »). Les flèches ↑ ↓ choisissent, **Entrée** ouvre. Vous ne trouvez que ce que votre rôle peut voir.
- **La cloche 🔔** (à côté de Rechercher) vous prévient de ce qui attend **votre** action : un **paiement mobile déclaré** par un parent, un **justificatif d'absence**, un **message** d'un parent, une **demande de document**. Elle va à ceux qui ont accès à l'écran qui le traite (cases cochées dans **Membres**) et aux promoteurs. Toucher une alerte l'ouvre directement ; si les notifications sont activées sur l'appareil, elle arrive aussi en push.
- **Le « ? » à côté du titre de chaque écran** ouvre, dans un nouvel onglet, la section de ce mode d'emploi qui explique **cet écran-là**. Votre saisie en cours n'est pas perdue.
- **Votre compte** est en bas de la barre latérale : cliquez sur votre nom pour activer les notifications, gérer la connexion par empreinte, ouvrir l'aide, revoir la visite guidée ou vous déconnecter.
- **Une phrase par écran** : sur ordinateur, laissez la souris sur une entrée du menu ; sur téléphone, elle est écrite sous la tuile. La recherche (Ctrl + K) la lit aussi : « impayés » trouve **Recouvrement**.
- **Le menu s'adapte à ce que l'établissement couvre.** Un établissement qui ne fait que l'élémentaire ne voit pas les écrans du supérieur, et inversement. Un établissement qui couvre les deux voit les deux (voir §2.4).

**Rôles disponibles :** Promoteur, Responsable pédagogique, Comptable / Gestion, Responsable RH, Secrétaire / Caisse, Enseignant, Surveillant, Parent, Super-admin.

---

## 1. Créer son compte et son école

### 1.1 Créer le compte
1. Ouvrir l'application → page **Connexion**.
2. Onglet **Inscription** → e-mail + mot de passe (min. 6 caractères) → **Créer le compte**.
3. Selon la configuration, un e-mail de confirmation peut être demandé : le valider, puis se connecter.

### 1.2 Choisir son profil
Au premier accès, l'écran **Bienvenue** propose quatre entrées :
- **🏫 Je gère une école** → crée l'établissement (cas du **promoteur**).
- **🧑‍💼 Je suis un membre du personnel** → rejoint l'établissement avec un **code d'invitation** (voir §4).
- **🧑‍🏫 Je suis un enseignant** → relie son compte à sa fiche avec un **code** (voir §4).
- **👪 Je suis un parent** → rejoint un enfant avec un **code de liaison** (voir §17).

> Si vous avez reçu un **lien d'invitation** (`…/#/rejoindre?code=…`), il vous suffit de l'ouvrir : après création du compte, le code est pré-rempli automatiquement.

### 1.3 Assistant de création de l'école (3 étapes)
1. **Identité** : nom, sigle, type (**École** — préscolaire, primaire, secondaire — ou **Enseignement supérieur (LMD)**), pays et ville, logo et cachet (optionnels), couleurs.
2. **Cycles ouverts** : cocher les cycles présents (Préscolaire, Élémentaire, Collège, Lycée, Formation pro, Université).
3. **Responsable & année** : prénom/nom, libellé de l'année (ex. 2026-2027 — proposé d'office à partir du 1er juillet), dates, et découpage **Trimestres (3)** ou **Semestres (2)**. La case **Préparer la structure type** est cochée d'office (voir §2.1).
4. **Créer l'établissement**.

➡️ L'école, ses cycles, votre compte admin, l'année et les périodes sont créés automatiquement — et, si la case est cochée, la **structure type** : niveaux officiels, une classe par niveau, matières du programme et dates des trimestres. La **mise en route** (§15) vous guide ensuite pour le reste.

---

## 2. Configuration initiale

### 2.1 Structure académique (**Paramètres → Structure académique**)
Depuis la v2.280.0, la structure est une rubrique de **Paramètres** (groupe Scolarité), et non plus une entrée du menu Pédagogie. La page est en **volets repliés** : touchez un cycle pour voir ses niveaux, puis un niveau pour voir ses classes et le formulaire de création ; Matières, Coefficients, Découpage de l'année et Responsables de cycle se déroulent de la même façon.

**Structure type, en un clic.** Tant qu'un cycle n'a aucun niveau, un encadré propose **Créer la structure type**. Pour le préscolaire (TPS → GS), l'élémentaire (CI → CM2), le collège (6e → 3e) et le lycée (Seconde → Terminale), il crée les niveaux officiels, **une classe par niveau** (renommez-la, ou générez-en d'autres), les **matières du programme** — avec, au collège, les coefficients usuels (Français et Mathématiques 4, Anglais, Histoire-Géographie, SVT, Sciences physiques et LV2 2, Éducation civique et EPS 1) — et **date les trimestres** s'ils ne le sont pas. **Rien de ce que vous avez déjà saisi n'est modifié** : un cycle qui a déjà un niveau, ou des matières, est laissé tel quel. Au lycée, les coefficients dépendent de la série : fixez-les vous-même. Pas de modèle pour la formation professionnelle ni l'université.

Ordre logique : **Niveaux → Classes → Matières → (Séries) → Coefficients**.
- **Niveaux** : dans chaque cycle, taper un niveau (6e, CP, Seconde) → **+ Niveau**. ⚠️ L'**ordre** des niveaux doit être correct (6e avant 5e…) : il sert de base à la **promotion des élèves** au passage d'année (§16).
- **Classes** (génération en lot) : base du nom + nombre + suffixe (A,B,C / 1,2,3 / aucun) + série + effectif → **+ Générer** (doublons ignorés).
- **Matières** : libellé + code (ex. MATH).
- **Séries** (lycée) : créer L, S2… ou **+ Pré-remplir les séries standard**.
- **Grille de coefficients** : choisir une portée (série OU niveau), saisir le coefficient de chaque matière (vide = non comptée).

### 2.2 Paramètres (menu **Paramètres**)
Les réglages sont rangés en **quatre groupes** — Établissement, Scolarité, Finances, Abonnement — et chacun s'ouvre sur **sa propre page**. Sur ordinateur, le menu des rubriques reste à gauche ; sur téléphone, touchez une rubrique dans la liste, puis **‹ Paramètres** pour revenir. Chaque responsable ne voit que les rubriques de son domaine (le comptable : champs élève et relances ; la direction : notation et signataires).

Tant qu'une rubrique a des **modifications non enregistrées**, une barre **« Modifications non enregistrées · Annuler · Enregistrer »** reste collée en bas de l'écran, et changer de rubrique demande confirmation. **« Enregistré ✓ »** s'affiche à côté du bouton.

- **Établissement**, en trois rubriques : **Identité et coordonnées** (nom, sigle, pays, devise, ville, adresse, téléphone, e-mail — utilisés sur factures, bulletins, certificats) ; **Ce que l'école couvre** (paliers et pédagogie, §2.4) ; **Apparence** (**logo**, **cachet** et une **couleur d'accent** propre à l'école, avec aperçu en direct).
- **La charte de l'école s'applique partout.** Dans **Paramètres → Apparence**, la **couleur primaire** habille les barres, les menus et les boutons, la **couleur secondaire** les accents ; l'aperçu change en direct. Le personnel, les enseignants et les parents voient ces couleurs et le logo dès qu'ils sont connectés. Un parent voit la charte de l'école de l'enfant ouvert. Une couleur primaire trop claire est **foncée automatiquement**, en gardant sa teinte, pour que le texte des barres reste lisible. La page de connexion garde les couleurs de GesSchool : l'appli ne sait pas encore de quelle école il s'agit.
- **Signataires** : liste des responsables habilités à signer (nom, fonction, signature), rattachés à leur compte pour la **validation des documents** (§9).
- **Notation & bulletins** : **barème** (ex. /20), **moyenne de passage**, **mentions** personnalisées (seuils et libellés), **calcul de la moyenne annuelle** (chaque période compte pareil, la dernière compte double, ou personnalisé : « 1 - 1 - 2 »), **élève absent à une évaluation** (l'évaluation ne compte pas, ou compte 0 sauf absence justifiée ce jour-là), et affichage du rang / de la **moyenne de la classe et de la meilleure moyenne** / des appréciations / de la décision. La moyenne de la classe se calcule **par niveau** : dans une classe CI/CP, les CI entre eux et les CP entre eux (rien ne s'affiche à moins de 3 élèves notés). Ces réglages pilotent les bulletins (§7).
- **Champs personnalisés de l'élève** : ajoutez vos propres champs (texte, nombre, date, liste) qui apparaissent sur la fiche élève et à l'inscription (et sont **mappables à l'import**, §3).
- **Matricule** : préfixe, séparateur, nombre de chiffres, et **Année** — laissez vide pour l'année civile automatique, **ou fixez-la** (ex. 2026) pour que toute une rentrée porte le même « 26 », quelle que soit la date de saisie. Aperçu ex. `CLB-26-0001`.
- **Relances automatiques** (groupe Finances, module Recouvrement) : les paliers de rappel d'impayés (§ Recouvrement).
- **Paiement en ligne** (groupe Finances, réservé au **promoteur**) : prestataire et clés.
- **SMS aux parents** (groupe Communication, réservé au **promoteur**) : préparer un SMS aux parents à chaque **absence à l'appel**, **relance d'impayé** et **bulletin publié** (à cocher séparément), avec la **signature** de l'école au début. ⚠️ **Aucun fournisseur SMS n'est encore branché** : les SMS sont préparés et listés dans cette rubrique, mais **aucun ne part**. Un parent peut refuser les SMS depuis **Mon compte** ; une absence corrigée ou une relance annulée annule son SMS.
- **Modules actifs** (groupe Abonnement, réservé au **promoteur**) : activer/désactiver des modules (Cantine, Transport, RH…). Un module désactivé disparaît des menus. Seuls les modules **compris dans votre offre** peuvent être activés ; pour en ajouter un, contactez GesPro. Un module désactivé est fermé **aussi côté serveur** : ses données ne sont plus accessibles au personnel, même avec la case cochée dans Membres (les parents gardent ce qui les concerne).

### 2.3 Paiement mobile (menu **Paiements → onglet Paiement mobile**)
Saisir vos numéros **Wave / Orange Money / Free Money** (affichés aux parents pour régler les factures et déclarer un paiement).

### 2.4 Ce que l'établissement couvre, et sa pédagogie (**Paramètres → Ce que l'école couvre**)

C'est ici que vous déclarez **les paliers** de votre établissement, et c'est **ce choix qui détermine les écrans visibles**.

- Les **cas courants en un clic** : « Élémentaire », « Élémentaire et Collège », « Élémentaire, Collège et Lycée », « De l'Élémentaire à l'Université », « Collège et Lycée », « Université seule », « Formation professionnelle ».
- Des **cases à cocher** en dessous pour tout cas particulier. Les deux vont ensemble : cliquer un cas courant coche les cases.
- **Élémentaire inclut le préscolaire** — c'est un seul palier.
- Un établissement peut couvrir **l'élémentaire ET l'université** : il voit alors **les deux** jeux d'écrans.
- Si un palier manque au milieu de l'échelle (élémentaire et lycée, sans collège), l'écran le **signale** sans l'interdire : vous avez peut-être une raison.
- **Tant que rien n'est déclaré**, l'établissement fonctionne exactement comme avant : rien ne disparaît.

**Pédagogie de l'élémentaire** — le choix n'apparaît que si l'élémentaire est couvert :

| | |
|---|---|
| **Classique** | un niveau par classe |
| **Montessori** | classes multi-niveaux (TPS/PS, CI/CP…) |

En Montessori, précisez le **niveau réel** de chaque enfant avec les **sous-niveaux** (Paramètres → Structure académique → le cycle → le niveau) : la classe s'appelle « TPS/PS A », et chaque enfant y est TPS **ou** PS. Le tarif, le programme et les fournitures restent posés sur le niveau de la classe ; le sous-niveau ne sert qu'à dire où en est l'enfant.

### 2.5 Découpage de l'année et responsables de cycle (**Paramètres → Structure académique**)

- **Découpage de l'année** : donnez à chaque trimestre (ou semestre) sa **date de début et de fin**. ⚠️ **Sans ces dates, les absences ne peuvent pas être comptées sur les bulletins** — l'application affiche alors « absences non comptabilisées » plutôt qu'un zéro trompeur. Deux périodes qui se chevauchent sont signalées, sans être interdites.
- **Responsables de cycle** : désignez **qui répond de chaque cycle** (préscolaire, élémentaire…). C'est **indispensable** pour la signature du procès-verbal du conseil de classe (§7.3) — sans désignation, personne ne peut signer, pas même la direction. **Seul le promoteur** peut désigner : si la direction pouvait se désigner elle-même, sa signature ne vaudrait plus rien.

---

## 3. Élèves & inscriptions (menu **Élèves**)

C'est l'écran le plus utilisé de l'application. Tout part de là : les notes, les factures, les bulletins, l'accès des parents.

### 3.1 Ce que vous voyez

Un tableau avec une ligne par élève : **photo** (ou ses initiales), **matricule**, **nom et prénom**, **sexe**, **classe**, **statut d'inscription**, et — si vous avez filtré sur une classe — une colonne **Paiement** (§19).

Au-dessus, trois outils :

| Outil | À quoi il sert |
|---|---|
| **Champ de recherche** | nom, prénom ou matricule. La recherche part après une courte pause de frappe, inutile de valider. |
| **Toutes les classes** | n'afficher qu'une classe. C'est aussi ce qui fait apparaître la colonne Paiement. |
| **Tous les statuts** | Inscrit · Réinscrit · Abandon · Non inscrit |

> **« Non inscrit »** n'est pas une erreur : c'est un élève créé dans l'établissement mais pas encore rattaché à une classe pour l'année en cours. Cela arrive à l'import quand la colonne Classe ne correspond à aucune classe existante.

### 3.2 Inscrire un élève : l'assistant en quatre étapes

**+ Nouvel élève** ouvre l'**assistant d'inscription**. Il enchaîne ce qui demandait quatre écrans :

1. **Élève** : prénom et nom (obligatoires), sexe, date et lieu de naissance, **classe** de l'année. Le **matricule** est attribué automatiquement (§2.2).
   - **Doublon possible** : si un élève porte déjà ce prénom et ce nom, l'assistant le montre (matricule, date de naissance, classe) **avant** de créer quoi que ce soit. Même enfant → ouvrez sa fiche ; autre enfant → **C'est un autre enfant, continuer**. Deux homonymes nés à des dates différentes ne sont pas signalés.
2. **Famille** : le **téléphone** du responsable. Si ce numéro est déjà connu (un frère, une sœur), l'assistant propose de **rattacher** l'enfant à ce parent plutôt que d'en créer un second — le parent retrouvera ses enfants dans le même espace. Sinon, prénom, nom et lien. Case « Pas de responsable pour l'instant » si besoin.
   **Rien n'est enregistré avant la fin de cette étape** : fermer l'assistant plus tôt ne laisse aucune trace.
3. **Frais** *(gestion)* : les frais de la classe d'après la grille tarifaire, obligatoires cochés (inscription, mensualité du mois en cours). **Émettre la facture**, puis, si la famille paie sur place, le **premier paiement** (ou **Plus tard**). Le tarif propre de l'élève, une exonération ou une réduction fratrie s'appliquent comme pour « Générer en lot ».
4. **Code parent** : le code d'accès à remettre au parent, avec **Imprimer** (fiche à découper), **Copier le message** ou **WhatsApp**. Un parent qui a déjà son espace n'a pas besoin de code : l'enfant y apparaît aussitôt. Un code déjà remis n'est jamais remplacé.

Si une étape échoue après la création de l'élève (réseau…), **Réessayer** reprend là où l'on s'est arrêté, sans le recréer. Les **champs personnalisés** se complètent ensuite sur la fiche.

### 3.3 Importer une liste (Excel ou CSV)

C'est la bonne méthode pour une rentrée. Comptez une vingtaine de minutes pour 100 élèves, préparation du fichier comprise.

**Avant d'importer** — et c'est l'étape qui fait échouer les imports :

1. **Créez d'abord vos classes** (Structure, §2.1). Sans classes, les élèves seront créés mais **non inscrits**.
2. Dans votre fichier, la colonne **Classe** doit contenir **exactement** le libellé de la classe, caractère pour caractère : `CI/CP A` et `CI-CP A` ne sont pas la même chose.

**L'import, étape par étape :**

1. **↑ Importer (Excel)** → choisissez votre fichier `.xlsx` ou `.csv`.
2. L'application lit les en-têtes et **devine** à quoi correspond chaque colonne. Un écran vous montre son interprétation.
3. **Vérifiez et corrigez** les associations. Seuls **Prénom** et **Nom** sont obligatoires ; vous pouvez associer Sexe, Date de naissance, Lieu de naissance, Matricule, Classe, **Parent/Tuteur**, **Téléphone du parent**, et vos champs personnalisés. Une colonne que vous laissez non associée est simplement ignorée.
4. **Suivant →** puis **Terminer**.
5. Un **bilan** s'affiche : combien d'élèves créés, combien inscrits en classe, combien de parents créés et rattachés, combien de lignes ignorées.

**Lisez ce bilan.** C'est là que vous verrez, par exemple, « 96 créés, 88 inscrits » — les 8 manquants ont une classe qui ne correspond à rien.

> Un **modèle de fichier** est fourni : `modele-import-eleves.csv`. Les colonnes attendues sont `prenom, nom, sexe, date_naissance, lieu_naissance, matricule, classe, parent_nom, parent_tel`. Le sexe s'écrit `M` ou `F`, la date au format `AAAA-MM-JJ`.

### 3.4 La fiche d'un élève

Cliquez sur une ligne. En haut, un **bandeau** présente l'élève (photo, statut, classe, matricule, âge, naissance) avec les boutons **🪪 Carte scolaire** et **Inscrire** / **Changer de classe** ; le fil « Élèves › classe › nom » ramène à la liste. Dessous, trois onglets :

- **Aperçu** : le résumé des paiements de l'année, l'inscription en cours, quelques repères, les **Responsables** et la **Fratrie**. Pour chaque parent rattaché, la fiche dit s'il a déjà activé l'appli ; le bouton **Code parent** génère le code qui lui permettra de créer son compte (§17.1). **+ Ajouter un responsable** est sous la liste.
- **État civil & scolarité** : l'identité et **vos champs personnalisés** (bouton **Modifier**), puis les **Inscriptions** année par année, avec la classe et — en Montessori — le **sous-niveau** réel de l'enfant (§2.4).
- **Paiements** : l'échéancier détaillé de l'année, mois par mois (voir « Situation des paiements », §10.4 ter, pour les couleurs).

La **photo** se change sous la vignette du bandeau (« Ajouter une photo » / « Changer »). Pour photographier toute une classe, préférez l'écran dédié (§23).

**Dans la liste**, la recherche (nom ou matricule) et les filtres **Classe** et **Statut** passent en bleu nuit quand ils sont actifs ; le nombre de résultats s'affiche à droite. Choisissez une classe pour voir la colonne **Paiement**.

### 3.5 Supprimer

Trois façons : l'icône **corbeille** au bout d'une ligne ; les **cases à cocher**, puis **« Supprimer la sélection »** dans la barre bleu nuit qui apparaît, pour plusieurs élèves ; ou, sur la fiche, onglet **État civil & scolarité**, **Supprimer l'élève**.

> ⚠️ **La suppression emporte tout ce qui est rattaché à l'élève** : inscriptions, notes, bulletins, factures, paiements, absences, documents. Une confirmation le rappelle. S'il s'agit d'un élève qui a quitté l'école, préférez passer son inscription en **Abandon** : vous gardez son dossier et son historique.

### 3.6 Qui peut quoi

| | Voir | Créer, importer, supprimer |
|---|---|---|
| Promoteur, comptable, secrétariat | tout l'établissement | **oui** |
| Responsable pédagogique, surveillant | tout l'établissement | non |
| Enseignant | **ses classes seulement** | non |

### 3.7 Si ça ne marche pas

- **« L'import n'a inscrit personne en classe »** → la colonne Classe ne correspond pas aux libellés exacts. Corrigez le fichier et réimportez : les élèves déjà créés ne seront pas dupliqués si les matricules correspondent.
- **« Impossible d'inscrire un élève »** → aucune classe n'existe pour l'année en cours. Créez-les dans Structure.
- **« Un élève n'apparaît pas »** → vérifiez le filtre de statut : un « non inscrit » est masqué si vous filtrez sur « Inscrit ».
- **« Je ne vois que quelques élèves »** → vous êtes connecté avec un compte enseignant, qui ne voit que ses classes.

---

## 4. Membres de l'équipe & délégation des accès (menu **Membres**)

GesSchool fonctionne en **cascade de délégation** : le **promoteur** configure l'école puis crée les **responsables** ; chaque responsable, cloisonné à son domaine, crée et gère à son tour **ses** sous-utilisateurs.

```
Promoteur                → configure l'école, garde un raccourci total
 ├─ Responsable pédagogique → invite profs, surveillants, parents
 ├─ Responsable RH          → invite le personnel (secrétaire / caisse)
 └─ Comptable / Gestion     → invite une secrétaire / caisse
```

### 4.1 Qui peut inviter qui
| Vous êtes… | Vous pouvez inviter/gérer |
|---|---|
| **Promoteur** | Tous les rôles |
| **Responsable pédagogique** | Enseignant, Surveillant, Parent |
| **Responsable RH** | Secrétaire / Caisse |
| **Comptable / Gestion** | Secrétaire / Caisse |

### 4.2 Inviter un membre
1. Ouvrir le menu **Membres** (présent dans votre espace).
2. **+ Inviter un membre** → choisir le **rôle** + e-mail (optionnel) → **Générer le code d'invitation**.
3. Un **code à 10 caractères** et un **lien** s'affichent → les transmettre via **Copier**, **WhatsApp** ou **Email**.

> ⚠️ **Enseignants et parents ne s'invitent pas ici.** Une invitation Membres donne un rôle, mais pas la fiche : un enseignant invité ainsi se connectait sans aucune classe, un parent sans aucun enfant. Un **enseignant** reçoit son accès depuis **Enseignants & affectations → Donner les accès** (§4.6), un **parent** depuis **Codes parents** (§17.1).

> 🔒 **Verrouillage par e-mail (optionnel)** : si vous renseignez l'e-mail, l'invitation n'est utilisable **que** par un compte créé avec **cette** adresse. Laissez vide pour un code utilisable par tout destinataire. Transmettez le code **en privé**.

### 4.3 Donner un accès à quelqu'un qui est **déjà** dans l'application

C'est le cas le plus fréquent au bout de quelques mois : la personne travaille déjà avec vous, et vous voulez simplement **élargir** ce qu'elle peut faire. Il ne faut **pas** lui renvoyer un code d'invitation.

**Membres** → sur sa ligne → **« + Donner un accès… »** → choisir l'accès → confirmer.

> **Ses accès actuels sont conservés.** Donner « Comptable / Gestion » à une responsable pédagogique ne lui retire rien : elle garde ses notes, ses bulletins et ses classes, et gagne Paiements, Recouvrement, Comptabilité, Documents, Cantine et Transport. C'est exactement le cas d'une école où les responsables de cycle tiennent aussi la gestion.

**Seul le promoteur** peut le faire — et la base le refuse aux autres, pas seulement l'écran. Pour retirer un accès, la croix **✕** à côté de son nom.

### 4.4 Limiter quelqu'un à **un seul cycle**

Le cas typique : votre école a un préscolaire et un élémentaire, chacun avec sa responsable, et chacune n'a pas à voir les élèves de l'autre.

**Membres** → sur sa ligne → le sélecteur **« Toute l'école / … seulement »** → choisir le cycle → confirmer.

À partir de là, cette personne ne voit plus que son cycle : **les élèves, les inscriptions, les classes, les bulletins, les notes, les absences, les factures, les abonnements cantine et transport** — et **les totaux suivent**. Son tableau de bord affiche le montant facturé de son cycle, pas celui de l'école.

> **Elle garde tous ses accès.** Le périmètre ne touche pas à ce qu'elle peut FAIRE, seulement à QUI elle le fait. Une responsable qui encaisse continue d'encaisser — pour les familles de son cycle.

**Deux personnes ne sont jamais limitées** : **vous** (le promoteur) et la **responsable RH**. Même si vous vous désignez sur un cycle, vous continuez de tout voir — sinon vous perdriez la main sur votre propre établissement sans pouvoir revenir en arrière.

Le sélecteur n'apparaît **que si votre école a au moins deux cycles**, et **seul le promoteur** peut le régler. Pour revenir en arrière : **« Toute l'école »**.

### 4.5 Rejoindre (côté invité)
L'invité crée un compte, choisit **« 🧑‍💼 Je suis un membre du personnel »** et saisit le code — ou ouvre le **lien d'invitation** (code pré-rempli). ✅ Son compte est créé avec le bon rôle.

### 4.6 Enseignants reliés à leur fiche
Pour qu'un enseignant retrouve **ses** classes (Appel, Notes…), son compte doit correspondre à sa **fiche**. Sans compte, il ne peut ni faire l'appel ni saisir de notes.
1. **Enseignants & affectations → 🔑 Donner les accès** : la liste de tous vos enseignants, avec leur **numéro**, leur **code** et leur état (*connecté*, *prêt à envoyer*, *numéro manquant*, *pas de code*).
   - **Générer les codes manquants** : un code pour chaque enseignant sans compte, en une fois.
   - **WhatsApp** (quand la fiche porte un numéro) : le message est déjà rédigé — les trois gestes et le code.
   - **🖨️ Imprimer les fiches** : une fiche à découper par enseignant, à remettre en main propre.
   - **+ ajouter le numéro** ouvre la fiche : **le numéro est indispensable** pour la connexion par téléphone.
   - **nouveau code** : pour un mot de passe oublié — l'ancien code ne vaut plus.
2. **Côté enseignant** : il ouvre GesSchool, touche **« Mon numéro »** puis **« J'ai un code »**, saisit son numéro, le code et un mot de passe de son choix. Il n'a besoin ni d'e-mail ni de compte à créer à part. (S'il préfère un e-mail : il crée son compte, choisit **« 🧑‍🏫 Je suis un enseignant »** et saisit le même code.)
   > 🔒 Si un parent et un enseignant **différents** sont enregistrés avec le même numéro, la connexion par ce numéro est suspendue (ils partageraient un compte) : corrigez l'une des fiches — le numéro apparaît dans **Codes parents → Numéros à vérifier**.
3. **Affectations** : relier enseignant × classe × matière (alimente coefficients **et** la génération d'emploi du temps).
4. Les accueils **Gestion** et **Pédagogie** (direction) rappellent dans **À traiter** combien d'enseignants n'ont pas encore de compte, et combien de parents ne sont pas connectés.
**Modifier ou supprimer un enseignant** : touchez sa ligne → sa fiche s'ouvre, avec **Supprimer** en bas à gauche (sur ordinateur, les liens *modifier* / *supprimer* restent aussi en bout de ligne). La confirmation dit combien d'**affectations** partent avec lui ; ses créneaux d'emploi du temps restent, sans enseignant.

### 4.7 Invitations en attente & 4.8 Révoquer/suspendre
La section **« Invitations en attente »** liste les codes non utilisés (Copier le lien / Annuler). **Une invitation vaut 7 jours** : passé ce délai, elle est refusée — envoyez-en une nouvelle. Sur chaque personne gérée : **✕** retire un rôle ; **Suspendre** bloque l'accès (« Compte suspendu »), **Réactiver** le rétablit.

---

## 5. Le quotidien de l'enseignant (espace Pédagogie)

Quatre gestes, dans l'ordre d'une journée.

### 5.0 « Ma journée », en arrivant

En arrivant, l'enseignant voit **son** accueil, sur téléphone comme sur ordinateur : ses gestes en grand, et rien des chiffres de l'école.

- **Faire l'appel** : le grand bouton ouvre la feuille de présence de la classe du cours **en cours**, sinon du prochain, et dit où il en est : **appel à faire**, ou **appel validé** avec le nombre d'absents. Un appel validé compte même si tout le monde est présent, et il reste modifiable dans la journée.
- **Saisir des notes** : ouvre la première évaluation à compléter, sur la bonne classe et la bonne matière.
- **Cahier de textes**.
- **Aujourd'hui** : les cours qui restent, vos autres classes (trois au plus, puis **Toutes mes classes**), et les notes à saisir pour la période en cours — les évaluations **passées** sans **aucune note** (**Saisir**), puis les matières de vos classes **sans évaluation** (**Créer**).
- **Emploi du temps**, **Mes élèves**, **Suivi des acquis**, **Bulletins** suivent en petites tuiles. Tout le reste est dans le menu (▦ sur téléphone).

Si l'accueil dit que votre compte n'est pas relié à une fiche enseignant, voyez §4.6.

**L'accueil du surveillant.** **À faire aujourd'hui** (classes sans appel, retards du jour, justificatifs déposés par les parents, absences non justifiées), à côté **Aujourd'hui** (élèves absents, en retard), puis ses gestes : **Feuille de présence**, **Vie scolaire**, **Assiduité**, **Messages**.

**L'accueil du responsable pédagogique.** D'abord **À faire maintenant** (classes sans appel, documents à signer, bulletins à publier ou à relire, justificatifs, absences non justifiées, demandes), à côté **L'école aujourd'hui**, puis ses gestes : **Absences du jour**, **Bulletins**, **Écrire une annonce**, **Messages**. **Voir le tableau de bord** ouvre le tableau de bord Pédagogie complet.

### 5.1 Le matin : la feuille de présence

> La direction voit dans **À traiter** (accueil Pédagogie) les **classes sans appel** : celles dont un cours a commencé aujourd'hui et dont l'appel n'est pas validé. Une classe sans emploi du temps saisi n'y figure pas.

*(Anciennement « Appel ».)*

1. Choisissez votre **classe** dans le sélecteur en haut — s'il n'y en a qu'une, elle est déjà là.
2. Choisissez le **moment** : **Journée** (une feuille par jour), ou **Matin** / **Après-midi** si l'école fait l'appel deux fois. Chaque moment a sa propre feuille ; le poste retient votre façon de faire et propose le bon moment selon l'heure.
3. Pour chaque élève : **Présent** · **Absent** · **Retard**. **Tout le monde est présent par défaut**, vous ne marquez que les exceptions.
4. **Valider**.

> **Au bulletin, les absences se comptent en demi-journées** : une journée d'absence compte 2, un matin ou un après-midi compte 1.

**Ce qui se passe ensuite** : les absences partent à l'administration **et** aux **parents des absents** (🔔). Le parent peut alors justifier depuis son espace, et vous retrouverez sa réponse dans **Vie scolaire** (§13.1).

**Deux points qui comptent :**

- **Refaire l'appel du jour ne détruit rien.** Si vous vous êtes trompé, corrigez et revalidez : les **justifications** déjà saisies par les familles sont conservées. Seul le pointage change.
- La feuille est **imprimable** et porte le nom de la personne qui l'a remplie — utile pour l'archivage papier ou une inspection.

**Qui voit quoi** : la direction et le responsable pédagogique voient **toutes les classes** ; un enseignant, seulement les siennes. C'est ce qui permet, dans les écoles où les responsables pédagogiques font le travail des enseignantes, de faire l'appel de n'importe quelle classe.

> Au **supérieur**, la présence ne se pointe pas par journée mais **par séance** (§22).

### 5.2 Après la séance : le cahier de textes

Une entrée par séance : **date**, **matière**, **contenu** de la séance, et si besoin les **devoirs** avec leur « pour le… ».

- Le bouton **📋 Reprendre la programmation** ouvre les contenus officiels du mois pour le niveau de la classe, filtrables par domaine et par semaine. Un clic remplit le champ — **et le texte reste modifiable** (§21.2). C'est la différence entre choisir et ressaisir.
- Les entrées sont **visibles des parents** : un enfant absent retrouve ce qui a été fait.

### 5.3 Au fil des semaines : la progression
Menu **Avancement du programme** (appelé « Progression » jusqu'à la v2.302) : où en est chaque classe dans son programme, chapitre par chapitre — à ne pas confondre avec le **Cahier de textes** (ce qui a été fait à chaque séance) ni avec la **Programmation officielle** (le document de l'IEF).


Planifiez vos leçons à l'avance : un **titre** (chapitre, leçon), une **description**, une **période**, une **date prévue**, et un état — **À faire** · **En cours** · **Fait**.

C'est ce qui permet, en conseil ou devant un inspecteur, de montrer où l'on en est du programme sans reconstituer l'historique de mémoire.

### 5.4 Au préscolaire : observer plutôt que noter

Les classes du préscolaire n'ont pas de notes. À la place, le **suivi des acquis** (§20) : pour chaque item observable, **acquis** · **en cours d'acquisition** · **pas encore**.

### 5.5 Les deux écrans de suivi

| Écran | Ce qu'il montre |
|---|---|
| **Assiduité** | absences et retards **par élève** sur une période ; les élèves à 5 incidents ou plus sont surlignés |
| **Photos des élèves** | la prise de vue classe par classe, au téléphone (§23) — réservée à la direction et au secrétariat |

### 5.6 Si ça ne marche pas

- **« Je ne vois aucune classe »** → aucune classe ne vous est attribuée pour l'année en cours. Il faut être **professeur principal** ou avoir une **affectation** sur une matière de cette classe (Structure). Si vous êtes direction, vous devriez voir toutes les classes : vérifiez que l'année courante est bien ouverte.
- **« Mon compte n'est pas relié à une fiche enseignant »** → l'administration doit renseigner votre **e-mail** sur votre fiche dans RH → Enseignants. Ce message ne concerne pas la direction, qui n'a pas besoin de fiche enseignant.
- **« Le bouton Reprendre la programmation n'apparaît pas »** → la direction n'a pas encore déposé la planification du niveau (§21.1). Saisissez la séance à la main en attendant.

---

## 6. Notes (menu **Notes**)

> **Rien ne se perd** (version 2.319). Tant que des notes tapées ne sont pas enregistrées, « ● 3 notes non enregistrées » s’affiche ; changer de classe, de période, de matière ou d’évaluation demande confirmation. Si vous quittez la page par le menu, la saisie est retrouvée au retour, avec un message : vérifiez-la puis cliquez **Enregistrer**. Les parents ne sont prévenus « Nouvelle note » que pour une vraie note — jamais pour une case vide ou un élève absent.

### 6.1 Le principe

Une **note** appartient toujours à une **évaluation** : on ne saisit pas une note « en l'air ». Une évaluation, c'est un devoir, une composition, une interrogation — avec son barème, son coefficient et sa date. C'est ce qui permet au bulletin de calculer une moyenne qui veut dire quelque chose.

### 6.2 Créer une évaluation

1. Choisissez **Classe**, **Période**, **Matière** — les trois sont nécessaires.
2. **+ Ajouter** :

| Champ | Remarque |
|---|---|
| **Type** | devoir, composition, interrogation… |
| **Libellé** | ce que l'élève reconnaîtra : « Devoir n°2 — fractions » |
| **Noté sur** | le barème, choisi dans la liste (5, 10, 20, 30, 40, 50, 100). Vous pouvez noter sur 10 ou sur 40 : le bulletin ramènera tout au barème de l'école (§2.2) |
| **Coefficient** | le poids dans la moyenne de la matière |
| **Date** | sert au classement chronologique et au suivi |

### 6.3 Saisir les notes

Cliquez l'évaluation : la liste des élèves de la classe apparaît.

- Saisissez les notes **sur le barème de l'évaluation** (si elle est sur 40, saisissez sur 40).
- Cochez **Absent** pour un élève qui n'a pas fait l'épreuve : il ne pèsera pas sur sa moyenne. **Une absence n'est pas un zéro** — un zéro fait chuter la moyenne, une absence est neutre. La distinction compte pour la famille.
- **Au clavier** : tapez une note, **Entrée**, la note suivante… (↑ et ↓ aussi). Pas besoin de la souris.
- **Depuis Excel** : copiez la colonne des notes (dans l'ordre de la liste), cliquez la **première case**, collez : les notes se répartissent vers le bas. « abs » devient **Absent**.
- Une lettre ou un signe tapé par erreur est **signalé sous la case** (« Nombre attendu ») au lieu de disparaître. « 12,5 » et « 12.5 » sont acceptés.
- **✓ Enregistré** s'affiche quand c'est écrit. Vous pouvez quitter et revenir : rien n'est perdu.

### 6.4 Ce que cela change ailleurs

- Les notes alimentent le **calcul des bulletins** (§7) et le **classement** (§8).
- Chaque nouvelle note **notifie le parent** (🔔), s'il a activé les notifications.
- Au **préscolaire**, on ne note pas : voyez le **suivi des acquis** (§20).

### 6.5 Si ça ne marche pas

- **« Aucune évaluation »** → vous n'en avez pas encore créé pour cette classe, cette période et cette matière. Les trois filtres comptent.
- **« Inscrivez des élèves dans cette classe »** → la classe est vide pour l'année en cours.
- **« Un enseignant ne voit pas la matière »** → il n'y est pas **affecté** (Enseignants & affectations). Un enseignant ne saisit les notes que des classes **et** matières qui lui sont attribuées.

---

## 7. Bulletins : un circuit en trois temps (menu **Bulletins**)

> ⚠️ **Ce chapitre a changé.** Auparavant, enregistrer un bulletin le rendait **aussitôt visible** du parent : aucune relecture n'était possible. Le bulletin suit désormais un circuit, et la diffusion est un **acte distinct**.

### 7.1 Établir les bulletins
1. Choisir **Classe** + **Période** → **Calculer les bulletins** (rang, moyenne, mention selon vos réglages de **Notation**, §2.2).
2. Cliquer **Bulletin →** : saisir les **appréciations par matière**, l'**appréciation générale**, la **distinction** et, à la dernière période, la **décision de fin d'année** → **💾 Enregistrer**.
3. Ou **💾 Enregistrer les bulletins** (en-tête) pour toute la classe d'un coup.
4. **🧑‍⚖️ Conseil de classe** : distinctions (et décisions en fin d'année) de toute la classe sur une seule page. **✨ Proposer selon les moyennes** remplit les cases vides — admis à partir de la moyenne de passage, Félicitations à 16, Tableau d'honneur à 14, Encouragements à 12 — et vous corrigez.

> **Fin d'année** (version 2.323). À la **dernière période**, chaque bulletin imprime un **récapitulatif de l'année** : moyenne de chaque période, **moyenne annuelle**, rang annuel et mention. Le calcul suit vos réglages de Notation (§2.2). Les **décisions** prises au conseil de fin d'année sont reprises au **passage d'année** : les redoublants y sont déjà cochés.

> **🔒 Clôturer une période.** Une fois les notes d'un trimestre arrêtées, la direction choisit **🔒 Clôturer la période** à côté du choix de la période. Plus personne ne peut ajouter, corriger ou supprimer une note ou une évaluation de ce trimestre ; la saisie des notes l'affiche. Les bulletins, eux, s'enregistrent, se valident et se publient normalement. **🔓 Rouvrir la période** permet une correction ; chaque clôture et réouverture est inscrite au journal.

Les bulletins naissent en **brouillon** : **le parent ne les voit pas encore**.

> **Des bulletins justes** (version 2.320). Seuls les élèves **inscrits** ou **réinscrits** comptent : un élève pré-inscrit, transféré, en abandon ou exclu n’apparaît plus dans la classe, ni dans l’effectif imprimé. Deux élèves à la même moyenne ont **le même rang** (« 2e ex aequo »), et le suivant est 4e. Si une matière évaluée n’a pas de coefficient, un encadré le signale, avec un lien vers **Paramètres → Structure académique**. Une note au-dessus du barème (25 sur 20) est refusée dès la saisie. Depuis la version 2.321, **le calcul est fait par GesSchool lui-même**, de la même façon sur tous les postes : une moyenne, un rang ou une mention ne se saisissent jamais à la main.

### 7.2 Le panneau « Circuit »
Il apparaît dès qu'une classe a des bulletins et répond à la seule question qui compte : *est-ce que les familles le voient ?*

| État | Ce que cela veut dire |
|---|---|
| **Brouillon** | En relecture — le parent ne le voit pas. |
| **Validé** | Arrêté par la direction — le parent ne le voit pas encore. |
| **Publié** | Visible dans l'espace parent. |

- **✓ Valider** puis **📤 Publier aux parents** font avancer **toute la classe**.
- **↩️ Rouvrir pour correction** ramène en brouillon une classe **validée** mais pas encore publiée.
- **↩️ Retirer de l'espace parent** ramène en brouillon — l'écran prévient que les familles qui l'ont déjà consulté ne le verront plus.
- Le panneau indique **combien de familles ont consulté** le bulletin (« 7 consultés sur 12 publiés »).
- Une classe dont les bulletins sont **dispersés entre deux états** est signalée comme telle : on ne vous dira pas « publié » si trois élèves sont restés en brouillon.
- **📢 À la publication, les familles sont prévenues** : « Bulletin disponible », qui ouvre directement la rubrique Bulletins de l’enfant.
- **🔒 Un bulletin validé ou publié ne se modifie plus**, par personne : ni sa moyenne, ni ses appréciations, ni sa décision. Pour le corriger, la direction le **rouvre** (ou le **retire** s’il est publié), on corrige, puis on valide à nouveau. Chaque retour en brouillon est inscrit au journal des actes.
- **Seule la direction** arrête et diffuse. Un enseignant voit l'état de sa classe mais n'a aucun bouton — et cela vaut aussi par l'API, pas seulement à l'écran.

#### Si un bulletin ne correspond plus aux notes

Un bulletin enregistré est une **photographie** : moyenne, rang, mention sont figés au moment du calcul. Les **notes**, elles, continuent de vivre. Si une note est corrigée après la diffusion, la famille voit la correction dans « Notes » et l'ancienne moyenne dans « Bulletins ».

Le panneau « Circuit » **le détecte seul** et affiche un encadré rouge :

> ⚠️ 3 bulletin(s) ne correspondent plus aux notes actuelles — avec le **nom** de chaque élève, l'ancienne et la nouvelle valeur (`12.25 → 14.5`), et le nombre de **familles qui ont déjà consulté** le chiffre dépassé.

**Pour corriger** (version 2.320) : **↩️ Rouvrir pour correction** — ou **↩️ Retirer de l’espace parent** s’il est publié —, puis **Calculer les bulletins**, **💾 Enregistrer les bulletins**, et valider (puis publier) à nouveau. Un bulletin validé étant figé, le simple réenregistrement ne passe plus : c’est voulu, une famille ne voit plus changer un bulletin sans qu’il ait été rouvert.

Deux précisions :
- Un **brouillon** périmé n'est jamais signalé : rien n'a été arrêté ni diffusé, et le recalculer est le geste normal.
- Le **rang** compte autant que la moyenne : il suffit qu'un camarade soit corrigé pour que le rang imprimé sur le bulletin d'un autre devienne faux.

### 7.2 bis Toutes les classes d'un coup (onglet **Toutes les classes**, direction)

En fin de trimestre, plutôt que d'ouvrir les classes une à une : onglet **Toutes les classes**, choisissez la **période**. Chaque classe affiche son **état** (brouillon, validé, publié, ou états mélangés), son **PV**, le **contrôle des notes** et le nombre de bulletins **lus** par les familles.

- **✓ Valider N classe(s) en brouillon** arrête d'un coup les classes entièrement en brouillon.
- **📤 Publier N classe(s) validée(s)** les rend visibles des familles. La confirmation **nomme les classes** et signale celles dont le PV n'est pas signé.

**Ne partent jamais avec la publication groupée** — elles restent à reprendre dans la classe (**Ouvrir →**) :
- une classe dont un bulletin **ne correspond plus aux notes** ;
- une classe dont la **vérification n'a pas pu se faire** (réseau) ;
- une classe aux **états mélangés**.

Le bouton de publication attend la fin du **contrôle des notes** (« Contrôle des notes… ») : sur une connexion lente, comptez quelques secondes. Une classe sans bulletin enregistré se prépare toujours dans **Une classe** : **Calculer**, puis **Enregistrer**.

### 7.3 Le procès-verbal du conseil de classe
Dans le même panneau, le **PV** attend **deux signatures** :

1. le **responsable pédagogique du cycle** de la classe ;
2. le **responsable de la gestion** (promoteur, comptable ou secrétariat).

- Une **même personne ne peut pas poser les deux** : c'est tout le sens de l'exigence.
- Le responsable pédagogique d'un **autre cycle** ne peut pas signer : désignez-les dans **Paramètres → Structure académique → Responsables de cycle** (voir §2.5).
- Publier sans PV signé **demande confirmation** mais n'est pas interdit : un conseil reporté ne doit pas bloquer l'école.
- Chacun peut **retirer sa propre** signature, jamais celle d'un autre.

Le **barème**, la **moyenne de passage** et les **mentions** sont ceux définis dans Paramètres → Notation (barème /20 par défaut : Passable ≥10, Assez Bien ≥12, Bien ≥14, Très Bien ≥16). Les moyennes suivent ce barème partout : bulletins, accueil Pédagogie, tableau d'honneur et espace parents (version 3.4.1).

Au **collège et au-delà**, le bulletin affiche aussi le **nombre d'absences** de la période — à condition que la période soit **datée** (§2.5). Au préscolaire et à l'élémentaire, il ne l'affiche pas.

---

## 8. Classement & tableau d'honneur (menu **Classement**)

### 8.1 Obtenir le classement

Choisissez **Classe** + **Période** → **Calculer**. Vous obtenez la liste complète, du premier au dernier : **rang**, **moyenne**, et les **distinctions** attribuées automatiquement.

### 8.2 Les distinctions

| Distinction | À partir de |
|---|---|
| **Encouragements** | 12 |
| **Tableau d'honneur** | 14 |
| **Félicitations** | 16 |

Ces seuils suivent le barème de l'école (§2.2) : si vous notez sur 10, ils sont ramenés en proportion.

### 8.3 Imprimer

**🖨️ Imprimer** produit le palmarès, en-tête et logo de l'école compris — affichable au tableau ou remis au conseil.

> Le classement se calcule à partir des **notes saisies**, indépendamment de l'état des bulletins : vous pouvez classer avant de publier.

---

## 9. Documents administratifs (espace Gestion)

### 9.1 Produire un certificat ou une attestation (menu **Documents**)
Menu **Documents officiels** (appelé « Documents » jusqu'à la v2.302).


**Le principe** : un document officiel engage l'établissement. Il n'est donc pas imprimable directement — il passe par une **validation** par un signataire habilité.

1. Choisissez l'**élève**, le **type** de document et le **signataire**.

   Types disponibles : certificat de scolarité, attestation d'inscription, attestation de fréquentation, certificat de radiation ou de transfert, attestation de résultats, convocation, carte scolaire, registre ou liste d'élèves.

2. Le document part **pour validation**. Le signataire le retrouve dans **« À signer »**, avec un badge d'alerte.
3. Le signataire **valide** — sa signature enregistrée est apposée — ou **rejette**.
4. Une fois validé, le document est **imprimable / PDF** : informations de l'élève remplies automatiquement, accords « né / née » selon le sexe, cachet de l'école.

> **Préparez vos signataires d'abord** (Paramètres → Signataires, §2.2) : nom, fonction et signature, rattachés à un compte. Sans signataire déclaré, aucun document ne peut être validé.

Chaque document validé porte un **QR code** d'authentification : le scanner permet de vérifier qu'il a bien été émis par l'établissement, et qu'il n'a pas été modifié.

### 9.2 Répondre aux demandes des familles (menu **Demandes**)

Les parents demandent leurs documents depuis leur espace (§17.2). Leurs demandes arrivent ici.

Pour chacune : **En cours** · **Marquer prêt** · **Rejeter**, avec la possibilité d'écrire une **réponse**. Le parent est **notifié automatiquement** à chaque changement — inutile de l'appeler.

---

## 10. Paiements & recouvrement (espace Gestion)

**L'accueil de la secrétaire / caisse.** En arrivant, elle voit son guichet : une grande recherche (élève, parent, matricule), **Encaisser**, **Inscrire un élève**, **Faire un document**, puis **À traiter** (paiements déclarés par les parents, documents demandés, parents pas encore connectés) et **La caisse aujourd'hui**. Tout le reste est dans le menu.

**L'accueil du comptable.** **Encaisser**, **Voir les impayés**, **Saisir une dépense**, puis **À traiter** et **Les chiffres** (aujourd'hui, ce mois, impayés, recouvrement). **Voir le tableau de bord** ouvre le tableau de bord Gestion complet. Le promoteur garde ce tableau de bord à l'arrivée.

L'écran **Paiements** a quatre onglets : **Factures**, **Paiements en ligne**, **Grille tarifaire**, **Paiement mobile**. L'ordre dans lequel on s'en sert est l'inverse : on règle d'abord la grille, puis on facture, puis on encaisse.

### 10.1 La grille tarifaire (onglet **Grille tarifaire**)

C'est le catalogue de ce que l'école facture. À faire **une fois** en début d'année.

Pour chaque frais :

| Champ | Ce qu'il faut savoir |
|---|---|
| **Libellé** | « Scolarité », « Inscription », « Tenue »… tel qu'il apparaîtra sur la facture |
| **Montant** | dans la devise de l'école |
| **Portée** | **toute l'école** · **par cycle** (une scolarité identique pour tout l'élémentaire) · **par niveau** (un tarif propre, par exemple une classe d'examen) |
| **Mensuel** | le frais se répète chaque mois |
| **Obligatoire** | il sera pré-coché à la facturation en lot |
| **Pour** | **tous les élèves** · **nouveaux** (l'inscription) · **anciens** (la réinscription). Un nouvel élève n'a jamais été inscrit dans l'école une année précédente ; la fiche élève (bouton **Tarif**) permet de corriger ce choix |

> ⚠️ **Attention à la portée en Montessori.** Si votre classe s'appelle « TPS/PS » et que vous posez le tarif sur « TPS », il ne s'appliquera **à personne** : c'est le niveau de la classe qui compte, pas le sous-niveau de l'enfant (§2.4).

Chaque frais reste **modifiable** ou supprimable.

**Mensualités facturées jusqu'en…** (bas de la grille) : le dernier mois de mensualité. L'année peut durer jusqu'en juillet et les mensualités s'arrêter en juin : réglez-le ici, sans toucher aux dates de l'année.

**Réduction de fratrie** (sous la grille) : à partir de combien d'enfants inscrits la réduction s'applique (2, 3, 4…), en **%** ou en **montant**, pour tous les cycles ou un seul. Les frères et sœurs sont reconnus **tout seuls**, par leur **responsable commun** sur la fiche élève : rien d'autre à saisir. La réduction porte sur la **scolarité mensuelle** de chaque enfant de la fratrie.

**Le tarif d'un élève** (fiche élève → onglet **Paiements** → **Tarif**, réservé au gestionnaire des frais) :
- **Mensualité de l'élève** : son montant à lui, quand il ne paie pas le tarif de sa classe (arrangement, fratrie au cas par cas). Elle passe **avant** la règle de fratrie. Vide = tarif de la classe.
- **Exonéré** : l'élève ne paie **rien** — ni inscription ni mensualités. Il n'apparaît dans aucun impayé, et la facturation en lot l'ignore.

La facturation en lot et le paiement anticipé appliquent ce tarif : un élève à 45 000 est facturé 45 000, pas au tarif de sa classe.

### 10.2 Facturer

**Un élève à la fois** — **+ Nouvelle facture** : l'élève, une **date d'échéance**, puis les lignes (**+ Ajouter une ligne**, ou choisissez dans **Frais à facturer**). Chaque frais porte son niveau et son montant (« Scolarité mensuelle · CM1 · 65 000 / mois »). **Un frais mensuel demande son mois** : « Pour quel mois ? », et la ligne devient « Scolarité mensuelle — Octobre 2026 » ; **+ mois suivant** ajoute le mois d'après. C'est à ce libellé que l'application reconnaît un mois payé, chez vous comme chez le parent.

> **On CHERCHE l'élève, on ne le déroule plus.** Tapez deux lettres du nom, du prénom ou du matricule : l'application interroge le serveur et propose huit résultats. C'était une liste déroulante jusqu'à la version 2.242 — praticable à cent élèves, impossible à dix mille, et surtout **plafonnée à 1 000 noms sans le dire** : au-delà, un élève en fin d'alphabet était absent de la liste, donc impossible à facturer. Le même champ de recherche sert maintenant partout où l'on désigne un élève : facture, incident de vie scolaire, document, cantine, transport, messagerie.

**Toute une promotion** — **Plus ▾ → ⚡ Générer en lot** (en haut de Paiements, à côté de **+ Nouvelle facture** et du bouton principal **Encaisser**) : choisissez le niveau ; les frais obligatoires sont pré-cochés, **y compris ceux définis au niveau du cycle**. L'application **ne crée pas de doublon** : un élève déjà facturé pour le même frais est ignoré.

> **Mettez une date d'échéance.** Sans elle, une facture impayée n'est jamais comptée « en retard » (§19) et n'entre pas dans les relances. L'application ne devine pas une échéance que vous n'avez pas donnée.

### 10.3 Encaisser

> **Les mois pas encore facturés se règlent dans la même fenêtre** (version 2.318). Après le choix de l'élève, **Encaisser** montre ses factures ouvertes, puis **les mois sans facture** : ceux qui sont en retard et le mois en cours sont cochés d'office (« Octobre 2026 · en retard »). Cocher un mois coche ceux d'avant ; la facture du mois est créée **déjà réglée**, et le reçu s'imprime comme d'habitude. On règle une facture **ou** des mois, pas les deux à la fois. Un mois déjà couvert par une facture ouverte (même sans mois, comme « Scolarité (3 mois) ») n'est pas proposé : il ne peut pas être facturé deux fois.

Cliquez une facture : vous voyez son détail, ses encaissements, et un **reçu imprimable** avec le logo de l'école.

**Encaisser un paiement** : montant, **mode** (espèces, Wave, Orange Money, Free Money, virement, chèque, carte), référence, date, et le **compte** d'encaissement si vous tenez la comptabilité.

- Le **statut de la facture se recalcule tout seul** : émise → partiellement payée → payée. Vous n'avez pas à le changer à la main.
- Les **paiements partiels** sont normaux : encaissez autant de fois que nécessaire.
- **Annuler la facture** est possible : elle n'engage alors plus la famille et sort des comptes d'impayés.

#### La fenêtre « Encaisser », de partout

Au guichet, pas besoin d'ouvrir Paiements et de chercher la facture : le bouton **Encaisser** ouvre une fenêtre depuis
- le tableau de bord **Gestion** (**+ Encaisser un paiement**, ou le raccourci **Encaisser**) ;
- la **recherche** (Ctrl K) : bouton **Encaisser** sur la ligne de l'élève ;
- la **fiche de l'élève** (carte Paiements, onglet Paiements) ;
- la page **Paiements**.

Trois gestes : l'**élève** → la **facture** (la plus ancienne échéance est choisie d'office, avec son reste dû) → le **montant** et le **mode**. Un montant **supérieur au reste dû** est refusé. Ensuite, **Voir et imprimer le reçu** ouvre la facture dans Paiements, sur le reçu. Un paiement **d'avance** (mois pas encore facturés) se saisit toujours avec **⏩ Encaisser une avance**.

### 10.4 Les paiements déclarés par les familles (onglet **Paiement mobile**)

Renseignez d'abord vos numéros **Wave / Orange Money / Free Money** : ils seront affichés aux parents.

Un parent qui paie par mobile money **déclare** son paiement depuis son espace, en joignant une **preuve** (capture d'écran, photo du bordereau). Sa déclaration arrive ici.

1. **« Voir »** la preuve — vérifiez le montant, la date et la référence.
2. **Valider** : la facture est soldée automatiquement. Ou **rejeter**, en expliquant pourquoi.

> C'est le point où l'on se fait avoir : **comparez toujours la référence de la transaction** avec celle de la preuve. Une capture d'écran se retouche.

### 10.4 bis Le paiement anticipé (bouton **⏩ Encaisser une avance**)

Une famille peut **payer un ou plusieurs mois avant que l'école les facture**.

- **Depuis l'espace parent** : **Payer** sur la ligne d'un mois dû, ou carte **« Payer plusieurs mois »** dans Paiements. Le parent coche les mois (un mois coche aussi ceux d'avant), le montant est calculé d'après la **grille tarifaire** (frais **mensuels** et **obligatoires** de la classe), il paie par mobile money et joint sa **preuve**. Sa déclaration arrive dans l'onglet **Déclarations**, marquée **« Avance · Novembre 2026 »**, y compris pour un mois déjà dû ; la facture naît déjà réglée à la validation.
- **Au guichet**, **Plus ▾ → ⏩ Encaisser une avance** : cherchez l'élève, cochez les mois, encaissez.

Dans les deux cas, **la facture du mois est créée au moment où vous validez, déjà réglée**. La famille reçoit « Paiement anticipé validé », et non « Nouvelle facture ». Quand vous lancerez **⚡ Générer en lot** pour ce mois, l'élève sera **ignoré** : il est déjà facturé et payé. Un mois dont l'avance attend encore votre validation est lui aussi sauté.

> Un mois ne se paie qu'une fois. Si une facture de ce mois a été saisie à la main entre-temps, la validation de l'avance est refusée : **rejetez-la** avec ce motif, et le parent réglera la facture existante.

### 10.4 ter Situation des paiements (menu **Situation des paiements**)

Pour le **responsable pédagogique**, le comptable et le secrétariat (pouvoir **« Voir l'état de paiement des familles »**) : tous les élèves de votre périmètre, **sans choisir de classe**. Tapez un nom ou un matricule, ou filtrez par classe ou par état.

Pour chaque élève : l'état, le **facturé**, le **payé**, le **reste** (dont la part **échue**), les **mois payés d'avance**, une avance en attente de validation, la prochaine échéance et le dernier paiement. Le **nom de l'élève prend la couleur de son état**.

**Les états de paiement** — calculés sur **l'échéancier** de l'élève (l'inscription, puis chaque mois de l'année, d'après la grille tarifaire et son tarif), et non sur les seules factures émises :

| État | Signification |
|---|---|
| 🔴 **En retard** | un mois (ou l'inscription) n'est pas payé et son échéance est passée. **Un mois est dû le 5 : il passe en retard à partir du 6.** |
| 🟢 **À jour** | tout ce qui était dû est payé |
| 🔵 **En avance** | à jour, et au moins un mois **à venir** est déjà payé |
| ⚪ **Exonéré** | rien n'est dû |
| ⚪ **Non facturé** | aucun frais obligatoire défini pour la classe, et aucune facture |

Le même état colore le nom de l'élève dans la **liste des élèves** (filtrée sur une classe). La **fiche élève** s'ouvre sur un bandeau (photo, statut, classe, matricule, âge) et trois onglets : **Aperçu** résume les paiements de l'année (payé sur le total, ce qui est dû ou la prochaine échéance), l'inscription, les responsables — avec qui a déjà activé l'appli — et la **Fratrie**, chacun avec sa couleur ; **État civil & scolarité** regroupe l'identité (bouton **Modifier**) et l'historique des inscriptions ; **Paiements** détaille chaque échéance — payée, en retard, à venir — avec le bouton **Tarif**.

> C'est un écran de **lecture** : on n'y encaisse pas, on n'y relance pas. Les numéros de facture et le détail des paiements restent à la caisse. Une responsable cloisonnée sur un cycle ne voit que les élèves de ce cycle.

**Suivi des mensualités** (bouton en haut de l'écran) : la même information présentée comme le cahier de suivi tenu à la main — une ligne par élève (N°, matricule, nom, prénom, niveau, classe, mensualité, inscription), puis **une colonne par mois** avec le montant payé, et en bas le **total**, le **nombre d'élèves ayant payé** (« 45 / 123 ») et le **pourcentage**, mois par mois. Les cases sont colorées : 🟩 payé, 🟧 acompte, 🟥 mois en retard. Filtrez par classe si besoin.

- **📊 Exporter en Excel** : le tableau dans un fichier Excel, avec les formules de total en bas (elles se recalculent si l'on corrige une case). Le fichier sort sans couleurs.
- **🖨️ Imprimer / PDF** : la grille en A4 paysage, avec les couleurs et le logo. Pour un PDF, choisissez « Enregistrer au format PDF » comme imprimante.
- **📥 Confronter mon fichier** : chargez **votre** fichier Excel de suivi (colonnes Matricule, Nom, Prénom, Classe, Montant mensualité, Inscription, puis un mois par colonne — le fichier exporté ci-dessus convient aussi). L'appli le compare **élève par élève, par matricule**, à ce qu'elle a enregistré :
  - **À enregistrer dans l'appli** : les mois (et inscriptions) payés dans le fichier mais pas — ou moins — dans l'appli. Ils sont **cochés** ; décochez ceux qui ne doivent pas l'être, choisissez le **mode** et la **date** de paiement, puis **Enregistrer**. Seule la **différence** est encaissée (30 000 dans le fichier, 10 000 dans l'appli → 20 000), jamais plus que ce qui reste dû : un mois ne peut pas être payé deux fois. Les parents ne reçoivent pas de notification (paiements déjà faits au guichet).
  - **Pour information** (rien n'est modifié) : mois payé dans l'appli seulement, mensualité différente, matricule introuvable, élève inscrit absent du fichier. À corriger à la main si besoin.
  - Réservé à qui peut **encaisser**.

### 10.5 Recouvrement (menu **Recouvrement**)

La liste des impayés : ce qui est **en retard**, le nombre d'élèves en retard et le **reste de l'année** (mois à venir compris), avec le contact de la famille. Le chiffre est le même que sur l'accueil Gestion, la Situation des paiements, la fiche de l'élève et l'espace parent : il compte les mois dus d'après la grille tarifaire, même sans facture, et les factures échues hors scolarité (cantine, transport…). Chaque ligne dit depuis quand : « 05/10/2026 · 35 jours de retard ».

- **Envoyer un rappel** prévient la famille dans l'application (et sur son téléphone si elle a accepté les notifications).
- **WhatsApp** ouvre un message pré-rempli vers le numéro du parent — c'est le canal qui fonctionne le mieux au Sénégal.
- L'**historique** des relances est conservé, ce qui évite de relancer deux fois la même famille le même jour.
- **Annuler une relance** (onglet Historique) : bouton **Annuler** sur la ligne, ou cochez plusieurs relances puis **Annuler la sélection**. Le rappel disparaît des notifications du parent ; la relance reste dans l'historique, barrée et marquée « Annulée le … », et le même palier automatique ne repart pas. ⚠️ Une notification push déjà reçue sur le téléphone ne peut pas être reprise.

Des **relances récurrentes** se configurent dans Paramètres : des paliers (par exemple 7, 15 et 30 jours de retard) déclenchent automatiquement une notification chaque matin.

### 10.6 Si ça ne marche pas

- **« Aucun frais applicable à ce niveau »** → le frais est posé sur un autre cycle ou un autre niveau. Vérifiez sa portée.
- **« Toutes les familles apparaissent en retard »** → regardez la pastille : ⚪ **Non facturé** n'est pas 🔴 **Retard** (§19).
- **« Une facture reste "émise" après encaissement »** → le montant encaissé est inférieur au total : elle est partiellement payée, c'est normal.

---

## 11. Emploi du temps automatique (menu **Emploi du temps**)

GesSchool **génère automatiquement** les emplois du temps sous contraintes (aucun prof/classe/salle en double), avec aperçu avant application. Onglets :

1. **Grille horaire** : définissez, **jour par jour**, les créneaux type (08h–09h…) ; cochez **« pause »** pour une récréation (non planifiable). Bouton **« Copier sur tous les jours »**.
2. **Volumes** : par **niveau**, la **durée de cours par semaine** de chaque matière — « 4 h 30 », « 4,5 » ou « 45 min » (boutons −/+ par demi-heure ; enregistrement auto). Depuis la version 2.322, c’est une vraie durée : avec des créneaux de 30 minutes, « 2 h » donne quatre créneaux (avant : deux).
3. **Salles** : la liste des salles (pour éviter qu'une salle soit occupée par deux classes en même temps).
4. **Par enseignant** : l'emploi du temps individuel d'un prof (imprimable) et sa **grille de disponibilité** — cliquez un créneau pour le marquer **indisponible** ; la génération n'y placera aucun cours.
5. **⚡ Générer** : une **checklist de préparation** (Grille ✓ · Volumes ✓ · Salles · Affectations) rappelle ce qui manque. Cochez les classes → **Générer l'aperçu** → un **rapport** indique les séances placées et, le cas échéant, les **heures non placées avec leur raison** (grille pleine, prof déjà pris, prof indisponible, salle indisponible, pas d'affectation). **Appliquer** écrase l'emploi du temps des classes choisies (retouche manuelle possible ensuite).

> **Des emplois du temps fiables en 15 et 30 minutes** (version 2.322). Deux cours qui se **chevauchent** dans une même classe sont refusés, même s’ils ne commencent pas à la même heure (08:00–09:00 et 08:30–09:00) — sauf deux **groupes** différents (G1, G2). Un **enseignant** ou une **salle** déjà pris ailleurs sont signalés : cochez « C’est voulu (cours regroupé) » pour enregistrer quand même. La génération, elle, ne crée jamais ces conflits. **Charge & qualité** compte les vraies durées (un créneau de 30 min n’y vaut plus une heure).

**Onglet Par classe** : choisissez la classe, puis l'un des deux modes.
- **Affichage** (par défaut) : la semaine présentée comme l'emploi du temps papier — les heures en lignes, les jours en colonnes, un cours de deux heures sur deux lignes, une couleur par matière (légende sous la grille), les pauses en bandeau gris. Deux groupes sur le même horaire partagent la case (« G1 · Psychomotricité / G2 · Jeux »).
- **✏️ Modifier** : la saisie, jour par jour — **+ Ajouter** un créneau, **cliquez un créneau** pour le modifier (heures, jour, matière, enseignant, salle), **✕** pour le supprimer (avec confirmation). **📋 Copier vers une autre classe** recopie toute la semaine (CM1 A → CM1 B) : l’enseignant est celui affecté à la matière dans la classe choisie, et les salles ne sont pas reprises (sauf les groupes G1, G2).

**📄 Charger un PDF** : pour reprendre un emploi du temps déjà fait sous Word ou Excel, sans tout ressaisir. Choisissez le PDF ; l'appli lit la grille (jours en colonnes, horaires à gauche), retrouve la classe d'après le titre (« EMPLOI DU TEMPS CI / CP A ») — un même PDF peut servir à plusieurs classes —, puis vous demande la **matière** de chaque activité (pré-remplie d'après ce que l'école a déjà rangé ; « Sans cours » pour les pauses). La grille obtenue s'affiche ; **Remplacer l'emploi du temps** l'enregistre.
- ⚠️ **Cela remplace** tout l'emploi du temps de la classe. Le **PDF n'est pas conservé** : la grille de l'appli reste le seul emploi du temps en circulation, celui que voient les parents. Pour une correction, rechargez le PDF corrigé ou retouchez en mode **Modifier**.
- Les cases sur plusieurs horaires, les pauses communes à toute la semaine et les groupes (« Psychomotricité (G1) / Jeux (G2) ») sont reconnus. Un PDF **scanné** (une photo) ne contient pas de texte : il ne peut pas être lu.

**🖨️ Imprimer / PDF** reprend la même grille, avec l'en-tête de l'école — préférez l'orientation **Paysage**. L'onglet **Par enseignant** et l'**espace parent** montrent aussi cette grille.

**Aux couleurs de l'école.** La grille reprend la charte saisie dans **Paramètres → Apparence** : la ligne des jours dans la **couleur primaire**, un filet dans la **couleur secondaire** sous le bandeau (logo, nom de l'école, année, classe), et des teintes claires pour les matières — la couleur de l'école va à la matière qui a le plus de cours. Les textes restent lisibles quelle que soit la charte. Sans couleurs saisies, la grille garde le bleu et le doré de GesSchool.

**Matière et activité.** Un créneau porte une **matière** (le domaine du bulletin : *Langue et communication*, *Mathématiques*…) et, au besoin, une **activité** (la séance précise : *Conjugaison*, *Activités de mesure*…). La grille affiche l'activité ; la couleur dit la matière. Les notes, bulletins et volumes horaires, eux, suivent la matière. L'activité est facultative : sans elle, c'est la matière qui s'affiche.

**Moments sans cours.** Cochez **« Moment sans cours »** à l'ajout d'un créneau pour saisir l'accueil, la récréation ou le repas avec son libellé (« Pause goûter – Récréation ») : il n'a pas de matière et s'affiche en bandeau gris. Quand le même moment est saisi tous les jours, il forme un seul bandeau sur la semaine. Une plage où aucun jour n'a cours, sans moment saisi, s'affiche simplement « Pause ».

**Groupes.** Le champ **Salle ou groupe** accepte « G1 », « G2 »… : le groupe s'affiche devant l'activité.

---

## 12. Cantine & Transport (modules, espace Gestion)

Deux modules **activables par le promoteur** (Paramètres → Modules). Désactivés, ils disparaissent des menus — et des espaces parents.

### 12.1 Cantine

Trois onglets, qui correspondent à trois moments différents.

**Abonnés** — qui mange, et selon quelle formule.

| Formule | Comment ça marche |
|---|---|
| **Mensuel** | un tarif fixe par mois, facturé d'avance |
| **Prépayé au repas** | la famille crédite un **solde**, et chaque repas pointé le décrémente |

Pour chaque abonné : la formule, le tarif, le **régime ou les allergies** (à renseigner — c'est ce que la cuisine consultera), et le solde s'il est en prépayé.

**Pointage du jour** — marquez les repas effectivement pris. En prépayé, le solde diminue à chaque pointage ; une **recharge** se saisit au même endroit.

**Menu** — le menu de la semaine, visible de **tous les parents** dans leur espace, abonnés ou non : le repas du jour sur leur accueil, et la semaine entière (flèches pour les autres semaines). Les flèches **‹ ›** changent de semaine ; **Copier la semaine précédente** recopie les jours remplis la semaine d'avant, à retoucher ensuite.

**« Facturer le mois »** génère les factures des abonnements mensuels. Comme partout, il n'y a pas de doublon : un abonné déjà facturé pour le mois est ignoré.

> **Surveillez les soldes prépayés.** Un solde à zéro ne bloque pas le pointage — l'enfant mange — mais il passe en négatif et devra être régularisé. C'est voulu : on ne refuse pas un repas à un enfant pour un problème de caisse.

### 12.2 Transport

**Circuits** — chaque circuit a un **chauffeur** et une liste d'**arrêts**, triés par heure de passage. C'est à construire une fois, puis à ajuster.

**Abonnés** — pour chaque élève : le circuit, son **arrêt**, le trajet (aller, retour, ou les deux), le tarif.

**Embarquement** — pointez les élèves effectivement pris en charge. **Le parent est notifié**, ce qui répond à la question qu'il se pose chaque matin : « est-il bien monté ? »

**« Facturer le mois »** fonctionne comme pour la cantine.

### 12.3 Côté famille

Si l'enfant a un abonnement, des onglets **🍽️ Cantine** et **🚌 Transport** apparaissent dans son espace : formule, solde, menu de la semaine, circuit et arrêt. Rien n'apparaît s'il n'est pas abonné — inutile de masquer quoi que ce soit.

---

## 13. Vie scolaire, fournitures & communication


### 13.1 Absences, retards et justifications

L'écran **Vie scolaire** rassemble ce que la **feuille de présence** (§5) a produit, et ce que les familles ont répondu.

**Le circuit d'une absence :**

1. L'enseignante ou le responsable pointe l'élève absent → **le parent est notifié**.
2. Le parent **justifie** depuis son espace, en expliquant et, s'il le souhaite, en joignant un document.
3. Sa justification apparaît ici avec un statut **à valider** : vous tranchez **Justifié** ou **Non justifié**.

> ⚠️ **Le statut et la justification n'appartiennent pas à l'appel.** Refaire l'appel du jour ne les écrase pas : corriger une erreur de pointage ne détruit pas le travail de justification. C'est une protection délibérée.

À partir du **collège**, le nombre d'absences de la période apparaît sur le **bulletin** — à condition que la période soit **datée** (§2.5).

### 13.2 Incidents

Au-delà des absences, l'écran enregistre les **incidents** : un **type** (observation, sanction, félicitation), une **gravité**, une description, une date.

> **Ce n'est pas qu'un registre de sanctions.** Une **félicitation** s'y enregistre aussi, et c'est une bonne pratique : un dossier qui ne contient que des reproches donne une image fausse de l'enfant, et le conseil de classe s'appuie dessus.

### 13.3 Assiduité (menu **Assiduité**)

La vue par élève sur une période : absences, retards, justifiés ou non. Les élèves à **5 incidents ou plus** sont surlignés — c'est le seuil où une famille mérite d'être appelée.

---

### 13.4 Fournitures : constituer et remettre la liste
Deux usages, dans le même écran.

**Constituer la liste** — pour chaque article : le **libellé**, la **quantité**, s'il est **obligatoire** ou conseillé, une **note** libre, et le **niveau** concerné. Un article sans niveau concerne toute l'école.

**Le cas qui compte** : le bouton **« école »** marque un article comme **fourni ou disponible à l'école**. Il apparaît alors **en rouge** chez le parent, avec sa note. C'est ce qui évite qu'une famille achète une blouse qu'elle pouvait prendre au secrétariat.

**Remettre la liste aux familles** — choisissez une **classe** dans le sélecteur, puis **🖨️ Imprimer pour les parents**. La liste reprend le niveau de la classe **et** les articles « tous niveaux » : les omettre donnerait une liste incomplète, et c'est le genre d'oubli qui se paie à la rentrée.

Les familles la retrouvent aussi dans leur espace, onglet **Fournitures**.

---

### 13.5 Annonces

Une annonce est publiée vers une **audience** que vous choisissez :

| Audience | Qui la voit |
|---|---|
| Toute l'école | le personnel et toutes les familles |
| Les parents | toutes les familles |
| Un **cycle** | les familles de ce cycle (le préscolaire sans l'élémentaire, par exemple) |
| Un **niveau** | les familles de ce niveau |
| Une **classe** | les familles de cette classe |

Vous pouvez joindre une **pièce** (règlement intérieur, calendrier, circulaire). Un document joint peut être **versé au rayon réglementaire** : il devient alors un texte de référence consultable en permanence, au lieu de disparaître avec l'annonce.

> ⚠️ **L'audience d'une pièce suit celle de son annonce.** Un règlement publié pour l'élémentaire n'est pas visible des familles du préscolaire. C'est délibéré : les deux cycles n'ont pas le même règlement.

Côté parent, les annonces apparaissent **par enfant** — un parent de deux écoles ne voit pas les annonces mélangées — et les nouveautés des sept derniers jours sont signalées.

### 13.6 Messagerie

Un fil de discussion entre l'école et chaque famille. Accessible à la **direction**, au **comptable** et au **secrétariat**.

Pour écrire : **recherchez l'élève** — le fil du parent qui a un compte s'ouvre. Ou depuis la fiche de l'élève, bouton **✉️ Message**.

> Un parent qui a des enfants dans **plusieurs** de vos écoles a **un fil par école** : les établissements restent cloisonnés, même pour une même famille.

---

## 14. RH & Paie · Comptabilité


L'écran a quatre onglets : **Personnel**, **Paie**, **Congés & absences**, **Documents**.

### 14.1 Personnel

La fiche de chaque employé : état civil, **fonction**, **catégorie** (gestion, supervision, terrain), responsable hiérarchique, contrat, et ses **documents**.

> Le **personnel** et les **enseignants** sont deux annuaires distincts. Un enseignant a une fiche pédagogique (affectations, classes) ; un employé a une fiche RH (contrat, salaire). La même personne peut avoir les deux, reliées par son compte.

### 14.2 Paie

**Deux régimes**, à choisir selon votre déclaration :

| Régime | Pour qui |
|---|---|
| **Simplifié** | un net convenu, sans décomposition |
| **Complet (cotisations + IR)** | le régime réel sénégalais : cotisations sociales, impôt sur le revenu au barème, TRIMF |

En régime complet, le **barème** est chargé par école et paramétrable : il évolue, et il n'est pas le même partout.

**Générer la paie du mois :**

1. **⚡ Générer la paie** → un bulletin par employé, en **brouillon**.
2. **Vérifiez** les montants, les primes et les retenues.
3. **Valider** le bulletin — il n'est plus modifiable, et devient imprimable.
4. **Payer** — l'opération crée automatiquement une **dépense en comptabilité**.

> ⚠️ **Un bulletin validé ne se supprime plus.** C'est une garde volontaire : une paie versée est un fait comptable. Corrigez-la par une régularisation sur le mois suivant, comme vous le feriez sur papier.

Le régime complet gère aussi la **régularisation annuelle** : l'impôt est retenu mensuellement, puis l'écart est régularisé en fin d'exercice.

### 14.3 Congés & absences

Les congés et absences du personnel, distincts de ceux des élèves. Ils alimentent le calcul de la paie.

### 14.4 Le tableau de bord RH

Il met en avant ce qui demande une action : **salaires à payer**, **fiches à générer**, et **contrats arrivant à échéance** — ce dernier point évitant de découvrir un contrat expiré après coup.

---

### 14.5 Comptabilité SYSCOHADA
Une comptabilité **SYSCOHADA**, en six onglets.

| Onglet | Ce qu'on y fait |
|---|---|
| **Synthèse** | le résultat de l'exercice, recettes moins dépenses |
| **Trésorerie** | ce qu'il y a réellement en caisse et en banque |
| **Recettes** | les encaissements, dont ceux venus des factures |
| **Dépenses** | les sorties, avec **justificatif** à joindre |
| **Plan comptable** | les comptes, selon le plan SYSCOHADA |
| **Journal** | toutes les écritures, dans l'ordre |

**Ce qui arrive tout seul** : un encaissement de facture (§10.3) et une paie payée (§14.2) créent leur écriture. Vous n'avez pas à les ressaisir.

**Ce qui demande une saisie** : les dépenses propres à l'établissement — loyer, électricité, fournitures, carburant. Joignez le justificatif : c'est lui qui rend la dépense défendable.

> **Distinguez « facturé » et « encaissé ».** Une facture émise n'est pas de l'argent reçu. La **Synthèse** raisonne sur le facturé, la **Trésorerie** sur l'encaissé — et l'écart, c'est exactement vos impayés.

---

## 15. Tableaux de bord & mise en route

Les accueils **Gestion**, **Pédagogie** et **Pilotage** se lisent dans le même ordre : un bonjour daté, **quatre chiffres clés** — chacun dit s'il monte ▲ ou baisse ▼, et **par rapport à quoi** (vert = bonne nouvelle, rouge = à surveiller) —, puis des **blocs** côte à côte. Le bloc **« À traiter »** donne une ligne et un bouton par action ; une ligne n'apparaît que si votre rôle a accès à l'écran qui la traite.
- **Gestion** : élèves inscrits (comparés à l'an passé), encaissé ce mois (comparé au même mois l'an passé), taux de recouvrement, impayés en retard. Puis **les encaissements de l'année scolaire, mois par mois**, avec en pointillé or **l'année précédente** ; l'**agenda** des échéances de paiement et des fins de période ; **À traiter** (paiements mobiles à **Valider**, impayés à **Relancer**, échéances des 7 jours, demandes, documents à **Signer**) ; le **recouvrement par classe** (les classes qui paient le moins en premier) ; les **modes de paiement** du mois ; l'**activité récente** (encaissements, inscriptions) et des **raccourcis**. Le bouton **+ Encaisser un paiement** reste en haut à droite.
- **Pédagogie** : taux de présence de la semaine (**estimé** à partir des absences, la base ne notant pas les présences), absents du jour, moyenne générale, avancement de la **saisie des notes** de la période. Puis les **absences des 8 dernières semaines**, l'**agenda pédagogique** (évaluations programmées, débuts et fins de période), **À traiter** (justificatifs à examiner, absences à relancer, bulletins à relire ou à publier), les **moyennes par niveau**, et — pour la direction seulement — la **saisie des notes par enseignant** (qui a commencé à évaluer, matière par classe). Le bouton **✓ Faire l'appel** est en haut à droite.
  > ⚠️ **« Dates des périodes hors de l'année »** dans À traiter : vos trimestres portent des dates d'une autre année scolaire (par exemple après l'ouverture d'une année sans les décaler). Tant qu'ils ne sont pas corrigés (Paramètres › Structure), aucune période n'est « en cours » et l'agenda reste vide.
- **RH** : salaires à payer, fiches à générer, contrats à échéance · masse salariale, répartition par fonction.

**Mise en route** (en haut des accueils **Pilotage**, **Gestion** et **Pédagogie**, pour le promoteur **et la direction**) : neuf étapes, dans l'ordre du travail réel — **niveaux & classes**, **dates des trimestres**, **matières**, **grille tarifaire**, **élèves inscrits** (import Excel possible), **enseignants & affectations**, **comptes des enseignants** (combien sont connectés), **parents connectés** (l'étape n'est validée qu'à partir de la moitié des familles reliées) et **paiement mobile**. Une barre montre l'avancement, une phrase dit **la prochaine étape**, et chaque lien ouvre le bon écran — la grille tarifaire ou le paiement mobile directement sur leur onglet. Pour une école vide, le bouton **Créer la structure type** fait la première étape d'un clic. Sur les accueils Gestion et Pédagogie, elle se **replie d'elle-même sur une ligne** dès cinq étapes faites : l'avancement, la prochaine étape et son lien ; **Voir les étapes** la déplie, **Replier** la referme (mémorisé). Une période ne compte comme datée que si ses dates tombent **dans l'année scolaire**. Sur Gestion et Pédagogie, elle disparaît une fois terminée ; sur Pilotage, elle affiche « Mise en route terminée ». Les étapes de frais et de paiement mobile n'apparaissent que si le module Encaissements est actif.

---

## 16. Passage d'année scolaire (Pilotage → **Passage d'année**, promoteur)

En fin d'année, ouvrez la suivante sans tout ressaisir :

1. **Nouvelle année** : libellé (ex. 2026-2027) + dates. Choisissez ce qui est **recopié** depuis l'année en cours — **Structure (classes)**, **Affectations profs**, **Grille tarifaire**, **Emplois du temps** — les **compteurs** indiquent le volume. Un **récapitulatif** confirme avant d'ouvrir. L'ancienne année reste **archivée** ; la nouvelle devient **courante**.
2. **Promotion des élèves** : **Calculer les propositions** → chaque élève est proposé au **niveau supérieur** (même section si elle existe). Ajustez au cas par cas : **Passe** / **Redouble** / **Sort de l'école**, et la classe cible. **Réinscrire** applique le tout (relançable sans doublon).

   **En Montessori, la proposition suit le niveau RÉEL de l'enfant, pas celui de la classe.** Dans « TPS/PS A », un TPS devient **PS et reste dans la même classe** ; un PS, lui, passe au niveau combiné suivant et y entre par son **premier cran** (en CI dans « CI/CP »). L'écran l'écrit ainsi : le niveau réel de départ apparaît à côté du nom, et la proposition dit « Passe en PS (même classe) ».

   > ⚠️ **Ce n'était pas le cas avant la version 2.241.** Le TPS et le PS recevaient la même proposition — l'enfant de TPS sautait une année — et la réinscription **effaçait** le niveau réel saisi l'année précédente. Si vous avez déjà fait un passage d'année avec des sous-niveaux, vérifiez-les sur les fiches élèves.

   Un **redoublant** garde son niveau réel. Un élève dont le sous-niveau n'a jamais été renseigné se comporte comme avant : l'application ne devine pas un niveau qu'on ne lui a pas donné.
3. **Filet de sécurité** : une année **vide** (0 inscription) ouverte par erreur peut être **supprimée** (l'ancienne redevient courante). L'**enchaînement des niveaux** est affiché, avec une alerte si l'ordre est incohérent.

Ce qui **persiste** d'une année à l'autre (à ne pas refaire) : niveaux, cycles, matières, séries, coefficients, personnels/enseignants, salles, volumes horaires, membres/rôles.

---

## 17. Espace parent

### 17.1 Donner l'accès
Fiche élève → Responsables → **Code parent** (ou **Codes parents** pour tous d'un coup) → communiquer le code au parent.

**Un code ne sert qu'une fois** (parents, enseignants, étudiants) : il s'efface dès que le compte est relié. Un code qui a circulé dans un groupe ne permet donc pas de prendre la place du parent. Si le parent doit refaire l'opération (mot de passe oublié, nouveau téléphone), générez un **nouveau code**. Les codes font 10 caractères, sans 0/O ni 1/I/L pour se dicter sans erreur.

**Connexion par le numéro de téléphone.** Le parent n'a pas besoin d'e-mail : sur la page de connexion, **Mon numéro** → **« J'ai un code parent »** → son numéro (celui de sa fiche), le code, un mot de passe. Tous les enfants enregistrés sous ce numéro, au nom de cette même personne, apparaissent. Ensuite : numéro + mot de passe, ou empreinte.
- Le **numéro seul ne donne accès à rien** : il faut le code la première fois, puis le mot de passe. Le code **ne sert qu'une fois**.
- **Mot de passe oublié** : générez un **nouveau code** pour ce parent ; il refait « J'ai un code parent ».
- **Trop d'essais** (v3.1.1, mig. 247) : au plus **5 codes faux par heure**, par numéro (et par compte pour « J'ai un code » une fois connecté). Au-delà, le parent lit « Trop de codes essayés… Réessayez dans une heure, ou demandez un nouveau code à l'école ». Un code juste remet le compteur à zéro.
- **Numéros à vérifier** (encadré orange dans **Codes parents**) : un même numéro enregistré pour des personnes **différentes** est **bloqué** — sinon une famille verrait les enfants d'une autre. Corrigez le numéro ou le nom sur la fiche (Responsables). Un nom écrit « NOM Prénom » sur une fiche et « Prénom Nom » sur l'autre compte pour la même personne.
- Un parent qui a déjà un compte **par e-mail** le garde.

### 17.2 Côté parent
**Mon numéro** → « J'ai un code parent » (ou Inscription → **Je suis un parent** → le **code**, avec un e-mail).
- **Accueil** : l'essentiel sur un écran (v3.2.0). **À faire**, pour tous les enfants : **payer** (le chiffre est celui de la rubrique Paiements ; un paiement déjà déclaré est signalé, pour ne pas payer deux fois), **justifier** une absence ou un retard des 30 derniers jours, lire un **nouveau bulletin**. Rien à faire : « ✓ Rien à faire aujourd'hui ». Puis **une carte par enfant** : les **devoirs** à rendre, la **dernière note** et les **horaires** du prochain jour de classe ; une ligne n'apparaît que si l'école saisit l'information. **Toucher la carte** ouvre la fiche. Deux gestes : **Écrire à l'école** et **WhatsApp**, qui ouvre le questionnaire **Mes choix WhatsApp** : le parent coche ce qu'il veut recevoir de l'école sur WhatsApp (annonces, absences, relevé de notes, paiements, menu, emploi du temps, sorties) ; tant qu'il n'a pas répondu, une carte l'y invite. Rien n'est envoyé automatiquement : l'école voit les réponses dans **Annonces → 💬 Choix WhatsApp des parents** (nombre par sujet, liste, export Excel). **🍽️ Aujourd'hui à la cantine** : le repas du jour, dès que l'école a publié le menu de la semaine, avec **Voir le menu de la semaine**. **+ Ajouter un enfant** (même dans une autre école, écrite alors sur la carte) et la **dernière annonce** suivent. *Ces écrans reprennent ceux de la directrice de Tut'Tank : un parent ouvre l'appli pour savoir, d'un coup d'œil, si tout va bien.* L'invitation à **activer les notifications** ne paraît que sur l'accueil, sur une ligne avec une croix pour la fermer, et le questionnaire **WhatsApp** est une seule tuile, marquée **Nouveau** tant que le parent n'a pas répondu (v3.0.4).
- **Lisibilité** (v3.1.0) : dans tout l'espace parents, les textes font au moins 14 px (16 px pour les titres des tuiles). À l'installation, l'appli ne télécharge plus les écrans réservés à l'école : environ 2,1 Mo au lieu de 3,5 Mo.
- **Page de l'enfant** : un **bandeau** à la couleur de sa carte (nom, âge, classe, matricule), puis les rubriques les plus ouvertes en **tuiles, deux par ligne** : Paiements, Notes et bulletins (ou Suivi des acquis au préscolaire), Emploi du temps, Absences et retards, Cahier de textes, Programme du mois, Annonces. **Chaque tuile dit ce qu'il y a dedans** : « 2 mois à payer », « Dernière : Anglais 15/20 », « Maintenant : Mathématiques », « Aucune absence », « Aucun devoir à venir ». Dessous, en boutons, les **Autres rubriques** : Documents, Fournitures, Cantine et Transport si l'enfant y est abonné, et **Mon compte** (mot de passe, empreinte, SMS). Avec plusieurs enfants, le bouton à son prénom, à côté du retour, change d'enfant en restant sur la même rubrique.
- **Emploi du temps** : **un jour à la fois**, aujourd'hui d'emblée, chaque cours avec un trait à la couleur de sa matière ; le cours du moment ressort (**En cours**), ceux qui sont passés sont grisés. Les jours sont abrégés pour tenir tous à l'écran. **Voir toute la semaine** ouvre le tableau complet, à imprimer.
- **Fournitures** : la liste **à préparer**. Le parent coche ce qui est prêt et voit où il en est (**« 3 / 23 articles préparés »**) ; ses coches restent sur son téléphone. Chaque article dit s'il est **Donné par l'école** (à ne pas acheter) ou **Vendu à l'école** (écrire « vendu à l'école » dans la note de l'article). **Envoyer ce qui manque par WhatsApp** prépare le message pour la boutique.
- **Cahier de textes**, **Notes** (la **moyenne générale** du dernier bulletin publié, son rang et sa mention en tête ; les **bulletins**, avec appréciations & décision, s'ouvrent de là ; le rang n'apparaît pas si l'école l'a décoché dans Paramètres → Notation), et si abonné **🍽️ Cantine** / **🚌 Transport**.
- **Suivi des acquis** (préscolaire) : apparaît dès que l’école a observé quelque chose (§20).
- La **photo de l’enfant** s’affiche sur sa carte et dans le bandeau de sa fiche, dès que l’école l’a prise (§23).
> ⚠️ **Un bulletin n’apparaît que lorsque l’école l’a publié** (§7.2). S’il manque, il est encore en relecture — ce n’est pas une panne.
- **Paiements** : en tête, une ligne : **À régler maintenant**, avec son bouton **Payer** (depuis la v3.0.4, même quand le mois dû a déjà sa facture), et l'état de l'enfant — 🔴 **en retard**, 🟢 **à jour**, 🔵 **en avance**. Puis **Inscription** et **Mensualités** (et **Autres frais** s'il y en a) : chaque ligne donne son montant et son état en toutes lettres — **Payé** (date et mode), **En retard** (un mois est dû le 5), **Payé en partie**, **À venir** (avant quelle date), **Payé d'avance**. Sur la ligne même : **Facture**, **Reçu** dès que l'école a enregistré le paiement, et **Payer** quand le mois est dû, **même s'il n'a pas encore de facture**. Sans numéro mobile money configuré, la ligne indique *à régler à la caisse de l'école*. **Voir les factures** déplie la liste des factures (numéro, échéance, montant, déjà-payé, solde, état) ; sans échéancier pour la classe, c'est elle qui s'affiche directement. Régler par **mobile money** (numéro de l'école + référence affichés) → déclarer le paiement en **joignant une preuve** (capture/photo) → l'école valide (§10.4) ; en attendant, la ligne indique *paiement déclaré, en attente de l'école*. Un paiement validé devient un **reçu** ; la liste des déclarations ne garde que celles **en attente** ou **rejetées**, avec le motif. Une facture **annulée** ne compte plus et ne se paie plus — la base refuse aussi une déclaration sur une facture annulée, et la caisse ne peut plus en valider une déposée avant l'annulation.
- **Absences** : **Justifier** une absence → l'école valide.
- **Programme** : le **programme du mois** du niveau de l'enfant (§21.3).
- **Documents** : **Demander** un document (certificat de scolarité…) → suivre le statut.
- **Sur téléphone**, une **barre d'onglets en bas** : **Accueil**, **Mon enfant** (le dernier consulté), **Messages**, **Alertes**, et **Plus** (Mon compte, règlement et textes de l'école, visite guidée, déconnexion). Les pastilles de non-lus y restent visibles. **Sur ordinateur**, l'en-tête garde 💬 **Messagerie**, 🔔 **Alertes**, **?** (visite guidée), ⚙️ et **Déconnexion**. **Activer** les notifications push : bandeau de l'accueil, ou page Alertes.
- **Les barres s'effacent à la lecture** (téléphone) : en faisant défiler vers le bas, l'en-tête et les onglets laissent la place ; ils reviennent au moindre geste vers le haut, et restent visibles en haut et en bas de page.
- **Passer d'une rubrique à l'autre** : **← Prénom**, en haut de la rubrique, ramène aux tuiles de l'enfant, et **← Mes enfants** ramène à l'accueil. Le **retour du téléphone** revient à la rubrique précédente.
- **Changer d'enfant** (à partir de deux) : toucher le **prénom** dans l'en-tête → choisir l'enfant. On **reste sur la même rubrique** ; si l'autre enfant ne l'a pas (pas de cantine…), sa grille s'ouvre.
- Les **panneaux qui montent du bas** se ferment en les glissant vers le bas, en touchant le fond, ou par ✕.
- Dans **Alertes**, **toucher une alerte** ouvre directement la bonne rubrique et la marque comme lue : une nouvelle facture mène à Paiements, une absence à Absences, une note à Notes.

### 17.2 bis Sans réseau
Chaque lecture réussie de l'espace parent est gardée sur le téléphone, sous le compte du parent. Si le réseau coupe — même à l'ouverture de l'appli — le parent voit ses dernières informations sous un bandeau **« Hors ligne »** qui dit de quand elles datent ; les envois attendent le retour du réseau. Une erreur qui n'est **pas** due au réseau (droit refusé) n'est jamais masquée par une copie. Tout est **effacé à la déconnexion**.

Les montants s'affichent dans la **devise de l'école** de l'enfant (Paramètres), et non plus toujours en XOF.

### 17.3 Plusieurs enfants — y compris dans des écoles différentes
Un parent gère **tous ses enfants depuis un seul compte**, même dans des établissements différents :
1. Se connecter avec **son compte** (ne pas en recréer un).
2. Accueil parent → **« + Ajouter un enfant »** → saisir le **code** de l'autre établissement.
3. Le nouvel enfant apparaît, **étiqueté avec son école**.

> ⚠️ **Un seul compte, plusieurs codes.** Si vous avez déjà un compte, **connectez‑vous** puis ajoutez le nouveau code — ne créez pas un second compte. Les établissements restent cloisonnés.

---

## 18. Notifications push
Parents et personnel peuvent **activer les notifications** (alerte même app fermée) : note, absence, facture, document prêt, embarquement transport, message. Sur mobile, installer la PWA (« Ajouter à l'écran d'accueil ») — sur iPhone, l'installation est requise pour le push.

**La page de connexion change chaque mois** : une photo de la vie scolaire (rentrée, compositions, Francophonie, 4 avril, examens, vacances…) et, sous la carte, un **encart** avec le conseil du mois. Le logo de GesSchool est une **plume** d'écolier, or sur bleu nuit (page de connexion, en-têtes, icône de l'appli installée) ; le cachet « GS » reste le tampon des documents officiels. La carte de connexion est en **verre** : la photo reste visible à travers, les champs sont soulignés en blanc et le bouton **Se connecter** est en or. Sur un téléphone tenu droit, la photo s'affiche en entier, ajustée à l'écran. Sans connexion internet, le fond bleu habituel s'affiche.

**Affiche QR code pour l'école.** La page `gesschool.gesprosn.org/affiche-qr.html?ecole=Nom de l'école` donne une affiche A4 prête à imprimer (bouton **Imprimer l'affiche**) : un QR code que parents et personnel scannent avec l'appareil photo du téléphone pour ouvrir la page de connexion. Sans `?ecole=`, cliquer sur la ligne sous le logo pour écrire le nom de l'établissement.

**Mises à jour.** Quand une nouvelle version de GesSchool est publiée, un bandeau **« 🔄 Une nouvelle version est disponible »** apparaît en bas de l'écran. **Mettre à jour** l'installe en quelques secondes. **Plus tard** la laisse en attente : elle s'installera d'elle-même à la prochaine ouverture de l'appli. L'appli vérifie à l'ouverture, au retour sur l'onglet, au retour du réseau et toutes les 5 minutes. Sur la page de connexion, la nouvelle version s'installe d'elle-même (sauf pendant la saisie). Sur gesschool.gesprosn.org, l'hébergeur peut garder l'ancienne version jusqu'à 10 minutes après la publication.

**Se connecter avec l'empreinte ou le visage** (pictogramme du cadre de visée, sous « Se connecter »). Sur un téléphone qui le permet, GesSchool propose une fois, après une connexion par mot de passe, **« Connectez-vous plus vite la prochaine fois »** → **Activer**. On peut aussi l'activer plus tard : personnel → panneau du compte (ou barre latérale) → **👆 Connexion par empreinte** ; parent → **Mon compte**. Ensuite, sur la page de connexion, le pictogramme **Empreinte ou visage** suffit, sans taper son e-mail. C'est le **téléphone** qui reconnaît l'empreinte ou le visage : GesSchool ne les voit ni ne les garde jamais. Le mot de passe reste toujours valable. Un téléphone perdu ou changé se **retire** depuis la même liste d'appareils.

**Démo, sans compte** (pictogramme ▶ **Démo**, à côté d'« Empreinte ou visage »). Pour montrer GesSchool à une école ou à des parents avant toute inscription : toucher **Démo**, puis **Comme parent** (pensé pour le téléphone) ou **Comme direction** (pensé pour l'ordinateur). On entre aussitôt dans une **école fictive**, sans e-mail ni mot de passe. Tout se regarde : notes, bulletins, paiements, emploi du temps, messagerie… mais **rien ne s'enregistre** : chaque tentative répond « Mode démonstration : rien n'est enregistré ». Un bandeau le rappelle en haut de chaque page, avec le bouton **Créer mon école** (côté direction) ou **Créer mon compte** (côté parent), qui ouvre l'inscription. Les élèves, familles et numéros de l'école de démonstration sont inventés.

---

## 19. L'indicateur de paiement (menu **Élèves**)

Choisissez une **classe** dans le filtre : une colonne **Paiement** apparaît, et un bandeau résume la situation.

| | |
|---|---|
| 🟢 **À jour** | aucune facture échue impayée |
| 🔴 **Retard** | au moins une facture échue reste impayée |
| ⚪ **Non facturé** | aucune facture émise : **rien n'est dû** |

> ⚠️ **« Non facturé » n'est pas « en retard ».** Si vous n'avez pas encore facturé une famille, elle n'est pas en défaut — c'est le travail de facturation qui reste à faire. Le bandeau le dit dans ce sens : « 88 sans facture ».

Une facture **sans date d'échéance** ne rend pas la famille « en retard » : on ne traite pas l'inconnu comme une faute.

**Qui le voit** : promoteur, comptable, secrétariat et responsable pédagogique. **Pas les enseignants ni les surveillants** — ils n'ont aucune action à mener sur un impayé, et savoir quelles familles sont en retard risquerait de peser sur le regard porté sur l'enfant. L'indicateur ne montre **jamais de montant** : seulement l'état.

---

## 20. Suivi des acquis, au préscolaire (menu **Suivi des acquis**)

> **Au préscolaire, on n'évalue pas sur 20 : on observe.** Un enfant de TPS n'a pas une moyenne de 12,5 en langage — il « sait nommer les objets usuels », ou il y arrive bientôt. Cet écran remplace les notes pour les plus petits ; il n'apparaît que pour les classes du cycle **Préscolaire**.

### 20.1 Mettre en place le référentiel (direction)

Le suivi repose sur une liste d'**items observables**, regroupés par **domaine** : Langage et communication, Activités numériques, Découverte du monde, Vivre ensemble, Activités physiques, Activités artistiques.

Cette liste **appartient à l'école**. À la première ouverture, un bouton propose de **charger un référentiel de départ** (19 items), que vous adaptez ensuite à vos intitulés. Si un référentiel existe déjà, le bouton refuse de l'écraser.

### 20.2 Observer (enseignante ou responsable pédagogique)

Choisissez **classe** et **période**, puis **un enfant à la fois** — pas une grille de 25 enfants sur 60 items, qui serait illisible et fausse dans l'esprit : on observe un enfant, pas un tableau.

Trois valeurs :

| | | |
|---|---|---|
| 🟢 | **Acquis** | l'enfant y parvient seul, régulièrement |
| 🟡 | **En cours d'acquisition** | il y parvient avec de l'aide, ou par moments |
| 🔴 | **Pas encore acquis** | il ne s'en saisit pas encore — **ce n'est pas un échec, c'est une étape** |

- Re-cliquer la valeur active la **retire** : ne rien avoir observé est une information légitime.
- Le compteur « 7 / 19 observés » vous dit **ce qui reste à faire**.
- **Il est normal de ne pas tout observer.** Un suivi en cours n'est pas un bilan.

### 20.3 Ce que la famille voit

La tuile **Suivi des acquis** apparaît dans l'espace parent **dès qu'une observation existe** — et uniquement ce qui a été observé, jamais une liste de lignes vides. Un texte rappelle à la famille qu'au préscolaire l'équipe observe plutôt que de noter.

---

## 21. La programmation officielle (menu **Programmation officielle**)

L'inspection diffuse une **planification mensuelle** par cours. Plutôt que de la ressaisir, on la **charge une fois** et les enseignantes y puisent.

### 21.1 Déposer le document (direction)

1. **Programmation officielle** → **Choisir un document .docx** — celui de l'IEF, tel qu'il vous a été remis.
2. L'écran **montre ce qu'il a compris** : domaines, sous-domaines, rubriques, activités, paliers, et le détail semaine par semaine.
3. **Confirmez le niveau et le mois**, puis **Enregistrer**.

> ⚠️ **Vérifiez toujours le niveau et le mois.** Le document qui nous a été remis s'appelait « CE1 juin » et contenait du **CM1 d'avril**. C'est **l'en-tête du document** qui fait foi, jamais le nom du fichier — et c'est pour cela que l'écran vous demande de confirmer, même quand il a su lire.

- La planification est enregistrée **par niveau** : celle de CM1 vaut pour CM1 A comme pour CM1 B.
- **Classe double (CI/CP, TPS/PS…)** : l'écran demande en plus **« Pour quel niveau de la classe ? CI / CP / Les deux »**. Choisissez le niveau que vise le document : c'est lui que verront les **parents**. Un document dont l'en-tête dit « CI » propose tout seul « CI/CP » et « CI ». La liste **Déjà importé** sépare alors « CI/CP · CI » et « CI/CP · CP ».
- Certains contenus sont rangés en **« tout le mois »** : le document fusionne parfois des cellules sur les quatre semaines, et nous préférons le dire plutôt que d'inventer une semaine.
- Redéposer le même mois **remplace** la version précédente, domaine par domaine.

### 21.2 S'en servir (enseignante)

Dans **Cahier de textes**, le bouton **📋 Reprendre la programmation** liste les contenus du mois pour le niveau de la classe, filtrables par domaine et par semaine. Un clic remplit la séance — **et le texte reste modifiable** : la planification décrit un objectif, pas le déroulé d'une séance. Dans une classe double, l'enseignante voit les programmes des deux niveaux.

### 21.3 Ce que voient les parents

Chez le parent, tuile **Programme du mois** (grande tuile depuis la v3.0.3) : le **📘 Programme du mois** du **niveau réel de son enfant** (CI pour un élève de CI dans « CI/CP A »), avec le programme commun aux deux niveaux s'il y en a un, jamais celui de l'autre niveau. Le mois en cours s'ouvre par défaut, les autres mois publiés se choisissent d'un clic, il s'ouvre sur **Cette semaine** (les contenus de la semaine en cours et ceux prévus pour tout le mois), **Tout le mois** affiche le reste, et le programme s'imprime. La semaine se compte simplement : du 1er au 7 = semaine 1, du 8 au 14 = semaine 2, etc. Tant que rien n'est importé pour son niveau, le parent lit simplement « L'école n'a pas encore publié le programme… ». **Résumé pour les parents** (depuis la v2.328.0) : quand l'école en a mis un, chaque domaine commence par quelques **points** courts en langage courant (un point par ligne, « Arts : … » en gras, depuis la v3.0.2) ; **Voir le détail officiel** déplie le programme de l'IEF.  Les domaines portent un nom en clair : « Sciences et vie sociale (ESVS) », « Sport et arts (EPSA) ». ⚠️ Réimporter un mois depuis l'écran Programmation remplace ce mois et efface son résumé. L'**en-tête** des documents est mieux lu : « MOIS AVRIL » (sans « de »), « D’OCTOBRE », « DECEMBRE » sans accent, « CE 1 » avec une espace.

---

## 22. Présence par séance, au supérieur (menu **Présence par séance**)

À l'école, on pointe un élève pour une **journée**. À l'université, pour **une séance** : un étudiant peut manquer le TD de 8 h et assister au CM de 14 h.

1. Choisir **filière**, **semestre** et **date** — l'écran propose les séances **de ce jour-là**.
2. Choisir **sa séance** (horaire, UE, type CM/TD/TP).
3. Pointer **Présent / Absent / Retard** → **Enregistrer l'appel**.

- Si la séance est rattachée à une **UE**, seuls les étudiants **inscrits à cette UE** sont convoqués — une UE optionnelle ne concerne pas toute la filière.
- Si la séance n'a **pas** d'UE, toute la filière est convoquée **et l'écran le signale**.
- **Tout le monde est présent par défaut** : on ne marque que les exceptions.
- Les deux feuilles ne se mélangent jamais : l'appel d'une classe ne touche pas les absences de séance, et inversement.

---

## 23. Photos des élèves (menu **Photos des élèves**)

Conçu pour le **téléphone**, debout, en classe : choisissez une classe, **touchez un élève**, l'appareil photo s'ouvre. Le compteur « 12 / 96 » vous dit qui reste.

- **Les photos sont privées.** Seuls l'école et **le parent de l'enfant** y ont accès — un parent ne peut pas voir la photo d'un autre enfant, même de la même classe.
- Réservé à la **direction et au secrétariat** : une photo d'enfant se confie au moins de mains possible.
- **5 Mo maximum** par photo.
- Retirer une photo supprime **le fichier et la référence**.
- Côté famille, la photo apparaît sur la carte de l'enfant et dans l'en-tête de sa fiche. Sans photo, les initiales colorées restent.

---

## 24. L'enseignement supérieur (LMD)

Si votre établissement couvre le palier **Université** (§2.4), l'espace Pédagogie bascule sur le modèle **LMD**.

### 24.1 La structure, et ce qu'elle remplace

| Écran | À quoi il sert |
|---|---|
| **Filières & maquettes** | Facultés, départements, filières, **semestres**, **UE / ECUE**, crédits — remplace « Niveaux & classes » |
| **Admissions** | Dossiers de candidature, de la réception à la décision |
| **Inscriptions LMD** | Inscrire un étudiant dans une filière et un semestre, puis **à ses UE** |
| **Codes étudiants** | Le code d'activation de chaque étudiant, à lui transmettre |
| **Emploi du temps** | Planification par **filière et semestre**, et non par classe |
| **Présence par séance** | Le pointage par cours (§22) |

> **Inscrivez les étudiants à leurs UE**, pas seulement à leur filière. C'est l'inscription à l'UE qui détermine qui est convoqué à une séance (§22) et qui apparaît dans les notes de cette UE.

### 24.2 Notes, délibérations et relevés

- **Notes LMD** : les notes par UE et par ECUE, avec leurs crédits.
- **Délibérations & relevés** : la validation des semestres — crédits acquis, compensations, décision de jury — puis l'édition des **relevés de notes**, qui portent un **QR code** d'authentification comme les autres documents officiels (§9.1).

### 24.3 La bibliothèque universitaire

Quatre écrans, qui correspondent à quatre métiers.

| Écran | Ce qu'on y fait |
|---|---|
| **Catalogue** | les notices, les auteurs, les exemplaires, les cotes, et la recherche |
| **Prêts & retours** | le poste de circulation : emprunter, rendre, renouveler, voir les retards |
| **Acquisitions** | les commandes, les fournisseurs, les suggestions d'achat |
| **Inventaire** | les campagnes de récolement, et les écarts constatés |
| **Mémoires & thèses** | le dépôt institutionnel : soumission, vérification, validation, publication |

Un étudiant accède depuis son espace au catalogue, à ses emprunts, à ses réservations et au fonds numérique. Un document numérique **restreint** n'est lisible que par les étudiants qu'il cible — la règle est appliquée côté serveur, pas seulement masquée à l'écran.

### 24.4 L'espace de l'étudiant

Il fonctionne comme l'espace parent : des **tuiles** à l'accueil, puis, dans chaque rubrique, une **barre de rubriques** pour passer directement à une autre — **« Accueil »** y est le premier lien.

| Tuile | Ce qu'il y trouve |
|---|---|
| **Mes résultats** | ses notes par UE, et ses relevés |
| **Emploi du temps** | ses séances |
| **Ma scolarité** | ses frais, ce qu'il reste à payer |
| **Mes documents** | ses attestations, et ses demandes |
| **Messagerie** · **Actualités** | l'échange avec la scolarité, les annonces |
| **Bibliothèque** · **Mon dépôt** | le catalogue, ses emprunts, le dépôt de son mémoire |
| **Ma carte** · **Textes de référence** | sa carte d'étudiant, les règlements |

En haut, en permanence : **💬 Messagerie** et **🔔 Alertes**, chacune avec son compteur de non-lus.

> ⚠️ **Les tuiles suivent les modules achetés.** « Bibliothèque » et « Mon dépôt » n'apparaissent que si l'établissement a souscrit les modules correspondants — avant la version 2.241, elles s'affichaient toujours et s'ouvraient sur un écran vide.

**🔔 Les alertes** — écran **Mes alertes** : nouvelle note, relevé disponible, échéance de scolarité, document prêt, message de la scolarité. Un bouton y propose d'activer les **notifications sur le téléphone**, et sur iPhone l'écran explique qu'il faut d'abord installer l'application sur l'écran d'accueil. *Cet écran n'existait pas avant la version 2.241 : un étudiant n'était prévenu de rien.*

### 24.5 Le vocabulaire et les comptes

- On dit **« étudiant »** dans un établissement **exclusivement** universitaire. Dans un établissement qui va de l'élémentaire à l'université, on garde « élève » comme mot courant — dire « étudiant » au préscolaire serait absurde — et les écrans du supérieur portent leurs propres intitulés.
- ⚠️ **L'accès d'un étudiant à ses notes passe par un consentement** : il le demande depuis son espace, l'établissement l'accorde. Tant qu'il n'est pas accordé, les notes et les relevés ne lui sont pas servis.

---

## 25. Pilotage & console super-admin

### 25.1 Vue d'ensemble (menu **Vue d'ensemble**, promoteur)

La synthèse de **toutes vos écoles** : effectifs, recouvrement, trésorerie, masse salariale, résultat. Dessous, pour l'école ouverte, **les encaissements et les dépenses des 12 derniers mois**, le bloc **« À décider »** (paie en brouillon, documents à signer, demandes) et la mise en route ; enfin le **comparatif des établissements**, une ligne par école, pour comparer d'un coup d'œil.

Deux précisions qui évitent les mauvaises lectures :

- Les écoles marquées **démonstration** sont **exclues des totaux**. Sans cela, des chiffres fictifs viendraient gonfler votre consolidé.
- Quand vous entrez dans une école par **« Gérer cette école »**, la vue se **cloisonne à cette école** : vous ne voyez plus le consolidé, mais l'établissement où vous travaillez.

### 25.2 Organigramme (menu **Organigramme**, promoteur)

Généré **automatiquement** depuis **Membres** et **RH** : promoteur en tête, puis les responsables de chaque pôle et leurs équipes. Les personnes sans compte (personnel RH seulement) y figurent, discrètement marquées.

> Il n'y a rien à saisir ici. **Changez un rôle dans Membres, l'organigramme suit.** C'est pour cela qu'il n'est pas modifiable : une organisation saisie deux fois finit par se contredire.

### 25.3 Documentation (menu **Documentation**, promoteur)

Le recensement des documents que l'établissement peut produire, par famille — scolarité, pédagogie, finances, RH — avec, pour chacun, l'écran où il s'obtient et s'il est déjà disponible. Sert à répondre à « est-ce que l'application sait faire tel papier ? » sans chercher dans tous les menus.

### 25.4 Journal des actes (menu **Journal des actes**, promoteur)

La trace des **actes sensibles** : qui a modifié une note, une facture, un paiement, un bulletin — et quand. C'est ce qui permet de répondre à une contestation, et de restaurer une valeur effacée par erreur.

### 25.5 Mise en route et passage d'année

- **Mise en route** : la liste de ce qui reste à configurer, dans l'ordre (§15). Pour une école neuve, suivez plutôt l'annexe §28.
- **Passage d'année** : ouvrir l'année suivante et promouvoir les élèves (§16).

### 25.6 Mon abonnement (menu **Mon abonnement**, promoteur)

Votre formule, son **palier d'effectif**, sa date d'échéance, et la liste des **modules** : ✓ ceux que vous avez, 🔒 ceux qu'une formule supérieure débloquerait. Sert à savoir ce que vous payez et ce que vous pourriez activer, sans avoir à nous appeler.

### 25.7 Console super-admin (réservée à l'éditeur)

Toutes les écoles clientes, leur **plan d'abonnement**, leur **statut**, leurs **modules actifs** et le **nombre de comptes** (personnel et parents). Sert au support et à la facturation du logiciel, pas à la gestion d'une école.

**📣 Encarts de connexion.** L'encart crème sous la carte de connexion affiche le conseil du mois ; on y ajoute des **partenaires de l'éducation** (librairies, fournitures, assurances scolaires…). **+ Nouvel encart** : partenaire, message (180 caractères), lien « En savoir plus » facultatif (https), logo facultatif, période (du… au…), case **Actif** pour suspendre sans supprimer. Un aperçu montre le rendu. Les encarts en ligne alternent avec le conseil du mois toutes les 7 secondes, pour toutes les écoles (l'écran de connexion est commun). La liste dit l'état de chacun : En ligne, À venir, Terminé, Désactivé.

**🏫 Espace de l'école (adresse propre).** Bouton **Gérer** d'une école → **Espace de l'école** : son adresse (« tuttank » donne tuttank.gesprosn.org), le nom affiché sous l'icône du téléphone, et **Fabriquer l'icône à partir du logo de l'école** (logo centré sur fond blanc, 512 px). Sur cette adresse, la page de connexion est celle de l'école : fond blanc, son logo, le nom de l'école, onglets **Mon numéro | Mon e-mail**, puis l'identifiant et le mot de passe, « Première connexion ou mot de passe oublié ? J'ai un code », et « GesSchool, un produit de GesPro Digitals » en bas, avec WhatsApp puis e-mail ; l'appli installée porte le nom et l'icône de l'école. Le reste de l'appli est le même pour toutes les écoles. Pour ajouter l'adresse : l'ajouter au site Netlify (Domain management) et créer une entrée CNAME dans Cloudflare (« DNS only »). Pour essayer avant : gesschool.gesprosn.org/?espace=tuttank. **Empreinte ou visage** aussi sur l'adresse de l'école (v3.1.2) : les passkeys sont rattachées au domaine commun **gesprosn.org**. ⚠️ Pour une nouvelle école, ajouter aussi son adresse (https://<école>.gesprosn.org) dans Supabase → Authentication → Passkeys, origines autorisées.

---

## 26. Récapitulatif des rôles

| Rôle | Accès principal | Peut inviter |
|---|---|---|
| **Promoteur** | Tous les espaces + configuration + passage d'année | Tout le monde |
| **Responsable pédagogique** | Pédagogie (toutes les classes) + Structure + codes parents + **circuit du bulletin** + **indicateur de paiement** (sans les montants) | Enseignant, Surveillant, Parent |
| **Comptable / Gestion** | Gestion : paiements, recouvrement, comptabilité, cantine/transport, communication | Secrétaire / Caisse |
| **Secrétaire / Caisse** | Gestion opérationnel : élèves & inscriptions, documents, demandes, encaissement, messagerie | — |
| **Responsable RH** | RH & Paie : personnel, paie, enseignants, comptabilité | Secrétaire / Caisse |
| **Enseignant** | Pédagogie : appel, cahier, progression, notes, bulletins, classement, assiduité (**ses classes**) | — |
| **Responsable de cycle** | Désigné par le promoteur (Structure) : signe le **PV du conseil** des classes de SON cycle | — |
| **Surveillant** | Pédagogie : appel, vie scolaire, assiduité | — |
| **Parent** | Espace parent : suivi de ses enfants | — |
| **Super-admin** | Console de pilotage du SaaS | — |

---

## 27. Dépannage rapide
- **« Je ne vois pas un menu »** → module désactivé (Paramètres → Modules, promoteur) ou rôle sans accès.
- **« Une page ne s'ouvre pas / reste blanche »** → cache de l'app dépassé après une mise à jour : l'appli se recharge normalement toute seule ; sinon **rechargez** (Ctrl+Maj+R), ou ouvrez en **navigation privée**, ou réinstallez la PWA.
- **« Comment ajouter un responsable / une secrétaire ? »** → **Membres → + Inviter un membre** (§4). Si la personne a **déjà** un compte, ne lui renvoyez pas de code : **Membres → sa ligne → + Donner un accès…** (§4.3).
- **« Le parent ne voit pas le bulletin »** → il est probablement en **brouillon** ou **validé** : ouvrez **Bulletins**, choisissez la classe, et utilisez **📤 Publier aux parents** dans le panneau « Circuit » (§7.2).
- **« Personne ne peut signer le procès-verbal »** → aucun **responsable de cycle** n’est désigné. Le promoteur le fait dans **Paramètres → Structure académique → Responsables de cycle** (§2.5). La direction elle-même est refusée tant qu’elle n’est pas désignée.
- **« Les absences ne sont pas comptées sur le bulletin »** → la période n’a pas de **dates** : **Paramètres → Structure académique → Découpage de l’année** (§2.5). L’application préfère ne rien afficher plutôt qu’un zéro faux.
- **« Toutes les familles apparaissent en retard de paiement »** → regardez la pastille : ⚪ **Non facturé** n’est pas 🔴 **Retard**. Il reste des factures à émettre (§19).
- **« L'enseignant ne voit pas sa classe »** → vérifier son **code d'accès** et qu'il est **prof principal** ou **affecté** à une classe.
- **« Impossible d'inscrire un élève »** → créer d'abord une classe via **Structure**.
- **« L'import n'inscrit pas en classe »** → la colonne Classe ne correspond pas au libellé exact.
- **« La génération d'emploi du temps laisse des heures non placées »** → voir la **raison** dans le rapport (grille trop petite, prof indisponible, pas d'affectation…) et corriger.
- **« Je ne peux pas ouvrir la nouvelle année »** → réservé au **promoteur** (Pilotage → Passage d'année).
- **Mot de passe oublié** → sur la page de connexion, saisir l'e-mail → un **code à 6–8 chiffres** est envoyé → le saisir + choisir un nouveau mot de passe (pensez aux spams).
- **« Cette empreinte n'est liée à aucun compte GesSchool »** → l'empreinte n'a pas encore été activée pour ce compte, ou l'appareil a été retiré : se connecter avec le mot de passe, puis **Activer**.

## 28. Annexe — Votre première semaine, pas à pas

Si vous ouvrez GesSchool pour la première fois, suivez cet ordre. Il n'est pas arbitraire : chaque étape a besoin de la précédente, et sauter la première fait échouer la quatrième.

### Jour 1 — L'établissement (≈ 1 h, promoteur)

1. **Créez votre compte** et votre école (§1).
2. **Paramètres → Identité et coordonnées**, puis **Apparence** : nom, sigle, devise, **logo** et **cachet**. Ils apparaîtront sur toutes les factures, bulletins et certificats — autant les mettre maintenant.
3. **Déclarez vos paliers** (§2.4) : élémentaire seul, élémentaire et collège, jusqu'à l'université… C'est ce choix qui détermine les écrans que vous verrez. Et la **pédagogie** si vous couvrez l'élémentaire.
4. **Paramètres → Matricule** : votre format (`CLB-26-0001`). Fixez l'**année** si toute une rentrée doit porter le même millésime.
5. **Paramètres → Signataires** : qui signe les documents officiels, avec sa fonction et sa signature. **Sans cela, aucun certificat ne pourra être validé.**

### Jour 2 — La structure académique (≈ 1 h 30, promoteur ou direction)

1. **Paramètres → Structure académique** : cycles, niveaux, classes (§2.1). Créez les classes **avant** d'importer les élèves : c'est l'oubli numéro un.
   - En **Montessori**, créez le niveau combiné (`TPS/PS`) puis ses **sous-niveaux** (TPS, PS) — §2.4.
2. **Structure académique → Découpage de l'année** (§2.5) : les **dates** de chaque trimestre. Sans elles, les absences ne pourront pas être comptées sur les bulletins.
3. **Structure académique → Responsables de cycle** (§2.5) : qui répond de chaque cycle. **Sans cela, personne ne pourra signer le procès-verbal du conseil de classe** — pas même la direction.
4. **Matières**, puis **coefficients** si vous les personnalisez.

### Jour 3 — Les élèves (≈ 2 h pour 100 élèves, secrétariat)

1. Préparez votre fichier depuis `modele-import-eleves.csv`. Vérifiez **deux fois** la colonne Classe : elle doit correspondre au libellé exact.
2. **Élèves → ↑ Importer** (§3.3). **Lisez le bilan** : « 96 créés, 96 inscrits » est ce que vous voulez voir. Si le second chiffre est plus petit, la colonne Classe ne correspond pas.
3. Complétez ce qui manque : dates de naissance, téléphones des parents.
4. **Photos** (§23) : au téléphone, classe par classe. Comptez 10 minutes par classe.

### Jour 4 — L'argent (≈ 1 h, comptable)

1. **Paiements → Grille tarifaire** (§10.1) : vos frais, avec leur **portée**. Attention à la portée en Montessori.
2. **Paiements → Paiement mobile** : vos numéros Wave / Orange Money / Free Money.
3. **⚡ Générer en lot** par niveau (§10.2) — **avec une date d'échéance**, sans quoi aucun retard ne sera jamais signalé.
4. Vérifiez sur l'écran **Élèves**, en filtrant une classe : la colonne **Paiement** doit afficher ⚪ ou 🔴, pas du vide.

### Jour 5 — L'équipe et les familles (≈ 1 h)

1. **Membres → + Inviter un membre** (§4) : direction, comptable, secrétariat. Chacun gérera ensuite ses propres accès.
2. **Gestion → Établissement → Enseignants & affectations** (ou RH → Enseignants) : l'annuaire, puis les **affectations** (qui enseigne quoi, dans quelle classe).
   > Si, comme dans beaucoup d'écoles, ce sont les **responsables pédagogiques** qui font le travail des enseignantes, vous n'avez pas besoin de créer de comptes enseignants : la direction voit toutes les classes.
3. **Codes parents** : générez-les et envoyez-les (§17.1). Le code est ce qui permet à une famille de créer son compte.

### Et ensuite, chaque jour

| Qui | Quoi |
|---|---|
| Enseignante ou responsable | **Feuille de présence** le matin (§5) · **Cahier de textes** après la séance |
| Secrétariat | **Encaissements** (§10.3) · **Déclarations** de paiement mobile · **Demandes** de documents |
| Direction | ce que l'accueil met dans **« À traiter »** (§15) |

### Chaque fin de trimestre

1. **Notes** : vérifiez que toutes les évaluations sont saisies (§6).
2. **Bulletins → Calculer** puis **💾 Enregistrer** (§7.1).
3. Tenez le **conseil de classe**, ouvrez le **PV** et faites-le **signer** par les deux responsables (§7.3).
4. **✓ Valider** puis **📤 Publier aux parents** (§7.2).
5. **Classement** et palmarès à afficher (§8).

> **Le repère le plus simple** : si une famille vous dit qu'elle ne voit pas le bulletin, c'est presque toujours qu'il n'a pas été **publié** — pas que l'application est en panne. Le panneau « Circuit » vous le dira en un regard.

---

*GesSchool — gestion scolaire multi-écoles, « zéro papier » : appel, cahier de textes, progression, notes, bulletins & appréciations, classement, assiduité, certificats & validation, demandes de documents, paiements & paiement mobile avec preuve, recouvrement, emplois du temps automatiques, cantine, transport, RH & paie, comptabilité, communication, tableaux de bord, passage d'année, espace parent, multi-écoles et modules à la carte.*
