import { getOpenAIClient, getOpenAIModel } from "@/lib/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      highlights?: string[];
      pageNumber?: number;
      bookTitle?: string;
    };

    if (!Array.isArray(body.highlights) || body.highlights.length === 0) {
      return Response.json(
        { error: "Highlights are required to generate a summary." },
        { status: 400 },
      );
    }

    const client = getOpenAIClient();
    const stream = await client.responses.create({
      model: getOpenAIModel(),
      stream: true,
      max_output_tokens: 700,
      input: [
        {
          role: "system",
          content:
            "You are a smart reading assistant. The user has highlighted key passages from a book. Summarize the core ideas from these highlights in 3-5 concise bullet points. Be insightful and connect the ideas.",
        },
        {
          role: "user",
          content: JSON.stringify({
            bookTitle: body.bookTitle,
            pageNumber: body.pageNumber,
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
          "Content-Type": "text/plain; charset=utf-8",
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
            : "Failed to generate a summary.",
      },
      { status: 500 },
    );
  }
}
