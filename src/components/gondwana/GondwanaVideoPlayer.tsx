import { BookOpen, LoaderCircle, PlayCircle, CheckCircle2 } from "lucide-react";
import YouTube from "react-youtube";
import { Button } from "@/components/ui/button";


import type { FlattenedLesson } from "./gondwana-data";

type GondwanaVideoPlayerProps = {
  activeLesson: FlattenedLesson;
  hasCompletedActiveLesson: boolean;
  isCompletingLesson: boolean;
  onLessonEnd: () => void;
};

const youtubePlayerOptions = {
  width: "100%",
  height: "100%",
  playerVars: {
    rel: 0,
    playsinline: 1,
    modestbranding: 1,
  },
};

export function GondwanaVideoPlayer({
  activeLesson,
  hasCompletedActiveLesson,
  isCompletingLesson,
  onLessonEnd,
}: GondwanaVideoPlayerProps) {
  return (
    <section className="gondwana-video aspect-video bg-panel p-4 sm:p-5">
      <div className="relative z-10 flex h-full flex-col rounded-[calc(var(--radius)+0.1rem)] border border-border/60 bg-background/15 p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <div className="module-chip">
            <BookOpen className="h-3.5 w-3.5" />
            Player da aula
          </div>
          <span>{activeLesson.duration}</span>
        </div>

        <div className="flex-1 overflow-hidden rounded-[calc(var(--radius)+0.05rem)] border border-border/60 bg-background/30 shadow-soft">
          <div className="aspect-video w-full">
            {activeLesson.videoEmbedUrl ? (
              <iframe
                key={activeLesson.id}
                src={activeLesson.videoEmbedUrl}
                title={`Vídeo da aula: ${activeLesson.title}`}
                allow="autoplay; encrypted-media"
                allowFullScreen
                className="h-full w-full border-0"
                onLoad={() => {
                  /* Drive não dispara evento de fim; conclusão fica por interação manual ou navegação */
                }}
              />
            ) : (
              <YouTube
                className="h-full w-full"
                iframeClassName="h-full w-full"
                key={activeLesson.id}
                onEnd={onLessonEnd}
                opts={youtubePlayerOptions}
                title={`Vídeo da aula: ${activeLesson.title}`}
                videoId={activeLesson.videoId || "jNQXAC9IVRw"}
              />
            )}
          </div>
        </div>


        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {activeLesson.videoEmbedUrl
              ? "Assista ao vídeo e clique em concluir para liberar a próxima aula."
              : "O vídeo deve ser assistido até o final para desbloquear a próxima aula e salvar seu progresso."}
          </p>
          {activeLesson.videoEmbedUrl && !hasCompletedActiveLesson ? (
            <Button size="sm" onClick={onLessonEnd} disabled={isCompletingLesson}>
              <CheckCircle2 className="h-4 w-4" />
              Marcar como concluída
            </Button>
          ) : (
          <div className="module-chip w-fit">

            {isCompletingLesson ? (
              <>
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                Salvando progresso
              </>
            ) : hasCompletedActiveLesson ? (
              <>
                <PlayCircle className="h-3.5 w-3.5" />
                Aula concluída
              </>
            ) : (
              <>
                <PlayCircle className="h-3.5 w-3.5" />
                Desbloqueie ao final do vídeo
              </>
            )}
          </div>
          )}
        </div>

      </div>
    </section>
  );
}
