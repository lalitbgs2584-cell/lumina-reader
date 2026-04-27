"use client";

import { cleanBookTitle } from "@/lib/utils";

type PdfJsModule = typeof import("pdfjs-dist");

const documentCache = new Map<string, Promise<unknown>>();

async function getPdfJs() {
  const pdfjs = (await import("pdfjs-dist")) as PdfJsModule;
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  return pdfjs;
}

export function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function dataUrlToUint8Array(dataUrl: string) {
  const base64 = dataUrl.split(",")[1] ?? dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

async function getPdfDocument(source: string) {
  const cacheKey = `${source.length}:${source.slice(0, 48)}`;

  if (!documentCache.has(cacheKey)) {
    documentCache.set(
      cacheKey,
      (async () => {
        const pdfjs = await getPdfJs();
        return pdfjs.getDocument({ data: dataUrlToUint8Array(source) }).promise;
      })(),
    );
  }

  return documentCache.get(cacheKey) as Promise<{
    numPages: number;
    getPage: (pageNumber: number) => Promise<{
      getTextContent: () => Promise<{
        items: Array<{ str?: string; hasEOL?: boolean }>;
      }>;
      getViewport: (options: { scale: number }) => {
        width: number;
        height: number;
      };
      render: (context: {
        canvasContext: CanvasRenderingContext2D;
        viewport: { width: number; height: number };
        transform?: [number, number, number, number, number, number];
        background?: string;
      }) => { promise: Promise<void> };
    }>;
    getMetadata: () => Promise<{
      info?: {
        Title?: string;
      };
    }>;
  }>;
}

export function serializeTextContent(textContent: {
  items: Array<{ str?: string; hasEOL?: boolean }>;
}) {
  const lines: string[] = [];
  let currentLine = "";

  textContent.items.forEach((item) => {
    if (!item.str) {
      return;
    }

    currentLine += item.str;

    if (item.hasEOL) {
      if (currentLine.trim()) {
        lines.push(currentLine.trim());
      }
      currentLine = "";
      return;
    }

    if (!item.str.endsWith("-")) {
      currentLine += " ";
    }
  });

  if (currentLine.trim()) {
    lines.push(currentLine.trim());
  }

  return lines.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

export async function inspectPdfFile(file: File) {
  const dataUrl = await fileToDataUrl(file);
  const pdf = await getPdfDocument(dataUrl);
  let title = cleanBookTitle(file.name);

  try {
    const metadata = await pdf.getMetadata();
    const extractedTitle = metadata.info?.Title?.trim();

    if (extractedTitle) {
      title = extractedTitle;
    }
  } catch {
    // Metadata is optional and many PDFs do not provide it.
  }

  return {
    dataUrl,
    title,
    totalPages: pdf.numPages,
  };
}

export async function renderPdfPageToCanvas(options: {
  source: string;
  pageNumber: number;
  scale: number;
  canvas: HTMLCanvasElement;
}) {
  const pdf = await getPdfDocument(options.source);
  const page = await pdf.getPage(options.pageNumber);
  const viewport = page.getViewport({ scale: options.scale });
  const context = options.canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to prepare the PDF preview canvas.");
  }

  const outputScale = window.devicePixelRatio || 1;

  options.canvas.width = Math.floor(viewport.width * outputScale);
  options.canvas.height = Math.floor(viewport.height * outputScale);
  options.canvas.style.width = `${Math.floor(viewport.width)}px`;
  options.canvas.style.height = `${Math.floor(viewport.height)}px`;

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, options.canvas.width, options.canvas.height);

  await page.render({
    canvasContext: context,
    viewport,
    transform:
      outputScale !== 1
        ? [outputScale, 0, 0, outputScale, 0, 0]
        : undefined,
    background: "#ffffff",
  }).promise;

  const textContent = await page.getTextContent();

  return {
    totalPages: pdf.numPages,
    text: serializeTextContent(textContent),
    width: viewport.width,
    height: viewport.height,
  };
}

export async function extractAllPageTexts(
  source: string,
  totalPages: number,
  onPage?: (pageNumber: number, text: string) => void,
) {
  const pdf = await getPdfDocument(source);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);
  const texts: string[] = [];

  for (const pageNumber of pages) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const text = serializeTextContent(textContent);
    texts[pageNumber - 1] = text;
    onPage?.(pageNumber, text);
  }

  return texts;
}
