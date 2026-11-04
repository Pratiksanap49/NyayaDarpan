const XAI_URL = "https://api.x.ai/v1/chat/completions";
const REQUEST_TIMEOUT_MS = 60_000;

const systemPrompt = `You are an assistant for a judge. Use ONLY the provided records. Never invent facts, names, dates or laws. When information is missing, write "Not available in the records". Output JSON only. Do not include legal provisions or precedents.`;

const userPrompt = (input) => `Create a hearing brief from these records:
${JSON.stringify(input)}

Return exactly this JSON shape:
{
  "caseSnapshot": {
    "caseNumber": "string",
    "title": "string",
    "caseType": "string",
    "parties": "string",
    "court": "string",
    "status": "string"
  },
  "caseOverview": "short plain-language summary of the case so far",
  "todaysHearing": {
    "date": "string",
    "purpose": "string",
    "pendingDirections": ["string"]
  },
  "proceduralHistory": [
    {
      "hearingDate": "string",
      "summary": "string",
      "sourceRojnamaId": "string"
    }
  ]
}`;

const getMessageContent = (data) => {
  const content = data?.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new Error("xAI response did not contain text content");
  }

  return content;
};

const parseJsonResponse = (content) => {
  const stripped = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    throw new Error("xAI response was not valid JSON");
  }
};

const validateBrief = (brief, sourceIds) => {
  if (
    !brief ||
    typeof brief !== "object" ||
    !brief.caseSnapshot ||
    typeof brief.caseSnapshot !== "object" ||
    !brief.todaysHearing ||
    typeof brief.todaysHearing !== "object" ||
    !("caseOverview" in brief) ||
    !("proceduralHistory" in brief)
  ) {
    throw new Error("xAI response is missing required brief fields");
  }

  const snapshotKeys = [
    "caseNumber",
    "title",
    "caseType",
    "parties",
    "court",
    "status",
  ];
  const hearingKeys = ["date", "purpose", "pendingDirections"];

  if (
    snapshotKeys.some((key) => !(key in brief.caseSnapshot)) ||
    hearingKeys.some((key) => !(key in brief.todaysHearing))
  ) {
    throw new Error("xAI response is missing required brief fields");
  }

  if (!Array.isArray(brief.proceduralHistory)) {
    throw new Error("xAI proceduralHistory must be an array");
  }

  return {
    ...brief,
    proceduralHistory: brief.proceduralHistory.filter((item) =>
      sourceIds.has(item?.sourceRojnamaId),
    ),
  };
};

const generateHearingBrief = async (input) => {
  const apiKey = process.env.XAI_API_KEY;
  const model = process.env.XAI_MODEL;
  const missingVariables = [
    !apiKey && "XAI_API_KEY",
    !model && "XAI_MODEL",
  ].filter(Boolean);

  if (missingVariables.length > 0) {
    throw new Error(`Missing ${missingVariables.join(", ")}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(XAI_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt(input) },
        ],
        temperature: 0.1,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`xAI request failed with status ${response.status}`);
    }

    const data = await response.json();
    const brief = parseJsonResponse(getMessageContent(data));
    const sourceIds = new Set(input.rojnamas.map(({ id }) => String(id)));

    return validateBrief(brief, sourceIds);
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("xAI request timed out");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

export { generateHearingBrief };
