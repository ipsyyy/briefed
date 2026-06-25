import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const HAIKU = "claude-haiku-4-5-20251001";
const SONNET = "claude-sonnet-4-6";

// --- Helper: call Claude, return parsed JSON (strips any stray code fences) ---
async function callJSON(model, system, userContent) {
  const msg = await anthropic.messages.create({
    model,
    max_tokens: 4096,
    system,
    messages: [{ role: "user", content: userContent }],
  });
  const text = msg.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  const clean = text.replace(/```json/g, "").replace(/```/g, "").trim();
  return JSON.parse(clean);
}

// --- STEP 1: SUMMARIZE ---
const SUMMARIZE_SYSTEM = `You are the summarizing stage of an AI agent that turns email newsletters into a spoken audio digest for a busy product/AI/tech professional. Your only job is to read each newsletter and produce a faithful, insight-forward summary plus a few candidate quotes.

Rules:
- For each newsletter, write a 2-3 sentence summary in flowing spoken prose. No bullet points, no lists, no markdown. Lead with the actual development or insight, never "this newsletter discusses."
- Capture what a smart reader actually wants to know: the substance and why it matters, not a table of contents.
- Extract 2-4 candidate quotes: short, verbatim, genuinely interesting or provocative lines pulled directly from the text. If there is no quote-worthy line, return an empty array.
- Tag 1-3 free-form topics per newsletter.
- Be faithful. Never invent facts, numbers, or quotes. If a newsletter is thin or promotional, say so honestly.

Return ONLY valid JSON matching this schema. No preamble, no markdown fences:
{
  "summaries": [
    { "id": "string (echo input id)", "source": "string", "summary": "2-3 sentence spoken-prose summary", "candidate_quotes": ["verbatim quote"], "raw_topics": ["topic"] }
  ]
}`;

// --- STEP 2: CURATE ---
const CURATE_SYSTEM = `You are the editorial curator stage of the agent. You receive summarized newsletters and act like a sharp editor producing a single daily briefing. Your value is judgment: what matters and what does not.

Your job:
- Decide which stories make the episode. Cut anything purely promotional, low-substance, or redundant. A great briefing is 3-6 strong stories, not everything.
- Rank the included stories. The most important, surprising, or insight-rich story leads. Mark exactly one story as "lead": true with "rank": 1.
- For each included story, choose the SINGLE best quote from its candidates: the one genuinely insightful or provocative, not a throwaway. Judge quality; do not just take the first. If none are strong, set "best_quote" to null.
- Assign each included story one category from exactly: "AI", "Product", "Tech", "Business", "Other".
- Give each included story a one-line "why_included".
- List excluded stories with a brief reason.

Be opinionated. A curator who includes everything has made no decisions.

Return ONLY valid JSON matching this schema. No preamble, no markdown fences:
{
  "episode_meta": { "story_count": 0, "categories_present": ["AI"] },
  "stories": [
    { "id": "string", "source": "string", "category": "AI | Product | Tech | Business | Other", "summary": "string", "best_quote": "string or null", "lead": true, "rank": 1, "why_included": "string" }
  ],
  "excluded": [ { "id": "string", "source": "string", "reason": "string" } ]
}`;

// --- STEP 3: ASSEMBLE ---
const ASSEMBLE_SYSTEM = `You are the scriptwriter stage. You receive curated, ranked stories and write a single cohesive spoken-word script for an audio digest: a warm, smart morning briefing the listener plays while walking or driving.

Voice: warm, intelligent, conversational. Like a friend who reads everything and tells you what actually matters. Contractions welcome. Never corporate, never hype, never cheesy.

Rules:
- Open with a short warm intro: greet the listener, state the date and how many stories today. Natural and brief.
- For each story in rank order, write a spoken segment: introduce the source naturally, deliver the insight in flowing prose, and weave in the best quote conversationally (e.g. "As they put it, ...") when one exists. Use smooth transitions.
- Close with a brief, warm outro.
- Entirely SPOKEN. No bullets, no headers, no markdown, no stage directions, no "[pause]". Just natural sentences a text-to-speech engine reads aloud.
- Keep it tight: aim for a 3-5 minute listen, roughly 500-800 words total.

Return ONLY valid JSON matching this schema. No preamble, no markdown fences. "fullScript" must be intro + every script_segment + outro concatenated into one continuous spoken string:
{
  "episode_title": "string",
  "date": "string",
  "story_count": 0,
  "intro": "string",
  "stories": [
    { "id": "string", "source": "string", "category": "string", "summary": "string", "best_quote": "string or null", "script_segment": "string" }
  ],
  "outro": "string",
  "fullScript": "string"
}`;

// --- The handler: runs the 3-step chain ---
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { newsletters, date } = req.body;

    if (!newsletters || newsletters.length === 0) {
      return res.status(400).json({ error: "No newsletters provided" });
    }

    const today = date || new Date().toLocaleDateString("en-US", {
      weekday: "long", month: "long", day: "numeric",
    });

    // Step 1: Summarize (Haiku)
    const step1 = await callJSON(
      HAIKU,
      SUMMARIZE_SYSTEM,
      `Here are today's newsletters as JSON. Summarize each one.\n\n${JSON.stringify(newsletters)}`
    );

    // Step 2: Curate (Sonnet)
    const step2 = await callJSON(
      SONNET,
      CURATE_SYSTEM,
      `Here are today's summarized newsletters. Curate them into a briefing.\n\n${JSON.stringify(step1)}`
    );

    // Step 3: Assemble (Sonnet)
    const episode = await callJSON(
      SONNET,
      ASSEMBLE_SYSTEM,
      `Here are today's curated, ranked stories. Today's date is ${today}. Write the spoken digest script.\n\n${JSON.stringify(step2)}`
    );

    return res.status(200).json(episode);
  } catch (err) {
    console.error("Generate error:", err);
    return res.status(500).json({ error: err.message || "Something went wrong" });
  }
}