// =============================================================
//  Politique et géopolitique : masquées par défaut dans l'appli.
//  L'IA marque chaque info ; ces mots servent de filet (titres bruts,
//  articles non retenus, anciens condensés).
// =============================================================
// \b ignore les lettres accentuées : on borne avec \p{L}
const MOTS = /(?<!\p{L})(politiques?|ministres?|premier ministre|gouvernements?|parlement\p{L}*|députée?s?|sénat\p{L}*|élections?|électora\p{L}+|présidentielles?|législatives|coalition|partis? (?:socialiste|politique)|budget fédéral|diplomat\p{L}+|sanctions?|géopolitique|otan|onu|union européenne|commission européenne|kremlin|maison[ \-]blanche|trump|poutine|zelensky|netanyahou|macron|xi jinping|de wever|francken|prévot|bouchez|magnette|vooruit|n-va|vlaams belang|ecolo|engagés|ukrain\p{L}+|russ(?:e|es|ie)|gaza|israël\p{L}*|hamas|hezbollah|iran\p{L}*|taïwan|cuba|cessez-le-feu|trêve|missiles?|drones?|f-35|militaires?|armée|guerre)(?!\p{L})/iu
const SIGLES = /\b(MR|PS|CD&V|PTB|PVDA|DéFI|USA?|UE)\b/

// Un article de sport reste visible même s'il cite un ministre ou un pays
export const estPolitique = (texte, rubrique) => (rubrique === 'belgique' || rubrique === 'monde') && (MOTS.test(texte) || SIGLES.test(texte))
