// Fiches de casting nommées, transcrites depuis la liste fournie par le producteur.
// Les détails historiques incertains restent explicitement signalés pour vérification.
const cast = [];

function addCamp(camp, entries, type, level, historicalStatus, note = "") {
  for (const [name, role, extra = ""] of entries) {
    cast.push({
      id: `s1-cast-${name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      series: "1",
      name,
      camp,
      function: role,
      characterType: type,
      roleLevel: level,
      historicalStatus,
      sourceNotes: [note, extra].filter(Boolean).join(" ") || "Fiche de casting tirée de la liste fournie; détails et apparitions à confirmer avant validation.",
      presence: "Casting général de la série 1 (30 épisodes, 264–241 av. J.-C.); apparitions à affecter épisode par épisode.",
      status: "draft",
    });
  }
}

addCamp("Rome", [
  ["Appius Claudius Caudex", "Consul romain; conduit l’intervention à Messine en 264."],
  ["Marcus Atilius Regulus", "Consul et commandant; campagne romaine en Afrique."],
  ["Gaius Duilius", "Commandant romain associé à la victoire navale de Mylae (260)."],
  ["Gnaeus Cornelius Scipio Asina", "Consul et commandant naval romain."],
  ["Lucius Caecilius Metellus", "Général et consul; victoire de Panormus."],
  ["Publius Claudius Pulcher", "Consul; commandement lors de la bataille de Drepana."],
  ["Gaius Lutatius Catulus", "Consul et commandant de la flotte romaine; victoire des îles Égates (241)."],
], "historical", "role_1", "attested", "Chronologie d’apparition à respecter; vérifier les sources et dates avant validation.");

addCamp("Rome", [
  ["Marcus Fulvius Flaccus", "Consul romain en 264."],
  ["Manius Valerius Maximus Messalla", "Consul et commandant romain en Sicile."],
  ["Manius Otacilius Crassus", "Consul et responsable militaire romain."],
  ["Lucius Postumius Megellus", "Consul pendant le siège d’Agrigente."],
  ["Quintus Mamilius Vitulus", "Consul et commandant romain."],
  ["Lucius Cornelius Scipio", "Commandant romain; opérations en Corse et en Sardaigne."],
  ["Aulus Atilius Calatinus", "Commandant et dictateur romain."],
  ["Gaius Sulpicius Paterculus", "Consul et commandant militaire romain."],
  ["Gaius Atilius Regulus", "Consul et commandant naval romain."],
  ["Lucius Manlius Vulso Longus", "Consul; campagnes navales et africaines."],
  ["Quintus Valerius Falto", "Préteur et adjoint de Catulus."],
  ["Lucius Junius Pullus", "Consul engagé dans les opérations navales."],
  ["Gnaeus Servilius Caepio", "Commandant romain."],
  ["Gaius Sempronius Blaesus", "Consul et commandant naval romain."],
  ["Aulus Postumius Albinus", "Consul élu en 242; associé aux préparatifs de la flotte."],
  ["Quintus Lutatius Cerco", "Responsable romain des négociations de paix."],
], "historical", "role_2", "attested", "Présence à répartir selon les événements; vérifier les dates de magistrature et de campagne.");

addCamp("Rome", [
  ["Marcus Varro", "Tribun militaire, conseiller de commandement."],
  ["Titus Valerius", "Centurion expérimenté."],
  ["Lucius Fabius", "Jeune officier ambitieux."],
  ["Gaius Marcellus", "Chef de reconnaissance."],
  ["Sextus Cornelius", "Responsable des approvisionnements."],
  ["Publius Cassianus", "Officier chargé des transmissions."],
  ["Decimus Rufus", "Chef d’une unité de cavalerie."],
  ["Titus Aemilius", "Responsable du camp militaire."],
  ["Marcus Silanus", "Agent de renseignement."],
  ["Caius Servilius", "Espion romain sous couverture."],
  ["Flavia", "Informatrice dans les marchés."],
  ["Livia", "Membre d’une famille patricienne prise dans les intrigues politiques."],
  ["Claudia", "Épouse d’un sénateur, au sein d’un réseau d’influence."],
  ["Lucius Petronius", "Marchand romain et fournisseur militaire."],
  ["Gnaeus Sabinus", "Capitaine de transport maritime."],
], "fictional", "role_3", "fiction", "Personnages fictifs récurrents de la liste de casting; ne pas les présenter comme attestés.");

addCamp("Carthage", [
  ["Hamilcar Barca", "Général carthaginois; figure majeure du théâtre sicilien à partir de 247."],
  ["Hannibal Gisco", "Général carthaginois des premières opérations en Sicile; homonymes à distinguer."],
  ["Hannon", "Commandant carthaginois associé à la défense de Messine et aux opérations navales; identité à préciser."],
  ["Hasdrubal", "Général carthaginois en Sicile; identité et parenté à vérifier."],
  ["Xanthippe", "Mercenaire spartiate associé à la réorganisation de l’armée en Afrique en 255."],
  ["Adherbal", "Amiral et commandant carthaginois."],
  ["Hanno", "Commandant de la flotte carthaginoise aux îles Égates; homonymes à distinguer."],
], "historical", "role_1", "attested", "Vérifier l’identité des homonymes; ne pas faire de Hamilcar le commandant principal de toute la guerre.");

addCamp("Carthage", [
  ["Hanno le Grand", "Homme politique carthaginois influent; identité à préciser."],
  ["Gisco", "Officier et négociateur carthaginois; à distinguer des homonymes."],
  ["Carthalo", "Commandant carthaginois et chef d’opérations navales."],
  ["Hannibal le Rhodien", "Capitaine et navigateur carthaginois réputé."],
  ["Vodostar", "Commandant carthaginois associé à une désobéissance après une victoire; récit à vérifier."],
  ["Alexon", "Officier associé aux opérations carthaginoises."],
  ["Gesco", "Personnage associé aux négociations de paix de 241; identité à confirmer."],
], "historical", "role_2", "to_review", "Les identités, graphies et attributions doivent être vérifiées; homonymes conservés séparément si nécessaire.");

addCamp("Carthage", [
  ["Imilce", "Épouse d’Hamilcar dans la continuité fictionnelle du projet; vie privée peu documentée."],
  ["Mélqart", "Frère d’Hamilcar selon le canon du projet; nom et parenté à confirmer historiquement."],
  ["Sœur d’Hamilcar (à nommer)", "Personnage fictif à nommer, membre de la famille Barca dans le canon de travail."],
  ["Mari de la sœur d’Hamilcar (à nommer)", "Personnage fictif; lien politique et familial à développer."],
  ["Épouse de Hasdrubal (à développer)", "Personnage fictif; lien familial à vérifier avant écriture."],
  ["Épouse de Mélqart (à développer)", "Personnage fictif; lien familial à développer."],
], "fictional", "role_3", "fiction", "Famille et entourage à développer; les parentés incertaines sont des éléments du canon de travail, pas des faits établis.");

addCamp("Carthage", [
  ["Bomilcar", "Conseiller politique du conseil carthaginois; personnage fictionnel du projet."],
  ["Maharbal", "Officier de cavalerie et responsable des éclaireurs; personnage fictionnel du projet."],
  ["Abdosir", "Chef d’une unité d’infanterie; personnage fictionnel du projet."],
  ["Himilcon", "Commandant chargé des garnisons; personnage fictionnel du projet."],
  ["Mago", "Responsable des approvisionnements et des convois; personnage fictionnel du projet."],
  ["Baalhanno", "Chef de la surveillance portuaire; personnage fictionnel du projet."],
  ["Azrubaal", "Officier de renseignement; personnage fictionnel du projet."],
  ["Hiram", "Constructeur naval et ingénieur; personnage fictionnel du projet."],
  ["Bodmelqart", "Capitaine de flotte; personnage fictionnel du projet."],
  ["Mattan", "Marchand influent; personnage fictionnel du projet."],
  ["Sophonis", "Informatrice des familles marchandes; personnage fictionnel du projet."],
  ["Elissa", "Servante proche de la famille Barca, témoin d’intrigues; personnage fictionnel du projet."],
  ["Adonibaal", "Négociateur et intermédiaire diplomatique; personnage fictionnel du projet."],
  ["Baal-Eshmun", "Médecin militaire; personnage fictionnel du projet."],
  ["Abimilki", "Chef d’une unité de mercenaires; personnage fictionnel du projet."],
  ["Himilkat", "Responsable des messagers; personnage fictionnel du projet."],
], "fictional", "role_3", "fiction", "Personnages fictifs récurrents de la liste de casting; ne pas les confondre avec des homonymes historiques.");

addCamp("Sicile · Syracuse · Messine", [
  ["Hiéron II", "Roi de Syracuse, d’abord adversaire puis allié de Rome."],
  ["Hannibal, commandant de la garnison de Messine", "Commandant carthaginois de la crise initiale; identité exacte à distinguer des autres Hannibal."],
], "historical", "role_1", "to_review", "Garder les personnages distincts; vérifier titres, dates et identités.");
addCamp("Sicile · Syracuse · Messine", [
  ["Brutus", "Chef des Mamertins; personnage fictif du projet, environ 45 ans."],
  ["Caius", "Bras droit de Brutus; personnage fictif du projet, environ 45 ans."],
  ["Damiaspos", "Personnage associé à l’intrigue sicilienne du projet; statut à confirmer."],
  ["Marius", "Commandant d’une compagnie mamertine; personnage fictionnel du projet."],
  ["Drusus", "Chef de patrouille mamertine; personnage fictionnel du projet."],
  ["Nicanor", "Officier syracusain; personnage fictionnel du projet."],
  ["Philon", "Conseiller militaire de Hiéron II; personnage fictionnel du projet."],
  ["Timon", "Marchand grec de Messine; personnage fictionnel du projet."],
  ["Démétrios", "Capitaine de navire marchand; personnage fictionnel du projet."],
  ["Théano", "Informatrice dans les quartiers de Messine; personnage fictionnel du projet."],
  ["Myrto", "Membre d’une famille influente de Syracuse; personnage fictionnel du projet."],
  ["Lysandros", "Messager entre les cités grecques; personnage fictionnel du projet."],
  ["Agathon", "Médecin chargé des blessés; personnage fictionnel du projet."],
  ["Kallias", "Chef d’une unité de défense de la citadelle; personnage fictionnel du projet."],
  ["Eudoros", "Officier chargé des prisonniers; personnage fictionnel du projet."],
  ["Nikias", "Propriétaire d’entrepôts; personnage fictionnel du projet."],
  ["Philomène", "Personnage féminin lié aux intrigues des familles grecques; personnage fictionnel du projet."],
  ["Sosikles", "Passeur et guide du détroit; personnage fictionnel du projet."],
], "fictional", "role_3", "fiction", "Personnages ou statuts de la liste de casting à confirmer avant validation historique.");

export const SERIES_ONE_CAST = Object.freeze(cast);
