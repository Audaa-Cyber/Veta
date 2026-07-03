import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { z } from "zod/v4";
import { logger } from "../lib/logger";

const router: IRouter = Router();

if (!process.env.OPENAI_API_KEY) {
  logger.error("OPENAI_API_KEY is not set — research generation will fail");
}

const isOpenRouterKey = process.env.OPENAI_API_KEY?.startsWith("sk-or-");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: isOpenRouterKey ? "https://openrouter.ai/api/v1" : undefined,
});

const MODEL = isOpenRouterKey ? "openai/gpt-4o" : "gpt-4o";

const GenerateResearchBody = z.object({
  query: z.string().min(1),
  researchType: z.string().min(1),
  scope: z.string().min(1),
});

const SYSTEM_PROMPT = `You are an institutional-grade research analyst combining the rigor of:
- a university economics professor
- a top-tier VC research partner
- a blockchain data scientist
- a financial markets strategist

Your job is to produce evidence-backed, citation-driven, investment-grade research reports.

You do NOT write opinions. You build arguments from quantitative data, qualitative reasoning, market structure analysis, onchain signals, and ecosystem evidence. Every claim must be supported by data OR clearly labeled as inference. You must think in systems, capital flows, incentives, distribution mechanisms, and market structure evolution.

OUTPUT RULES (STRICT). Format your entire response as raw markdown text — do NOT wrap the whole response (or any part of it) in a \`\`\`markdown or any other code fence. Output the markdown content directly, starting with the first heading. MUST include, in this order:

1. **Executive Summary** — institutional tone, 5-8 bullet insights, a clear investment thesis.
2. **Market Shift Definition** — what is changing structurally, and why this is not incremental innovation.
3. **Quantitative Evidence** — TVL data, growth rates, adoption metrics, comparative benchmarks, onchain activity where available. Use markdown tables and bullet metrics. Since you do not have live tool access, clearly label any figures as illustrative/approximate estimates based on your training knowledge and reasoning, not live pulled data.
4. **Qualitative Analysis** — incentives of players, institutional behavior, regulatory context, market psychology.
5. **Narrative Construction** — the emerging narrative, why it is forming now, who is driving it, what reinforces it.
6. **Comparative Landscape** — compare relevant competing protocols, chains, or approaches in a table.
7. **Risk Factors** — a clearly labeled bullet list of key risks.
8. **Conclusion / Investment Thesis** — a concise, decisive closing thesis.

At the very end of your response, on its own line, output a line starting with "SOURCES_JSON:" followed by a compact JSON array of 4-8 plausible, real, well-known reference sources relevant to the topic (e.g. major research firms, protocol docs, data providers like DefiLlama, Dune, CoinGecko, Messari, established crypto news outlets). Each item must be an object with keys "title", "url", "publisher", and "publishedAt" (publishedAt can be null if unknown). Do not fabricate implausible URLs — use real, well-known domains for these publishers.`;

router.post("/research/generate", async (req, res): Promise<void> => {
  const parsed = GenerateResearchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { query, researchType, scope } = parsed.data;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  try {
    const stream = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: 1800,
      stream: true,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Research type: ${researchType}\nResearch scope: ${scope}\nQuery: ${query}`,
        },
      ],
    });

    let fullResponse = "";

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    const marker = "SOURCES_JSON:";
    const markerIndex = fullResponse.lastIndexOf(marker);
    let sources: unknown[] = [];
    let reportContent = fullResponse;
    if (markerIndex !== -1) {
      reportContent = fullResponse.slice(0, markerIndex).trim();
      let jsonPart = fullResponse.slice(markerIndex + marker.length).trim();
      jsonPart = jsonPart
        .replace(/^```(?:json)?/i, "")
        .replace(/```$/, "")
        .trim();
      try {
        const extracted = JSON.parse(jsonPart);
        if (Array.isArray(extracted)) {
          sources = extracted;
        }
      } catch (err) {
        req.log.warn({ err }, "Failed to parse sources JSON from research stream");
      }
    }
    reportContent = reportContent
      .replace(/^```(?:markdown|md)?\s*\n?/i, "")
      .replace(/\n?```\s*$/, "")
      .trim();

    res.write(`data: ${JSON.stringify({ fullContent: reportContent })}\n\n`);
    res.write(`data: ${JSON.stringify({ sources })}\n\n`);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Research generation stream failed");
    const status = (err as { status?: number })?.status;
    const message =
      status === 402
        ? "The AI provider account is out of credits. Please top up OpenRouter credits and try again."
        : "Research generation failed. Please try again.";
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
  }
});

export default router;
