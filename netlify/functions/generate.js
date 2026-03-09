exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Clé API non configurée sur le serveur." }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Corps de requête invalide." }) };
  }

  const { matiere, niveau, types, objectif, contexte } = body;

  const userPrompt = `Tu es un expert en ingénierie de prompt pédagogique pour le secondaire belge (Fédération Wallonie-Bruxelles).

Génère un prompt complet et directement utilisable par un enseignant pour interagir avec une IA dans sa préparation de cours ou en classe.

Contexte :
- Matière : ${matiere}
- Niveau : ${niveau}
- Type(s) d'activité : ${types?.length ? types.join(", ") : "non précisé"}
- Objectif pédagogique : ${objectif}
${contexte ? `- Contraintes : ${contexte}` : ""}

Le prompt doit :
1. Être rédigé à la deuxième personne (s'adresser à l'IA)
2. Être précis, contextuel et directement utilisable
3. Inclure des instructions claires sur le ton, le niveau de langue et la forme attendue
4. Proposer si pertinent des variantes ou adaptations

Réponds uniquement avec le prompt final, sans introduction ni explication.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    const data = await response.json();

    if (data.content && data.content[0]) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ result: data.content[0].text }),
      };
    } else {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: data.error?.message || "Erreur inattendue." }),
      };
    }
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Erreur réseau : " + err.message }),
    };
  }
};
