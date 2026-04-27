"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  NotebookText,
  Trash2,
  UploadCloud,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAnnotationStore } from "@/lib/annotationStore";
import { useBookStore } from "@/lib/bookStore";
import { inspectPdfFile } from "@/lib/pdfLoader";
import { cleanBookTitle, formatDateLabel } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const books = useBookStore((state) => state.books);
  const addBook = useBookStore((state) => state.addBook);
  const removeBook = useBookStore((state) => state.removeBook);
  const removeBookAnnotations = useAnnotationStore((state) => state.removeByBook);

  useEffect(() => {
    setMounted(true);
  }, []);

  const sortedBooks = useMemo(
    () =>
      [...books].sort(
        (left, right) =>
          new Date(right.uploadedAt).getTime() - new Date(left.uploadedAt).getTime(),
      ),
    [books],
  );

  async function handleFiles(fileList: FileList | null) {
    const file = fileList?.[0];

    if (!file) {
      return;
    }

    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file.");
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const inspected = await inspectPdfFile(file);
      const id = crypto.randomUUID();

      addBook(
        {
          id,
          title: inspected.title || cleanBookTitle(file.name),
          fileName: file.name,
          totalPages: inspected.totalPages,
          lastPage: 1,
          uploadedAt: new Date().toISOString(),
        },
        inspected.dataUrl,
      );

      router.push(`/reader/${id}`);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "The PDF could not be loaded.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col gap-8 px-4 py-6 md:px-8 lg:px-10">
      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="surface-noise relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#fff9ef_0%,#f2e8d8_55%,#e8dfd0_100%)] p-8 md:p-10">
              <div className="absolute -right-16 top-10 h-44 w-44 rounded-full bg-[rgba(206,171,116,0.24)] blur-3xl" />
              <div className="absolute bottom-0 left-0 h-40 w-40 rounded-full bg-[rgba(145,174,164,0.24)] blur-3xl" />

              <div className="relative max-w-2xl">
                <Badge variant="outline" className="mb-4 bg-white/65">
                  Lumina Reader
                </Badge>
                <h1 className="font-book text-5xl leading-[1.08] text-foreground md:text-6xl">
                  Turn static PDFs into a reading ritual you actually want to return to.
                </h1>
                <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
                  Upload a PDF, read it in a calm editorial layout, capture highlights
                  and notes, then turn your best passages into summaries and flashcards.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <div className="rounded-full bg-white/72 px-4 py-2 text-sm text-foreground">
                    Immersive themes
                  </div>
                  <div className="rounded-full bg-white/72 px-4 py-2 text-sm text-foreground">
                    Searchable highlights
                  </div>
                  <div className="rounded-full bg-white/72 px-4 py-2 text-sm text-foreground">
                    AI study tools
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bring in a PDF</CardTitle>
            <CardDescription>
              Lumina stores everything locally in your browser for this v1.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label
              className={`block cursor-pointer rounded-[28px] border-2 border-dashed px-6 py-12 text-center ${
                isDragging
                  ? "border-foreground bg-white/85"
                  : "border-border bg-white/55 hover:bg-white/75"
              }`}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                void handleFiles(event.dataTransfer.files);
              }}
            >
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(event) => void handleFiles(event.target.files)}
              />
              <UploadCloud className="mx-auto size-10 text-muted-foreground" />
              <p className="mt-4 text-lg font-semibold text-foreground">
                {isUploading
                  ? "Importing your PDF..."
                  : "Drop a PDF here or click to browse"}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                We'll extract the text, keep your place, and open it in the reader.
              </p>
            </label>

            {error ? (
              <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <div className="mt-6 rounded-[24px] border border-border bg-white/55 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                Quick access
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => router.push("/notebook")}>
                  <NotebookText className="size-4" />
                  Open notebook
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">Recently opened</h2>
            <p className="text-sm text-muted-foreground">
              Reopen a book and Lumina restores your last page, highlights, and notes.
            </p>
          </div>
        </div>

        {!mounted || sortedBooks.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              No books yet. Upload your first PDF to start building your notebook.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sortedBooks.map((book) => (
              <Card key={book.id}>
                <CardContent className="p-5">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-2 flex items-center gap-2">
                        <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                        <h3 className="truncate text-lg font-semibold text-foreground">
                          {book.title}
                        </h3>
                      </div>
                      <p className="truncate text-sm text-muted-foreground">
                        {book.fileName}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0 text-muted-foreground hover:text-red-600"
                      onClick={() => {
                        removeBook(book.id);
                        removeBookAnnotations(book.id);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{book.totalPages} pages</Badge>
                    <Badge variant="soft">Last page {book.lastPage}</Badge>
                  </div>

                  <p className="mt-4 text-sm text-muted-foreground">
                    Added {formatDateLabel(book.uploadedAt)}
                  </p>

                  <Button
                    className="mt-5 w-full"
                    onClick={() => router.push(`/reader/${book.id}`)}
                  >
                    Continue reading
                    <ArrowRight className="size-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
