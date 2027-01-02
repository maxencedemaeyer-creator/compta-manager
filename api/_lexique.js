// =============================================================
//  Lexique de l'école pour le traducteur de « Lis-moi »
//  Une ligne par mot, dans l'ordre de COLONNES. Quand un de ces mots est dans le texte à traduire,
//  sa bonne traduction est donnée au traducteur (les mots d'école sont ceux qu'il rate le plus).
//  (entre parenthèses dans la 1re colonne : le sens du mot, pour ne pas le forcer ailleurs)
//  Ajouter un mot : une ligne de plus, c'est tout.
// =============================================================
const COLONNES = ['fr', 'en', 'nl', 'es', 'pt', 'pt-br', 'ro', 'pl', 'ar']
const LIGNES = `
trousse (school)|pencil case|pennenzak|estuche|estojo|estojo|penar|piórnik|مقلمة
cartable|school bag|boekentas|mochila|mochila|mochila|ghiozdan|tornister|حقيبة مدرسية
gomme|rubber|gom|goma|borracha|borracha|radieră|gumka|ممحاة
règle (object, to draw lines)|ruler|lat|regla|régua|régua|riglă|linijka|مسطرة
crayon|pencil|potlood|lápiz|lápis|lápis|creion|ołówek|قلم رصاص
stylo|pen|pen|bolígrafo|caneta|caneta|pix|długopis|قلم
cahier|exercise book|schrift|cuaderno|caderno|caderno|caiet|zeszyt|دفتر
colle (school)|glue|lijm|pegamento|cola|cola|lipici|klej|غراء
ciseaux|scissors|schaar|tijeras|tesoura|tesoura|foarfecă|nożyczki|مقص
tableau (in a classroom)|board|bord|pizarra|quadro|quadro|tablă|tablica|سبورة
maîtresse (at school)|teacher|juf|maestra|professora|professora|învățătoare|nauczycielka|معلمة
maître (at school)|teacher|meester|maestro|professor|professor|învățător|nauczyciel|معلم
élève|pupil|leerling|alumno|aluno|aluno|elev|uczeń|تلميذ
récréation|playtime|speeltijd|recreo|recreio|recreio|recreație|przerwa|استراحة
cour de récréation|playground|speelplaats|patio|pátio da escola|pátio da escola|curtea școlii|boisko szkolne|ساحة المدرسة
devoirs (school)|homework|huiswerk|deberes|trabalhos de casa|lição de casa|teme|praca domowa|واجبات منزلية
interrogation (school test)|test|toets|control|teste|prova|test|sprawdzian|اختبار
dictée|dictation|dictee|dictado|ditado|ditado|dictare|dyktando|إملاء
bulletin (school)|school report|schoolrapport|boletín de notas|boletim escolar|boletim escolar|carnet de note|świadectwo|كشف الدرجات
facteur (person)|postman|postbode|cartero|carteiro|carteiro|poștaș|listonosz|ساعي البريد
avocat (fruit)|avocado|avocado|aguacate|abacate|abacate|avocado|awokado|أفوكادو
avocat (job)|lawyer|advocaat|abogado|advogado|advogado|avocat|prawnik|محامٍ
petit déjeuner|breakfast|ontbijt|desayuno|pequeno-almoço|café da manhã|mic dejun|śniadanie|فطور
goûter (afternoon snack)|snack|vieruurtje|merienda|lanche|lanche|gustare|podwieczorek|وجبة خفيفة
glace (food)|ice cream|ijsje|helado|gelado|sorvete|înghețată|lody|مثلجات
bus|bus|bus|autobús|autocarro|ônibus|autobuz|autobus|حافلة
train (vehicle)|train|trein|tren|comboio|trem|tren|pociąg|قطار
toilettes|toilet|toilet|baño|casa de banho|banheiro|toaletă|toaleta|مرحاض
souligne (instruction)|underline|onderstreep|subraya|sublinha|sublinhe|subliniază|podkreśl|ضع خطًا تحت
entoure (instruction)|circle|omcirkel|rodea|rodeia|circule|încercuiește|otocz kółkiem|ضع دائرة حول
relie (instruction)|match|verbind|une|liga|ligue|unește|połącz|صل
barre (instruction)|cross out|schrap|tacha|risca|risque|taie|skreśl|اشطب
intrus (exercise)|odd one out|wat er niet bij hoort|intruso|intruso|intruso|intrusul|niepasujący element|الدخيل
recopie (instruction)|copy out|schrijf over|copia|copia|copie|copiază|przepisz|انسخ
coche (instruction)|tick|kruis aan|marca|assinala|marque|bifează|zaznacz|ضع علامة
complète (instruction)|complete|vul aan|completa|completa|complete|completează|uzupełnij|أكمل
conjugue (instruction)|conjugate|vervoeg|conjuga|conjuga|conjugue|conjugă|odmień|صرّف
nom (grammar)|noun|zelfstandig naamwoord|sustantivo|nome|substantivo|substantiv|rzeczownik|اسم
phrase|sentence|zin|frase|frase|frase|propoziție|zdanie|جملة
`
const LEXIQUE = LIGNES.trim().split('\n').map((l) => Object.fromEntries(l.split('|').map((m, i) => [COLONNES[i], m])))
const sansNote = (m) => m.replace(/\s*\(.*\)$/, '')
const SPECIAUX = /[.*+?^${}()|[\]\\]/g

/** Lignes du lexique utiles à ce texte : « trousse (school) = estojo » */
export function lexiquePour(texte, de, vers) {
  const t = texte.normalize('NFC')
  return LEXIQUE.filter((l) => {
    const mot = sansNote(l[de]).replace(SPECIAUX, '\\$&')
    // (pluriels simples, « soulignez », article arabe collé au mot)
    return new RegExp(`(?<![\\p{L}\\p{M}])${de === 'ar' ? '(?:[وبلك]?ال)?' : ''}${mot}(?:s|x|z|es|en)?(?![\\p{L}\\p{M}])`, 'iu').test(t)
  }).map((l) => `${l[de]}${de === 'fr' ? '' : l.fr.match(/\s\(.*\)$/)?.[0] || ''} = ${sansNote(l[vers])}`)
}
