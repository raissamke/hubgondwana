import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ChevronRight, BookOpen } from "lucide-react";
import { EditorialViewer } from "@/components/editorial/EditorialViewer";
import type { LibraryItem, OnboardingStep } from "../onboarding-data";

type Props = {
  step: OnboardingStep;
  onComplete: () => void;
  isCompleted: boolean;
};

export function StepLibrary({ step, onComplete, isCompleted }: Props) {
  const items = step.libraryItems ?? [];
  const [viewedItems, setViewedItems] = useState<Set<string>>(
    isCompleted ? new Set(items.map((i) => i.id)) : new Set(),
  );
  const [activeItem, setActiveItem] = useState<LibraryItem | null>(null);

  const allViewed =
    items.length > 0 && items.every((i) => viewedItems.has(i.id));

  // Auto-mark item as viewed after 20s of viewing
  useEffect(() => {
    if (!activeItem) return;
    if (viewedItems.has(activeItem.id)) return;

    const timer = setTimeout(() => {
      setViewedItems((prev) => new Set(prev).add(activeItem.id));
    }, 20000);

    return () => clearTimeout(timer);
  }, [activeItem, viewedItems]);

  const handleAllPagesViewed = () => {
    if (activeItem && !viewedItems.has(activeItem.id)) {
      setViewedItems((prev) => new Set(prev).add(activeItem.id));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <p className="module-chip mx-auto">
          {step.icon} {step.title}
        </p>
        <h2 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">
          {step.subtitle}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {viewedItems.size}/{items.length} visualizados
        </p>
      </div>

      {activeItem ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl">{activeItem.title}</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveItem(null)}
            >
              Voltar à lista
            </Button>
          </div>

          <EditorialViewer
            embedUrl={activeItem.embedUrl}
            totalPages={activeItem.totalPages ?? 20}
            title={activeItem.title}
            onAllPagesViewed={handleAllPagesViewed}
          />

          {!viewedItems.has(activeItem.id) && (
            <p className="text-center text-sm text-muted-foreground">
              Navegue pelo documento para marcá-lo como concluído...
            </p>
          )}
        </div>
      ) : (
        <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const viewed = viewedItems.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveItem(item)}
                className={`gondwana-card flex items-center gap-4 p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-glow ${
                  viewed ? "border-primary/30 bg-success/5" : ""
                }`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/10">
                  {viewed ? (
                    <CheckCircle2 className="h-6 w-6 text-success" />
                  ) : (
                    <BookOpen className="h-6 w-6 text-primary" />
                  )}
                </span>
                <div>
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {viewed ? "Concluído" : "Clique para visualizar"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!activeItem && (
        <div className="flex justify-center">
          <Button
            disabled={!allViewed && !isCompleted}
            onClick={onComplete}
            size="lg"
            type="button"
            variant="next"
          >
            {allViewed || isCompleted
              ? "Continuar"
              : "Visualize todos os itens para continuar"}
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      )}
    </div>
  );
}
