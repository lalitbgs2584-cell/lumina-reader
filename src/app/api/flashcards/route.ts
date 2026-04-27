import { getOpenAIClient, getOpenAIModel } from "@/lib/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      highlights?: string[];
      bookTitle?: string;
    };

    if (!Array.isArray(body.highlights) || body.highlights.length === 0) {
      return Response.json(
        { error: "Highlights are required to generate flashcards." },
        { status: 400 },
      );
    }

    const client = getOpenAIClient();
    const stream = await client.responses.create({
      model: getOpenAIModel(),
      stream: true,
      max_output_tokens: 1600,
      input: [
        {
          role: "system",
          content:
            "You are a study assistant. Generate exactly 8 flashcards from these highlighted passages. Each flashcard must test understanding, not just recall. Return ONLY a valid JSON array with this exact shape: [{\"question\": string, \"answer\": string}]. Do not add markdown fences, headings, or explanation.",
        },
        {
          role: "user",
          content: JSON.stringify({
            bookTitle: body.bookTitle,
            highlights: body.highlights,
          }),
        },
      ],
    });

    const encoder = new TextEncoder();

    return new Response(
      new ReadableStream({
        async start(controller) {
          try {
            for await (const event of stream) {
              if (event.type === "response.output_text.delta") {
                controller.enqueue(encoder.encode(event.delta));
              }
            }
          } catch (streamError) {
            controller.error(streamError);
          } finally {
            controller.close();
          }
        },
      }),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate flashcards.",
      },
      { status: 500 },
    );
  }
}
