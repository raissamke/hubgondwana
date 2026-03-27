import { useEffect, useState } from "react";
import { ExternalLink, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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

function NewsCard({ item }: { item: NewsItem }) {
  return (
    <Card className="group border-border/60 bg-card transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-md">
      <CardContent className="flex flex-col gap-3 p-5">
        <Badge
          variant="default"
          className="w-fit text-[10px] uppercase tracking-wider"
        >
          {item.source}
        </Badge>
        <h3 className="line-clamp-3 text-sm font-semibold leading-snug text-foreground">
          {item.title}
        </h3>
        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="text-xs text-muted-foreground">
            {formatDate(item.publishedAt)}
          </span>
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/80"
          >
            Ler matéria
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="border-border/60">
          <CardContent className="flex flex-col gap-3 p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <div className="flex justify-between pt-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function NewsRadar() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getNewsRadar()
      .then(setNews)
      .catch(() => setNews([]))
      .finally(() => setLoading(false));
  }, []);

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

      {loading ? (
        <LoadingSkeleton />
      ) : news.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma notícia disponível no momento.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {news.map((item) => (
            <NewsCard key={item.link} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}
