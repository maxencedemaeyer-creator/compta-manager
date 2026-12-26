// =============================================================
//  Appel de l'IA. SEUL fichier à changer pour prendre un autre
//  fournisseur : recevoir (consigne, texte), renvoyer un objet JSON.
//  Variables Vercel : MISTRAL_API_KEY (obligatoire), MISTRAL_MODEL (facultatif).
// =============================================================
export const iaDisponible = () => !!process.env.MISTRAL_API_KEY

export async function demanderJson(consigne, texte, { delaiMs = 40000 } = {}) {
  const rep = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.MISTRAL_API_KEY}` },
    body: JSON.stringify({
      model: process.env.MISTRAL_MODEL || 'mistral-small-latest',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: consigne },
        { role: 'user', content: texte },
      ],
    }),
    signal: AbortSignal.timeout(delaiMs),
  })
  if (!rep.ok) throw new Error(`IA : HTTP ${rep.status}`)
  const contenu = (await rep.json()).choices?.[0]?.message?.content
  return JSON.parse(contenu)
}
