import { useState, useCallback, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type EditorialViewerProps = {
  embedUrl: string;
  totalPages: number;
  title?: string;
  onAllPagesViewed?: () => void;
};

function buildPageUrl(embedUrl: string, pageIndex: number): string {
  const isSlides = embedUrl.includes("/presentation/");

  if (isSlides) {
    const sep = embedUrl.includes("?") ? "&" : "?";
    // Google Slides embed: first slide = p, second = p1, etc.
    const slideId = pageIndex === 0 ? "p" : `p${pageIndex}`;
    return `${embedUrl}${sep}slide=id.${slideId}`;
  }

  // Drive file preview — can't navigate pages via URL
  return embedUrl;
}

export function EditorialViewer({
  embedUrl,
  totalPages,
  title,
  onAllPagesViewed,
}: EditorialViewerProps) {
  const isSlides = embedUrl.includes("/presentation/");
  const effectivePages = isSlides ? totalPages : 1;

  const [currentPage, setCurrentPage] = useState(0);
  const [visitedPages, setVisitedPages] = useState<Set<number>>(new Set([0]));
  const [isLoading, setIsLoading] = useState(true);
  const touchStartX = useRef(0);
  const calledRef = useRef(false);

  const allViewed = visitedPages.size >= effectivePages;

  useEffect(() => {
    if (allViewed && onAllPagesViewed && !calledRef.current) {
      calledRef.current = true;
      onAllPagesViewed();
    }
  }, [allViewed, onAllPagesViewed]);

  const goToPage = useCallback(
    (page: number) => {
      if (page < 0 || page >= effectivePages) return;
      setCurrentPage(page);
      setVisitedPages((prev) => new Set(prev).add(page));
      if (isSlides) setIsLoading(true);
    },
    [effectivePages, isSlides],
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      goToPage(diff > 0 ? currentPage + 1 : currentPage - 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") goToPage(currentPage - 1);
    if (e.key === "ArrowRight") goToPage(currentPage + 1);
  };

  const iframeSrc = isSlides ? buildPageUrl(embedUrl, currentPage) : embedUrl;

  return (
    <div
      className="editorial-viewer"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label={title ?? "Visualizador editorial"}
    >
      {title && (
        <h3 className="mb-4 text-center font-display text-xl text-foreground">
          {title}
        </h3>
      )}

      <div
        className="editorial-stage"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Left arrow */}
        {isSlides && effectivePages > 1 && (
          <button
            className="editorial-arrow editorial-arrow--left"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 0}
            aria-label="Página anterior"
            type="button"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {/* Content */}
        <div className="editorial-frame">
          {isLoading && (
            <div className="editorial-loader">
              <span className="editorial-spinner" />
            </div>
          )}
          <iframe
            key={isSlides ? currentPage : "static"}
            src={iframeSrc}
            className="editorial-iframe"
            allow="autoplay"
            allowFullScreen
            title={title ?? "Visualizador"}
            onLoad={() => setIsLoading(false)}
          />
        </div>

        {/* Right arrow */}
        {isSlides && effectivePages > 1 && (
          <button
            className="editorial-arrow editorial-arrow--right"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === effectivePages - 1}
            aria-label="Próxima página"
            type="button"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Footer */}
      {isSlides && effectivePages > 1 && (
        <div className="editorial-footer">
          <span className="text-sm font-medium text-muted-foreground">
            {currentPage + 1} de {effectivePages}
          </span>
          <div className="editorial-track">
            <div
              className="editorial-bar"
              style={{
                width: `${(visitedPages.size / effectivePages) * 100}%`,
              }}
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {visitedPages.size}/{effectivePages} visualizadas
          </span>
        </div>
      )}
    </div>
  );
}
