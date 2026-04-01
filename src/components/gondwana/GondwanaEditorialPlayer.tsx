import { useState } from "react";
import { BookOpen, CheckCircle, LoaderCircle } from "lucide-react";

import { EditorialViewer } from "@/components/editorial/EditorialViewer";
import type { FlattenedLesson } from "./gondwana-data";

type Props = {
  activeLesson: FlattenedLesson;
  hasCompletedActiveLesson: boolean;
  isCompletingLesson: boolean;
  onAllViewed: () => void;
};

export function GondwanaEditorialPlayer({
  activeLesson,
  hasCompletedActiveLesson,
  isCompletingLesson,
  onAllViewed,
}: Props) {
  const isLibrary = activeLesson.contentType === "library";
  const libraryDocs = activeLesson.libraryDocuments ?? [];

  // For library type: track which docs have been fully viewed
  const [viewedDocs, setViewedDocs] = useState<Set<string>>(new Set());
  const [activeDocId, setActiveDocId] = useState<string | null>(
    isLibrary && libraryDocs.length > 0 ? libraryDocs[0].id : null,
  );

  const activeDoc = libraryDocs.find((d) => d.id === activeDocId);

  const handleDocViewed = (docId: string) => {
    setViewedDocs((prev) => {
      const next = new Set(prev).add(docId);
      // If all docs viewed and lesson not yet completed, trigger completion
      if (isLibrary && next.size >= libraryDocs.length && !hasCompletedActiveLesson) {
        onAllViewed();
      }
      return next;
    });
  };

  const handleSlidesAllViewed = () => {
    if (!hasCompletedActiveLesson) {
      onAllViewed();
    }
  };

  return (
    <section className="gondwana-video bg-panel p-4 sm:p-5">
      <div className="relative z-10 flex h-full flex-col rounded-[calc(var(--radius)+0.1rem)] border border-border/60 bg-background/15 p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <div className="module-chip">
            <BookOpen className="h-3.5 w-3.5" />
            {isLibrary ? "Biblioteca da aula" : "Apresentação da aula"}
          </div>
          <div className="module-chip w-fit">
            {isCompletingLesson ? (
              <>
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                Salvando progresso
              </>
            ) : hasCompletedActiveLesson ? (
              <>
                <CheckCircle className="h-3.5 w-3.5" />
                Aula concluída
              </>
            ) : isLibrary ? (
              `${viewedDocs.size}/${libraryDocs.length} documentos`
            ) : (
              "Navegue por todas as páginas"
            )}
          </div>
        </div>

        {isLibrary ? (
          <div className="space-y-4">
            {/* Document selector cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              {libraryDocs.map((doc) => {
                const isViewed = viewedDocs.has(doc.id);
                const isActive = activeDocId === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setActiveDocId(doc.id)}
                    className={`gondwana-card flex items-center gap-3 p-4 text-left transition-all ${
                      isActive ? "ring-2 ring-primary" : ""
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isViewed
                          ? "bg-success/15 text-success"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isViewed ? "✓" : "📄"}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {doc.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active document viewer */}
            {activeDoc && (
              <EditorialViewer
                key={activeDoc.id}
                embedUrl={activeDoc.embedUrl}
                totalPages={activeDoc.totalPages}
                onAllPagesViewed={() => handleDocViewed(activeDoc.id)}
              />
            )}
          </div>
        ) : activeLesson.embedUrl ? (
          <EditorialViewer
            key={activeLesson.id}
            embedUrl={activeLesson.embedUrl}
            totalPages={activeLesson.totalPages ?? 15}
            onAllPagesViewed={handleSlidesAllViewed}
          />
        ) : null}
      </div>
    </section>
  );
}
