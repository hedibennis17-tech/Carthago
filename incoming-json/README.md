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




===================================================/==

Bro, cette fois, je vais reprendre le projet à la bonne échelle. Tu ne demandes pas simplement d'ajouter Gemini ou un générateur de storyboard. Tu veux construire CARTHAGO ONE — GOOGLE AI FILM PRODUCTION STUDIO, un studio complet qui exploite ton abonnement Google AI Pro, tes outils de développement, tes capacités de génération, tes ressources de stockage et les services Google Workspace.

Et tu as raison sur un point essentiel : si on oublie aujourd'hui un outil, une relation entre modules ou une étape de production, tu risques de devoir refaire une partie du travail demain.

Je vais donc établir une architecture globale avant de demander à Manus ou Antigravity de développer quoi que ce soit.

### CARTHAGO ONE — GOOGLE AI FILM PRODUCTION STUDIO

![Best Text to Video AI for Documentary Film in 2026](https://images.openai.com/static-rsc-4/7si7TuQxVbF810m1nJMeqN_bHWYb43p5m85QY_tp9eX9mqWItPnu-ZlVW5NkCoK02UXLZeFRit3ZDnle8lwJgzjBZPf3nSVsQqlmwJWkO3IUOe_x3XBZyK26K7bGNPGN28y2CrIq3Lisc2r_8J4eY2848_PGggDdFKFscq3kp_-qtl08aMl_ZerEcaCbMjD3?purpose=fullsize)

### Un studio. Une seule plateforme. Tous les métiers de la production.

De l'idée au scénario, de la recherche historique au storyboard, du casting au tournage, du montage à la livraison.

Google AI ProGoogle WorkspaceOpen sourceProduction centralisée

### 1\. D'abord, comprendre exactement ce que ton abonnement te donne

J'ai vérifié les informations officielles de Google. Pour le Canada, la page Google AI Pro indique notamment 200 unités de calcul Colab par mois, sous réserve des conditions d'éligibilité du compte. Ce n'est donc pas 2 000 unités, qui correspondent à l'offre Ultra. Gemini +1

Google précise également que chaque produit possède ses propres limites d'utilisation. Ton abonnement n'est pas un crédit universel pour toutes les API. Google One Help +1

Voici notre inventaire de travail :

| Produit Google                   | Utilisation dans le studio                                |
| -------------------------------- | --------------------------------------------------------- |
| Gemini                           | Assistant de production, analyse et rédaction             |
| Google AI Studio                 | Prototypage, tests des modèles et applications            |
| Google Colab                     | Calcul GPU, expérimentations, génération par lots         |
| Google Flow                      | Prévisualisation cinématographique et vidéo               |
| Veo                              | Génération vidéo dans les expériences Google disponibles  |
| Flow Music                       | Création de musique et d'ambiances                        |
| Google Antigravity               | Développement et maintenance du studio                    |
| Gemini dans Android Studio       | Développement d'applications Android                      |
| Gemini Notebook                  | Recherche et analyse documentaire                         |
| Google Drive                     | Archives, médias, scénarios et documents                  |
| Google Docs                      | Scénarios et documents de production                      |
| Google Sheets                    | Budgets, inventaires et rapports                          |
| Google Slides                    | Présentations de production                               |
| Google Forms                     | Formulaires de casting, équipe et production              |
| Google Calendar                  | Calendrier de tournage et disponibilités                  |
| Google Tasks                     | Tâches et suivi des équipes                               |
| Gmail                            | Correspondance professionnelle                            |
| Google Vids                      | Présentations et vidéos de production                     |
| Google Photos                    | Références et gestion des images personnelles compatibles |
| Google Earth                     | Recherche géographique et repérage visuel                 |
| Google Developer Program Premium | Ressources et avantages développeur                       |
| Playground                       | Expérimentation des outils disponibles dans ton compte    |

Deux distinctions à ne pas perdre :

* Colab est bien un outil de calcul pour notre studio. Mais les environnements hébergés Colab ne doivent pas servir à contourner leurs restrictions pour devenir un serveur permanent de génération accessible par une interface web. On utilisera des notebooks de traitement et des transferts de fichiers. research.google.com +1

* Flow et Veo peuvent servir à produire des prévisualisations, mais nous ne supposerons pas que l'abonnement donne accès à une API Flow ou à des appels Veo programmatiques gratuits. L'API possède ses propres règles. Google AI Developers Forum +1

### 2\. Le studio doit couvrir toute la chaîne cinématographique

Il faut penser comme un véritable studio de cinéma, pas comme un tableau de bord informatique.

Je répartirais CARTHAGO ONE en 15 départements fonctionnels. Les modules actuels seront conservés et enrichis ; les nouveaux seront connectés à ces départements.

![Why Movie Setup Punchline Movies Still Control What We](https://images.openai.com/static-rsc-4/cen--C9OnTSDvuh4Ux5Q-iRziH-i85xTvlXkAPtmg9c2xnxECXW42-deFOFH4PUwXMtD4fZtdsFpUY85M2BdKvuASh3aYi9voS0CUYXyER5EqrJfmBRYHz_auF03FynPcMbzNJ4WDKsY4IEPtblVT8kQ1zeC_KGMJ3nOgUv2B6AS3agED1XEA8rgkpyJYTP3?purpose=fullsize)

01 — Développement créatif

Idées, concept, bible de série, synopsis, arcs narratifs, personnages, dialogues, scénarios, versions et révisions.

Google : Gemini, AI Studio, Docs, Drive.

![Antique Map of Punic Wars](https://images.openai.com/static-rsc-4/mGWpnqCFa0NhSY7qWkCPrSNTKniIFGcaIyUVQwB57hH10sbGwlpcWBf4uvtYfjI0W8LooRGL4zYq74NJX9UzE-nu5u_E70gWvkAYzlFmQlBe_Wb7QK3HGmvAjCgfKnzKe0qqpHgBtgzeNb6O7jbjw2gkq7u3OLVbZNmyIoEag40Mxv4_mbcUqCwac_zW-dNP?purpose=fullsize)

02 — Recherche historique et scientifique

Sources antiques, bibliographie, archéologie, cartes, chronologie, vérification des costumes, armes, navires, architecture et événements.

Google : Gemini Notebook, Drive, AI Studio, Earth.

![Movie Film Language As Code: How Cinema Quietly Rewires You](https://images.openai.com/static-rsc-4/N5xVWypdE5V3DD0JIWOO2MroSmFZM0KSwYlWGBtMGKbjXMH9CgRG1NaKgku3-pF0UeKm1ofV4LZjChup6qe4xuFTb4fB0h8IDqAQPHmA2DZwf3K3X7FJUr2B4II5Mba-kxV757POiMpi6JOXiprY0v5-WpwRu44pt08GIvFqPkbQ1JheFpRhmlBv6ZBXDwNp?purpose=fullsize)

03 — Script Studio et Storyboard

Décomposition automatique, plans, cadrages, mouvements caméra, images de référence, continuité, animatics et prévisualisations.

Google : Gemini, Colab, Flow, Veo, modèles open source.

![Designing Artwork for Second Punic War in Iberia 220–206 BC - Osprey](https://images.openai.com/static-rsc-4/XADSrec5H8MUj0SqdEJ8k5UNqE680CS1JsfkIhW5dNlejwxDq_mcCXYb3ttTDubYiJdUue8xsML8MfVmpWwOKPnjeJROmZcZb6xBwjGptsUouFd5oXezItpmJ20uxAFFEH3Qo2vily7oznuObc0RI-kzi1eyQAZzCf6Ys7F_M6uYHuqaMgoZOIvJMbPnmL8t?purpose=fullsize)

04 — Direction artistique et costumes

Fiches personnages, apparences, costumes par période, accessoires, palettes visuelles, décors, références et continuité.

Google : Gemini, Flow, Photos, Drive.

![Movie Screen Test Footage, From Leaked Tapes to AI Casting](https://images.openai.com/static-rsc-4/9vG6UUtKiuBRqyc-qKkdevq4iaJRY6SjaKGBZcveZqhy-aCU6gK4msLKYaOUwPXeI4F_cL-INethlfZ7N-g4Z5zceEQ_H1sDBhvvg1f88ISHgNEKHyytPaKdbpUUa_7CWpJ73kXxF6myCd1OEGwrMsGyPYlEmQ4upc8TqLgkglJuBIg-yF-4UjwnA2reEiVQ?purpose=fullsize)

05 — Casting et ressources humaines

Rôles, auditions, figurants, disponibilités, contrats, autorisations, équipe technique, métiers et affectations.

Google : Forms, Sheets, Drive, Calendar, Gmail.

![Está en Netflix, la nominaron a 12 Oscars y es una de las películas de aventuras históricas más épicas y monumentales de la historia del cine](https://images.openai.com/static-rsc-4/Uzeftdj9WpFGayOogl-DhNpimavMAJvzzN_a0UkJdasnbsoYw7XO66o2JogvFRWS7Hr3Tuh0ef7clrqLUqKdKM9k9E-l2ODCQDksv5UsVveF1tLpB_G2fgW842k0g66nsudnXxlBEIbNzDWm78tmv5IiAYMdDCrozzB0SvII9G4u6CKc3U5grG0XYaRUzI8G?purpose=fullsize)

06 — Production militaire et figurants

Armées, unités, effectifs, accessoires de combat, chevaux, éléphants, navires, coordination et besoins par scène.

Google : Gemini, Sheets, Forms, Drive.

![Gortyna, Crete: Visitor Guide to the Ancient City in Greece](https://images.openai.com/static-rsc-4/5SYojeHV8OXYNTgXr5kUleNElwzK5TVYfbtbO4zqeF-tTmfO-3dgj8ABWN9TftLGmdnQ_HCshu8B8sWgJ_CVPz-ddYyYtGCBv_F2dzJ4JBCg6L0eXqOw1jwQdwnBnPfofZ3lzFs4qC1iYirzYaSHUXDcXghvVTfBVOCpq-JKT2-9HaCgSV2lqSNo57afSgxF?purpose=fullsize)

07 — Décors, lieux et logistique

Repérages, cartes, construction, lieux de tournage, accès, transports, hébergement et logistique.

Google : Earth, Maps si les services nécessaires sont autorisés et budgétés, Drive, Sheets.

![Custom Video Project
 – Never Not Ready](https://images.openai.com/static-rsc-4/_CUh7gy1GkJL4YpuMIgK4rg9RwlXS6Fzv2usDafe1qBjvDojmWPmaRCIxQWSE2e0k322wWjNEY6YzT5VMBqXnB1cknsimuI4hJLeK8wjnCcRolG_G-0UafgnuTMRNqp5Xi6HbrklF0s-Wc8GIlDZOmWnmZkfG48iuf8EqQuxlSg7S9Kk-kjKp5DOKwC-u40g?purpose=fullsize)

08 — Département caméra, lumière et son

Caméras, optiques, éclairage, machinerie, prises de son, microphones, enregistrements et rapports techniques.

Google : Gemini, Sheets, Docs, Drive.

![Film Production Knowledge Base | Free Guides & Articles | FilmUp](https://images.openai.com/static-rsc-4/52AnYwPO8FL4Qtn0qVxBonJTN53YFF73GbS3IDwhCTRxRIHOSGry1fj4_IHsWKDFVw3w5eQcRegpAT-Q7V9K6-KZx8dV4IFoHawshXBuz9r7Bwr854rmIlYQU2EZCEdlejguwiRwXI-B8AwoOiTPLpgAGYdcnEZjYGNQAQ32-l7IT5xVUL5vhmZLZozkew6Q?purpose=fullsize)

09 — Planning et organisation du tournage

Calendrier, feuilles de service, disponibilité des ressources, scènes à tourner, ordre de tournage, retards et rapports.

Google : Calendar, Sheets, Docs, Tasks, Gmail.

![How to Budget a Film Production | Complete Guide 2026](https://images.openai.com/static-rsc-4/2w-UcrZrMzTzYfq_opgwsnRoxOkOakdy_JmxWu0a8D4b-64dwi4WNq0A1O1sIm82MuSJAz7N3a8WnXP_9BZYZzmYSVPsPxuoFEsqkENiKfMQuuYomQdsg5-lLBvUFoQWQIIvTbhOqr4Lv_fua8gxQHb85FaLtukrXVSloReTJInq2gpc0FF0wQjicM7Duwv7?purpose=fullsize)

10 — Budget et administration

Budget prévisionnel, dépenses, fournisseurs, contrats, factures, paiements, écarts et rapports financiers.

Google : Sheets, Docs, Drive, Gmail.

![FMQ - Brutally honest audio](https://images.openai.com/static-rsc-4/2-EHGYlxN9rwyENcBmzWtWyXhHyUJ7Q6EEzOiURnHP-e4pBCXEsgdJBmL5vFo3bhAw975V--V1UkninfNbvBap91Z_s-egKEDy7RADfso-KE4fXhknJNyz5RESBEqcndNDWGrNg8DxjW76pKlBehcZ4Kg88LVl2e6T-nvkXNJugX9xa2bvm_Y52e6jCKcjO2?purpose=fullsize)

11 — Postproduction et montage

Montage, synchronisation, effets visuels, correction des couleurs, dialogues, bruitages, musique, sous-titres et versions.

Google : Flow, Veo, Flow Music, Vids, Drive.

![Abbey Road One – Cinematic Orchestra Library | Spitfire Audio](https://images.openai.com/static-rsc-4/T5zb6MJbk09imzJlG8wc05qfH_y8TfxevQYdtj1tJ-kJo_GwoVrkY-h4vmZR5GVKkj0z8EFZN31FIy3Bja7pDU7NSg4FJuP_RIfNz5JFoWRztSLLd2RAfc9jTmwYh-3DJUpyUwgw08fa1yi9tJPflla6FIghiUAiblTmj5lr5v6UygvnZASNRusLzPg5JPzQ?purpose=fullsize)

12 — Musique et conception sonore

Thèmes musicaux, ambiances, bruitages, fiches sonores, pistes, droits musicaux et synchronisation.

Google : Flow Music, Gemini, Drive.

![영화 업계에 대해 알고 싶을 때, 스태핑브릿지 피드](https://images.openai.com/static-rsc-4/Jm_fxYzzCm2kWWgcUi7DLzROtjf0FQR893frleTw00vVk-p6AQ9S5SIMV_BoRvVopxPkhLugVvVRr9MFsarl0cI-WgeKrT7b61tt4itRsLmUHaghjF7_zOmOqGj1db8XKCngZ8Dzxg_ShLlRMuoFxHAzbmPmTnZHfmAKLz4Y7UJYti71dxzPbM3CkGG26p8e?purpose=fullsize)

13 — Sécurité, conformité et autorisations

Risques, cascades, armes de scène, incendie, animaux, assurances, permis, autorisations et rapports d'incidents.

Google : Forms, Docs, Drive, Calendar.

![Der Letzte Mieter | Design For Films](https://images.openai.com/static-rsc-4/EPCFb37eOYkThtJHirMsfQgY-gfClUrp3862XLvutw52tZXl6sawAX6HvBpizDnRlaVhhTJv8LbJWa7w_POzdosIC6OiVl_EciedyRsGQTDKKB5qABNLv5defE2nAfAuKN34ojRjV90kCkgK4x1jEBO-tPgyAWGtvtiNMACGQSJpkj5SRs3EFU3P23CepJpf?purpose=fullsize)

14 — Marketing, communication et distribution

Affiches, bandes-annonces, dossiers de presse, présentations, publications, sous-titres et livrables distributeurs.

Google : Vids, Flow, Gemini, Slides, Docs, Drive, Gmail.

![About | UPP](https://images.openai.com/static-rsc-4/45vTsf5dID8mAjj36MHAddftm5Zow_K8vOX0foC5vJ_dWOGpX0FgY_jJaajCnfJOCGZ0yo_PGdb-plxAX76Iy45MrRLysRrBAHuwj8ga2MdDGxYKleHh4cUo2K4zQQ_IUqNqeURI04b_2RUrYJlG7DToAfR9wIGNVUSAp0UcF0EpeI4nsTMwy6JPlAphRIyV?purpose=fullsize)

15 — Direction générale et contrôle de production

Vue d'ensemble, avancement, alertes, indicateurs, décisions, historique, rapports et contrôle des coûts.

Google : Gemini, Sheets, Calendar, Drive, AI Studio.

### 3\. Architecture des outils : qui fait quoi réellement ?

Je veux éviter une erreur d'architecture : utiliser Google AI Studio, Colab, Flow et Drive comme s'ils étaient tous des serveurs interchangeables. Ils ont des fonctions différentes.

A. Intelligence et analyse

![Gemini – Google’s AI Assistant for Smart Conversations & Productivity – Daidu.ai](https://images.openai.com/static-rsc-4/4EMzNAw4sD5PlwhUjFVysgEROU_E4Zaev-QO1NC6hXBxS9mNpvBFQslFDmKttlDUmrC7hXLeAfml77SwDEAj0DcdDzoKGpu-ucdQw7YocKjMzKh1-CH_zh_GLe6B7ZmEh9mM8lu76hAs-GUH1HhRa4F5jvscFAjt9d-u-CQ_yCSgzi-NHwQVZDMlxDRYajQG?purpose=fullsize)

Gemini

Assistant et analyse des contenus.

Cœur IA

![File:Google AI Studio icon (May 2026).svg - Wikimedia Commons](https://images.openai.com/static-rsc-4/4ozDJsdISnxNx2mZmfxzb0TuoPWp8Q6gUr8-eq4kr5YXxRzvOgLWo8uuDBWbu2LvJu0ZFc5lDzh1w5HiBFgVE8OR8BJXaHB76tfUAfcC28EaBNQJcb7IASx1t6adMxUW_OKSbjVTJi9Sf2nW20pfRj7eL6Vm6uIYZwE7YYkfLFKI82Ix7PUFVCqj9thlddta?purpose=fullsize)

AI Studio

Expérimentation, modèles, prototypage et API.

![NotebookLM - AI toolr  tools, reviews, blogs](https://images.openai.com/static-rsc-4/DCuraJAfbI9pfNPqxACOxYnWPuEcgNj4N53NPUvod5_PyTqXYxYOGJ5urIveFDmJ2UvLM72N1U8VkwnTgYkVGH4uLNwdneCeCLKKl9aZ0umUNunJPgCAmM2YSN_ZNk7Ht43977V3TlUbO_SUgtjDdyyGft3S3X5Wn0NxNd8QiBO_lKfVsBiiANpEKMwfYWN6?purpose=fullsize)

NotebookLM

Analyse de dossiers et sources documentaires.

B. Génération et calcul

![File:Google Colaboratory SVG Logo.svg - Wikimedia Commons](https://images.openai.com/static-rsc-4/r1SzDCQAgAKZNra0nHULQwm9NHhY8QkjrT_B1TRnLMQQ1shyv_LxvaADVSYi86x8P4YICKQJ2LRB8NITtpoHWdv9wuWp4u_iDYS5CuwZWBUgQ7618onG9v3Ea-YqfRFfg_ZtSlrRkkjRARXyj1gRWPVCcwFdgbRv-0kTccnV7yOIetvO310ao1M3QYxzxm1g?purpose=fullsize)

Colab

GPU, notebooks, traitements expérimentaux et batchs.

200 unités/mois annoncées

![Google Introduces Flow: A New AI Filmmaking Tool Powered by Veo 3 | No Film School](https://images.openai.com/static-rsc-4/VoPxENXQf-dLO_0Y1sQ-9AjCTZpxm7Xf3YYEp0PiaGChdxDLIsXkNamXdWLWR7SvLJlK0hkjCbzjkj1yP-YAB6Rv5j1nV0j2MlCXncJ871kjY4OQ7tI1gV4E47ZKx4y-9fuHj7Gu86awooRquXRjBOB7xbHAuANJbNoHnW82wcVGuFTsLvibXqO-gt_m5hvo?purpose=fullsize)

Flow / Veo

Images, vidéos et prévisualisations selon les fonctions disponibles.

![ComfyUI Icon & Logo (selfh.st) | Dashboard Icons & Logos](https://images.openai.com/static-rsc-4/HJ2oENh8xxhSu-BufUAAntBXvCA1v64KJi00lNV8789XbWIQB82ndV9ySfm7oBja6JfRafM-56c-UlBEH7v7ti0CqwrX6M3dsS5hKlXaTRwRxozYBfUkKeq0HaArnKHAGnv7YEti9s3kKvz9xuSaSHNfKRkvtQ-FNLmOPSP5FNYsyUU8IoR069Lnnazp38c-?purpose=fullsize)

ComfyUI

Moteur open source de génération et workflows.

C. Développement

![Google Antigravity Logo PNG & SVG Vector](https://images.openai.com/static-rsc-4/LboXWCo5mXaDFtm5yi2y8lo6QFndtI9STyI6X1ok02HJyUA_O7JJG-aFNJKUF7LvhXtx-g53D5SiD9Y4Py5wCYpVFXVGMifD4Dqbai4KqcNs0fSkmMGht3G6Qb_eUhBF3Dd5nYN75HB1J1xK5tfcgnH74ne4eD9H8OiYK3aG4AX1tg29bprH6DnQfgsYtXOw?purpose=fullsize)

Antigravity

Agents de développement, code et tests.

![Android Studio | Aikido Security integrations](https://images.openai.com/static-rsc-4/EN9WPHUDCGHVphhLZE3z109gE0H1l5sI32g2Nmzliyw7p95d3TUebpmZRZxgoByykW7lsmng7Z8U0G0B9smnK5oi-y4uP7V2Rujga21_i-RYAV-dX_SSXP08nhmy-EYlgZVGY0Slqcp6JwuzCQdqEj4wELjQyaPBuO3Cw2g50vbrVDlLq7BSFLhLfLGvtZWy?purpose=fullsize)

Android Studio + Gemini

Application mobile et outils de tournage sur Android.

D. Documents et collaboration

![Google Drive search is underrated — here's how I use it like a pro](https://images.openai.com/static-rsc-4/OD6u3xa3M3o_TSZYt1le0AhblxCzjRwUOGqTOCuA03e544tRk0dPQ_67pQ7h9ADrT4NmmtO4h2Lktvj_VmactBUnVlycgcSZVn6Z6qs8uIB-hBQa8rL0nKL9VEpPViGPQ_MCV_qFX3skbn4WxnKzQhd6VRRFab3NQRBBXrKCft4aspkCy3b4JQkL2YtUafyH?purpose=fullsize)

Drive

![Google ドキュメントの特徴・導入事例など製品情報を紹介！【ITreview】IT製品のレビュー・比較サイト](https://images.openai.com/static-rsc-4/KyKaExcDP6qboDry_iX-oGltA1LBcnv2aFj_Dq0RZ3i4eqKqNxDvwDtUa7Zkw8qoXG77duVONR-F-m20SrF9pQe2lojUkyIHUb8SOT8hBOMDv7N4f7LYBqtX46rkqO1eN_bZJf9ZiW1rmgj_0lFUC4FOHNOCXhmi2J-435Y9d6enrpk2HhIg2h1BpXzlYAMK?purpose=fullsize)

Docs

![Google Sheets Pricing & Reviews 2026 | Techjockey.com](https://images.openai.com/static-rsc-4/YpuL5oSemlJZ5hSoyXgCBFW-2LdV6xThxdlJKuHB011OF27mW9yo6ZKqxBKr0pqLBenyggjLYr1ZSJxKvhMvFBKGZYhoexyvpV3m3Po0KeGp0Ewx8bAMeHkusBoBJxdwrMMNNwXW76HxRPkNba0ad8LrWUAOzFwhf_KWXNauV7rnmZQw2wWD4D5fBY3kQD2W?purpose=fullsize)

Sheets

![Outils de travail collaboratif en ligne | Google Workspace](https://images.openai.com/static-rsc-4/YSpTvgoSEplXJlBFmlSUcrGzy1WmLh12veiDHxOQtn9qOnoMkflCopFnENNAHpb55bgfWnasePg2egouFR4Z3y02LRMME0R09AHF9uacOm94vJgPsAQK5aVOsVnI3VI7ZlKK_K1R9SBX5rLqhKx_vEY_WH1AHb8o_WhNOr75OICqTSQF1cRykcgeOVGY6swV?purpose=fullsize)

Slides

![工作流程簡化與企業協作解決方案 | Google Workspace](https://images.openai.com/static-rsc-4/D5mos4Wxy2j4dpSWWVYb8UgzQU-BrhW0viTgdAOtYiR3GEycb1UAun6LiaActEXjQHsTqACqoUu_qgc5vkiGI_B5mVdTI9eQ38Y25vtJO54DH7PJgqAHxBZINyomU6689mMgOV8v9g5xckE7nsW2FjEtRTqf3O1Urq9FKoCyBrxxcLwOwS8_ojh7AecBwcLB?purpose=fullsize)

Calendar

![Icônes, logos, symboles Google mail ico– Téléchargement gratuit aux formats PNG et SVG](https://images.openai.com/static-rsc-4/AYdJnHI5fPez9LHGaeVpzKlXwhUW1swIS7-xQesEPSg1TiX2IAamxZMLSaZlKRwGe6z0nlntk09VMZxAPv4RhdjUtAE4N8qAlE__NVpzJT4cJU-lB8ZWE0bQ9Ggglai0ak54m3EiMLRkIGKfeVKJc8OxmnctlGLIy-6IwOnGPNK0ct7T8BrN-NAYfpNHWvrC?purpose=fullsize)

Gmail

Ces services alimentent les opérations quotidiennes, les archives, les documents et les communications.

### 4\. La règle d'or : une seule base de données centrale

Il faut absolument éviter que Gemini ait une liste de personnages, Drive une deuxième liste, Colab une troisième et le dashboard une quatrième.

CARTHAGO ONE doit rester la source officielle des données de production.

Exemple : Marcus est enregistré une seule fois. Son profil visuel peut être créé avec Flow, ses images peuvent être conservées dans Drive, son analyse peut être produite avec Gemini, mais toutes ces ressources doivent revenir au même identifiant de personnage dans CARTHAGO ONE.

Même principe pour :

* Les épisodes et scènes.

* Les costumes.

* Les armes et accessoires.

* Les navires.

* Les décors.

* Les acteurs et figurants.

* Les équipements.

* Les plans de caméra.

* Les documents.

* Les budgets et dépenses.

Chaque image, fichier, génération, validation et modification doit avoir un identifiant et une provenance.

### 5\. La chaîne complète de création d'une scène

Voici l'expérience que je veux dans ton futur studio :

### Exemple : une scène de bataille de CARTHAGO ONE

Étape 1 — Écriture

Tu écris la scène dans Script Studio.

Étape 2 — Analyse Gemini

Le système identifie les personnages, les armées, les lieux, les dialogues et les éléments de production.

Étape 3 — Validation

Tu confirmes les extractions et les besoins de production.

Étape 4 — Storyboard

Création des plans, cadrages, références visuelles et prompts.

Étape 5 — Prévisualisation

Flow/Veo pour les séquences visuelles ; Colab et modèles compatibles pour les traitements expérimentaux.

Étape 6 — Production

Les besoins approuvés alimentent les modules de casting, costumes, décors, accessoires, matériel, planning et budgets.

Étape 7 — Postproduction

Montage, musique, son, effets, versions et export des livrables.

### 6\. Le point le plus important : Google Colab doit avoir son propre département

Je ne veux plus qu'il soit traité comme un petit outil secondaire.

![How to Activate GPU Computing in Google Colab | Saturn Cloud Blog](https://images.openai.com/static-rsc-4/bA7DEdmzhWiPfWSaNDorzN5oC-6lZHqYPs_PzhtHrkevThhTrnGw93bkgAiIViPJHHUhcz27BB1Kv0DvFdQwpcATTkiulm9lJMwCpYUFdXdFH679zwV7yaZNfW3Tj_6JN2fghc1LA4-DyAQWPeFXxxFMuS1SpuMc2PnsIBkB6b3bVCxsukGELIp2pFvR0WNx?purpose=fullsize)

Je lui donnerais une place officielle dans le studio :

CARTHAGO ONE — AI COMPUTE LAB

Ses missions :

* Préparer les images de personnages à partir de références approuvées.

* Générer des lots de décors et d'environnements.

* Tester des modèles open source.

* Exécuter des workflows ComfyUI compatibles avec les règles Colab.

* Faire du traitement d'images et des transformations.

* Préparer les planches de storyboard.

* Produire des séquences de prévisualisation à partir d'images.

* Tester des modèles de segmentation et de détourage.

* Analyser des fichiers audio et vidéo.

* Préparer les médias avant leur importation dans CARTHAGO ONE.

### Son fonctionnement

* Notebook Colab versionné dans Drive.

* Modèle et dépendances identifiés.

* Paramètres de génération enregistrés.

* Identifiant du projet, épisode et scène.

* Résultats sauvegardés dans Drive.

* Import contrôlé dans le studio.

* Historique des calculs et consommation des unités.

* Arrêt et reprise des traitements lorsque possible.

Attention : Colab hébergé ne doit pas être utilisé comme serveur permanent de génération ou comme worker distant continu. Google interdit notamment certains services web persistants, le contournement de l'interface notebook et les workers distribués sur les runtimes gérés gratuits. On utilisera Colab pour ses vrais usages de notebooks et de calcul interactif. research.google.com +1

Pour les tâches continues, CARTHAGO ONE devra utiliser un worker auto-hébergé ou un fournisseur expressément autorisé, sans facturation automatique.

### 7\. LE CAHIER DES CHARGES MAÎTRE À DONNER À ANTIGRAVITY / MANUS

C'est le document de référence qui doit guider la transformation complète. Il ne faut pas lancer quinze développements indépendants : l'agent doit d'abord inventorier, concevoir l'architecture, puis développer par phases.

# MASTER PROJECT — CARTHAGO ONE GOOGLE AI FILM PRODUCTION STUDIO

## VISION

Transform the existing CARTHAGO ONE platform into a complete professional film and television production studio, using the user's existing Google AI Pro / Google One subscription, Google development tools, Google Workspace services, open-source software and authorized AI computing resources.

The platform must cover the entire filmmaking lifecycle:

IDEA → RESEARCH → DEVELOPMENT → SCREENPLAY → BREAKDOWN → STORYBOARD → PREVISUALIZATION → CASTING → PREPRODUCTION → PRODUCTION → POSTPRODUCTION → DISTRIBUTION → ARCHIVING.

The project is not a generic screenplay editor.

It is an integrated production management and creative environment for historical film and television projects, beginning with CARTHAGO ONE and its three Punic Wars series.

Existing application:
https://carthago-one.vercel.app/

IMPORTANT:
Preserve the existing application, all current modules, all existing data, and the established design.

Do not rebuild the platform from scratch.
Do not delete existing records.
Do not replace existing modules.
Do not create parallel databases.
Do not activate paid services without explicit approval.
Do not deploy without explicit approval.

---

# PART I — COMPLETE TECHNICAL AUDIT

Before writing code, inspect:

1. GitHub repository.
2. Application architecture.
3. Framework and dependencies.
4. Database and storage.
5. Existing authentication.
6. Existing production modules.
7. Existing APIs.
8. Existing data structures.
9. Current deployment configuration.
10. Existing media management.
11. Existing user roles and permissions.
12. Current backup and recovery strategy.

Prepare a complete inventory of existing and missing capabilities.

Identify existing functionality that can be reused.

Prepare a dependency map showing how every new module will communicate with the existing system.

Do not assume that the public demonstration page represents the current production database.

Deliver an audit report before modifying anything.

---

# PART II — GOOGLE AI PRO ECOSYSTEM

Create a dedicated section:

GOOGLE AI & SERVICES CENTER

It must provide a central directory of all supported Google services, their integration status, authentication, capabilities, limitations and costs.

## A. Google AI Studio

Use for:
- Gemini model experimentation.
- Structured script analysis.
- JSON generation.
- Scene decomposition.
- Production intelligence.
- Prompt engineering.
- Character analysis.
- Historical research assistance.
- Application prototyping.
- Testing model outputs.

Create reusable AI tasks and validated JSON schemas.

## B. Gemini

Build specialized production assistants:

1. Screenplay Assistant.
2. Historical Research Assistant.
3. Character Assistant.
4. Storyboard Assistant.
5. Production Breakdown Assistant.
6. Costume Assistant.
7. Art Direction Assistant.
8. Camera Assistant.
9. Sound Assistant.
10. Budget Assistant.
11. Scheduling Assistant.
12. Production Report Assistant.
13. Continuity Assistant.
14. Postproduction Assistant.

All assistants must use the same central production database and shared project identifiers.

## C. Google Colab — AI COMPUTE LAB

Make Google Colab a first-class component of CARTHAGO ONE.

Create a dedicated workspace with:

- Notebook library.
- Notebook templates.
- Project and episode association.
- Scene association.
- Model catalog.
- Dependency documentation.
- GPU runtime information.
- Compute-unit tracking when available.
- Runtime status.
- Execution history.
- Error reporting.
- Google Drive integration.
- Output management.
- Import/export.
- Version tracking.

Prepare specialized notebooks:

1. ComfyUI experimentation.
2. AI storyboard image generation.
3. Character reference image processing.
4. Historical environment generation.
5. Background generation.
6. Image segmentation.
7. Image enhancement.
8. Video frame processing.
9. Audio analysis.
10. Animatic preparation.
11. Batch image processing.
12. Model evaluation and comparison.

Support open-source models where their licenses permit the intended use.

All notebooks must be reproducible and versioned.

Do not use Colab managed runtimes as permanent web servers, publicly accessible image services, continuous background workers or distributed workers.

Do not bypass Colab usage restrictions.

Provide Drive-based export and import workflows.

Do not assume that the user's subscription gives unlimited GPU access.

Display the actual available usage and runtime information when obtainable.

## D. Google Flow and Veo

Create a dedicated VISUAL PREPRODUCTION workspace.

Prepare:
- Scene descriptions.
- Shot prompts.
- Character references.
- Environment references.
- Camera movements.
- Lighting instructions.
- Visual continuity instructions.
- Aspect ratios.
- Video generation instructions.
- Generated media records.

Support an honest export/import workflow.

When a supported public API is unavailable, use controlled manual handoff to Flow.

Never claim that Flow was called through an API when the user actually generated the video in its web interface.

Never automatically purchase credits.

## E. Google Flow Music

Create a MUSIC AND SOUND CONCEPT workspace.

Functions:
- Scene music requirements.
- Emotional atmosphere.
- Instrument references.
- Musical theme documentation.
- Soundtrack planning.
- Music generation handoff.
- Audio import.
- Music version history.
- Music rights and license tracking.
- Scene synchronization.

Do not assume Flow Music provides an API.

Do not treat generated music as cleared for commercial distribution without verifying applicable terms.

## F. Google Antigravity

Use Antigravity as the principal development and maintenance environment.

Prepare development tasks for:
- Repository analysis.
- Module development.
- API development.
- Database migrations.
- Testing.
- Bug fixing.
- Security review.
- Performance optimization.
- Documentation.
- Deployment preparation.

Require review of all modifications.

## G. Gemini in Android Studio

Prepare a future CARTHAGO ONE mobile application for production staff.

Potential features:
- Call sheets.
- Daily schedules.
- Crew contacts.
- Location information.
- Scene references.
- Production notifications.
- QR-code access to approved production documents.
- Secure offline access to authorized documents.
- Incident reporting.
- Equipment check-in and check-out.

Do not create the mobile application before defining and validating the shared API architecture.

## H. Gemini Notebook / NotebookLM

Create a Historical Research Library.

Organize:
- Primary historical sources.
- Ancient authors.
- Archaeological publications.
- Academic research.
- Chronologies.
- Military equipment.
- Architecture.
- Naval history.
- Historical characters.
- Historical controversies.

Prepare source packages for NotebookLM.

Do not invent an API or claim automatic synchronization if it is not officially supported.

---

# PART III — GOOGLE WORKSPACE INTEGRATION

Create a separate GOOGLE WORKSPACE CENTER.

## 1. Google Drive

Central document and media archive.

Folder architecture:

CARTHAGO ONE/
  00_PROJECT ADMIN/
  01_SERIES/
  02_EPISODES/
  03_SCREENPLAYS/
  04_STORYBOARDS/
  05_CHARACTERS/
  06_CASTING/
  07_COSTUMES/
  08_PROPS AND WEAPONS/
  09_ARMIES AND UNITS/
  10_SHIPS AND FLEET/
  11_LOCATIONS AND SETS/
  12_TECHNICAL EQUIPMENT/
  13_CREW AND DEPARTMENTS/
  14_SCHEDULES AND CALL SHEETS/
  15_BUDGETS AND EXPENSES/
  16_HISTORICAL RESEARCH/
  17_SAFETY AND PERMITS/
  18_PRODUCTION PHOTOS/
  19_VIDEO PREVISUALIZATION/
  20_POSTPRODUCTION/
  21_SOUNDTRACK AND AUDIO/
  22_MARKETING AND DISTRIBUTION/
  23_FINAL DELIVERABLES/
  24_ARCHIVES/

Features:
- OAuth connection.
- File picker.
- Upload and download.
- Search.
- Metadata.
- Version management.
- Controlled sharing.
- Backup.
- Synchronization status.

Use minimum necessary OAuth permissions, preferably file-specific access where practical.

Google Drive must not replace the primary database.

## 2. Google Docs

Prepare and export:
- Screenplays.
- Production bibles.
- Character biographies.
- Research reports.
- Shooting scripts.
- Production reports.
- Meeting minutes.
- Contracts and administrative documents.

## 3. Google Sheets

Prepare structured spreadsheets for:
- Production budgets.
- Expense reports.
- Equipment inventories.
- Costume inventories.
- Casting records.
- Extras.
- Crew schedules.
- Shooting schedules.
- Scene breakdowns.
- Resource allocation.
- Production statistics.

The CARTHAGO ONE database remains the authoritative source.

## 4. Google Slides

Generate:
- Series presentations.
- Investor presentations.
- Director's presentations.
- Production pitches.
- Historical dossiers.
- Visual presentations.
- Location presentations.
- Production reviews.

## 5. Google Forms

Create forms for:
- Casting applications.
- Crew applications.
- Costume measurements.
- Equipment requests.
- Location reports.
- Daily production reports.
- Safety incidents.
- Production feedback.

Form responses must be reviewed before entering official production records.

## 6. Google Calendar

Integrate:
- Shooting dates.
- Rehearsals.
- Casting appointments.
- Crew availability.
- Equipment reservations.
- Location reservations.
- Production meetings.
- Deadlines.

Support synchronization with approved production schedules.

## 7. Google Tasks

Provide:
- Tasks by department.
- Assigned person.
- Priority.
- Due date.
- Completion status.
- Production dependencies.

## 8. Gmail

Prepare controlled workflows for:
- Casting invitations.
- Crew communications.
- Supplier requests.
- Location requests.
- Production notices.
- Meeting invitations.
- Administrative correspondence.

Never send mass emails automatically without confirmation.

## 9. Google Vids

Create a presentation and communication workspace for:
- Production presentations.
- Behind-the-scenes concepts.
- Series introductions.
- Project presentations.
- Internal training.
- Marketing previews.

## 10. Google Photos

Use only as an optional reference and personal photo source when the authorized integration supports it.

Do not treat Google Photos as the authoritative production archive.

Respect photo permissions and personal privacy.

## 11. Google Earth

Support location research and geographical visualization.

Distinguish historical geographical reconstruction from modern geography.

Do not assume that AI Earth features advertised in the subscription are available in Canada.

## 12. Google Developer Program Premium

Create a documentation area for:
- Developer resources.
- Learning resources.
- Developer benefits.
- Integration documentation.

Do not invent API credits or cloud benefits.

---

# PART IV — COMPLETE FILM PRODUCTION DEPARTMENTS

Create a unified production system containing:

01. Executive Production.
02. Creative Development.
03. Historical Research.
04. Screenwriting.
05. Script Breakdown.
06. Storyboard.
07. Previsualization.
08. Direction.
09. Assistant Direction.
10. Casting.
11. Extras Management.
12. Character Management.
13. Costume Design.
14. Makeup and Hair.
15. Props and Weapons.
16. Military Units.
17. Animals.
18. Fleet and Ships.
19. Set Design.
20. Construction.
21. Location Management.
22. Camera Department.
23. Lighting Department.
24. Grip and Machinery.
25. Sound Department.
26. Special Effects.
27. Visual Effects.
28. Stunts and Fight Coordination.
29. Production Logistics.
30. Transport.
31. Accommodation and Catering.
32. Crew Management.
33. Shooting Schedules.
34. Call Sheets.
35. Budgeting and Accounting.
36. Safety and Inspections.
37. Permits and Authorizations.
38. Production Reports.
39. Editing.
40. Color Grading.
41. Sound Editing and Mixing.
42. Music and Score.
43. Subtitles and Localization.
44. Marketing and Publicity.
45. Distribution and Delivery.
46. Archive and Rights Management.

These departments must reuse and enrich the existing CARTHAGO ONE modules.

Do not create duplicate modules where functionality already exists.

---

# PART V — SCREENPLAY AND AUTOMATIC BREAKDOWN

The screenplay must become the starting point for production intelligence.

When a user writes or imports a scene, the system must identify:

- Scene number.
- Interior or exterior.
- Location.
- Time of day.
- Characters.
- Dialogue.
- Extras.
- Armies.
- Costumes.
- Makeup.
- Props.
- Weapons.
- Animals.
- Ships.
- Sets.
- Camera equipment.
- Lighting.
- Sound.
- Visual effects.
- Practical effects.
- Stunts.
- Safety requirements.
- Historical references.
- Estimated shooting requirements.

Every extraction must include its source text and confidence.

The AI must distinguish explicit information, inferred information and missing information.

Never invent production quantities, costs, actor assignments, inventory, historical sources or confirmed availability.

Use a human approval center before modifying master records.

---

# PART VI — STORYBOARD AND VISUAL CONTINUITY

Implement:

- Shot lists.
- Shot descriptions.
- Shot sizes.
- Camera angles.
- Camera movements.
- Lenses where specified.
- Lighting.
- Character placement.
- Environment.
- Props.
- Costumes.
- Duration.
- Image references.
- AI image generation.
- Alternative image proposals.
- Shot approval.
- Storyboard exports.
- Animatic preparation.

Create reusable character reference sheets.

Create reusable location reference sheets.

Create visual continuity tracking across episodes.

Track model, seed, prompt, source image, generation date, model license and resulting asset.

Generated images must be identified as AI previsualization, not historical evidence.

---

# PART VII — PRODUCTION DATA ARCHITECTURE

Maintain one central database.

Reuse existing tables and models whenever possible.

Add only missing entities.

All resources must have stable identifiers.

All scene occurrences must reference master resources.

Track:
- Resource requirements.
- Actual inventory.
- Availability.
- Reservations.
- Missing quantities.
- Approval.
- Continuity.
- Production status.
- Cost.
- Source.
- Version history.

Never delete a master resource because a new script version no longer references it.

Never overwrite historical or production records without a traceable operation.

---

# PART VIII — GOOGLE INTEGRATION ARCHITECTURE

Build a modular integration layer:

GeminiService
GoogleAIStudioService
GoogleDriveService
GoogleOAuthService
GoogleDocsService
GoogleSheetsService
GoogleSlidesService
GoogleFormsService
GoogleCalendarService
GoogleTasksService
GmailService
GoogleColabWorkflowService
GoogleFlowHandoffService
GoogleVeoService
GoogleVidsService
GoogleEarthService
NotebookResearchExportService

Only implement direct services where official supported APIs exist.

For web-only products, implement a documented export/import workflow.

Do not fabricate endpoints.

Use server-side credentials and secure OAuth handling.

Request minimum necessary permissions.

Provide disconnect and revoke functionality.

Log integration activity.

---

# PART IX — AI COST AND SUBSCRIPTION CONTROL

Create a central AI Usage and Cost Dashboard.

For each service, show:

- Subscription benefit.
- Included access.
- Actual usage where available.
- Quotas.
- Compute units.
- API billing status.
- Model.
- Usage history.
- Additional cost risk.
- Service status.

Separate:

A. Google AI Pro subscription features.
B. Google Workspace features.
C. Google API services.
D. Google Cloud paid services.
E. Open-source self-hosted tools.
F. External paid services.

Default rules:

- No paid API activation.
- No automatic billing.
- No automatic credit purchases.
- No paid fallback.
- No unapproved Cloud resources.
- No surprise charges.

Google AI Pro benefits must never be represented as unlimited API credits.

---

# PART X — SECURITY, RIGHTS AND COMPLIANCE

Implement:

- Role-based access.
- Project permissions.
- Department permissions.
- OAuth token security.
- Audit history.
- Secure media links.
- Backup and recovery.
- Consent management.
- Document confidentiality.
- Personal data protection.
- Copyright tracking.
- Image and model licensing.
- Music licensing.
- Actor release tracking.
- Location release tracking.
- Contract versioning.
- Production safety records.

AI-generated material must retain its generation provenance.

Historical references must retain source attribution.

Do not use unlicensed images or music in commercial deliverables.

---

# PART XI — DASHBOARD DESIGN

Create a premium studio interface.

Main sections:

1. Studio Overview.
2. Creative Development.
3. Series and Episodes.
4. Script Studio.
5. AI Breakdown.
6. Storyboard Studio.
7. Previsualization.
8. Historical Research.
9. Characters and Casting.
10. Art Department.
11. Production Departments.
12. Shooting Management.
13. Finance.
14. Postproduction.
15. Marketing and Distribution.
16. Google AI Center.
17. Google Workspace Center.
18. AI Compute Lab.
19. Integration Settings.
20. Security and Administration.

Provide a unified search and global navigation.

Provide project, series, episode and scene context throughout the application.

Maintain the existing CARTHAGO ONE visual identity.

Do not replace the existing dashboard design without approval.

---

# PART XII — IMPLEMENTATION ROADMAP

PHASE 0 — AUDIT

Inspect all existing functionality and prepare an architecture report.

PHASE 1 — FOUNDATION

Establish data architecture, backup, permissions, integration settings and central Google services directory.

PHASE 2 — GOOGLE WORKSPACE

Connect Drive, Docs, Sheets, Slides, Calendar, Forms, Tasks and Gmail using supported APIs and OAuth.

PHASE 3 — GEMINI INTELLIGENCE

Implement Script Studio analysis, historical research assistance, structured extraction and production breakdown.

PHASE 4 — STORYBOARD AND PREVISUALIZATION

Implement storyboard, Flow export/import, image references and AI image workflows.

PHASE 5 — COLAB AI COMPUTE LAB

Implement notebook library, Drive workflows, approved experiments, model documentation, compute tracking and result import.

PHASE 6 — PRODUCTION MANAGEMENT

Complete department synchronization, casting, crew, equipment, locations, schedules, budgets and safety.

PHASE 7 — POSTPRODUCTION

Implement editing documentation, sound, music, subtitles, deliverables and archive.

PHASE 8 — MOBILE

Develop the mobile application after the central APIs and permissions have been validated.

PHASE 9 — TESTING AND RELEASE

Execute full integration and regression tests.

---

# PART XIII — ACCEPTANCE TESTS

The project is not complete until:

1. Existing records remain intact.
2. Existing modules remain operational.
3. A screenplay can be imported and edited.
4. Scenes can be extracted.
5. Character records are reused.
6. No duplicate production resources are created.
7. Storyboard shots can be generated and edited.
8. Image references remain associated with their scenes.
9. Google Drive files can be linked and retrieved.
10. Google Workspace integrations respect OAuth permissions.
11. Calendar and Tasks operations can be tested.
12. Colab notebooks can export results into Drive.
13. Colab outputs can be imported into the correct project.
14. Flow exports and imports are traceable.
15. API costs are clearly distinguished from subscription benefits.
16. No unauthorized paid service is activated.
17. Security and backup tests pass.
18. The application works on desktop and mobile.
19. All integrations report real status, not simulated status.
20. All modifications can be audited and recovered.

---

# FINAL DELIVERY REQUIREMENTS

Deliver:

- Complete technical audit.
- Existing module inventory.
- New architecture diagram.
- Database relationship diagram.
- Google integration matrix.
- API availability matrix.
- Subscription and cost matrix.
- Security architecture.
- Implementation roadmap.
- Test plan.
- List of files changed.
- List of migrations.
- Documentation for every integration.

Do not mark an integration complete merely because a button or settings page exists.

Do not deploy to production without explicit approval.

FINAL OBJECTIVE:

CARTHAGO ONE must become a complete, modular, historically responsible, AI-assisted film production studio.

The platform must connect creative work, research, production, administration, technical resources, media generation, postproduction and distribution.

Google AI Pro must be used wherever its actual included benefits permit.

Open-source alternatives must be preferred when they avoid additional costs.

The CARTHAGO ONE database and production workflow must remain under the owner's control.

Build the complete architecture first. Develop it progressively without destroying or repeating existing work.

### 8\. Les documents officiels à garder comme références

Voici les pages importantes pour vérifier les avantages et les limites avant chaque intégration :

Google AI Pro et ses avantages

[Guide officiel Google AI Pro](https://support.google.com/googleone/answer/14534406?hl=fr-CA&utm_source=chatgpt.com)

Google Colab — conditions et limites

[FAQ officielle Colab](https://research.google.com/colaboratory/faq.html?utm_source=chatgpt.com)[Connexion à un environnement local](https://research.google.com/colaboratory/local-runtimes.html?utm_source=chatgpt.com)

Google Workspace API

[Activer les API Workspace](https://developers.google.com/workspace/guides/enable-apis?utm_source=chatgpt.com)[Permissions OAuth](https://developers.google.com/identity/protocols/oauth2/scopes?utm_source=chatgpt.com)

Google AI Studio

[AI Studio](https://aistudio.google.com/?utm_source=chatgpt.com)

Google Antigravity

[Antigravity](https://antigravity.google/?utm_source=chatgpt.com)

### 9\. Avant de commencer : la règle qui va nous éviter de tout refaire

Je veux que le développement soit piloté par un registre central des capacités.

Chaque fonctionnalité doit avoir un état réel :

* Déjà présente dans CARTHAGO ONE.

* À améliorer.

* À intégrer avec Google.

* À intégrer avec un logiciel open source.

* Non disponible par API.

* Nécessite un abonnement ou une facturation distincte.

* À développer ultérieurement.

Cela permettra de ne jamais recommencer un module parce qu'un autre développeur ignore qu'il existe déjà.

Et surtout, chaque module devra connaître les dépendances des autres. Par exemple, une modification de scénario devra déclencher une vérification de continuité, de storyboard, de planning et de budget, sans effacer les données déjà approuvées.

Mon ordre de travail recommandé : audit complet, architecture et registre des capacités, puis fondation Google Workspace et Gemini, ensuite Script Studio, Colab et Storyboard, et enfin les départements de production et de postproduction.

On ne lance pas un développement massif à l'aveugle. On construit d'abord le plan directeur pour que chaque nouvelle étape s'ajoute à la précédente au lieu de la recommencer.


========================================================================================================================
Bro, là tu viens de trouver une fonction qui peut nous faire gagner énormément de temps. ❤️

J'ai compris : tu ne veux plus remplir manuellement les champs de chaque épisode. Tu veux donner au système un document contenant toute l'histoire, et le système doit comprendre, extraire, classer et distribuer automatiquement les informations dans les rubriques de ton application.

J'ai préparé un premier fichier JSON complet pour notre épisode 1, avec :

* le synopsis et l'objectif ;

* les cinq événements synchronisés ;

* les cinq camps et leurs personnages ;

* les épices sélectionnées ;

* les lieux ;

* les éléments historiques à vérifier ;

* les traditions, religions, commerces et éléments de production ;

* les images, vidéos, cartes et trailers à préparer ;

* les intrigues qui continuent dans les épisodes suivants.

Fichier JSON — Carthago épisode 1

Structure complète de départ, prête à servir de modèle d'importation.

Prêt

Télécharger le JSON de l'épisode 1

### 1\. Le nouveau module : « Importation intelligente »

À intégrer dans le module Épisodes

Sur la liste des épisodes, je propose un nouveau bouton à côté des actions existantes :

Épisode 01 — Les ombres de Messine

ModifierSupprimerMonterImporter JSON / TXT

Dans le formulaire d'édition également :

Importer un épisode complet

Dépose un fichier JSON ou TXT. Le système extrait le contenu et préremplit les rubriques.

JSON · TXT · Images · Vidéos

### 2\. Comment le système doit fonctionner

* Importation

    L'utilisateur choisit un fichier JSON ou TXT, ou le dépose dans la zone d'importation.

* Extraction intelligente

    Le système identifie automatiquement les titres, synopsis, objectifs, personnages, camps, événements, épices, lieux, dates et continuités.

* Classification

    Chaque information est envoyée dans sa rubrique correspondante. Les personnages sont rapprochés de la base Personnages et rôles.

* Aperçu avant validation

    Le système montre ce qu'il a trouvé, les champs qui seront créés, ceux qui seront actualisés et les informations qui nécessitent une vérification.

* Enregistrement

    Après validation, les données sont enregistrées dans les modules correspondants, avec conservation du document original.

### 3\. Les rubriques qui doivent être alimentées automatiquement

| Rubrique de l'application | Données extraites                                      |
| ------------------------- | ------------------------------------------------------ |
| Épisodes                  | Titre, numéro, synopsis, objectif, période             |
| Événements                | Les cinq événements synchronisés et leurs conséquences |
| Camps                     | Rome, Carthage, Messine, société et entourage          |
| Personnages et rôles      | Nom, fonction, camp, importance, relations             |
| Épices                    | Catégorie, description, utilisation                    |
| Emplacements              | Ville, palais, port, marché, camp, temple              |
| Histoire                  | Faits historiques, dates, éléments à vérifier          |
| Civilisation              | Religions, traditions, costumes, commerces             |
| Production                | Décors, navires, armes, ateliers, objets               |
| Images                    | Images de référence, affiches, storyboards             |
| Vidéos                    | Trailers, teasers, séquences de présentation           |
| Continuité                | Intrigues ouvertes, conséquences, épisodes liés        |

Très important : si un personnage existe déjà dans la rubrique Personnages, il ne faut pas créer un doublon. Le système doit le reconnaître et simplement ajouter son rôle dans l'épisode.

### 4\. Images, vidéos et trailers

Je veux que le système dispose d'une vraie médiathèque associée à chaque épisode.

![Carthaginian Harbor: Ancient Ships at Dusk - ChatbotsPlace](https://images.openai.com/static-rsc-4/FAV2xeOq919TRvo3CQNf6D6w7Xnq4T5RAg3NyizTjbkjPXtkEzGOGGayiNcqKKvwYdtPreB1D0tfQqI_6E5nJDdBePFycRsQplaDTSwVep1uXqmkzUwqylIf-rinwXYYJXNsTyreWqA0nIf6-mVO8cJU0Tr4fG0nzGqGRL0rhfBYAq965Dhwnp0l5oiWsps1?purpose=fullsize)

Galerie d'images

Références visuelles, personnages, costumes, décors, cartes et storyboards.

![Una legión romana era una ciudad de 5,000 hombres que levantaba su propio campamento fortificado cada noche, producía su comida, fabricaba sus armas y se gobernaba a sí misma en territorio enemigo: así funcionaba la máquina militar más eficiente que existió antes del siglo XX y que ningún ejército posterior logró igualar en autosuficiencia](https://images.openai.com/static-rsc-4/drXzTzoIomQlqATC10mJIamYCxTWgMUihquwsYK9IvX0a20er_JjsU9xhsOBdt-giHoInQwxyvDWSBySCE1Q45dxB1x-8uVMnVLUD9Xkqil26a5f3JGe8RTET1jwUdFYOPEuTO4qQVIvtxwpLvPZC9L7DWvEyHXHAFB3bDOO1jiPHgP0TzwHMzv4byAZxc2B?purpose=fullsize)

Médiathèque vidéo

Trailers, teasers, séquences, extraits et vidéos de présentation.

Le JSON contiendra les descriptions, références, liens et métadonnées des médias. Les fichiers image et vidéo seront téléversés séparément dans le stockage de l'application.

Il faudra notamment pouvoir associer plusieurs trailers à un même épisode : 15 secondes, 30 secondes, 60 secondes, version française, version anglaise, version alternative.

### 5\. Cahier des charges à transmettre au développeur

Voici le texte technique que je recommande d'utiliser pour développer cette fonction dans ton application existante.

# CAHIER DES CHARGES — IMPORTATION INTELLIGENTE DES ÉPISODES
## Projet CARTHAGO — Module Épisodes

### OBJECTIF

Développer une fonction d'importation intelligente directement intégrée au module Épisodes de Carthago.

L'administrateur doit pouvoir téléverser un document JSON ou TXT contenant toutes les informations d'un épisode. Le système doit analyser le contenu, extraire les données, les classer et préremplir automatiquement les rubriques existantes de l'application.

L'objectif est de supprimer la saisie manuelle répétitive.

### 1. INTERFACE

Ajouter un bouton « Importer JSON / TXT » dans la liste des épisodes, à proximité des boutons Modifier, Supprimer et des commandes de positionnement.

Ajouter également un bouton d'importation dans le formulaire de création et de modification d'un épisode.

Créer une fenêtre d'importation avec :
- Zone de glisser-déposer.
- Sélection de fichiers JSON et TXT.
- Affichage du nom et de la taille du fichier.
- Bouton Analyser le document.
- Barre de progression.
- Aperçu des informations extraites.
- Bouton Importer et enregistrer.
- Bouton Annuler.

### 2. EXTRACTION DES DONNÉES

Le système doit reconnaître et extraire :

- Informations générales de l'épisode.
- Numéro, titre, série et saison.
- Synopsis court et détaillé.
- Objectif principal et enjeux dramatiques.
- Événements synchronisés.
- Camps et factions.
- Personnages et fonctions.
- Relations entre personnages.
- Épices et catégories.
- Lieux et emplacements.
- Dates et périodes historiques.
- Traditions et religions.
- Activités économiques et commerciales.
- Marchés et esclavage.
- Ateliers, industries et constructions navales.
- Armes, équipements et costumes.
- Palette de couleurs.
- Décors et accessoires.
- Images et vidéos.
- Storyboards.
- Trailers et teasers.
- Intrigues ouvertes et continuité.
- Éléments historiques à vérifier.

### 3. CLASSIFICATION AUTOMATIQUE

Chaque information doit être affectée à sa rubrique correspondante.

Les personnages doivent être enregistrés dans la rubrique globale Personnages et rôles et associés à leur camp et à leurs épisodes.

Les camps doivent utiliser des couleurs distinctes et configurables.

Les épices doivent être associées à leur catégorie et à l'événement dans lequel elles interviennent.

Les événements doivent conserver leur ordre, leurs relations et leurs conséquences.

Les emplacements doivent être réutilisables entre plusieurs épisodes.

### 4. GESTION DES DOUBLONS

Avant toute création :

- Rechercher les personnages existants par identifiant et nom normalisé.
- Rechercher les camps existants.
- Rechercher les lieux existants.
- Rechercher les épices déjà enregistrées.
- Réutiliser les entités existantes lorsque cela est possible.
- Ne jamais supprimer ou remplacer une donnée existante sans confirmation.

### 5. IMPORTATION JSON

Le JSON constitue le format structuré de référence.

Le système doit :
- Valider la structure et la version du schéma.
- Vérifier les champs obligatoires.
- Accepter les champs optionnels.
- Afficher les erreurs de validation.
- Accepter les imports partiels.
- Préserver les données inconnues dans le document source.
- Afficher un aperçu avant enregistrement.

### 6. IMPORTATION TXT

Développer un extracteur capable de comprendre un document narratif libre.

Il doit identifier les titres, paragraphes, listes, tableaux, noms de personnages, dialogues descriptifs, lieux, événements, objectifs et catégories.

Si un service d'intelligence artificielle est utilisé, il doit produire une structure JSON conforme au schéma Carthago.

Ne jamais inventer silencieusement une information manquante. Les informations incertaines doivent être marquées « À vérifier ».

### 7. FUSION AVEC LE FORMULAIRE EXISTANT

L'importation doit fonctionner dans les deux sens :

- Si un champ du formulaire contient déjà une information, la préserver.
- Si le fichier contient une nouvelle information, proposer de l'ajouter.
- Si une information est différente, présenter les deux versions.
- Permettre de choisir entre conserver, remplacer ou fusionner.
- Ne jamais écraser automatiquement un contenu déjà validé.

Les données déjà saisies manuellement dans le formulaire doivent être intégrées à la même structure que les données importées.

### 8. IMAGES ET VIDÉOS

Créer une médiathèque par épisode avec :

- Importation de plusieurs images.
- Importation de plusieurs vidéos.
- Prévisualisation des fichiers.
- Description et catégorie de chaque média.
- Association aux personnages, lieux et événements.
- Galerie d'images.
- Gestion des storyboards.
- Gestion de plusieurs trailers par épisode.
- Versions linguistiques et durées différentes.

Les médias doivent être stockés dans le stockage du projet, avec leurs URL et métadonnées enregistrées en base de données.

Ne pas intégrer les fichiers binaires dans le JSON.

### 9. CONTINUITÉ ENTRE ÉPISODES

Créer des relations entre les intrigues et les épisodes.

Une intrigue peut commencer dans un épisode, continuer dans plusieurs épisodes et se terminer plus tard.

Le système doit enregistrer :
- Épisode d'introduction.
- Épisodes de continuation.
- Personnages concernés.
- Événements liés.
- Épisode de résolution.
- Conséquences narratives.

### 10. STOCKAGE ET SÉCURITÉ

Respecter l'architecture existante du projet et sa base de données.

Si le projet utilise Supabase :
- Stocker les métadonnées dans PostgreSQL.
- Stocker les images et vidéos dans Supabase Storage.
- Respecter les politiques RLS.
- Vérifier les droits administrateur.
- Conserver le document importé original.
- Journaliser les opérations d'importation.

Ne pas créer une deuxième base de données indépendante si les tables existantes peuvent être étendues.

### 11. DESIGN

Respecter strictement le thème visuel existant de Carthago.

Interface professionnelle, lisible et responsive.

Utiliser des couleurs distinctes pour :
- Rome.
- Carthage.
- Messine et les territoires siciliens.
- Personnages.
- Épices.
- Événements.
- Alertes historiques.
- Médias.

### 12. RÉSULTAT ATTENDU

Un administrateur peut importer un seul document contenant toute l'histoire d'un épisode et retrouver automatiquement les informations réparties dans les différents modules de Carthago.

Le système doit permettre de gérer les 90 épisodes sans avoir à remplir manuellement chaque champ.

L'importation doit être réversible, contrôlable et sans perte de données.

IMPORTANT : analyser d'abord l'architecture existante, les formulaires, les tables, les composants et les relations entre modules. Réutiliser les fonctions et les composants existants. Ne pas reconstruire le dashboard et ne pas modifier les autres modules sans nécessité.

### 6\. Ma recommandation technique

Je ferais le développement en deux étapes :

Étape 1 — Importation structurée JSON/TXT. C'est la priorité. On teste notre fichier épisode 1, puis on vérifie que toutes les rubriques sont correctement alimentées.

Étape 2 — Intelligence et médias. On ajoute l'extraction des documents narratifs libres, les associations automatiques de personnages, la médiathèque et la continuité des intrigues.

Et une règle essentielle : le système ne doit jamais considérer un épisode comme définitivement validé simplement parce qu'un fichier a été importé. L'importation prépare et organise le travail ; c'est toi qui valides le contenu.

C'est cette fonction qui va devenir notre outil central pour construire les 90 épisodes sans passer notre temps à recopier les mêmes informations dans quinze formulaires. ❤️
import json, os

data = {
  "format": "carthago.episode-import",
  "schema_version": "1.0.0",
  "project": {
    "title": "Carthago",
    "series": 1,
    "season": 1,
    "language": "fr",
    "purpose": "Bible de développement audiovisuel et présentation aux maisons de production",
    "historical_fiction_policy": {
      "preserve_original_episode_story": True,
      "distinguish_historical_facts_from_fiction": True,
      "do_not_invent_historical_certainties": True,
      "allow_dramatic_improvisation": True
    }
  },
  "episode": {
    "episode_number": 1,
    "episode_code": "S1E01",
    "title": "Les ombres de Messine",
    "working_title": "Les ombres de Messine",
    "status": "draft",
    "period": {
      "display": "Crise de Messine, contexte menant à 264 av. J.-C.",
      "start_year_bce": 265,
      "end_year_bce": 264,
      "chronology_note": "La mort d'Agathocle date de 289 av. J.-C. et la prise de Messine par les Mamertins lui est postérieure. La crise d'Hiéron II et l'intervention romaine se situent autour de 265–264 av. J.-C. Ne pas représenter ces événements comme simultanés sans transition temporelle explicite."
    },
    "logline": "Alors que Rome prépare secrètement son avancée vers la Sicile, un marchand carthaginois apparemment respectable transmet des renseignements aux Romains pendant qu'Hamilcar commence à bâtir son propre réseau d'observation.",
    "objective": "Présenter les deux puissances, introduire les personnages majeurs, établir la crise de Messine et lancer les premiers réseaux d'espionnage sans déclencher encore une guerre ouverte entre Rome et Carthage.",
    "synopsis": {
      "short": "À la suite des bouleversements en Sicile, Rome prépare discrètement une intervention autour de Messine. À Carthage, une grande réception chez Hamilcar et Imilcé rassemble les élites, tandis qu'un marchand lié au marché des esclaves collecte des renseignements pour Rome. Hamilcar remarque des rumeurs inquiétantes et commence à organiser un réseau carthaginois. À Messine, Hiéron II tente de contenir les Mamertins, dont les chefs Brutus et Marisso maintiennent la cité sous tension.",
      "detailed": "La mort d'Agathocle a laissé un héritage de rivalités en Sicile. Les Mamertins, anciens mercenaires campaniens, se sont emparés de Messine et y ont établi leur domination. La cité est devenue un point de tension entre les puissances voisines. À Rome, Appius Claudius rassemble des responsables politiques et militaires favorables à une action en Sicile. Des officiers étudient les routes, les mouvements maritimes et les rapports de force locaux. Une opération clandestine cherche à affaiblir les positions carthaginoises, à recueillir des informations et à préparer le terrain politique à une intervention romaine.\n\nÀ Messine, Brutus et son adjoint Marisso contrôlent la cité et ses accès. Une foule d'environ deux mille mercenaires agités se rassemble devant le palais d'Hiéron II. Les soldats réclament satisfaction et menacent de provoquer le chaos. Hiéron II tente d'éviter une confrontation immédiate. Il laisse les Mamertins quitter le village ou la cité selon la version retenue dans le conducteur, tout en promettant de les poursuivre. Leur départ ne résout rien : il déplace la menace.\n\nÀ Carthage, la ville poursuit son activité : port, marchés, ateliers, entrepôts, commerces et sanctuaires. Hamilcar et Imilcé accueillent une grande réception réunissant familles influentes, sénateurs, généraux, marchands, ambassadeurs, mercenaires et représentants de différentes cités. La célébration donne à voir la richesse de Carthage, ses traditions, ses vêtements, ses musiciens et sa vie religieuse. Hamilcar circule parmi les invités, écoute les nouvelles de Sicile et observe les rivalités et les conversations interrompues.\n\nParmi les invités se trouve un riche marchand connu dans le commerce des esclaves. Il est en réalité un informateur romain. Sa couverture lui permet d'observer les officiers, de repérer les alliances et de recueillir des informations sur les navires et les cargaisons. Il ne doit pas être découvert dans cet épisode. Hamilcar, de son côté, commence à organiser un réseau de renseignements à partir de personnes de confiance dans les ports et les marchés. À Rome, Appius Claudius poursuit ses préparatifs. À Messine, les Mamertins restent une menace. L'épisode se termine sur l'idée que la guerre secrète a commencé avant la guerre ouverte.",
      "source_text": "Synopsis développé à partir des éléments fournis par le créateur dans la conversation. À valider et à compléter avec le conducteur original de l'épisode."
    },
    "core_story": {
      "premise": "Rome et Carthage cherchent à préserver ou étendre leur influence en Sicile. La crise de Messine devient un terrain d'observation, de manipulation et de préparation.",
      "central_conflict": "La préparation clandestine de Rome et la mise en place progressive d'un réseau carthaginois de renseignement.",
      "dramatic_question": "Hamilcar découvrira-t-il qu'un marchand invité à sa réception travaille pour Rome avant que celui-ci ne transmette des informations décisives ?",
      "ending_hook": "Le marchand espion quitte la réception avec des informations et une couverture intacte. Hamilcar ordonne discrètement de surveiller les mouvements commerciaux liés à Messine."
    },
    "camps": [
      {
        "id": "rome",
        "name": "Rome",
        "color": "#A83232",
        "objective": "Préparer une intervention en Sicile et obtenir des renseignements sans révéler immédiatement toutes les intentions romaines.",
        "characters": [
          {"name": "Appius Claudius", "role": "Responsable politique et moteur de la préparation romaine", "importance": "principal", "historical_status": "historical"},
          {"name": "Marcus", "role": "Collaborateur ou officier associé à Appius Claudius; identité à préciser", "importance": "secondary", "historical_status": "to_verify"},
          {"name": "Sénateurs favorables à l'intervention", "role": "Faction politique favorable à l'action en Sicile", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Sénateurs conservateurs", "role": "Faction prudente opposée à une aventure militaire mal préparée", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Officiers supérieurs romains", "role": "Préparation militaire et étude des mouvements", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Responsables du renseignement", "role": "Coordination des informateurs et opérations clandestines", "importance": "ensemble", "historical_status": "fictional_group"}
        ]
      },
      {
        "id": "carthage",
        "name": "Carthage",
        "color": "#D49A35",
        "objective": "Comprendre les intentions romaines et protéger les intérêts carthaginois en Sicile.",
        "characters": [
          {"name": "Hamilcar Barca", "role": "Général carthaginois; observateur stratégique et organisateur du renseignement", "importance": "principal", "historical_status": "historical"},
          {"name": "Imilcé", "role": "Épouse d'Hamilcar; hôtesse et figure familiale", "importance": "principal", "historical_status": "historical_tradition_to_verify"},
          {"name": "Hannibal enfant", "role": "Jeune fils d'Hamilcar; présence familiale", "importance": "secondary", "historical_status": "historical"},
          {"name": "Hannon", "role": "Personnalité politique carthaginoise; faction et identité à préciser", "importance": "secondary", "historical_status": "historical_name_to_disambiguate"},
          {"name": "Magon", "role": "Personnage carthaginois; lien familial ou politique à préciser", "importance": "secondary", "historical_status": "to_verify"},
          {"name": "Adonibal", "role": "Proche ou officier d'Hamilcar; fonction à confirmer dans le conducteur", "importance": "secondary", "historical_status": "fictional_or_to_verify"},
          {"name": "Généraux carthaginois", "role": "Représentants de l'appareil militaire", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Anciens du Conseil", "role": "Élite politique et délibérative", "importance": "ensemble", "historical_status": "fictional_group"}
        ]
      },
      {
        "id": "messina_sicily",
        "name": "Messine / Sicile",
        "color": "#3C78A8",
        "objective": "Contrôler Messine, contenir les Mamertins et préserver l'équilibre local.",
        "characters": [
          {"name": "Hiéron II", "role": "Dirigeant de Syracuse; cherche à contenir la crise mamertine", "importance": "principal", "historical_status": "historical"},
          {"name": "Brutus", "role": "Chef mamertin dans cette adaptation; identité historique à vérifier", "importance": "principal", "historical_status": "fictional_or_to_verify"},
          {"name": "Marisso", "role": "Adjoint de Brutus dans cette adaptation", "importance": "secondary", "historical_status": "fictional"},
          {"name": "Chefs mamertins", "role": "Commandement des groupes mercenaires", "importance": "ensemble", "historical_status": "historical_group_fictional_members"},
          {"name": "Officiers de Syracuse", "role": "Exécution des décisions d'Hiéron II", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Messagers", "role": "Transmission des nouvelles entre les cités et les camps", "importance": "ensemble", "historical_status": "fictional_group"}
        ]
      },
      {
        "id": "carthaginian_society",
        "name": "Société carthaginoise",
        "color": "#4A8B69",
        "objective": "Montrer la vie urbaine, les échanges, les réseaux commerciaux et les espaces sociaux où circulent les informations.",
        "characters": [
          {"name": "Grand marchand du marché des esclaves", "role": "Commerçant influent et espion romain sous couverture", "importance": "principal", "historical_status": "fictional"},
          {"name": "Commerçants", "role": "Réseaux économiques et sources de rumeurs", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Artisans", "role": "Vie économique et production urbaine", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Prêtres", "role": "Vie religieuse et cérémonies", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Danseuses et musiciens", "role": "Animation de la réception et vie culturelle", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Invités et serviteurs", "role": "Vie de palais, circulation des informations et observation", "importance": "ensemble", "historical_status": "fictional_group"}
        ]
      },
      {
        "id": "entourage",
        "name": "Entourage et réseaux",
        "color": "#8A6AA8",
        "objective": "Faire exister les relations privées, les rivalités et les intermédiaires qui influencent les décisions publiques.",
        "characters": [
          {"name": "Femmes des familles influentes", "role": "Relations sociales, observation, alliances et rivalités", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Gardes du palais", "role": "Protection et contrôle des accès", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Représentants des mercenaires", "role": "Négociation, pression et circulation des nouvelles", "importance": "ensemble", "historical_status": "fictional_group"},
          {"name": "Ambassadeurs", "role": "Relations entre cités et puissances", "importance": "ensemble", "historical_status": "fictional_group"}
        ]
      }
    ],
    "synchronized_events": [
      {
        "event_id": "E01-01",
        "title": "Préparation clandestine romaine",
        "camp_ids": ["rome"],
        "locations": ["Rome", "Curie", "lieux de réunion militaires"],
        "objective": "Préparer une action en Sicile et mettre en place des relais de renseignement.",
        "actions": ["Appius Claudius réunit des responsables influents", "Des officiers étudient les routes et les positions", "Des agents reçoivent des instructions confidentielles"],
        "spices": ["sabotage", "opération clandestine", "espionnage", "pression politique"],
        "consequence": "Rome dispose de premiers renseignements et prépare une intervention.",
        "continuity": "À poursuivre dans les épisodes suivants; ne pas révéler immédiatement l'ensemble du plan."
      },
      {
        "event_id": "E01-02",
        "title": "La crise des mercenaires devant Hiéron II",
        "camp_ids": ["messina_sicily"],
        "locations": ["Messine", "palais d'Hiéron II", "abords de la cité"],
        "objective": "Éviter une explosion de violence tout en maintenant une menace contre les Mamertins.",
        "actions": ["Environ 2 000 mercenaires se rassemblent", "Brutus et Marisso maintiennent leur autorité", "Hiéron II cherche à calmer la situation", "Un départ est autorisé ou négocié, avec promesse de poursuite ultérieure"],
        "spices": ["révolte de mercenaires", "pression politique", "rivalité de chefs", "ultimatum"],
        "consequence": "La crise immédiate est contenue, mais le conflit est déplacé et non résolu.",
        "continuity": "Les Mamertins restent actifs; préciser dans le conducteur s'ils quittent Messine ou un village voisin."
      },
      {
        "event_id": "E01-03",
        "title": "La réception d'Hamilcar et d'Imilcé",
        "camp_ids": ["carthage", "carthaginian_society", "entourage"],
        "locations": ["Carthage", "résidence d'Hamilcar", "cour et salles de réception"],
        "objective": "Présenter les élites, la famille d'Hamilcar, les réseaux sociaux et les tensions sous les apparences festives.",
        "actions": ["Les invités arrivent", "Hamilcar circule et recueille les nouvelles de Sicile", "Les conversations révèlent des rivalités et des jalousies", "La fête montre les traditions, la musique, les vêtements et les pratiques sociales"],
        "spices": ["réception", "jalousie", "chuchotements", "regards suspects", "alliances sociales", "relations secrètes"],
        "consequence": "Le spectateur découvre les personnages et les rapports de force carthaginois.",
        "continuity": "Les relations et rivalités introduites doivent être suivies dans les épisodes ultérieurs."
      },
      {
        "event_id": "E01-04",
        "title": "Le marchand espion",
        "camp_ids": ["rome", "carthage", "carthaginian_society"],
        "locations": ["marché de Carthage", "résidence d'Hamilcar", "port et entrepôts"],
        "objective": "Installer un espion romain durable sous la couverture d'un marchand influent.",
        "actions": ["Le marchand invité observe les officiers", "Il écoute les conversations sur la Sicile", "Il repère les relations et les cargaisons", "Il prépare la transmission d'informations"],
        "spices": ["espion sous couverture", "réseau commercial", "vol de renseignements", "double identité"],
        "consequence": "Rome obtient un accès discret aux cercles carthaginois.",
        "continuity": "L'espion ne doit pas être découvert dans l'épisode 1; conserver sa couverture et développer son réseau."
      },
      {
        "event_id": "E01-05",
        "title": "Naissance du réseau carthaginois",
        "camp_ids": ["carthage", "messina_sicily"],
        "locations": ["port de Carthage", "marchés", "routes maritimes", "points de contact en Sicile"],
        "objective": "Hamilcar commence à organiser une surveillance des mouvements et des informations en Sicile.",
        "actions": ["Hamilcar interroge discrètement des hommes de confiance", "Des commerçants sont identifiés comme sources possibles", "Les cargaisons et les navires liés à Messine sont surveillés", "Les premières missions de reconnaissance sont préparées"],
        "spices": ["contre-espionnage", "réseau d'informateurs", "surveillance", "reconnaissance"],
        "consequence": "Carthage commence à répondre à la menace clandestine sans provoquer une guerre ouverte.",
        "continuity": "Faire évoluer le réseau au fil des épisodes et montrer ses succès, erreurs et coûts."
      }
    ],
    "spices_selected": [
      {"id": "SP-001", "name": "Sabotage et opération clandestine romaine", "category": "espionnage", "purpose": "Créer les conditions d'une intervention romaine."},
      {"id": "SP-002", "name": "Espion romain sous couverture de marchand", "category": "espionnage", "purpose": "Introduire un antagoniste récurrent et un réseau commercial clandestin."},
      {"id": "SP-003", "name": "Réseau d'informations dans les marchés", "category": "économie_et_espionnage", "purpose": "Faire des marchés des lieux d'échange de marchandises et de renseignements."},
      {"id": "SP-004", "name": "Rassemblement de 2 000 mercenaires", "category": "militaire_et_social", "purpose": "Matérialiser la pression sur Hiéron II."},
      {"id": "SP-005", "name": "Tension politique autour d'Hiéron II", "category": "politique", "purpose": "Montrer la fragilité du pouvoir en Sicile."},
      {"id": "SP-006", "name": "Rivalité entre chefs mamertins", "category": "rivalité", "purpose": "Installer des divisions internes chez les Mamertins."},
      {"id": "SP-007", "name": "Réception et célébration au palais", "category": "traditions_et_societe", "purpose": "Présenter les élites et la richesse de Carthage."},
      {"id": "SP-008", "name": "Chuchotements, jalousies et regards suspects", "category": "relations", "purpose": "Créer des tensions personnelles dans un cadre mondain."},
      {"id": "SP-009", "name": "Premières opérations des services secrets carthaginois", "category": "espionnage", "purpose": "Lancer le contre-réseau d'Hamilcar."},
      {"id": "SP-010", "name": "Surveillance des cargaisons et des navires", "category": "commerce_et_militaire", "purpose": "Relier économie et préparation stratégique."},
      {"id": "SP-011", "name": "Pression politique entre les deux puissances", "category": "politique", "purpose": "Faire monter les enjeux sans bataille ouverte."},
      {"id": "SP-012", "name": "Préparation militaire à Rome", "category": "militaire", "purpose": "Montrer la concentration romaine et la préparation de l'action."}
    ],
    "locations": [
      {"id": "LOC-01", "name": "Rome", "type": "city", "camp_id": "rome", "purpose": "Centre politique et militaire romain."},
      {"id": "LOC-02", "name": "Curie romaine", "type": "political_building", "camp_id": "rome", "purpose": "Délibérations et préparation politique."},
      {"id": "LOC-03", "name": "Carthage", "type": "city", "camp_id": "carthage", "purpose": "Centre politique, commercial et maritime."},
      {"id": "LOC-04", "name": "Port de Carthage", "type": "harbor", "camp_id": "carthage", "purpose": "Commerce, flotte et circulation des renseignements."},
      {"id": "LOC-05", "name": "Résidence d'Hamilcar", "type": "residence", "camp_id": "carthage", "purpose": "Réception et rencontres privées."},
      {"id": "LOC-06", "name": "Messine", "type": "city", "camp_id": "messina_sicily", "purpose": "Centre de la crise mamertine."},
      {"id": "LOC-07", "name": "Palais d'Hiéron II", "type": "palace", "camp_id": "messina_sicily", "purpose": "Négociations et gestion de la pression mercenaire."},
      {"id": "LOC-08", "name": "Marchés de Carthage", "type": "market", "camp_id": "carthaginian_society", "purpose": "Commerce, rencontres et collecte d'informations."}
    ],
    "civilization_and_production": {
      "religion": [
        {"name": "Baal Hammon", "use": "Présence religieuse carthaginoise à représenter avec prudence historique."},
        {"name": "Tanit", "use": "Sanctuaires, symboles et pratiques à documenter."},
        {"name": "Melqart", "use": "Référence aux racines phéniciennes et aux réseaux religieux méditerranéens."}
      ],
      "traditions": ["réception de grandes familles", "banquet", "musique et danse", "présence des prêtres et sanctuaires", "rites et gestes sociaux à documenter"],
      "economy": ["commerce maritime", "métaux", "textiles", "poteries", "épices", "grain", "entrepôts", "marché des esclaves", "transport portuaire"],
      "crafts_and_industry": ["travail du bois", "forge", "réparation navale", "cordages et voiles", "fabrication d'outils", "construction navale à montrer uniquement si la scène le justifie"],
      "visual_palette": {
        "rome": ["rouge sombre", "ivoire", "bronze", "terre cuite"],
        "carthage": ["ocre", "pourpre", "ivoire", "bleu méditerranéen", "bronze"],
        "messina": ["pierre grise", "sable", "bleu marin", "bois patiné"],
        "night_and_secret": ["bleu nuit", "noir doux", "lumière de torche", "ambre"]
      },
      "costume_notes": ["Distinguer les vêtements civils, religieux et militaires.", "Éviter les uniformes standardisés anachroniques.", "Documenter les textiles et insignes par région et statut."]
    },
    "visual_assets": {
      "images": [
        {"asset_id": "IMG-01", "purpose": "Vue aérienne de Rome et de ses espaces politiques", "status": "to_create"},
        {"asset_id": "IMG-02", "purpose": "Port et rues de Carthage", "status": "to_create"},
        {"asset_id": "IMG-03", "purpose": "Réception dans la résidence d'Hamilcar", "status": "to_create"},
        {"asset_id": "IMG-04", "purpose": "Marché carthaginois et marchand espion", "status": "to_create"},
        {"asset_id": "IMG-05", "purpose": "Messine et le détroit", "status": "to_create"}
      ],
      "videos": [
        {"asset_id": "VID-01", "type": "episode_trailer", "duration_seconds": 30, "purpose": "Trailer de l'épisode 1", "status": "planned"},
        {"asset_id": "VID-02", "type": "scene_teaser", "duration_seconds": 15, "purpose": "Teaser de la réception et de l'espion", "status": "planned"}
      ],
      "maps": [
        {"asset_id": "MAP-01", "purpose": "Carte de Rome, Carthage, Sicile et Messine", "status": "to_create"},
        {"asset_id": "MAP-02", "purpose": "Carte des routes commerciales et points de renseignement", "status": "to_create"}
      ]
    },
    "trailers": [
      {
        "trailer_id": "TR-S1E01-30",
        "type": "episode",
        "duration_seconds": 30,
        "status": "planned",
        "concept": "Montage alterné entre la préparation romaine, la foule des mercenaires à Messine, la réception carthaginoise et le marchand espion."
      }
    ],
    "historical_review": [
      {
        "topic": "Mort d'Agathocle",
        "note": "Date généralement située en 289 av. J.-C.; ne pas confondre avec la crise de Messine autour de 265–264 av. J.-C.",
        "status": "to_verify"
      },
      {
        "topic": "Mamertins à Messine",
        "note": "La prise de Messine par les Mamertins suit la mort d'Agathocle; préciser la chronologie dans la bible historique.",
        "status": "to_verify"
      },
      {
        "topic": "Hiéron II",
        "note": "Son action contre les Mamertins et la crise menant à l'intervention romaine se situent autour de 265–264 av. J.-C.",
        "status": "to_verify"
      },
      {
        "topic": "Appius Claudius",
        "note": "Son rôle doit être positionné dans la séquence de l'intervention romaine de 264 av. J.-C.",
        "status": "to_verify"
      },
      {
        "topic": "Réception / mariage d'Hamilcar et Imilcé",
        "note": "La réception est une proposition dramatique. Ne pas présenter le mariage comme un fait historiquement établi sans source.",
        "status": "fictionalized_or_to_verify"
      },
      {
        "topic": "Marchand espion romain",
        "note": "Personnage fictif créé pour la série.",
        "status": "fictional"
      },
      {
        "topic": "Brutus et Marisso",
        "note": "Noms et fonctions à vérifier dans le conducteur; à traiter comme personnages fictifs ou à confirmer.",
        "status": "fictional_or_to_verify"
      }
    ],
    "continuity": {
      "threads_opened": [
        {"thread_id": "TH-01", "name": "Marchand espion romain", "introduced_episode": 1, "planned_followup": "Continuer à collecter des renseignements et étendre son réseau; ne pas le démasquer immédiatement."},
        {"thread_id": "TH-02", "name": "Réseau carthaginois d'Hamilcar", "introduced_episode": 1, "planned_followup": "Développer les informateurs dans les ports, marchés et cités siciliennes."},
        {"thread_id": "TH-03", "name": "Crise mamertine", "introduced_episode": 1, "planned_followup": "Faire suivre les conséquences du départ ou de la dispersion des mercenaires."},
        {"thread_id": "TH-04", "name": "Préparation romaine", "introduced_episode": 1, "planned_followup": "Faire progresser les préparatifs politiques, militaires et clandestins."},
        {"thread_id": "TH-05", "name": "Rivalités de la réception", "introduced_episode": 1, "planned_followup": "Réutiliser les relations, jalousies et alliances introduites."}
      ],
      "threads_resolved": [],
      "next_episode_hooks": [
        "Le marchand espion transmet une première information à Rome.",
        "Hamilcar reçoit un rapport incomplet sur les mouvements autour de Messine.",
        "Les Mamertins réorganisent leurs forces après leur départ ou leur dispersion.",
        "À Rome, les préparatifs se rapprochent d'une décision politique."
      ]
    },
    "form_mapping": {
      "title": "episode.title",
      "episode_number": "episode.episode_number",
      "synopsis": "episode.synopsis.detailed",
      "description": "episode.synopsis.short",
      "characters": "episode.camps[].characters",
      "locations": "episode.locations",
      "images": "episode.visual_assets.images",
      "videos": "episode.visual_assets.videos",
      "duration": "episode.trailers[].duration_seconds",
      "status": "episode.status"
    },
    "import_options": {
      "merge_with_existing_form": True,
      "preserve_existing_fields_not_present_in_file": True,
      "replace_existing_fields_only_when_user_confirms": True,
      "deduplicate_characters_by_normalized_name": True,
      "deduplicate_spices_by_id_or_normalized_name": True,
      "allow_partial_import": True,
      "show_preview_before_save": True,
      "require_user_confirmation_before_database_write": True
    }
  }
}

path = "/mnt/data/carthago_episode_01_import.json"
with open(path, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print(path, os.path.getsize(path))

