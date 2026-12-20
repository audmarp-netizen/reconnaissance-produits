
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "https://audmarp-netizen.github.io");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  try {
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : req.body || {};

    const { image, catalogue = [] } = body;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "Clé IA absente" });
    }

    if (!image || !image.startsWith("data:image/")) {
      return res.status(400).json({ error: "Photo invalide" });
    }

    const prompt = `Identifie le produit sur cette photo.
Catalogue :
${JSON.stringify(catalogue.slice(0, 300))}

Réponds uniquement en JSON :
{"nom":"","marque":"","format":"","code":"","confiance":0}`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            { type: "input_image", image_url: image }
          ]
        }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "Erreur OpenAI",
        details: data.error?.message || "Service IA indisponible"
      });
    }

    const result = data.output
      ?.flatMap(item => item.content || [])
      .find(item => item.type === "output_text")?.text || "";

    return res.status(200).json({ success: true, result });

  } catch (error) {
    return res.status(500).json({
      error: "Erreur serveur",
      details: error.message
    });
  }
}
