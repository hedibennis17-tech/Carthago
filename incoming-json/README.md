# Dépôt temporaire de fichiers JSON

Déposez ici le fichier JSON à analyser ou traiter.

Pour téléverser : ouvrez ce dossier sur GitHub, choisissez « Add file » puis « Upload files », et validez le commit sur la branche `data-inbox-upload`.

Ne fusionnez pas cette branche dans `main` : elle sert uniquement au transfert du fichier. Évitez d’y déposer des mots de passe, clés API ou données personnelles/sensibles.


Bro, là je comprends exactement ce que tu veux construire. Et en regardant ta capture, je vois que ton dashboard possède déjà une vraie structure de production : 18 rubriques, 424 fiches visibles, 250 scènes, 90 épisodes, 18 personnages, 11 armées et unités, 14 costumes, 17 accessoires et armes de scène, 7 navires et 14 références historiques.

Il ne faut surtout pas reconstruire ce dashboard ni remplacer ces modules.

Ce qui manque, c'est le cerveau qui relie le scénario à toute cette structure.

Tu veux pouvoir écrire une scène normalement, comme un scénariste, et que CARTHAGO ONE analyse le texte, reconnaisse les éléments de production et les distribue automatiquement dans les bonnes rubriques.

C'est un système de dépouillement intelligent de scénario, relié à un storyboard et à une base de production centrale.

Et il faut une règle essentielle : une information extraite du scénario doit être enregistrée une seule fois, reliée à la scène et à son épisode, puis réutilisée dans tous les modules concernés sans créer de doublons.

### Le nouveau module : Scénario + Storyboard + dépouillement automatique

CARTHAGO ONE — SCRIPT STUDIO

Module à intégrer

Scénario

Écriture, dialogues, scènes, versions.

Storyboard

Plans, cadrages, mouvements et images.

Dépouillement intelligent

Extraction automatique des éléments de production.

Synchronisation

Distribution dans les 18 rubriques existantes.

Voici le prompt JSON complet à donner à Manus.

```json

{
  "project": "CARTHAGO ONE",
  "module_name": "SCRIPT STUDIO - STORYBOARD - INTELLIGENT PRODUCTION BREAKDOWN",
  "priority": "CRITICAL",
  "operation": "INTEGRATE_INTO_EXISTING_ADMIN_DASHBOARD",
  "objective": "Créer un véritable studio professionnel d'écriture de scénarios, de storyboard et de dépouillement automatique, directement connecté à toutes les rubriques existantes du backend CARTHAGO ONE.",

  "existing_dashboard": {
    "instruction": "Conserver le dashboard actuel. Ne pas le remplacer, ne pas le simplifier et ne pas supprimer les modules existants.",
    "observed_structure": {
      "visible_records": 424,
      "modules": 18,
      "series": 3,
      "episodes": 90,
      "scenes": 250,
      "characters": 18,
      "casting_and_extras": 0,
      "armies_and_units": 11,
      "costumes_and_continuity": 14,
      "props_and_scene_weapons": 17,
      "technical_equipment": 0,
      "ships_and_fleet": 7,
      "sets_and_construction": 0,
      "locations_and_logistics": 0,
      "crew_and_departments": 0,
      "scheduling_and_call_sheets": 0,
      "budget_and_expenses": 0,
      "historical_library": 14,
      "safety_and_inspections": 0,
      "authorizations_and_documents": 0
    },
    "note": "Ces nombres sont les valeurs visibles dans la capture fournie. Les relire depuis la base réelle avant toute modification. Ne pas les remplacer par des données fictives.",
    "existing_modules": [
      "Vue d'ensemble",
      "Séries",
      "Épisodes",
      "Scènes",
      "Personnages",
      "Casting & figurants",
      "Armées & unités",
      "Costumes & continuité",
      "Accessoires & armes de scène",
      "Matériel technique",
      "Flotte & navires",
      "Décors & constructions",
      "Lieux & logistique",
      "Équipe & métiers",
      "Planning & feuilles de service",
      "Budgets & dépenses",
      "Bibliothèque historique",
      "Sécurité & inspections",
      "Autorisations & documents"
    ]
  },

  "new_navigation": {
    "parent": "Production",
    "new_modules": [
      {
        "id": "SCRIPT_STUDIO",
        "name": "Scénarios & écriture",
        "icon": "file-pen-line"
      },
      {
        "id": "STORYBOARD",
        "name": "Storyboard & plans",
        "icon": "clapperboard"
      },
      {
        "id": "SCRIPT_BREAKDOWN",
        "name": "Dépouillement automatique",
        "icon": "scan-text"
      },
      {
        "id": "PRODUCTION_SYNC",
        "name": "Synchronisation production",
        "icon": "workflow"
      }
    ]
  },

  "script_studio": {
    "description": "Éditeur professionnel pour écrire et gérer les scénarios des 90 épisodes.",
    "features": [
      "Créer un scénario par épisode.",
      "Écrire directement dans un éditeur professionnel.",
      "Importer un scénario DOCX, PDF ou TXT.",
      "Enregistrer automatiquement les modifications.",
      "Sauvegarder les versions successives.",
      "Comparer deux versions.",
      "Restaurer une ancienne version.",
      "Numérotation automatique des scènes.",
      "Reconnaissance des en-têtes de scène.",
      "Reconnaissance des dialogues.",
      "Reconnaissance des indications de jeu.",
      "Reconnaissance des mouvements de caméra.",
      "Reconnaissance des indications sonores.",
      "Reconnaissance des transitions.",
      "Reconnaissance des personnages.",
      "Reconnaissance des lieux.",
      "Gestion des notes du scénariste.",
      "Gestion des notes du réalisateur.",
      "Gestion des notes historiques.",
      "Gestion des annotations de production.",
      "Export PDF du scénario.",
      "Export DOCX du scénario.",
      "Export TXT du scénario."
    ],
    "script_format": {
      "scene_heading": "SCÈNE 1 EXT. CHAMP DE BATAILLE - JOUR",
      "action": "Description de l'action et de l'environnement.",
      "camera_direction": "PLAN DRONE, STEADICAM, GROS PLAN, TRAVELLING.",
      "sound_direction": "SON DISTINCTIF, AMBIANCE, MUSIQUE, SILENCE.",
      "character_cue": "NOM DU PERSONNAGE",
      "dialogue": "Texte prononcé par le personnage.",
      "parenthetical": "(Voix rauque), (Impressionné), (CONT).",
      "transition": "FONDU ENCHAÎNÉ, COUPURE, FONDU AU NOIR."
    },
    "scene_fields": [
      "scene_number",
      "series_id",
      "episode_id",
      "script_id",
      "scene_heading",
      "interior_exterior",
      "location",
      "sub_location",
      "time_of_day",
      "historical_date",
      "action",
      "dialogue",
      "characters",
      "camera_directions",
      "sound_directions",
      "transitions",
      "estimated_duration",
      "storyboard_id",
      "breakdown_status",
      "production_status"
    ]
  },

  "storyboard": {
    "description": "Créer un espace visuel de préparation de chaque scène, avec une suite de plans et de cases de storyboard.",
    "features": [
      "Créer un storyboard par scène.",
      "Créer plusieurs cases par scène.",
      "Associer chaque case à un numéro de plan.",
      "Afficher une miniature ou une illustration de référence.",
      "Ajouter une description visuelle.",
      "Définir le cadrage.",
      "Définir le mouvement de caméra.",
      "Définir la durée estimée du plan.",
      "Définir le personnage visible.",
      "Définir le décor.",
      "Définir les accessoires visibles.",
      "Définir les effets visuels.",
      "Définir les effets spéciaux.",
      "Définir les indications sonores.",
      "Ajouter des annotations du réalisateur.",
      "Déplacer les cases par glisser-déposer.",
      "Réorganiser les plans.",
      "Associer les cases aux scènes.",
      "Exporter le storyboard en PDF."
    ],
    "shot_types": [
      "Plan général",
      "Plan d'ensemble",
      "Plan moyen",
      "Plan américain",
      "Plan rapproché",
      "Gros plan",
      "Très gros plan",
      "Plan subjectif",
      "Plan aérien",
      "Plan de drone",
      "Plan de réaction",
      "Plan de transition"
    ],
    "camera_movements": [
      "Fixe",
      "Panoramique",
      "Travelling avant",
      "Travelling arrière",
      "Travelling latéral",
      "Steadicam",
      "Caméra portée",
      "Grue",
      "Drone",
      "Zoom",
      "Rotation",
      "Suivi de personnage"
    ],
    "storyboard_record": [
      "id",
      "scene_id",
      "shot_number",
      "image_reference",
      "visual_description",
      "camera_angle",
      "shot_type",
      "camera_movement",
      "lens_notes",
      "estimated_duration",
      "characters",
      "location",
      "props",
      "costumes",
      "sound",
      "vfx",
      "director_notes",
      "approval_status"
    ],
    "image_policy": "Les images de référence peuvent être des photographies, des références historiques, des illustrations autorisées ou des créations visuelles clairement identifiées. Ne jamais présenter une illustration comme une preuve historique."
  },

  "intelligent_script_parser": {
    "name": "CARTHAGO ONE INTELLIGENT BREAKDOWN ENGINE",
    "priority": "HIGHEST",
    "description": "Analyser le texte complet du scénario et extraire automatiquement toutes les informations utiles à la préparation et à la production.",
    "trigger_events": [
      "After script save",
      "After scene creation",
      "After scene modification",
      "After script import",
      "Manual reanalysis"
    ],
    "processing": [
      "Lire le texte du scénario.",
      "Identifier les scènes.",
      "Séparer les scènes automatiquement.",
      "Reconnaître les lieux.",
      "Reconnaître les espaces intérieurs et extérieurs.",
      "Reconnaître les périodes de la journée.",
      "Reconnaître les dates historiques.",
      "Reconnaître les personnages.",
      "Reconnaître les dialogues.",
      "Reconnaître les figurants.",
      "Reconnaître les soldats.",
      "Reconnaître les gardes et les groupes de sécurité représentés dans la fiction.",
      "Reconnaître les armées et les unités.",
      "Reconnaître les costumes.",
      "Reconnaître les armes et accessoires.",
      "Reconnaître les équipements techniques.",
      "Reconnaître les animaux.",
      "Reconnaître les navires.",
      "Reconnaître les véhicules et moyens de transport.",
      "Reconnaître les décors.",
      "Reconnaître les constructions.",
      "Reconnaître les objets manipulés.",
      "Reconnaître les mouvements de caméra.",
      "Reconnaître les plans.",
      "Reconnaître les effets sonores.",
      "Reconnaître la musique.",
      "Reconnaître les effets visuels.",
      "Reconnaître les effets spéciaux.",
      "Reconnaître les scènes de bataille.",
      "Reconnaître les besoins de cascade et de coordination spécialisée.",
      "Identifier les départements responsables.",
      "Calculer les besoins de production lorsque les données le permettent."
    ],
    "extraction_rule": "Ne pas traiter chaque mot comme une fiche indépendante. Extraire chaque entité, chaque occurrence, chaque relation et chaque besoin de production en conservant son contexte dans le scénario.",
    "output": "Structured production breakdown connected to the existing database."
  },

  "automatic_category_mapping": {
    "rules": [
      {
        "detected": "Character names and speaking roles",
        "destination": "Personnages",
        "additional_destinations": [
          "Casting & figurants",
          "Costumes & continuité",
          "Équipe & métiers"
        ]
      },
      {
        "detected": "Soldiers, Roman troops, Carthaginian troops, Greek phalanxes, mercenaries",
        "destination": "Armées & unités",
        "additional_destinations": [
          "Casting & figurants",
          "Costumes & continuité",
          "Accessoires & armes de scène"
        ]
      },
      {
        "detected": "Helmets, swords, shields, armor, spears, bows and other props",
        "destination": "Accessoires & armes de scène",
        "additional_destinations": [
          "Costumes & continuité",
          "Sécurité & inspections",
          "Budgets & dépenses"
        ]
      },
      {
        "detected": "Tunics, armor, cloaks, sandals, helmets worn as costume components",
        "destination": "Costumes & continuité",
        "additional_destinations": [
          "Personnages",
          "Casting & figurants"
        ]
      },
      {
        "detected": "Triremes, quinqueremes, naval vessels, ships, boats",
        "destination": "Flotte & navires",
        "additional_destinations": [
          "Armées & unités",
          "Accessoires & armes de scène",
          "Décors & constructions",
          "Budgets & dépenses"
        ]
      },
      {
        "detected": "Horses, elephants, mules, donkeys and other animals",
        "destination": "Casting & figurants",
        "additional_destinations": [
          "Lieux & logistique",
          "Sécurité & inspections",
          "Budgets & dépenses"
        ],
        "special_rule": "Créer ou relier une fiche dans le registre des animaux du système. Ne pas classer un animal comme acteur humain."
      },
      {
        "detected": "INT, EXT, battlefield, city, room, palace, harbor, camp, street",
        "destination": "Lieux & logistique",
        "additional_destinations": [
          "Décors & constructions",
          "Planning & feuilles de service"
        ]
      },
      {
        "detected": "Room, chamber, senate hall, house, tent, palace interior",
        "destination": "Décors & constructions",
        "additional_destinations": [
          "Lieux & logistique",
          "Accessoires & armes de scène"
        ]
      },
      {
        "detected": "Drone, camera, Steadicam, tracking shot, close-up, lens",
        "destination": "Matériel technique",
        "additional_destinations": [
          "Équipe & métiers",
          "Planning & feuilles de service"
        ]
      },
      {
        "detected": "Sound, music, cries, waves, birds, silence, footsteps",
        "destination": "Matériel technique",
        "additional_destinations": [
          "Équipe & métiers",
          "Postproduction"
        ]
      },
      {
        "detected": "Battle, fire, blood effects, falls, combat scenes, stunts",
        "destination": "Sécurité & inspections",
        "additional_destinations": [
          "Armées & unités",
          "Accessoires & armes de scène",
          "Matériel technique",
          "Budgets & dépenses"
        ]
      },
      {
        "detected": "Historical dates, historical figures, ancient events, military equipment",
        "destination": "Bibliothèque historique",
        "additional_destinations": [
          "Personnages",
          "Armées & unités",
          "Costumes & continuité"
        ]
      },
      {
        "detected": "Filming permissions, contracts, authorizations and documents",
        "destination": "Autorisations & documents"
      },
      {
        "detected": "Scene dates, day/night, shooting order, actor availability",
        "destination": "Planning & feuilles de service"
      }
    ]
  },

  "entity_recognition": {
    "characters": {
      "extract": [
        "Character name",
        "Age",
        "Physical description",
        "Emotional state",
        "Dialogue",
        "Actions",
        "Scene appearances",
        "Costume requirements",
        "Props used",
        "Relationships"
      ],
      "rule": "Match existing character records first. Create a new draft record only when no reliable match exists."
    },
    "extras_and_groups": {
      "extract": [
        "Crowds",
        "Soldiers",
        "Guards",
        "Civilians",
        "Prisoners",
        "Sailors",
        "Merchants",
        "Military formations",
        "Background performers"
      ],
      "rule": "Create a requirement by scene and category. Do not invent exact quantities when the script does not specify them."
    },
    "locations": {
      "extract": [
        "Country",
        "Region",
        "City",
        "Battlefield",
        "River",
        "Harbor",
        "Room",
        "Palace",
        "Street",
        "Interior",
        "Exterior",
        "Day",
        "Night"
      ],
      "rule": "Distinguish historical location, physical filming location and constructed set."
    },
    "costumes": {
      "extract": [
        "Character clothing",
        "Military clothing",
        "Armor",
        "Helmet",
        "Cloak",
        "Footwear",
        "Accessories",
        "Damage",
        "Blood effects",
        "Continuity changes"
      ]
    },
    "props": {
      "extract": [
        "Helmet",
        "Sword",
        "Shield",
        "Gold",
        "Letter",
        "Scroll",
        "Furniture",
        "Table",
        "Chair",
        "Standard",
        "Military equipment",
        "Objects touched or carried"
      ]
    },
    "animals": {
      "extract": [
        "War elephants",
        "Horses",
        "Cavalry horses",
        "Mules",
        "Donkeys",
        "Other animals"
      ]
    },
    "camera": {
      "extract": [
        "Drone",
        "Steadicam",
        "POV",
        "Close-up",
        "Wide shot",
        "Tracking shot",
        "Camera movement",
        "Shot duration"
      ]
    },
    "sound": {
      "extract": [
        "Dialogue",
        "Ambient sound",
        "Distinctive sound",
        "Music",
        "Silence",
        "Sound effects",
        "Postproduction audio"
      ]
    }
  },

  "automatic_workflow": {
    "step_1": {
      "name": "Write",
      "action": "The writer creates or modifies a scene in Script Studio."
    },
    "step_2": {
      "name": "Analyze",
      "action": "The parser identifies scenes, characters, locations, actions, props, costumes, animals, ships, camera directions and technical requirements."
    },
    "step_3": {
      "name": "Structure",
      "action": "The system transforms extracted information into structured records and relationships."
    },
    "step_4": {
      "name": "Match",
      "action": "The system searches existing database records and identifies duplicates."
    },
    "step_5": {
      "name": "Classify",
      "action": "Every recognized element is assigned to its correct existing production category."
    },
    "step_6": {
      "name": "Review",
      "action": "The user sees the extracted data, confidence levels, proposed new records and uncertain classifications."
    },
    "step_7": {
      "name": "Approve",
      "action": "Approved records are saved and connected to the corresponding modules."
    },
    "step_8": {
      "name": "Synchronize",
      "action": "All modules display the updated information through shared database relationships."
    },
    "step_9": {
      "name": "Storyboard",
      "action": "The shot breakdown is transferred to the storyboard and production planning tools."
    }
  },

  "automatic_synchronization": {
    "principle": "ONE CENTRAL RECORD - MULTIPLE MODULE VIEWS",
    "rules": [
      "Do not create a separate character record for each scene.",
      "Do not create duplicate weapons when the same weapon already exists.",
      "Do not create duplicate costumes for repeated appearances.",
      "Do not create duplicate ships for repeated scene references.",
      "Link every occurrence to its original scene.",
      "Link every scene to its episode and series.",
      "Link every resource to the appropriate production department.",
      "Store occurrence-level requirements separately from master inventory records.",
      "Keep the original script text unchanged unless the writer edits it.",
      "When a scene changes, compare the new extraction with the previous extraction.",
      "Add newly detected requirements.",
      "Update modified requirements.",
      "Flag removed requirements for review.",
      "Never automatically delete a resource or historical record because a word was removed from the scenario."
    ],
    "example": {
      "script_occurrence": "GROS PLAN sur Appius ramassant un casque grec au cimier brisé.",
      "master_record": "Greek helmet - production prop",
      "links": [
        "Scene 1",
        "Episode 1",
        "Series 1",
        "Character Appius Claudius",
        "Props department",
        "Costume and continuity department",
        "Storyboard shot"
      ],
      "inventory_action": "Create a reservation requirement, not a new physical inventory item if an existing matching helmet is already registered."
    }
  },

  "review_interface": {
    "name": "BREAKDOWN REVIEW CENTER",
    "description": "Before finalizing extracted production data, show a review screen grouped by category.",
    "sections": [
      "Scenes detected",
      "Characters detected",
      "Casting requirements",
      "Armies and units detected",
      "Costumes detected",
      "Weapons and props detected",
      "Ships detected",
      "Animals detected",
      "Locations detected",
      "Sets detected",
      "Camera requirements",
      "Sound requirements",
      "Technical equipment",
      "Stunts and safety",
      "Historical references",
      "Planning requirements"
    ],
    "actions": [
      "Approve all verified items",
      "Approve selected items",
      "Edit extracted information",
      "Merge with existing record",
      "Create new record",
      "Mark as uncertain",
      "Reject incorrect extraction",
      "Assign department",
      "Assign responsible person"
    ],
    "confidence": [
      "High confidence",
      "Medium confidence",
      "Low confidence",
      "Needs human verification"
    ]
  },

  "example_analysis": {
    "input": "SCÈNE 1 EXT. CHAMP DE BATAILLE - SUD DE L'ITALIE - JOUR. PLAN DRONE. Vue large sur le champ de bataille. Boucliers romains brisés, armures grecques écrasées. Cris de mouettes, bruit des vagues. STEADICAM. On suit le jeune MARCUS (20 ans). APPIUS CLAUDIUS (50 ans, visage cicatrisé) le rejoint. Gros plan sur Appius ramassant un casque grec au cimier brisé. Des trières carthaginoises aux voiles pourpres naviguent au large.",

    "expected_extraction": {
      "scene": {
        "number": 1,
        "interior_exterior": "EXT",
        "location": "Champ de bataille",
        "region": "Sud de l'Italie",
        "time_of_day": "Jour"
      },
      "characters": [
        {
          "name": "Marcus",
          "age": 20,
          "role": "Character",
          "scene_id": "SCENE_1"
        },
        {
          "name": "Appius Claudius",
          "age": 50,
          "description": "Visage cicatrisé",
          "role": "Character",
          "scene_id": "SCENE_1"
        }
      ],
      "armies_and_units": [
        {
          "name": "Roman troops",
          "requirement": "Broken shields and battlefield remains"
        },
        {
          "name": "Greek troops",
          "requirement": "Damaged armor and battlefield remains"
        },
        {
          "name": "Carthaginian naval crew",
          "requirement": "Crew required if visible in the shot"
        }
      ],
      "costumes": [
        {
          "name": "Marcus costume",
          "character": "Marcus"
        },
        {
          "name": "Appius Claudius costume",
          "character": "Appius Claudius"
        },
        {
          "name": "Roman armor and costume references",
          "use": "Battlefield remains"
        },
        {
          "name": "Greek armor and costume references",
          "use": "Battlefield remains"
        }
      ],
      "props": [
        {
          "name": "Broken Roman shields",
          "category": "Props and scene weapons"
        },
        {
          "name": "Broken Greek armor",
          "category": "Props and scene weapons"
        },
        {
          "name": "Greek helmet with broken crest",
          "category": "Props and scene weapons",
          "action": "Handled by Appius Claudius"
        }
      ],
      "fleet": [
        {
          "name": "Carthaginian triremes",
          "quantity": null,
          "visual_description": "Purple sails",
          "visibility": "Offshore background",
          "category": "Fleet and ships"
        }
      ],
      "locations_and_sets": [
        "Southern Italian battlefield",
        "Coastal environment",
        "Sea background"
      ],
      "technical_requirements": [
        "Drone shot",
        "Steadicam",
        "Close-up",
        "Aerial tracking shot"
      ],
      "sound_requirements": [
        "Seagulls",
        "Waves",
        "Heavy battlefield silence"
      ],
      "storyboard_shots": [
        "Wide aerial battlefield shot",
        "Steadicam following Marcus",
        "Close-up of Appius picking up helmet",
        "Aerial shot following Appius's gaze toward the sea",
        "Close-up of Marcus's expression"
      ]
    }
  },

  "full_script_processing": {
    "instruction": "Analyser toutes les scènes du scénario fourni, et non uniquement la première scène.",
    "expected": [
      "SCÈNE 1 : extraction complète",
      "SCÈNE 2 : extraction complète",
      "SCÈNE 3 : extraction complète",
      "SCÈNE 4 : extraction complète",
      "SCÈNE 5 : extraction complète"
    ],
    "scene_2_examples": [
      "Messine",
      "Nuit",
      "Flammes",
      "Pillage",
      "Ruelles",
      "Caius",
      "Vieil homme",
      "Prince syracusain",
      "Or",
      "Lame",
      "Effet de sang sur caméra",
      "Brutus",
      "Figurants",
      "Garde ou groupe de pillards",
      "Steadicam",
      "POV",
      "Gros plan",
      "Musique menaçante",
      "Effets spéciaux"
    ],
    "scene_3_examples": [
      "Fleuve Longanus",
      "Jour",
      "Phalanges syracusaines",
      "Mamertins",
      "Hiéron II",
      "Char",
      "Cavalerie ou attelage si confirmé par le scénario",
      "Combat",
      "Figurants militaires",
      "Caius",
      "Brutus",
      "Effets de combat",
      "Coordination de cascades",
      "Costumes militaires",
      "Armes et accessoires"
    ],
    "scene_4_examples": [
      "Murs de Messine",
      "Jour",
      "Flèches",
      "Hiéron",
      "Siège",
      "Défenses de la ville",
      "Défenseurs",
      "Matériel de siège si mentionné ou confirmé"
    ],
    "scene_5_examples": [
      "Curie de Rome",
      "Intérieur",
      "Jour",
      "Appius Claudius",
      "Assemblée",
      "Tribune",
      "Mobilier",
      "Décor institutionnel",
      "Figurants politiques",
      "Costumes civils romains",
      "Son de foule",
      "Accessoires de scène"
    ]
  },

  "historical_validation": {
    "enabled": true,
    "description": "Le système doit signaler les incohérences historiques possibles sans modifier automatiquement le scénario.",
    "checks": [
      "Personnage associé à une période incorrecte.",
      "Personnage présenté comme vivant après sa mort historique.",
      "Grade ou fonction militaire non attesté.",
      "Arme non compatible avec la période.",
      "Type de navire non compatible avec la période.",
      "Événement associé à une mauvaise guerre punique.",
      "Lieu ou événement chronologiquement incohérent.",
      "Costume ou équipement anachronique.",
      "Relation historique non documentée."
    ],
    "rules": [
      "Conserver le texte original.",
      "Présenter une alerte séparée.",
      "Afficher la source lorsqu'une vérification est effectuée.",
      "Distinguer erreur confirmée, question historique et débat scientifique.",
      "Demander une validation humaine avant toute correction du scénario."
    ]
  },

  "database_requirements": {
    "principle": "All script and storyboard data must be connected to the existing central database.",
    "new_entities": [
      "Script",
      "ScriptVersion",
      "ScriptScene",
      "SceneCharacter",
      "SceneLocation",
      "SceneResource",
      "SceneCostumeRequirement",
      "ScenePropRequirement",
      "SceneArmyRequirement",
      "SceneShipRequirement",
      "SceneAnimalRequirement",
      "SceneTechnicalRequirement",
      "SceneSoundRequirement",
      "SceneSafetyRequirement",
      "SceneBreakdown",
      "SceneBreakdownOccurrence",
      "Storyboard",
      "StoryboardPanel",
      "StoryboardShot",
      "ScriptAnnotation",
      "ParserJob",
      "ParserResult",
      "ExtractionReview",
      "ExtractionApproval",
      "ProductionDependency"
    ],
    "required_relationships": [
      "Script belongs to Episode.",
      "Episode belongs to Series.",
      "Script contains Scenes.",
      "Scene belongs to Episode.",
      "Scene contains Characters.",
      "Scene contains Props.",
      "Scene contains Costume Requirements.",
      "Scene contains Army Requirements.",
      "Scene contains Location Requirements.",
      "Scene contains Technical Requirements.",
      "Scene contains Sound Requirements.",
      "Scene contains Storyboard Panels.",
      "Storyboard Panel belongs to Scene.",
      "Every occurrence points to its source text and scene.",
      "Every extracted record can link to an existing master record.",
      "Every production requirement links to a responsible department."
    ]
  },

  "parser_engine_technical": {
    "architecture": [
      "Use a structured screenplay parser for scene headings, dialogue, action and transitions.",
      "Use NLP or an AI extraction service for contextual entities and production requirements.",
      "Use controlled vocabularies for categories and departments.",
      "Use database matching before creating new records.",
      "Store extraction results as structured JSON.",
      "Validate the extraction against database schemas.",
      "Use asynchronous jobs for long scripts.",
      "Display parser status and errors.",
      "Keep the original text and extraction version linked."
    ],
    "data_provenance": [
      "Original text",
      "Script version",
      "Scene ID",
      "Text start position",
      "Text end position",
      "Extracted entity",
      "Category",
      "Confidence score",
      "Parser version",
      "Review status"
    ],
    "important": "A parser must not invent exact quantities, dimensions, costs, equipment, personnel or assignments that are not supported by the scenario. Mark missing values as unknown."
  },

  "user_experience": {
    "main_screen": "Three-panel script workspace",
    "panels": [
      {
        "name": "Left panel",
        "content": [
          "Series selector",
          "Episode selector",
          "Scene list",
          "Scene status",
          "Script outline"
        ]
      },
      {
        "name": "Center panel",
        "content": [
          "Script editor",
          "Scene heading",
          "Action",
          "Character names",
          "Dialogues",
          "Annotations",
          "Autosave"
        ]
      },
      {
        "name": "Right panel",
        "content": [
          "Automatic extraction",
          "Characters",
          "Costumes",
          "Props",
          "Weapons",
          "Armies",
          "Ships",
          "Animals",
          "Locations",
          "Camera",
          "Sound",
          "Departments",
          "Historical alerts"
        ]
      }
    ],
    "secondary_views": [
      "Storyboard",
      "Scene breakdown",
      "Production requirements",
      "Department assignments",
      "Scene continuity",
      "Historical validation"
    ]
  },

  "synchronization_and_performance": {
    "rules": [
      "Autosave the scenario without losing text.",
      "Do not run a complete parser for every keystroke.",
      "Use a short debounce or analyze after save.",
      "Allow manual analysis at any time.",
      "Allow analysis of one scene or the entire episode.",
      "Process large scripts in background jobs.",
      "Prevent duplicate parser jobs for the same script version.",
      "Show processing progress.",
      "Preserve the last successful extraction.",
      "Allow retry after an error.",
      "Use transactional database writes when approving a breakdown.",
      "Refresh affected module views after approval."
    ]
  },

  "security_and_permissions": {
    "roles": [
      "Super Administrator",
      "Executive Producer",
      "Producer",
      "Writer",
      "Director",
      "Assistant Director",
      "Production Manager",
      "Storyboard Artist",
      "Historian",
      "Department Manager",
      "Read Only"
    ],
    "rules": [
      "Only authorized users may edit scripts.",
      "Only authorized users may approve extracted production data.",
      "Historical validation must have its own permission.",
      "Budget and personnel information must be protected.",
      "Record every approval and important modification."
    ]
  },

  "implementation_order": [
    "Inspect all existing production modules and database structures.",
    "Identify the existing 250 scene records and preserve them.",
    "Map the existing 18 production categories.",
    "Design the script and storyboard database relationships.",
    "Build Script Studio.",
    "Build scene parser.",
    "Build automatic production breakdown.",
    "Build review and approval interface.",
    "Connect extracted data to existing modules.",
    "Build storyboard editor.",
    "Implement synchronization and version comparison.",
    "Test the complete five-scene example.",
    "Test duplicate prevention.",
    "Test saving and reopening scripts.",
    "Test that each category receives the correct records.",
    "Deploy only after backup and validation."
  ],

  "acceptance_tests": [
    "Create a script for an existing episode.",
    "Paste the five example scenes.",
    "Save the script.",
    "Automatically identify all five scenes.",
    "Extract the characters from every scene.",
    "Extract the locations and day/night information.",
    "Extract costumes and props.",
    "Extract military units and extras requirements.",
    "Extract the ships and animals when mentioned.",
    "Extract technical camera requirements.",
    "Extract sound and music requirements.",
    "Create storyboard shots from camera directions.",
    "Show all extraction results before approval.",
    "Approve the results.",
    "Verify that characters appear in Personnages.",
    "Verify that military units appear in Armées & unités.",
    "Verify that costumes appear in Costumes & continuité.",
    "Verify that props appear in Accessoires & armes de scène.",
    "Verify that ships appear in Flotte & navires.",
    "Verify that locations appear in Lieux & logistique.",
    "Verify that sets appear in Décors & constructions.",
    "Verify that camera and sound requirements appear in Matériel technique.",
    "Verify that scheduling requirements appear in Planning & feuilles de service.",
    "Verify that safety requirements appear in Sécurité & inspections.",
    "Modify the script and reanalyze it.",
    "Verify that existing records are updated or linked instead of duplicated.",
    "Verify that removed words do not automatically delete inventory records.",
    "Verify that the original script can be restored."
  ],

  "final_instruction": "The goal is not merely to create a screenplay editor. The goal is to make the screenplay the central source of production information for CARTHAGO ONE. Every scene must be able to generate its own structured production requirements, connect them to the existing modules, and feed the storyboard, departments, inventory, schedule, budget, safety and continuity systems. Build a real working integrated system, not a static mockup. Preserve all existing data and obtain approval before destructive changes or production deployment."
}
```

### Voilà comment ton exemple doit fonctionner concrètement

Prenons ta première scène. Tu écris :

> GROS PLAN sur Appius ramassant un casque grec au cimier brisé.

Le système doit automatiquement faire ceci :

Extraction de la scène 1

Exemple attendu

TEXTE DÉTECTÉ

Appius ramasse un casque grec au cimier brisé.

* Personnages

    Appius Claudius → fiche personnage existante ou proposition de nouvelle fiche.

* Accessoires & armes de scène

    Casque grec au cimier brisé → fiche accessoire et besoin pour cette scène.

* Costumes & continuité

    État visuel du casque et continuité de l'accessoire.

* Storyboard

    Gros plan → Appius ramasse le casque.

* Département accessoires

    Préparation, disponibilité, réservation et responsable.

* Planning

    Besoin de l'accessoire pour la scène 1.

Une seule fiche casque, plusieurs relations de production.

Et lorsqu'il détecte les trières carthaginoises, il alimente la rubrique Flotte & navires, les besoins de décor maritime, le storyboard et les ressources techniques. Il ne crée pas sept navires simplement parce que le mot « navire » est répété sept fois.

### Une fonctionnalité supplémentaire que je te recommande absolument

Le dépouillement comparatif entre versions.

Imaginons que tu modifies la scène 1 et que tu remplaces les trières par des quinquérèmes. CARTHAGO ONE doit :

* Détecter le changement.

* Conserver la version précédente du scénario.

* Signaler la modification navale.

* Mettre à jour le besoin de production.

* Conserver l'historique des accessoires et des réservations.

* Mettre à jour le storyboard concerné.

* Signaler les éventuelles conséquences budgétaires ou de planning.

Et une dernière chose : ton exemple contient des références historiques à vérifier, notamment l'identité et la chronologie d'Appius Claudius. Le système doit signaler ce type de question à l'historien sans réécrire ton dialogue à ta place.

Le résultat recherché, bro : tu écris une scène, CARTHAGO ONE comprend ce qu'il faut préparer pour la tourner. C'est exactement ce lien entre écriture et production qui peut rendre ton système particulièrement puissant.





------------------‐-----------------------------------------------------------------------------------------------------
Oui bro ! Et j'ai trouvé quelque chose de particulièrement intéressant pour CARTHAGO ONE : des solutions gratuites et open source qui peuvent transformer ton scénario en storyboard avec l'intelligence artificielle.

Mais je veux distinguer deux choses : une application gratuite à installer, et une API gratuite que ton backend peut appeler. Les API de génération d'images hébergées gratuitement et sans limite sont très rares.

### Les 3 solutions que je retiendrais

![AI-Deate](https://images.openai.com/static-rsc-4/YpuSxOoUZPGM7EJI34LeaIjDH3B8QoKmoSFoNwp93MBbyXmKyUoo6V4TWs2arq9W-aolDtq5jiSEZADMxTcWDvgrNz9W7_pgJswJNO6tooOW1l38JBejat52LlYzA-yGkd0xfdp6-Ht0ggmjhtLy7QpEfOY9godujcv5JMNhLwYtx0bijYnqMKZDUr8PbtcA?purpose=fullsize)

1\. StoryBored

Mon premier choix

Gratuit · Open source · MIT

* Transforme un scénario en scènes et en plans.

* Génère plusieurs images par plan.

* Permet de créer des personnages récurrents avec des références LoRA.

* Produit des animatiques vidéo MP4.

* Peut analyser un scénario avec un LLM compatible OpenAI.

[Code source et installation](https://github.com/storybored-app/storybored?utm_source=chatgpt.com)

Il utilise ComfyUI en arrière-plan et peut fonctionner avec Ollama en local. GitHub

![Une version « desktop » de ComfyUI (interface nodale pour IA) est disponible en version Beta à cette adresse :
https://lnkd.in/eKnB2wmH | Etienne Mineur](https://images.openai.com/static-rsc-4/ODgUr8SPv2Ix01KDu_cUCaiSg-y416NPaUmlZahDyDgkxm6S2hHlLg9AITBuVP2usDaBKkEe8Hjv0MR1R0xGmUiCkI40Z1JDhmKwM5hKoXlG7U2nk5T5mez6peTcCIaUptz9An2a0en-ptaLyRyMMjdaFCIRFlqwdb8ukIjKmb_UdB9XGFHdoTffF92UfV9z?purpose=fullsize)

2\. ComfyUI

Moteur API gratuit en local

Open source · Auto-hébergé

* Génération des images de storyboard.

* Références de personnages et de costumes.

* Contrôle des cadrages et compositions.

* Workflows personnalisés.

* API HTTP et WebSocket pour connecter ton backend.

[Code source](https://github.com/Comfy-Org/ComfyUI?utm_source=chatgpt.com)

· [Documentation](https://docs.comfy.org/?utm_source=chatgpt.com)

L'API locale permet de soumettre des workflows et de récupérer les résultats. ComfyUI +1

![Ollama Training Online with Certification Course](https://images.openai.com/static-rsc-4/PEsjQ1abeNh_xe-CFWQ-qQDRZIhA4F_ZJved2PqEGN9Wd5QaoF64hcCc54CsQaVXKwXX_p_7PquPb_qxJ4kNzn8GFGq5vK4TNMmkABsbWAWKZ2tM5qiAPbjl5gJft-KRTnnBcoE8GaXPQ2JwSWNmKfrae6bdN9LiBFoWrKUuHE0QK7ecS8ig8cvysGDPOnT5?purpose=fullsize)

3\. Ollama

Gratuit en local

Open source · Pas de facturation par requête locale

* Comprend le scénario.

* Identifie personnages, lieux, actions et plans.

* Transforme le texte en descriptions structurées.

* Peut alimenter automatiquement le storyboard.

[Site officiel](https://ollama.com/?utm_source=chatgpt.com)

· [Code source](https://github.com/ollama/ollama?utm_source=chatgpt.com)

StoryBored documente son intégration avec Ollama. GitHub

### Comment je les connecterais à CARTHAGO ONE

CARTHAGO ONE — Scénario

Tu écris les cinq scènes de ton épisode.

Ollama — Intelligence narrative

Analyse le texte, identifie les plans et prépare les descriptions.

ComfyUI — Génération visuelle

Génère les images des plans à partir des descriptions et références.

CARTHAGO ONE — Storyboard

Cases, images, personnages, cadrages, durées, annotations et validation.

### Attention aux coûts

* Les logiciels et modèles open source peuvent être gratuits.

* Il faut toutefois un ordinateur ou serveur suffisamment puissant pour générer les images.

* Un GPU hébergé dans le cloud peut coûter de l'argent.

* Les API hébergées ne sont pas nécessairement gratuites. Par exemple, les utilisateurs gratuits de Hugging Face n'ont actuellement pas de crédits mensuels pour ses Inference Providers. Hugging Face +1

Mon choix : StoryBored + Ollama + ComfyUI. Je ne paierais pas une API de storyboard avant d'avoir testé cette architecture.

Une condition importante : ne pas installer StoryBored comme une application isolée que tu devras ouvrir à côté de CARTHAGO ONE. Il faut que Manus étudie son code source et intègre son fonctionnement dans ton dashboard, avec les données et les images conservées dans ta propre base de production.

Bro, si tu veux, je peux maintenant te préparer le prompt JSON pour Manus afin qu'il intègre ce moteur dans CARTHAGO ONE, sans API payante et sans détruire tes modules existants.
Bro, on y va. Voici le cahier des charges complet à copier dans Manus pour intégrer un véritable studio de storyboard intelligent dans CARTHAGO ONE, en conservant ton dashboard et tous tes modules existants.

L'objectif n'est pas simplement de générer de jolies images : c'est de transformer ton scénario en scènes, plans, images de prévisualisation et données de production reliées à ton système de gestion.

### PROMPT MANUS — CARTHAGO ONE

# PROJET : CARTHAGO ONE — SCRIPT STUDIO, STORYBOARD INTELLIGENT & AI PRODUCTION ENGINE

## 1. MISSION PRINCIPALE

Tu dois intervenir sur l'application existante CARTHAGO ONE :

https://carthago-one.vercel.app/histoire.html

Le projet possède déjà un dashboard de production avec des modules intégrés pour gérer les séries, épisodes, scènes, personnages, casting, armées, costumes, accessoires, armes de scène, matériel technique, flotte, décors, lieux, équipes, planning, budgets, bibliothèque historique, sécurité et autorisations.

**IMPORTANT : il ne faut absolument pas reconstruire l'application, remplacer le dashboard, supprimer des modules ou modifier inutilement l'architecture existante.**

Ta mission consiste à ajouter un ensemble de fonctionnalités intelligentes directement dans le système existant.

Nom du nouvel ensemble :

**CARTHAGO ONE — SCRIPT & STORYBOARD STUDIO**

Il doit comprendre quatre composantes interconnectées :

1. Script Studio — rédaction et gestion des scénarios.
2. Intelligent Storyboard — création visuelle des plans.
3. AI Breakdown Engine — analyse automatique du scénario.
4. Production Synchronization — synchronisation avec les modules de production existants.

L'objectif est de disposer d'un véritable environnement de préproduction cinématographique.

---

## 2. ÉTAPE OBLIGATOIRE : AUDIT AVANT DÉVELOPPEMENT

Avant de toucher au code :

- Examiner le dépôt GitHub et le code réel.
- Identifier le framework, la structure des pages, les composants, les routes API et la base de données.
- Examiner les modèles de données et les relations existantes.
- Identifier comment les modules du dashboard enregistrent et affichent leurs données.
- Identifier le système d'authentification et les permissions.
- Identifier le stockage d'images et de fichiers déjà utilisé.
- Vérifier l'hébergement et les limites de l'environnement Vercel.
- Vérifier les dépendances et les éventuels conflits.

Ne suppose pas que les chiffres visibles dans le dashboard correspondent nécessairement à la base de données réelle.

Produire un rapport de compatibilité avant toute modification.

Ne jamais supprimer ou remplacer une fonctionnalité existante pour faciliter l'intégration.

---

## 3. MODULE SCRIPT STUDIO

Créer un espace professionnel de rédaction de scénarios.

Fonctionnalités :

- Créer un scénario.
- Sélectionner la série.
- Sélectionner l'épisode.
- Enregistrer plusieurs versions.
- Sauvegarde automatique.
- Historique des modifications.
- Comparaison entre versions.
- Importer un scénario TXT, DOCX ou PDF si les bibliothèques existantes le permettent.
- Exporter le scénario.
- Rechercher dans le scénario.
- Naviguer entre les scènes.
- Ajouter des notes de réalisation.
- Ajouter des annotations historiques.
- Ajouter des commentaires de production.
- Verrouiller une version approuvée.
- Identifier les scènes modifiées depuis la dernière analyse.

L'éditeur doit reconnaître les conventions professionnelles :

SCÈNE 1 — EXT. CHAMP DE BATAILLE — SUD DE L'ITALIE — JOUR

PLAN DRONE (ÉPIQUE) : Vue aérienne du champ de bataille.

MARCUS :
Nous devons tenir cette position !

DIRECTION ARTISTIQUE :
Boucliers romains brisés, armures grecques abandonnées, poussière et fumée.

CAMÉRA :
Travelling avant, Steadicam, plan rapproché.

SON :
Vagues, vent, cris lointains et musique orchestrale.

Le système doit comprendre la structure du scénario sans obliger l'utilisateur à remplir manuellement des formulaires pour chaque élément.

---

## 4. AI BREAKDOWN ENGINE — ANALYSE INTELLIGENTE

Créer un moteur qui analyse le texte du scénario et extrait les informations de production.

Il doit reconnaître automatiquement :

### A. Structure narrative
- Numéro de scène.
- Intérieur ou extérieur.
- Localisation.
- Période historique.
- Jour, nuit, matin, soir, aube ou crépuscule.
- Description de l'action.
- Personnages présents.
- Dialogues.
- Transitions.
- Flashbacks.
- Séquences particulières.

### B. Personnages et casting
- Personnages principaux.
- Personnages secondaires.
- Figurants.
- Soldats.
- Gardes.
- Messagers.
- Civils.
- Prisonniers.
- Foules.
- Personnages historiques.
- Personnages fictifs.

Identifier les personnages déjà présents dans la base de données.

Ne pas créer un nouveau personnage si un personnage existant correspond.

### C. Armées et unités
Reconnaître :
- Armée romaine.
- Armée carthaginoise.
- Forces grecques.
- Mercenaires.
- Infanterie.
- Cavalerie.
- Phalanges.
- Archers.
- Frondeurs.
- Gardes.
- Unités navales.

Associer les unités aux scènes correspondantes.

Ne jamais inventer des effectifs.

Si le scénario mentionne une armée sans préciser son nombre de soldats, enregistrer le besoin comme quantité non déterminée.

### D. Costumes et continuité
Détecter :
- Tuniques.
- Capes.
- Armures.
- Casques.
- Boucliers.
- Sandales.
- Ceintures.
- Vêtements civils.
- Vêtements royaux.
- Costumes militaires.
- Blessures et changements d'apparence.

Associer les costumes aux personnages et aux scènes.

Créer une continuité entre les scènes : un personnage blessé doit conserver sa blessure dans les scènes suivantes lorsque la continuité narrative l'exige.

### E. Accessoires et armes
Détecter :
- Épées.
- Lances.
- Javelots.
- Flèches.
- Boucliers.
- Casques.
- Dagues.
- Sacs.
- Coffres.
- Pièces de monnaie.
- Documents.
- Objets personnels.
- Accessoires de cérémonie.
- Accessoires de combat.

Distinguer les armes historiques des accessoires de scène.

### F. Navires et flotte
Détecter :
- Trirèmes.
- Quadrirèmes.
- Quinquirèmes.
- Navires de transport.
- Navires marchands.
- Embarcations.
- Voiles.
- Rames.
- Cordages.
- Équipements navals.

Associer les navires aux scènes maritimes.

### G. Animaux
Détecter :
- Chevaux.
- Chevaux de guerre.
- Éléphants.
- Animaux domestiques.
- Animaux de transport.
- Animaux présents dans les décors.

Ne jamais ajouter un animal à une scène sans indice textuel.

### H. Décors et constructions
Détecter :
- Remparts.
- Portes fortifiées.
- Tours.
- Temples.
- Palais.
- Curie.
- Sénat.
- Maisons.
- Ruelles.
- Camps militaires.
- Ports.
- Champs de bataille.
- Tentes.
- Fortifications.
- Places publiques.

Identifier les besoins de construction, de location ou de décor existant.

### I. Matériel technique
Détecter les indications de réalisation :
- Drone.
- Steadicam.
- Travelling.
- Caméra portée.
- Plan large.
- Plan rapproché.
- Gros plan.
- Plan aérien.
- Grue.
- Stabilisateur.
- Éclairage.
- Machinerie.
- Captation sonore.
- Effets spéciaux.

Créer une liste de besoins techniques liée à chaque scène.

### J. Son et effets
Détecter :
- Ambiance.
- Dialogues.
- Bruitages.
- Musique.
- Cris.
- Explosions.
- Feu.
- Fumée.
- Sang artificiel.
- Effets visuels.
- Effets pratiques.

### K. Sécurité
Détecter automatiquement les situations nécessitant une vérification :
- Combat.
- Chute.
- Cascade.
- Incendie.
- Armes de scène.
- Animaux.
- Équitation.
- Eau.
- Travail en hauteur.
- Foule.
- Effets spéciaux.

Créer une alerte de sécurité à examiner par l'équipe compétente.

L'intelligence artificielle ne doit jamais certifier qu'une scène est sûre.

---

## 5. INTELLIGENT STORYBOARD

Créer un véritable studio visuel de storyboard.

Chaque scène doit pouvoir être transformée en séquence de plans.

Exemple :

SCÈNE 1 — EXT. CHAMP DE BATAILLE — JOUR

Plan 1 :
Drone — vue aérienne générale du champ de bataille.

Plan 2 :
Plan large — boucliers romains brisés et soldats au loin.

Plan 3 :
Travelling avant — Marcus avance parmi les débris.

Plan 4 :
Gros plan — visage de Marcus.

Plan 5 :
Plan moyen — Appius Claudius observe les navires au large.

Pour chaque plan, créer :

- Numéro de plan.
- Scène associée.
- Description visuelle.
- Type de cadrage.
- Angle de caméra.
- Mouvement de caméra.
- Personnages visibles.
- Costume.
- Accessoires.
- Décor.
- Lumière.
- Ambiance.
- Son.
- Durée estimée.
- Prompt de génération d'image.
- Image de prévisualisation.
- État : brouillon, à vérifier, approuvé.

### Fonctions visuelles

- Générer une image par plan.
- Générer plusieurs propositions.
- Comparer les propositions.
- Choisir une image.
- Régénérer un plan.
- Modifier la description.
- Réordonner les plans.
- Ajouter un plan manuellement.
- Supprimer un plan sans supprimer la scène.
- Importer une image de référence.
- Ajouter une référence visuelle à un personnage.
- Créer des fiches visuelles de personnages.
- Créer des fiches de décors.
- Exporter les planches de storyboard en PDF ou images.
- Générer un animatic lorsque les images et les durées sont disponibles.

Prévoir une interface visuelle professionnelle, avec une vue grille et une vue séquentielle.

Les images doivent être liées aux scènes et aux épisodes, et non simplement stockées dans une galerie générale.

---

## 6. MOTEUR DE GÉNÉRATION GRATUIT : STORYBORED + COMFYUI + OLLAMA

Étudier l'intégration de ces solutions open source :

StoryBored :
https://github.com/storybored-app/storybored

ComfyUI :
https://github.com/Comfy-Org/ComfyUI

Documentation ComfyUI :
https://docs.comfy.org/

Ollama :
https://ollama.com/

Storyboard Generator pour ComfyUI :
https://github.com/impacifist/ComfyUI-Storyboard-Generator

### Architecture souhaitée

CARTHAGO ONE
    ↓
SCRIPT STUDIO
    ↓
AI BREAKDOWN ENGINE
    ↓
OLLAMA — ANALYSE DU TEXTE
    ↓
VALIDATION DES PLANS
    ↓
COMFYUI — GÉNÉRATION VISUELLE
    ↓
STORYBOARD
    ↓
STOCKAGE DES IMAGES
    ↓
DASHBOARD DE PRODUCTION

### Règles obligatoires

- Priorité aux solutions open source.
- Aucun abonnement obligatoire.
- Aucune API payante activée par défaut.
- Aucun crédit payant consommé automatiquement.
- Aucune clé API dans le navigateur.
- Aucune URL d'image inventée.
- Aucune dépendance à une API d'image OpenAI.
- Aucune bascule automatique vers un service payant.

Ollama doit pouvoir fonctionner localement avec un modèle compatible disponible sur la machine.

ComfyUI doit être connecté à travers son API locale ou un serveur de génération auto-hébergé.

Utiliser une architecture de worker séparé pour la génération d'images.

Ne pas tenter d'exécuter un modèle GPU directement dans une fonction serverless Vercel.

Le navigateur ne doit jamais communiquer directement avec un serveur ComfyUI non sécurisé.

Prévoir :
- Authentification du worker.
- HTTPS.
- Gestion des files d'attente.
- Suivi de progression.
- Annulation des tâches.
- Gestion des erreurs.
- Relance des tâches.
- Limitation du nombre de générations simultanées.
- Historique des générations.
- Journal des coûts éventuels.

Si aucune machine de génération n'est disponible, afficher clairement :

« Moteur de génération non connecté — configurez votre serveur ComfyUI. »

Ne pas afficher de fausse génération réussie.

### StoryBored

Étudier son architecture et ses composants réutilisables.

Son code est sous licence MIT selon son dépôt : vérifier la licence du code et celle des dépendances, modèles et ressources avant toute réutilisation.

Il est possible de s'en inspirer ou d'adapter certains composants si cela respecte les licences et l'architecture de CARTHAGO ONE.

Ne pas créer une seconde application indépendante qui obligerait à gérer deux bases de données.

Le résultat doit être intégré dans CARTHAGO ONE.

---

## 7. SYNCHRONISATION AVEC LES MODULES EXISTANTS

Le moteur doit communiquer avec les modules existants.

| Élément détecté | Module de destination |
|---|---|
| Scène | Scènes |
| Personnage | Personnages |
| Figurants | Casting & figurants |
| Armée | Armées & unités |
| Costume | Costumes & continuité |
| Accessoire | Accessoires & armes de scène |
| Caméra | Matériel technique |
| Navire | Flotte & navires |
| Décor | Décors & constructions |
| Localisation | Lieux & logistique |
| Profession | Équipe & métiers |
| Besoin de tournage | Planning & feuilles de service |
| Dépense | Budgets & dépenses |
| Référence historique | Bibliothèque historique |
| Risque | Sécurité & inspections |
| Autorisation | Autorisations & documents |

### Règle fondamentale : base de données centrale

Un personnage doit exister une seule fois dans le registre principal, même s'il apparaît dans 50 scènes.

Un navire doit exister une seule fois dans le registre principal, même s'il apparaît dans plusieurs épisodes.

Un costume doit pouvoir être utilisé dans plusieurs scènes tout en conservant sa continuité.

Chaque occurrence dans le scénario doit être reliée à l'enregistrement central correspondant.

Ne pas créer de doublons.

Ne pas remplacer une fiche existante par une nouvelle fiche générée par l'IA.

Ne pas supprimer un élément du registre de production simplement parce qu'il disparaît d'une nouvelle version du scénario.

Les besoins doivent être distincts des ressources disponibles.

Exemple : le scénario demande 20 boucliers, mais l'inventaire n'en possède que 12. Afficher un besoin de 20, une disponibilité de 12 et un manque de 8 uniquement si les quantités sont réellement renseignées.

---

## 8. CENTRE DE VALIDATION HUMAINE

Aucune extraction incertaine ne doit modifier définitivement les registres de production.

Créer un centre de validation affichant :

- Texte source.
- Élément détecté.
- Catégorie.
- Scène concernée.
- Élément existant correspondant.
- Niveau de confiance.
- Proposition de création ou de liaison.
- Destination proposée.

Actions :

- Approuver.
- Modifier.
- Fusionner avec un élément existant.
- Créer un nouvel élément.
- Ignorer.
- Marquer comme incertain.

Les éléments approuvés sont synchronisés avec les modules concernés.

Les éléments non approuvés restent des propositions.

Les modifications doivent être traçables et réversibles.

---

## 9. CONTRÔLE HISTORIQUE — CARTHAGO ONE

Le projet porte sur les guerres puniques.

Le système doit distinguer clairement :

1. Fait historiquement attesté.
2. Source antique.
3. Donnée archéologique.
4. Interprétation historique.
5. Reconstruction plausible.
6. Élément fictif.
7. Élément non vérifié.

Lorsqu'une scène contient un objet, un uniforme, une arme, un navire ou une pratique potentiellement anachronique, afficher une alerte de vérification.

Ne jamais réécrire automatiquement le scénario pour le rendre historiquement conforme.

Ne jamais inventer une source historique.

Chaque référence doit comporter une provenance identifiable.

Les images générées doivent porter la mention :

« Illustration de prévisualisation IA — reconstruction artistique, non preuve historique. »

Les images de prévisualisation ne doivent jamais être présentées comme des photographies historiques ou des preuves archéologiques.

Respecter la chronologie des trois guerres puniques. En particulier, ne pas représenter Hannibal participant au siège final de Carthage : il est mort bien avant la troisième guerre punique.

---

## 10. STRUCTURE DE DONNÉES À ADAPTER

Examiner d'abord les modèles existants et les réutiliser.

Si nécessaire, créer des entités équivalentes à :

- Script
- ScriptVersion
- ScriptScene
- ScriptAnnotation
- SceneCharacter
- SceneLocation
- SceneResource
- SceneCostumeRequirement
- ScenePropRequirement
- SceneArmyRequirement
- SceneShipRequirement
- SceneAnimalRequirement
- SceneTechnicalRequirement
- SceneSoundRequirement
- SceneSafetyRequirement
- Storyboard
- StoryboardPanel
- StoryboardShot
- StoryboardImage
- CharacterVisualReference
- LocationVisualReference
- ParserJob
- ParserResult
- ExtractionReview
- ExtractionApproval
- ProductionDependency

Ces noms sont des propositions, pas une obligation de recréer des tables déjà présentes.

Toutes les relations doivent respecter les identifiants et conventions de la base de données actuelle.

Prévoir les index, les contraintes d'unicité, les suppressions sécurisées et les migrations réversibles.

---

## 11. INTERFACE DU DASHBOARD

Ajouter un accès principal :

**SCRIPT & STORYBOARD STUDIO**

Sous-sections :

1. Scénarios.
2. Éditeur de scénario.
3. Analyse intelligente.
4. Décomposition des scènes.
5. Storyboard.
6. Fiches visuelles des personnages.
7. Fiches visuelles des décors.
8. Génération IA.
9. Centre de validation.
10. Historique et versions.

Le design doit respecter la charte graphique actuelle de CARTHAGO ONE.

Interface premium, claire, professionnelle et rapide.

Ne pas remplacer les couleurs, les menus ou les modules existants sans nécessité.

Prévoir une interface responsive.

---

## 12. TEST OBLIGATOIRE AVEC LES CINQ SCÈNES

Utiliser les cinq scènes du scénario de démonstration déjà fourni dans le projet.

Elles comprennent notamment :

- Champ de bataille dans le sud de l'Italie.
- Messine pendant la nuit.
- Bataille près du fleuve Longanus.
- Siège et remparts de Messine.
- Curie romaine.

Vérifier que le moteur sait :

- Reconnaître les cinq scènes.
- Distinguer INT et EXT.
- Reconnaître les périodes de jour et de nuit.
- Identifier Marcus, Appius Claudius, Caius, Brutus et Hiéron II lorsqu'ils apparaissent dans le texte.
- Extraire les armées et unités mentionnées.
- Identifier les accessoires et costumes.
- Identifier les navires.
- Extraire les indications de caméra.
- Reconnaître les besoins de combat et de sécurité.
- Générer une structure de plans modifiable.
- Relier les éléments aux modules existants.
- Ne pas créer de doublons.
- Ne pas inventer les quantités.
- Ne pas modifier les registres avant validation humaine.

Vérifier également les modifications d'une version du scénario à l'autre.

---

## 13. LIVRABLES ET CONDITIONS DE VALIDATION

Avant le développement :
1. Audit technique.
2. Schéma de l'architecture proposée.
3. Liste des dépendances.
4. Analyse des coûts matériels et d'hébergement.
5. Confirmation de la compatibilité avec l'application actuelle.

Pendant le développement :
- Sauvegarder le code et la base de données.
- Effectuer les migrations de manière sécurisée.
- Préserver tous les modules.
- Ne pas insérer de fausses données de production.
- Ajouter des tests.
- Documenter les nouvelles routes API.

À la livraison :
- Fournir la liste des fichiers modifiés.
- Fournir la liste des nouvelles tables ou migrations.
- Fournir les instructions de connexion à Ollama.
- Fournir les instructions de connexion à ComfyUI.
- Fournir les instructions de configuration du worker.
- Indiquer les besoins matériels.
- Fournir les tests exécutés et leurs résultats.
- Signaler clairement les fonctionnalités non terminées.

**INTERDICTION DE DÉPLOYER EN PRODUCTION SANS MON APPROBATION EXPLICITE.**

Ne pas déclarer une fonctionnalité terminée si elle n'a pas été réellement testée.

---

## OBJECTIF FINAL

CARTHAGO ONE ne doit pas devenir simplement un éditeur de scénario avec un générateur d'images.

Il doit devenir un environnement intégré de création et de préproduction cinématographique.

Un texte écrit dans Script Studio doit pouvoir devenir automatiquement une structure de production exploitable, puis une séquence de storyboard visuelle, et enfin alimenter les modules de gestion correspondants après validation.

Le réalisateur doit conserver le contrôle créatif.

Le système doit assister la production, pas inventer la production.

### Architecture recommandée

### Le fonctionnement de CARTHAGO ONE

SCRIPT STUDIO

Tu écris ton scénario

OLLAMA — INTELLIGENCE LOCALE

Comprend les scènes et extrait les éléments

CENTRE DE VALIDATION

Tu vérifies et approuves les éléments

COMFYUI — GÉNÉRATION VISUELLE

Crée les images de chaque plan

STORYBOARD + MODULES DE PRODUCTION

Images, plans, personnages, costumes, lieux, matériel et continuité

### Les trois applications open source à conserver comme références

![స్క్రిప్ట్‌ నుంచి పూర్తి వీడియో వరకు.. ఎలోఎలో గ్రూప్‌ కొత్త ఏఐ ప్లాట్‌ఫామ్‌](https://images.openai.com/static-rsc-4/0WbHgVS2KtLw8kpA8ynwhEOQy2bUdtfpR0q3s0hw_tumq66vD8BWp9cK-54OmT2zEVaAFRnBr7Sh-hWwZMSxK4ehDqNxLAHXxbkmUABe-WBe-kENgtTk4lxhmAKrDlsSimdANfVtHoFfFK__LkJwncZMkmLQU9H7XecEV3RRgHXtFWjDLaXgq7MPoybfcOmU?purpose=fullsize)

StoryBored

Le point de départ pour la logique scénarios → scènes → plans → storyboard.

[Code source GitHub](https://github.com/storybored-app/storybored?utm_source=chatgpt.com)

![Une version « desktop » de ComfyUI (interface nodale pour IA) est disponible en version Beta à cette adresse :
https://lnkd.in/eKnB2wmH | Etienne Mineur](https://images.openai.com/static-rsc-4/ODgUr8SPv2Ix01KDu_cUCaiSg-y416NPaUmlZahDyDgkxm6S2hHlLg9AITBuVP2usDaBKkEe8Hjv0MR1R0xGmUiCkI40Z1JDhmKwM5hKoXlG7U2nk5T5mez6peTcCIaUptz9An2a0en-ptaLyRyMMjdaFCIRFlqwdb8ukIjKmb_UdB9XGFHdoTffF92UfV9z?purpose=fullsize)

ComfyUI

Le moteur qui produit réellement les images à partir des descriptions et workflows.

[Code source et documentation](https://github.com/Comfy-Org/ComfyUI?utm_source=chatgpt.com)

![Ollama 和 Dify 本地运行 Llama 3 大语言模型指南 - 夕枫主's blog](https://images.openai.com/static-rsc-4/bJnIUqr3yA-YogEY9KfZjcfSWHVrtF14-O9VVAk6ztKnXbuuTWi4JwbqYZSGAM-PAdqqhLrURFtU-mM1wc0bgdyyPy3-M0nLS3EPvya_KdoXj4m7nc4AbNeK5ByepwtBxlQTUZLRxbTJS8kC8jv1v0GqNHKG4bkqj3YUcKNsvvYK3PFMP_CRB0RaJlsygaGP?purpose=fullsize)

Ollama

Le moteur de compréhension du scénario qui peut fonctionner localement.

[Site officiel](https://ollama.com/?utm_source=chatgpt.com)

Une précision importante sur le gratuit : les logiciels sont gratuits et open source, mais la génération d'images demande une machine suffisamment puissante, idéalement équipée d'un GPU. Ton application CARTHAGO ONE hébergée sur Vercel ne peut pas, à elle seule, faire tourner ComfyUI sur ton ordinateur personnel lorsqu'il est éteint. Il faudra un ordinateur ou serveur de génération connecté et sécurisé. Pas besoin de payer une API d'images si tu auto-héberges le moteur.

Mon conseil : demande d'abord à Manus de faire l'audit et de confirmer l'architecture avant de lui donner le feu vert pour modifier le projet. On protège ainsi tout le travail déjà réalisé sur CARTHAGO ONE.

