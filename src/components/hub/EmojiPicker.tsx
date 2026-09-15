import { Smile } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

const EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  {
    label: "Rostos",
    emojis: ["😀", "😄", "😂", "🙂", "😉", "😍", "🤩", "😎", "🤔", "😅", "😢", "😮", "🙌", "🙏"],
  },
  {
    label: "Gestos",
    emojis: ["👍", "👏", "🙌", "🤝", "💪", "✌️", "👌", "🤞"],
  },
  {
    label: "Viagem",
    emojis: ["✈️", "🌍", "🌎", "🗺️", "🏝️", "⛰️", "🌊", "🌴", "🧳", "📍"],
  },
  {
    label: "Comemoração",
    emojis: ["🎉", "🎊", "🥳", "🏆", "⭐", "✨", "🔥", "💚"],
  },
];

export function EmojiPicker({ onSelect }: { onSelect: (emoji: string) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
          <Smile className="h-4 w-4" />
          Emoji
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <ScrollArea className="h-72">
          <div className="flex flex-col gap-4 p-3">
            {EMOJI_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-1">
                  {group.emojis.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => onSelect(emoji)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-colors hover:bg-muted"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
