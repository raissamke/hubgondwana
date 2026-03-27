import { useCallback, useEffect, useState } from "react";
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Timestamp,
  getDocs,
  deleteDoc,
} from "firebase/firestore";
import { ImagePlus, MessageCircle, Send, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";

const REACTIONS = [
  { emoji: "❤️", label: "Inspirador" },
  { emoji: "👏", label: "Orgulho" },
  { emoji: "🌍", label: "Que demais" },
  { emoji: "🎉", label: "Parabéns" },
  { emoji: "✈️", label: "Embarcando junto" },
] as const;

type Reactions = Record<string, string[]>;

type Post = {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string | null;
  text: string;
  imageUrl?: string;
  createdAt: Timestamp | null;
  reactions?: Reactions;
};

type Comment = {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: Timestamp | null;
};

const ADMIN_EMAIL = "marketing@gondwanabrasil.com.br";

function timeAgo(ts: Timestamp | null): string {
  if (!ts) return "agora";
  const diff = Date.now() - ts.toMillis();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

/* ── Reactions Bar ────────────────────────────── */

function PostReactions({
  postId,
  reactions,
  userId,
}: {
  postId: string;
  reactions: Reactions;
  userId: string | undefined;
}) {
  const handleReaction = useCallback(
    async (emoji: string) => {
      if (!userId) return;
      const postRef = doc(firebaseDb, "posts", postId);
      const field = `reactions.${emoji}`;
      const hasReacted = reactions[emoji]?.includes(userId);

      await updateDoc(postRef, {
        [field]: hasReacted ? arrayRemove(userId) : arrayUnion(userId),
      });
    },
    [postId, reactions, userId],
  );

  return (
    <div className="flex flex-wrap gap-1.5">
      {REACTIONS.map(({ emoji, label }) => {
        const users = reactions[emoji] || [];
        const hasReacted = userId ? users.includes(userId) : false;
        const count = users.length;

        return (
          <Tooltip key={emoji}>
            <TooltipTrigger asChild>
              <button
                onClick={() => void handleReaction(emoji)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm transition-all duration-200 ${
                  hasReacted
                    ? "border-primary/40 bg-primary/10"
                    : "border-border bg-card hover:border-primary/20 hover:bg-muted/50"
                } ${count === 0 ? "opacity-60" : ""}`}
              >
                <span>{emoji}</span>
                {count > 0 && (
                  <span className="text-xs font-medium text-foreground">
                    {count}
                  </span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[200px] text-xs">
              {count > 0
                ? `${label} · ${users.length <= 5 ? users.join(", ") : `${users.slice(0, 5).join(", ")} +${users.length - 5}`}`
                : label}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

/* ── Comments ─────────────────────────────────── */

function PostComments({ postId }: { postId: string }) {
  const { profile } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const q = query(
      collection(firebaseDb, "posts", postId, "comments"),
      orderBy("createdAt", "asc"),
    );
    return onSnapshot(q, (snap) => {
      setComments(
        snap.docs.map((d) => ({ id: d.id, ...d.data() } as Comment)),
      );
    });
  }, [postId]);

  const handleSubmitComment = useCallback(async () => {
    if (!newComment.trim() || !profile || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(firebaseDb, "posts", postId, "comments"), {
        authorId: profile.id,
        authorName: profile.name || "Anônimo",
        text: newComment.trim(),
        createdAt: serverTimestamp(),
      });
      setNewComment("");
    } catch {
      toast({ title: "Erro ao comentar", description: "Tente novamente." });
    } finally {
      setIsSubmitting(false);
    }
  }, [newComment, profile, postId, isSubmitting]);

  return (
    <div className="mt-4 border-t border-border pt-4">
      {comments.length > 0 && (
        <div className="mb-3 space-y-2">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2 text-sm">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-[0.6rem] font-bold text-secondary">
                {(c.authorName[0] || "?").toUpperCase()}
              </div>
              <div>
                <span className="font-semibold text-foreground">
                  {c.authorName}
                </span>{" "}
                <span className="text-muted-foreground">{c.text}</span>
                <span className="ml-2 text-xs text-muted-foreground/60">
                  {timeAgo(c.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          placeholder="Escreva um comentário..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void handleSubmitComment();
            }
          }}
          className="flex-1 text-sm"
        />
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void handleSubmitComment()}
          disabled={!newComment.trim() || isSubmitting}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* ── Feed ─────────────────────────────────────── */

export function CommunityFeed() {
  const { profile, user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [newText, setNewText] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [showImageInput, setShowImageInput] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedPost, setExpandedPost] = useState<string | null>(null);

  const isAdmin = user?.email === ADMIN_EMAIL;

  useEffect(() => {
    const q = query(
      collection(firebaseDb, "posts"),
      orderBy("createdAt", "desc"),
    );
    return onSnapshot(q, (snap) => {
      setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Post)));
    });
  }, []);

  const handleSubmitPost = useCallback(async () => {
    if (!newText.trim() || !profile || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const postData: Record<string, unknown> = {
        authorId: profile.id,
        authorName: profile.name || "Anônimo",
        authorAvatar: profile.avatarUrl,
        text: newText.trim(),
        createdAt: serverTimestamp(),
        reactions: {},
      };
      if (newImageUrl.trim()) {
        postData.imageUrl = newImageUrl.trim();
      }
      await addDoc(collection(firebaseDb, "posts"), postData);
      setNewText("");
      setNewImageUrl("");
      setShowImageInput(false);
      toast({ title: "✈️ Atualização publicada no Boletim de Bordo." });
    } catch {
      toast({
        title: "Erro ao publicar",
        description: "Tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [newText, newImageUrl, profile, isSubmitting]);

  const handleDeletePost = useCallback(
    async (postId: string) => {
      if (!isAdmin && posts.find((p) => p.id === postId)?.authorId !== profile?.id) return;
      try {
        const commentsSnap = await getDocs(
          collection(firebaseDb, "posts", postId, "comments"),
        );
        const deleteOps = commentsSnap.docs.map((d) => deleteDoc(d.ref));
        await Promise.all(deleteOps);
        await deleteDoc(doc(firebaseDb, "posts", postId));
        toast({ title: "Post removido" });
      } catch {
        toast({ title: "Erro ao remover post" });
      }
    },
    [isAdmin, profile?.id, posts],
  );

  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-2xl text-foreground">
          🛫 Boletim de Bordo
        </h2>
        <p className="boarding-label hidden sm:block">
          Compartilhe novidades, aprendizados e momentos da equipe.
        </p>
      </div>

      {/* Compose */}
      <div className="rounded-xl border border-border bg-card p-4">
        <Textarea
          placeholder="Compartilhe uma atualização com a equipe..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          rows={3}
          className="resize-none border-0 bg-transparent p-0 text-sm focus-visible:ring-0"
        />
        {showImageInput && (
          <Input
            placeholder="Cole a URL da imagem..."
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            className="mt-3 text-sm"
          />
        )}
        <div className="mt-3 flex items-center justify-between">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowImageInput(!showImageInput)}
            type="button"
          >
            <ImagePlus className="h-4 w-4" />
            Imagem
          </Button>
          <Button
            size="sm"
            onClick={() => void handleSubmitPost()}
            disabled={!newText.trim() || isSubmitting}
          >
            <Send className="h-4 w-4" />
            Publicar
          </Button>
        </div>
      </div>

      {/* Feed */}
      <div className="mt-4 space-y-4">
        {posts.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhuma publicação ainda. Seja a primeira a compartilhar!
          </div>
        )}

        {posts.map((post) => (
          <article
            key={post.id}
            className="rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {post.authorAvatar ? (
                  <img
                    src={post.authorAvatar}
                    alt={post.authorName}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-display text-sm text-primary">
                    {(post.authorName[0] || "?").toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {post.authorName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {timeAgo(post.createdAt)}
                  </p>
                </div>
              </div>

              {(isAdmin || post.authorId === profile?.id) && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                  onClick={() => void handleDeletePost(post.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground">
              {post.text}
            </p>

            {post.imageUrl && (
              <img
                src={post.imageUrl}
                alt="Imagem do post"
                className="mt-3 max-h-80 w-full rounded-lg object-cover"
                loading="lazy"
              />
            )}

            {/* Reactions */}
            <div className="mt-3">
              <PostReactions
                postId={post.id}
                reactions={post.reactions || {}}
                userId={profile?.id}
              />
            </div>

            <div className="mt-2">
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                onClick={() =>
                  setExpandedPost(
                    expandedPost === post.id ? null : post.id,
                  )
                }
              >
                <MessageCircle className="h-4 w-4" />
                Comentários
              </Button>

              {expandedPost === post.id && (
                <PostComments postId={post.id} />
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
