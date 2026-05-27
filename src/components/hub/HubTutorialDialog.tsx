import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";

const VIDEO_EMBED_URL = "https://drive.google.com/file/d/1X9iH66du1PPohNYNQm3mowrMCTlShAvp/preview";
const STORAGE_PREFIX = "gondwana:hub-tutorial-seen:";

export function HubTutorialDialog() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const key = `${STORAGE_PREFIX}${user.uid}`;
    if (typeof window === "undefined") return;
    if (!window.localStorage.getItem(key)) {
      setOpen(true);
    }
  }, [user]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next && user && typeof window !== "undefined") {
      window.localStorage.setItem(`${STORAGE_PREFIX}${user.uid}`, "1");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Bem-vindo ao Gondwana Hub</DialogTitle>
          <DialogDescription>
            Assista a este vídeo rápido para entender como navegar pela plataforma.
          </DialogDescription>
        </DialogHeader>
        <div className="aspect-video w-full overflow-hidden rounded-lg border border-border bg-black">
          <iframe
            src={VIDEO_EMBED_URL}
            title="Tutorial Gondwana Hub"
            allow="autoplay"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
