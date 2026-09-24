import { useCallback, useEffect, useRef, useState } from "react";
import heic2any from "heic2any";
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
import { ImagePlus, Loader2, MessageCircle, Send, Trash2, X } from "lucide-react";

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
import { supabase } from "@/integrations/supabase/client";
import { EmojiPicker } from "@/components/hub/EmojiPicker";
import { GifPicker, type GifResult } from "@/components/hub/GifPicker";

const POST_MEDIA_BUCKET = "boletim-bordo";
const MAX_POST_IMAGES = 6;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB por imagem

async function uploadPostImage(file: File, ownerId: string): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${ownerId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;

  const { error } = await supabase.storage
    .from(POST_MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;

  const { data } = supabase.storage.from(POST_MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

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
  /** @deprecated posts antigos só têm este campo (uma imagem via URL colada) */
  imageUrl?: string;
  /** posts novos usam este array (uma ou mais imagens/gifs enviados) */
  imageUrls?: string[];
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
  const commentInputRef = useRef<HTMLInputElement>(null);

  const handleEmojiSelect = (emoji: string) => {
    const el = commentInputRef.current;
    if (!el) {
      setNewComment((prev) => prev + emoji);
      return;
    }
    const start = el.selectionStart ?? newComment.length;
    const end = el.selectionEnd ?? newComment.length;
    const updated = newComment.slice(0, start) + emoji + newComment.slice(end);
    setNewComment(updated);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + emoji.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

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
        <EmojiPicker onSelect={handleEmojiSelect} />
        <Input
          ref={commentInputRef}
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

type PendingImage = { file: File; previewUrl: string };

function isHeicImage(file: File): boolean {
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    /\.(heic|heif)$/i.test(file.name)
  );
}

async function preparePostImage(file: File): Promise<File> {
  if (!isHeicImage(file)) return file;

  const converted = await heic2any({
    blob: file,
    toType: "image/jpeg",
    quality: 0.9,
  });
  const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
  if (!jpegBlob) throw new Error("A conversão da foto HEIC não gerou uma imagem.");

  const jpegName = file.name.replace(/\.(heic|heif)$/i, "") + ".jpg";
  return new File([jpegBlob], jpegName, {
    type: "image/jpeg",
    lastModified: file.lastModified,
  });
}

export function CommunityFeed() {
  const { profile, isAdmin } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [newText, setNewText] = useState("");
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [pendingGifs, setPendingGifs] = useState<GifResult[]>([]);
  const [isConvertingImages, setIsConvertingImages] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const totalPendingMedia = pendingImages.length + pendingGifs.length;

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const room = MAX_POST_IMAGES - totalPendingMedia;
    if (room <= 0) {
      toast({ title: `Você pode anexar até ${MAX_POST_IMAGES} imagens por publicação.` });
      return;
    }

    setIsConvertingImages(true);
    try {
      const accepted: PendingImage[] = [];
      for (const originalFile of files.slice(0, room)) {
        if (!originalFile.type.startsWith("image/") && !isHeicImage(originalFile)) {
          toast({ title: `"${originalFile.name}" não é uma imagem e foi ignorado.` });
          continue;
        }
        if (originalFile.size > MAX_IMAGE_BYTES) {
          toast({ title: `"${originalFile.name}" é maior que 8MB e foi ignorado.` });
          continue;
        }

        try {
          const file = await preparePostImage(originalFile);
          if (file.size > MAX_IMAGE_BYTES) {
            toast({ title: `"${originalFile.name}" ficou maior que 8MB após a conversão e foi ignorado.` });
            continue;
          }
          accepted.push({ file, previewUrl: URL.createObjectURL(file) });
        } catch (error) {
          console.error("[CommunityFeed] erro ao converter HEIC", error);
          toast({
            title: `Não foi possível carregar "${originalFile.name}".`,
            description: "Tente selecionar a foto novamente.",
          });
        }
      }
      setPendingImages((prev) => [...prev, ...accepted]);
    } finally {
      setIsConvertingImages(false);
    }
  };

  const removePendingImage = (index: number) => {
    setPendingImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleGifSelect = (gif: GifResult) => {
    if (totalPendingMedia >= MAX_POST_IMAGES) {
      toast({ title: `Você pode anexar até ${MAX_POST_IMAGES} imagens por publicação.` });
      return;
    }
    setPendingGifs((prev) => (prev.some((g) => g.id === gif.id) ? prev : [...prev, gif]));
  };

  const removePendingGif = (id: string) => {
    setPendingGifs((prev) => prev.filter((g) => g.id !== id));
  };

  const handleEmojiSelect = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) {
      setNewText((prev) => prev + emoji);
      return;
    }
    const start = el.selectionStart ?? newText.length;
    const end = el.selectionEnd ?? newText.length;
    const updated = newText.slice(0, start) + emoji + newText.slice(end);
    setNewText(updated);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + emoji.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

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
    const hasContent = newText.trim() || pendingImages.length > 0 || pendingGifs.length > 0;
    if (!hasContent || !profile || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const uploadedUrls = await Promise.all(
        pendingImages.map((img) => uploadPostImage(img.file, profile.id)),
      );
      const imageUrls = [...uploadedUrls, ...pendingGifs.map((g) => g.gifUrl)];

      const postData: Record<string, unknown> = {
        authorId: profile.id,
        authorName: profile.name || "Anônimo",
        authorAvatar: profile.avatarUrl,
        text: newText.trim(),
        createdAt: serverTimestamp(),
        reactions: {},
      };
      if (imageUrls.length > 0) {
        postData.imageUrls = imageUrls;
      }
      await addDoc(collection(firebaseDb, "posts"), postData);

      pendingImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setNewText("");
      setPendingImages([]);
      setPendingGifs([]);
      toast({ title: "✈️ Atualização publicada no Boletim de Bordo." });
    } catch (err) {
      console.error("[CommunityFeed] erro ao publicar", err);
      toast({
        title: "Erro ao publicar",
        description: "Tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [newText, pendingImages, pendingGifs, profile, isSubmitting]);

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
          ref={textareaRef}
          placeholder="Compartilhe uma atualização com a equipe..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          rows={3}
          className="resize-none border-0 bg-transparent p-0 text-sm focus-visible:ring-0"
        />

        {(pendingImages.length > 0 || pendingGifs.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {pendingImages.map((img, index) => (
              <div key={img.previewUrl} className="relative">
                <img
                  src={img.previewUrl}
                  alt="Pré-visualização"
                  className="h-20 w-20 rounded-lg border border-border object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePendingImage(index)}
                  aria-label="Remover imagem"
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-card shadow-soft"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {pendingGifs.map((gif) => (
              <div key={gif.id} className="relative">
                <img
                  src={gif.previewUrl}
                  alt={gif.title}
                  className="h-20 w-20 rounded-lg border border-border object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePendingGif(gif.id)}
                  aria-label="Remover GIF"
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-card shadow-soft"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              type="button"
              disabled={isSubmitting || isConvertingImages}
              onClick={() => fileInputRef.current?.click()}
            >
              {isConvertingImages ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {isConvertingImages ? "Convertendo..." : "Imagem"}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.heic,.heif,image/heic,image/heif"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />

            <GifPicker onSelect={handleGifSelect} />
            <EmojiPicker onSelect={handleEmojiSelect} />
          </div>

          <Button
            size="sm"
            onClick={() => void handleSubmitPost()}
            disabled={
              isSubmitting ||
              isConvertingImages ||
              (!newText.trim() && pendingImages.length === 0 && pendingGifs.length === 0)
            }
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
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

            {(() => {
              const mediaUrls = post.imageUrls?.length
                ? post.imageUrls
                : post.imageUrl
                  ? [post.imageUrl]
                  : [];
              if (mediaUrls.length === 0) return null;

              return (
                <div
                  className={`mt-3 grid gap-2 ${mediaUrls.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
                >
                  {mediaUrls.map((url, i) => (
                    <img
                      key={`${post.id}-media-${i}`}
                      src={url}
                      alt="Imagem do post"
                      className="max-h-64 w-full rounded-lg object-cover"
                      loading="lazy"
                    />
                  ))}
                </div>
              );
            })()}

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
