import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* ============================================================
   Internationalisation FR / عربي (RTL)
   - Français par défaut (soutenance), choix persisté en localStorage.
   - t('cle', { var }) avec interpolation {var}.
   - Les données de l'API (noms de sites, secteurs, titres…) ne sont
     jamais traduites : seuls les libellés d'interface le sont.
   ============================================================ */

const DICTIONNAIRE = {
  fr: {
    'commun.chargement': 'Chargement…',
    'commun.annuler': 'Annuler',
    'commun.confirmer': 'Confirmer',
    'commun.fermer': 'Fermer',
    'commun.retour': 'Retour',
    'commun.voirDetail': 'Voir le détail',
    'commun.modifier': 'Modifier',
    'commun.enregistrer': 'Enregistrer',
    'commun.tous': 'Tous',
    'commun.caracteres': 'caracteres',
    'commun.km': 'km',
    'commun.langue': 'Langue',
    'marque.slogan': 'Interventions techniques de proximité',
    'nav.espaceClient': 'Espace Client',
    'nav.espaceTechnicien': 'Espace Technicien',
    'nav.mesSites': 'Mes sites',
    'nav.mesInterventions': 'Mes interventions',
    'nav.statistiques': 'Statistiques',
    'nav.demandesProches': 'Demandes proches',
    'nav.mesMissions': 'Mes missions',
    'nav.positionDispo': 'Position et disponibilité',
    'nav.principale': 'Navigation principale',
    'nav.seDeconnecter': 'Se déconnecter',
    'nav.quitter': 'Quitter',
    'role.client': 'Client',
    'role.cliente': 'Cliente',
    'role.technicien': 'Technicien',
    'page.introuvableTitre': 'Page introuvable.',
    'page.introuvableTexte': 'Cette page n’existe pas ou a été déplacée.',
    'page.retourAccueil': 'Retour à l’accueil',
    'pied.texte': 'GeoAssist — Projet Simplon YouMERN_JS 2026/2027 · Youssoufia',
    'statut.a_prendre': 'À prendre en charge',
    'statut.affectee': 'Affectée',
    'statut.en_cours': 'En cours',
    'statut.terminee': 'Terminée',
    /* Libellés des secteurs connus (par code) ; repli sur le libellé stocké. */
    'secteur.ELE': 'Électricité',
    'secteur.PLO': 'Plomberie',
    'secteur.CLI': 'Climatisation',
    'secteur.ASC': 'Ascenseurs',

    'connexion.heroTitre1': 'Une panne ? Un technicien est déjà',
    'connexion.heroTitre2': 'près de chez vous',
    'connexion.heroTexte':
      'Signalez un problème sur vos sites, suivez son avancement en direct et laissez le technicien le plus proche s’en charger.',
    'connexion.atout1Titre': 'Signalez en 1 minute',
    'connexion.atout1Texte': 'Choisissez le site, décrivez la panne, c’est envoyé.',
    'connexion.atout2Titre': 'Techniciens à proximité',
    'connexion.atout2Texte': 'Les demandes les plus proches arrivent en premier.',
    'connexion.atout3Titre': 'Suivi en temps réel',
    'connexion.atout3Texte': 'Journal, historique et délais, tout est visible.',
    'connexion.titre': 'Connexion',
    'connexion.sousTitre': 'Accédez à votre espace GeoAssist.',
    'connexion.email': 'E-mail',
    'connexion.emailPlaceholder': 'nom@exemple.ma',
    'connexion.motDePasse': 'Mot de passe',
    'connexion.motDePassePlaceholder': 'Votre mot de passe',
    'connexion.seConnecter': 'Se connecter',
    'connexion.enCours': 'Connexion…',
    'connexion.comptesDemo': 'Comptes de démonstration',
    'connexion.aideDemo': '(mot de passe : demo1234) — cliquez pour remplir :',
    'connexion.errEmailVide': 'Entrez votre adresse e-mail.',
    'connexion.errEmailIncomplet': 'Cette adresse e-mail semble incomplète (ex. : nom@exemple.ma).',
    'connexion.errMotDePasseVide': 'Entrez votre mot de passe.',

    'client.titre1': 'Espace',
    'client.titre2': 'Client',
    'client.sousTitre': 'Gérez vos sites, signalez des pannes et suivez vos interventions.',
    'client.sections': 'Sections de l’espace client',
    'client.resumeSites': 'Mes sites',
    'client.resumeSignalements': 'Mes signalements',
    'client.resumeEnCours': 'En cours',
    'client.resumeTerminees': 'Terminées',

    'sites.chargement': 'Chargement de vos sites…',
    'sites.titre': 'Mes sites',
    'sites.videTitre': 'Aucun site pour le moment.',
    'sites.videTexte':
      'Créez votre premier site : placez-le sur la carte, donnez-lui un nom, et vous pourrez signaler des pannes dessus.',
    'sites.creerPremier': 'Créer mon premier site',
    'sites.secteur': 'Secteur',
    'sites.coordonnees': 'Latitude {lat} · Longitude {lng}',
    'sites.creerTitre': 'Créer un site',
    'sites.position': 'Position du site',
    'sites.positionChoisie': 'Position choisie : {lat}, {lng}',
    'sites.cliquezCarte': 'Cliquez sur la carte pour placer le site.',
    'sites.nom': 'Nom du site',
    'sites.nomPlaceholder': 'Ex. : Pharmacie Al Manar',
    'sites.adresse': 'Adresse',
    'sites.adressePlaceholder': 'Ex. : Avenue Hassan II, Youssoufia',
    'sites.secteurActifs': 'Secteur (actifs uniquement)',
    'sites.creerBouton': 'Créer le site',
    'sites.creation': 'Création…',
    'sites.cree': 'Site créé.',
    'sites.modifie': 'Site modifié.',
    'sites.modifierTitre': 'Modifier le site',
    'sites.nomCourt': 'Nom',
    'sites.fige':
      'La position et le secteur sont figés dès le premier signalement sur ce site.',
    'sites.errNom': 'Donnez un nom à ce site (ex. : Pharmacie Al Manar).',
    'sites.errAdresse': 'Entrez l’adresse du site.',
    'sites.errPosition': 'Choisissez la position du site en cliquant sur la carte.',

    'interv.chargement': 'Chargement de vos interventions…',
    'interv.titre': 'Mes signalements',
    'interv.filtrerStatut': 'Filtrer par statut',
    'interv.filtrerSecteur': 'Filtrer par secteur',
    'interv.videTitre': 'Aucune intervention avec ces filtres.',
    'interv.videTexte':
      'Essayez un autre statut ou un autre secteur, ou signalez une nouvelle panne avec le formulaire.',
    'interv.signaleeLe': 'Signalée le {date}',
    'interv.technicien': 'Technicien : {nom}',
    'interv.signalerTitre': 'Signaler une panne',
    'interv.creerSiteDabord': 'Créez d’abord un site',
    'interv.creerSiteTexte':
      'Pour signaler une panne, il vous faut au moins un site. Cela prend moins d’une minute.',
    'interv.allerSites': 'Aller à Mes sites',
    'interv.siteConcerne': 'Site concerné',
    'interv.titrePanne': 'Titre de la panne',
    'interv.titrePlaceholder': 'Ex. : Disjoncteur du tableau électrique',
    'interv.description': 'Description',
    'interv.descriptionPlaceholder':
      'Décrivez le problème : depuis quand, ce que vous avez déjà essayé…',
    'interv.signalerBouton': 'Signaler la panne',
    'interv.envoi': 'Envoi…',
    'interv.signaleeToast': 'Panne signalée. Une intervention « À prendre en charge » a été créée.',
    'interv.errSite': 'Choisissez le site concerné par la panne.',
    'interv.errTitre': 'Donnez un titre court à la panne (ex. : Disjoncteur qui saute).',
    'interv.errDescription': 'Décrivez le problème pour aider le technicien.',

    'stats.titre': 'Indicateurs par secteur',
    'stats.sousTitre': 'Total, interventions terminées et délai moyen de résolution.',
    'stats.periode': 'Période',
    'stats.toutePeriode': 'Toute la période',
    'stats.7jours': '7 derniers jours',
    'stats.30jours': '30 derniers jours',
    'stats.du': 'Du',
    'stats.au': 'Au',
    'stats.actualiser': 'Actualiser',
    'stats.chargement': 'Chargement des statistiques…',
    'stats.videTitre': 'Aucune intervention sur la période choisie.',
    'stats.videTexte':
      'Élargissez la période ou signalez une première panne pour voir vos indicateurs ici.',
    'stats.inactif': '(inactif)',
    'stats.auTotal': 'au total',
    'stats.termineesSuffixe': 'terminée(s)',
    'stats.delaiMoyen': 'délai moyen',
    'stats.min': 'min',
    'stats.colSecteur': 'Secteur',
    'stats.colTotal': 'Total',
    'stats.colTerminees': 'Terminées',
    'stats.colDelai': 'Délai moyen (min)',
    'stats.nonRenseignee': 'Non renseignée',

    'tech.titre1': 'Espace',
    'tech.titre2': 'Technicien',
    'tech.sousTitre':
      'Déclarez votre disponibilité, enregistrez votre position et prenez des demandes proches.',
    'tech.missionActive': 'Mission active',
    'tech.missionsTerminees': 'Missions terminées',
    'tech.disponibilite': 'Disponibilité',
    'tech.disponible': 'Disponible',
    'tech.indisponible': 'Indisponible',
    'tech.alerteIndispo':
      'Vous êtes indisponible : passez disponible pour recevoir des demandes proches.',
    'tech.alertePosition': 'Enregistrez votre position pour voir les demandes autour de vous.',
    'tech.passerDisponible': 'Passer disponible',
    'tech.passerIndisponible': 'Passer indisponible',
    'tech.enregistrerPosition': 'Enregistrer ma position',
    'tech.sections': 'Sections de l’espace technicien',

    'recherche.titre': 'Demandes à proximité',
    'recherche.rayon': 'Rayon de recherche (0,1 à 50 km)',
    'recherche.rayonAria': 'Rayon de recherche en kilomètres',
    'recherche.bouton': 'Rechercher',
    'recherche.enCours': 'Recherche…',
    'recherche.aide':
      'Jusqu’à 5 demandes ouvertes, de la plus proche à la plus éloignée. Avant la prise en charge, seuls le titre, le nom du site, le secteur et la distance sont affichés.',
    'recherche.videTitre': 'Aucune demande ouverte dans ce rayon.',
    'recherche.videIndispo':
      'Passez disponible et vérifiez votre position, puis relancez la recherche.',
    'recherche.videElargir': 'Élargissez le rayon de recherche pour voir plus de demandes autour de vous.',
    'recherche.elargir50': 'Élargir à 50 km',
    'recherche.prendre': 'Prendre en charge',
    'recherche.carte': 'Carte',
    'recherche.carteAide': 'Le point vert animé, c’est vous. Les épingles orange sont les demandes ouvertes.',
    'recherche.confirmerTitre': 'Prendre en charge cette intervention ?',
    'recherche.confirmerTexte':
      '« {titre} » ({site}, à {distance} km) vous sera affectée. Vous pourrez ensuite la démarrer depuis « Mes missions ».',
    'recherche.priseToast': 'Intervention prise en charge. Retrouvez-la dans « Mes missions ».',

    'missions.chargement': 'Chargement de vos missions…',
    'missions.actives': 'Missions actives',
    'missions.terminees': 'Missions terminées',
    'missions.aucuneActive': 'Aucune mission active.',
    'missions.aucuneActiveTexte': 'Recherchez une demande proche pour en prendre une.',
    'missions.aucuneTerminee': 'Aucune mission terminée.',
    'missions.aucuneTermineeTexte':
      'Vos missions clôturées apparaîtront ici, avec leur date de clôture.',
    'missions.clotureeLe': 'Clôturée le {date}',
    'missions.demarrer': 'Démarrer la mission',
    'missions.terminer': 'Terminer la mission',
    'missions.demarrerQuestion': 'Démarrer cette mission ?',
    'missions.demarrerTexte': '« {titre} » passera en cours. Le client verra que vous avez commencé.',
    'missions.terminerQuestion': 'Terminer cette mission ?',
    'missions.terminerTexte':
      '« {titre} » sera clôturée et vous redeviendrez libre pour une nouvelle demande.',
    'missions.demarreeToast': 'Mission démarrée.',
    'missions.termineeToast': 'Mission terminée.',

    'position.disponibilite': 'Disponibilité',
    'position.statutActuel': 'Statut actuel :',
    'position.aide':
      'Pour chercher ou prendre une demande, vous devez être disponible, avoir une position enregistrée et n’avoir aucune mission active. Une indisponibilité n’interrompt pas une mission déjà prise.',
    'position.derniere': 'Dernière position',
    'position.miseAJourLe': 'Mise à jour le {date}',
    'position.aucune': 'Aucune position enregistrée.',
    'position.geolocaliser': 'Me géolocaliser',
    'position.enregistrer': 'Enregistrer cette position',
    'position.enregistrement': 'Enregistrement…',
    'position.choisie': 'Position choisie : {lat}, {lng}',
    'position.cliquez': 'Cliquez sur la carte pour choisir votre position.',
    'position.enregistreeToast': 'Position enregistrée.',
    'position.dispoToast': 'Vous êtes maintenant disponible.',
    'position.indispoToast': 'Vous êtes maintenant indisponible.',
    'position.errChoisir':
      'Choisissez d’abord votre position (géolocalisation ou clic sur la carte).',
    'position.geoIndisponible':
      "La géolocalisation n'est pas disponible sur ce navigateur : cliquez sur la carte.",
    'position.geoRefusee':
      'Autorisation refusée : cliquez sur la carte pour choisir votre position manuellement.',

    'detail.chargement': 'Chargement de l’intervention…',
    'detail.impossible': 'Impossible d’afficher cette intervention',
    'detail.nonParticipant':
      'Vous n’êtes pas participant à cette intervention. Seuls le client auteur et le technicien affecté peuvent consulter le détail et le journal.',
    'detail.reessayer': 'Réessayer',
    'detail.introuvable': 'Intervention introuvable.',
    'detail.introuvableTexte': 'Elle a peut-être été supprimée ou le lien est incorrect.',
    'detail.client': 'Client : {nom}',
    'detail.signaleeLe': 'Signalée le {date}',
    'detail.technicien': 'Technicien : {nom}',
    'detail.aucunTechnicien': 'Aucun technicien affecté',
    'detail.clotureeLe': 'Clôturée le {date}',
    'detail.avancement': 'Avancement de l’intervention',
    'detail.journalHistorique': 'Journal et historique',
    'detail.historique': 'Historique des statuts',
    'detail.notes': 'Notes ({nombre})',
    'detail.aucuneNote': 'Aucune note pour le moment.',
    'detail.ajouterObservation': 'Ajouter une observation (1 à 1000 caractères)',
    'detail.notePlaceholder': 'Ex. : Je passe demain matin avec la pièce de rechange…',
    'detail.ajouterNote': 'Ajouter la note',
    'detail.ajout': 'Ajout…',
    'detail.noteAjoutee': 'Note ajoutée au journal.',
    'detail.errNoteVide': 'Écrivez une observation avant de l’ajouter au journal.',
    'detail.clotureeJournal':
      'Intervention clôturée : le journal reste consultable, sans nouvelle note.',
    'detail.localisation': 'Localisation',
    'detail.adresseSite': 'Adresse du site : {adresse}',
    'detail.pretCommencer': 'Prêt à commencer ?',
    'detail.travailTermine': 'Le travail est terminé ?',
    'detail.demarrerQuand': 'Démarrez la mission quand vous êtes sur place.',
    'detail.cloturerLibre': 'Clôturez la mission pour redevenir libre.',
    'detail.demarrerQuestion': 'Démarrer cette mission ?',
    'detail.demarrerTexte':
      'L’intervention passera « En cours » et le client le verra dans son suivi.',
    'detail.terminerQuestion': 'Terminer cette mission ?',
    'detail.terminerTexte':
      'L’intervention sera clôturée avec la date du jour. Le journal restera consultable.',

    'carte.maPosition': 'Ma position',
    'carte.positionSelectionnee': 'Position sélectionnée',
    'carte.cliquez': 'Cliquez sur la carte pour choisir la position.',
  },

  ar: {
    'commun.chargement': 'جارٍ التحميل…',
    'commun.annuler': 'إلغاء',
    'commun.confirmer': 'تأكيد',
    'commun.fermer': 'إغلاق',
    'commun.retour': 'رجوع',
    'commun.voirDetail': 'عرض التفاصيل',
    'commun.modifier': 'تعديل',
    'commun.enregistrer': 'حفظ',
    'commun.tous': 'الكل',
    'commun.caracteres': 'حرف',
    'commun.km': 'كم',
    'commun.langue': 'اللغة',
    'marque.slogan': 'تدخلات تقنية بالقرب منك',
    'nav.espaceClient': 'فضاء الزبون',
    'nav.espaceTechnicien': 'فضاء التقني',
    'nav.mesSites': 'مواقعي',
    'nav.mesInterventions': 'تدخلاتي',
    'nav.statistiques': 'الإحصائيات',
    'nav.demandesProches': 'الطلبات القريبة',
    'nav.mesMissions': 'مهامي',
    'nav.positionDispo': 'الموقع والتوفر',
    'nav.principale': 'التنقل الرئيسي',
    'nav.seDeconnecter': 'تسجيل الخروج',
    'nav.quitter': 'خروج',
    'role.client': 'زبون',
    'role.cliente': 'زبونة',
    'role.technicien': 'تقني',
    'page.introuvableTitre': 'الصفحة غير موجودة.',
    'page.introuvableTexte': 'هذه الصفحة غير موجودة أو تم نقلها.',
    'page.retourAccueil': 'الرجوع إلى الرئيسية',
    'pied.texte': 'GeoAssist — مشروع Simplon YouMERN_JS 2026/2027 · اليوسفية',
    'statut.a_prendre': 'في انتظار التكفل',
    'statut.affectee': 'تم الإسناد',
    'statut.en_cours': 'قيد التنفيذ',
    'statut.terminee': 'منتهية',
    /* أسماء القطاعات المعروفة (بالرمز)؛ عند غيابها يبقى الاسم المخزن. */
    'secteur.ELE': 'الكهرباء',
    'secteur.PLO': 'السباكة',
    'secteur.CLI': 'التكييف',
    'secteur.ASC': 'المصاعد',

    'connexion.heroTitre1': 'عطل ما؟ هناك تقني قريب',
    'connexion.heroTitre2': 'منك بالفعل',
    'connexion.heroTexte':
      'بلّغ عن عطل في مواقعك، تابع تقدمه مباشرة، وأقرب تقني سيتكفل\u00A0به.',
    'connexion.atout1Titre': 'بلّغ في دقيقة واحدة',
    'connexion.atout1Texte': 'اختر الموقع، صِف العطل، وانتهى الأمر.',
    'connexion.atout2Titre': 'تقنيون بالقرب منك',
    'connexion.atout2Texte': 'الطلبات الأقرب تصل أولاً.',
    'connexion.atout3Titre': 'متابعة فورية',
    'connexion.atout3Texte': 'السجل والملاحظات والآجال، كل شيء ظاهر.',
    'connexion.titre': 'تسجيل الدخول',
    'connexion.sousTitre': 'ادخل إلى فضائك في GeoAssist.',
    'connexion.email': 'البريد الإلكتروني',
    'connexion.emailPlaceholder': 'بريدك الإلكتروني',
    'connexion.motDePasse': 'كلمة السر',
    'connexion.motDePassePlaceholder': 'كلمة السر ديالك',
    'connexion.seConnecter': 'تسجيل الدخول',
    'connexion.enCours': 'جارٍ الدخول…',
    'connexion.comptesDemo': 'حسابات تجريبية',
    'connexion.aideDemo': '(كلمة السر: demo1234) — اضغط للملء:',
    'connexion.errEmailVide': 'أدخل بريدك الإلكتروني.',
    'connexion.errEmailIncomplet': 'هذا البريد يبدو ناقصاً (مثال: nom@exemple.ma).',
    'connexion.errMotDePasseVide': 'أدخل كلمة السر.',

    'client.titre1': 'فضاء',
    'client.titre2': 'الزبون',
    'client.sousTitre': 'سيّر مواقعك، بلّغ عن الأعطال وتابع تدخلاتك.',
    'client.sections': 'أقسام فضاء الزبون',
    'client.resumeSites': 'مواقعي',
    'client.resumeSignalements': 'تبليغاتي',
    'client.resumeEnCours': 'قيد التنفيذ',
    'client.resumeTerminees': 'منتهية',

    'sites.chargement': 'جارٍ تحميل مواقعك…',
    'sites.titre': 'مواقعي',
    'sites.videTitre': 'لا موقع بعد.',
    'sites.videTexte':
      'أنشئ موقعك الأول: ضعه على الخريطة، أعطه اسماً، وستتمكن من التبليغ عن الأعطال فيه.',
    'sites.creerPremier': 'إنشاء موقعي الأول',
    'sites.secteur': 'القطاع',
    'sites.coordonnees': 'خط العرض {lat} · خط الطول {lng}',
    'sites.creerTitre': 'إنشاء موقع',
    'sites.position': 'موقع المكان',
    'sites.positionChoisie': 'الموقع المختار: {lat}، {lng}',
    'sites.cliquezCarte': 'اضغط على الخريطة لوضع الموقع.',
    'sites.nom': 'اسم الموقع',
    'sites.nomPlaceholder': 'مثال: صيدلية المنار',
    'sites.adresse': 'العنوان',
    'sites.adressePlaceholder': 'مثال: شارع الحسن الثاني، اليوسفية',
    'sites.secteurActifs': 'القطاع (المفعّلة فقط)',
    'sites.creerBouton': 'إنشاء الموقع',
    'sites.creation': 'جارٍ الإنشاء…',
    'sites.cree': 'تم إنشاء الموقع.',
    'sites.modifie': 'تم تعديل الموقع.',
    'sites.modifierTitre': 'تعديل الموقع',
    'sites.nomCourt': 'الاسم',
    'sites.fige': 'الموقع والقطاع يتجمدان ابتداءً من أول تبليغ على هذا الموقع.',
    'sites.errNom': 'أعطِ اسماً لهذا الموقع (مثال: صيدلية المنار).',
    'sites.errAdresse': 'أدخل عنوان الموقع.',
    'sites.errPosition': 'اختر موقع المكان بالضغط على الخريطة.',

    'interv.chargement': 'جارٍ تحميل تدخلاتك…',
    'interv.titre': 'تبليغاتي',
    'interv.filtrerStatut': 'التصفية حسب الحالة',
    'interv.filtrerSecteur': 'التصفية حسب القطاع',
    'interv.videTitre': 'لا تدخل بهذه المرشحات.',
    'interv.videTexte':
      'جرّب حالة أو قطاعاً آخر، أو بلّغ عن عطل جديد بالاستمارة.',
    'interv.signaleeLe': 'تم التبليغ في {date}',
    'interv.technicien': 'التقني: {nom}',
    'interv.signalerTitre': 'التبليغ عن عطل',
    'interv.creerSiteDabord': 'أنشئ موقعاً أولاً',
    'interv.creerSiteTexte':
      'للتبليغ عن عطل، تحتاج موقعاً واحداً على الأقل. الأمر يأخذ أقل من دقيقة.',
    'interv.allerSites': 'الذهاب إلى مواقعي',
    'interv.siteConcerne': 'الموقع المعني',
    'interv.titrePanne': 'عنوان العطل',
    'interv.titrePlaceholder': 'مثال: قاطع التيار في اللوحة الكهربائية',
    'interv.description': 'الوصف',
    'interv.descriptionPlaceholder': 'صِف المشكل: منذ متى، وما جربته من قبل…',
    'interv.signalerBouton': 'التبليغ عن العطل',
    'interv.envoi': 'جارٍ الإرسال…',
    'interv.signaleeToast': 'تم التبليغ عن العطل. أُنشئ تدخل «في انتظار التكفل».',
    'interv.errSite': 'اختر الموقع المعني بالعطل.',
    'interv.errTitre': 'أعطِ عنواناً قصيراً للعطل (مثال: القاطع يفصل).',
    'interv.errDescription': 'صِف المشكل لمساعدة التقني.',

    'stats.titre': 'المؤشرات حسب القطاع',
    'stats.sousTitre': 'المجموع، التدخلات المنتهية ومتوسط أجل الحل.',
    'stats.periode': 'الفترة',
    'stats.toutePeriode': 'كل الفترة',
    'stats.7jours': 'آخر 7 أيام',
    'stats.30jours': 'آخر 30 يوماً',
    'stats.du': 'من',
    'stats.au': 'إلى',
    'stats.actualiser': 'تحديث',
    'stats.chargement': 'جارٍ تحميل الإحصائيات…',
    'stats.videTitre': 'لا تدخل في الفترة المختارة.',
    'stats.videTexte': 'وسّع الفترة أو بلّغ عن عطل أول لترى مؤشراتك هنا.',
    'stats.inactif': '(غير مفعّل)',
    'stats.auTotal': 'في المجموع',
    'stats.termineesSuffixe': 'منتهية',
    'stats.delaiMoyen': 'متوسط الأجل',
    'stats.min': 'دقيقة',
    'stats.colSecteur': 'القطاع',
    'stats.colTotal': 'المجموع',
    'stats.colTerminees': 'منتهية',
    'stats.colDelai': 'متوسط الأجل (دقيقة)',
    'stats.nonRenseignee': 'غير مذكور',

    'tech.titre1': 'فضاء',
    'tech.titre2': 'التقني',
    'tech.sousTitre': 'صرّح بتوفرك، سجّل موقعك وتكفّل بالطلبات القريبة.',
    'tech.missionActive': 'مهمة نشطة',
    'tech.missionsTerminees': 'مهام منتهية',
    'tech.disponibilite': 'التوفر',
    'tech.disponible': 'متوفر',
    'tech.indisponible': 'غير متوفر',
    'tech.alerteIndispo': 'أنت غير متوفر: فعّل التوفر لتصلك الطلبات القريبة.',
    'tech.alertePosition': 'سجّل موقعك لترى الطلبات حولك.',
    'tech.passerDisponible': 'تفعيل التوفر',
    'tech.passerIndisponible': 'إيقاف التوفر',
    'tech.enregistrerPosition': 'تسجيل موقعي',
    'tech.sections': 'أقسام فضاء التقني',

    'recherche.titre': 'الطلبات القريبة',
    'recherche.rayon': 'نطاق البحث (0.1 إلى 50 كم)',
    'recherche.rayonAria': 'نطاق البحث بالكيلومتر',
    'recherche.bouton': 'بحث',
    'recherche.enCours': 'جارٍ البحث…',
    'recherche.aide':
      'حتى 5 طلبات مفتوحة، من الأقرب إلى الأبعد. قبل التكفل يظهر فقط العنوان واسم الموقع والقطاع والمسافة.',
    'recherche.videTitre': 'لا طلب مفتوح في هذا النطاق.',
    'recherche.videIndispo': 'فعّل التوفر وتحقق من موقعك، ثم أعد البحث.',
    'recherche.videElargir': 'وسّع نطاق البحث لترى طلبات أكثر حولك.',
    'recherche.elargir50': 'التوسيع إلى 50 كم',
    'recherche.prendre': 'التكفل',
    'recherche.carte': 'الخريطة',
    'recherche.carteAide': 'النقطة الخضراء المتحركة هي أنت. الدبابيس البرتقالية هي الطلبات المفتوحة.',
    'recherche.confirmerTitre': 'التكفل بهذا التدخل؟',
    'recherche.confirmerTexte':
      '«{titre}» ({site}، على بعد {distance} كم) سيُسند إليك. ستتمكن بعدها من بدئه من «مهامي».',
    'recherche.priseToast': 'تم التكفل بالتدخل. ستجده في «مهامي».',

    'missions.chargement': 'جارٍ تحميل مهامك…',
    'missions.actives': 'المهام النشطة',
    'missions.terminees': 'المهام المنتهية',
    'missions.aucuneActive': 'لا مهمة نشطة.',
    'missions.aucuneActiveTexte': 'ابحث عن طلب قريب لتتكفل به.',
    'missions.aucuneTerminee': 'لا مهمة منتهية.',
    'missions.aucuneTermineeTexte': 'مهامك المغلقة ستظهر هنا مع تاريخ الإغلاق.',
    'missions.clotureeLe': 'أُغلقت في {date}',
    'missions.demarrer': 'بدء المهمة',
    'missions.terminer': 'إنهاء المهمة',
    'missions.demarrerQuestion': 'بدء هذه المهمة؟',
    'missions.demarrerTexte': '«{titre}» ستصبح قيد التنفيذ. الزبون سيرى أنك بدأت.',
    'missions.terminerQuestion': 'إنهاء هذه المهمة؟',
    'missions.terminerTexte': '«{titre}» ستُغلق وستصبح حراً لطلب جديد.',
    'missions.demarreeToast': 'بدأت المهمة.',
    'missions.termineeToast': 'انتهت المهمة.',

    'position.disponibilite': 'التوفر',
    'position.statutActuel': 'الحالة الحالية:',
    'position.aide':
      'للبحث عن طلب أو التكفل به، يجب أن تكون متوفراً، ولديك موقع مسجل، ولا مهمة نشطة. إيقاف التوفر لا يوقف مهمة بدأتها.',
    'position.derniere': 'آخر موقع',
    'position.miseAJourLe': 'حُدّث في {date}',
    'position.aucune': 'لا موقع مسجل.',
    'position.geolocaliser': 'تحديد موقعي',
    'position.enregistrer': 'تسجيل هذا الموقع',
    'position.enregistrement': 'جارٍ التسجيل…',
    'position.choisie': 'الموقع المختار: {lat}، {lng}',
    'position.cliquez': 'اضغط على الخريطة لاختيار موقعك.',
    'position.enregistreeToast': 'تم تسجيل الموقع.',
    'position.dispoToast': 'أنت الآن متوفر.',
    'position.indispoToast': 'أنت الآن غير متوفر.',
    'position.errChoisir': 'اختر موقعك أولاً (تحديد الموقع أو الضغط على الخريطة).',
    'position.geoIndisponible': 'تحديد الموقع غير متاح في هذا المتصفح: اضغط على الخريطة.',
    'position.geoRefusee': 'تم رفض الإذن: اضغط على الخريطة لاختيار موقعك يدوياً.',

    'detail.chargement': 'جارٍ تحميل التدخل…',
    'detail.impossible': 'تعذّر عرض هذا التدخل',
    'detail.nonParticipant':
      'أنت لست مشاركاً في هذا التدخل. الزبون صاحب التبليغ والتقني المُسند إليه فقط يمكنهما الاطلاع على التفاصيل والسجل.',
    'detail.reessayer': 'إعادة المحاولة',
    'detail.introuvable': 'التدخل غير موجود.',
    'detail.introuvableTexte': 'ربما حُذف أو الرابط غير صحيح.',
    'detail.client': 'الزبون: {nom}',
    'detail.signaleeLe': 'تم التبليغ في {date}',
    'detail.technicien': 'التقني: {nom}',
    'detail.aucunTechnicien': 'لا تقني مسند بعد',
    'detail.clotureeLe': 'أُغلق في {date}',
    'detail.avancement': 'تقدم التدخل',
    'detail.journalHistorique': 'السجل والملاحظات',
    'detail.historique': 'سجل الحالات',
    'detail.notes': 'الملاحظات ({nombre})',
    'detail.aucuneNote': 'لا ملاحظة بعد.',
    'detail.ajouterObservation': 'إضافة ملاحظة (من 1 إلى 1000 حرف)',
    'detail.notePlaceholder': 'مثال: سأمر غداً صباحاً مع قطعة الغيار…',
    'detail.ajouterNote': 'إضافة الملاحظة',
    'detail.ajout': 'جارٍ الإضافة…',
    'detail.noteAjoutee': 'أُضيفت الملاحظة إلى السجل.',
    'detail.errNoteVide': 'اكتب ملاحظة قبل إضافتها إلى السجل.',
    'detail.clotureeJournal': 'التدخل مغلق: السجل يبقى قابلاً للاطلاع، دون ملاحظات جديدة.',
    'detail.localisation': 'الموقع',
    'detail.adresseSite': 'عنوان الموقع: {adresse}',
    'detail.pretCommencer': 'جاهز للبدء؟',
    'detail.travailTermine': 'هل انتهى العمل؟',
    'detail.demarrerQuand': 'ابدأ المهمة عندما تصل إلى المكان.',
    'detail.cloturerLibre': 'أغلق المهمة لتصبح حراً من جديد.',
    'detail.demarrerQuestion': 'بدء هذه المهمة؟',
    'detail.demarrerTexte': 'سيصبح التدخل «قيد التنفيذ» وسيراه الزبون في متابعته.',
    'detail.terminerQuestion': 'إنهاء هذه المهمة؟',
    'detail.terminerTexte': 'سيُغلق التدخل بتاريخ اليوم. وسيبقى السجل قابلاً للاطلاع.',

    'carte.maPosition': 'موقعي',
    'carte.positionSelectionnee': 'الموقع المختار',
    'carte.cliquez': 'اضغط على الخريطة لاختيار الموقع.',
  },
};

const LangueContext = createContext(null);
const CLE_STOCKAGE = 'geoassist_langue';

export function LangueProvider({ children }) {
  const [langue, setLangue] = useState(() => {
    try {
      return localStorage.getItem(CLE_STOCKAGE) === 'ar' ? 'ar' : 'fr';
    } catch {
      return 'fr';
    }
  });

  useEffect(() => {
    document.documentElement.lang = langue === 'ar' ? 'ar' : 'fr';
    document.documentElement.dir = langue === 'ar' ? 'rtl' : 'ltr';
    document.title =
      langue === 'ar'
        ? 'GeoAssist — تدخلات تقنية بالقرب منك'
        : 'GeoAssist — Interventions techniques de proximité';
    try {
      localStorage.setItem(CLE_STOCKAGE, langue);
    } catch {
      /* stockage indisponible : la langue reste en mémoire */
    }
  }, [langue]);

  const t = useCallback(
    (cle, variables = {}) => {
      const modele = DICTIONNAIRE[langue][cle] ?? DICTIONNAIRE.fr[cle] ?? cle;
      return modele.replace(/\{(\w+)\}/g, (_, nom) =>
        variables[nom] !== undefined ? String(variables[nom]) : `{${nom}}`
      );
    },
    [langue]
  );

  const valeur = useMemo(
    () => ({ langue, setLangue, t, rtl: langue === 'ar' }),
    [langue, t]
  );
  return <LangueContext.Provider value={valeur}>{children}</LangueContext.Provider>;
}

export function useLangue() {
  return useContext(LangueContext);
}

/** Bouton bascule FR / عربي (visible connexion + barre latérale/mobile). */
export function BoutonLangue({ className = '' }) {
  const { langue, setLangue, t } = useLangue();
  return (
    <div className={`bascule-langue ${className}`} role="group" aria-label={t('commun.langue')}>
      <button
        type="button"
        className={langue === 'fr' ? 'actif' : ''}
        aria-pressed={langue === 'fr'}
        onClick={() => setLangue('fr')}
      >
        FR
      </button>
      <button
        type="button"
        className={langue === 'ar' ? 'actif' : ''}
        aria-pressed={langue === 'ar'}
        onClick={() => setLangue('ar')}
        lang="ar"
      >
        عربي
      </button>
    </div>
  );
}

/* Correspondance libellé stocké → code, pour les réponses sans code. */
const CODE_PAR_LIBELLE_SECTEUR = {
  'Électricité': 'ELE',
  Plomberie: 'PLO',
  Climatisation: 'CLI',
  Ascenseurs: 'ASC',
};

/**
 * Libellé d'un secteur dans la langue de l'interface : les secteurs connus
 * sont traduits via le dictionnaire (clé par code, repli par libellé),
 * les autres gardent leur libellé stocké. La donnée stockée ne change pas.
 */
export function libelleSecteur(langue, code, libelle) {
  const codeConnu = code || CODE_PAR_LIBELLE_SECTEUR[libelle];
  if (codeConnu && DICTIONNAIRE[langue][`secteur.${codeConnu}`]) {
    return DICTIONNAIRE[langue][`secteur.${codeConnu}`];
  }
  return libelle || '';
}
