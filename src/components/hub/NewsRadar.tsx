import { useEffect, useState, useCallback, useRef } from "react";
import { ExternalLink, Globe, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getNewsRadar, type NewsItem } from "@/lib/news-radar";

function formatDate(date: Date): string {
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Stock editorial images for the carousel overlay
const EDITORIAL_IMAGES = [
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=900&h=500&fit=crop",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=900&h=500&fit=crop",
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=900&h=500&fit=crop",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&h=500&fit=crop",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&h=500&fit=crop",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=900&h=500&fit=crop",
];

export function NewsRadar() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    getNewsRadar()
      .then(setNews)
      .catch(() => setNews([]))
      .finally(() => setLoading(false));
  }, []);

  const count = news.length;

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % (count || 1));
    }, 6000);
  }, [count]);

  useEffect(() => {
    if (count > 1) resetTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [count, resetTimer]);

  const goTo = (index: number) => {
    setCurrent(index);
    resetTimer();
  };

  const prev = () => goTo((current - 1 + count) % count);
  const next = () => goTo((current + 1) % count);

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary" />
          <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
            Radar do Turismo
          </h2>
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </section>
    );
  }

  if (count === 0) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary" />
          <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
            Radar do Turismo
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Nenhuma notícia disponível no momento.
        </p>
      </section>
    );
  }

  const item = news[current];
  const bgImage = EDITORIAL_IMAGES[current % EDITORIAL_IMAGES.length];

  return (
    <section className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary" />
          <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
            Radar do Turismo
          </h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Panorama diário do setor e da promoção internacional do Brasil.
        </p>
      </div>

      {/* Carousel */}
      <div className="group relative overflow-hidden rounded-2xl">
        {/* Background image */}
        <div
          className="relative h-64 w-full bg-cover bg-center transition-transform duration-[250ms] ease-in-out group-hover:scale-[1.02] sm:h-72"
          style={{ backgroundImage: `url(${bgImage})` }}
        >
          {/* Dark overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />

          {/* Content */}
          <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
            <Badge className="mb-3 w-fit border-none bg-primary text-primary-foreground text-[10px] uppercase tracking-wider">
              {item.source}
            </Badge>
            <h3 className="line-clamp-2 text-lg font-bold leading-snug text-white sm:text-xl md:text-2xl">
              {item.title}
            </h3>
            <div className="mt-3 flex items-center gap-4">
              <span className="text-xs text-white/70">
                {formatDate(item.publishedAt)}
              </span>
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-white/90 transition-colors hover:text-white"
              >
                Explorar notícia
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Navigation arrows */}
        {count > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/30 p-1.5 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/50 hover:text-white"
              aria-label="Notícia anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/30 p-1.5 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/50 hover:text-white"
              aria-label="Próxima notícia"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Dot indicators */}
        {count > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {news.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  i === current
                    ? "w-5 bg-white"
                    : "w-1.5 bg-white/40 hover:bg-white/60"
                }`}
                aria-label={`Ir para notícia ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
