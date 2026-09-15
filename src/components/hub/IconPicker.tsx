import { Check, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QUICK_ACCESS_ICON_KEYS, getQuickAccessIcon } from "@/lib/quickAccessIcons";

export function IconPicker({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (icon: string) => void;
}) {
  const SelectedIcon = getQuickAccessIcon(value);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={false}
          className="w-[200px] justify-between"
        >
          <span className="flex items-center gap-2">
            {SelectedIcon && <SelectedIcon className="h-4 w-4" />}
            Ícone
          </span>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="start">
        <ScrollArea className="h-[300px]">
          <div className="grid grid-cols-6 gap-2 p-4">
            {QUICK_ACCESS_ICON_KEYS.map((key) => {
              const Icon = getQuickAccessIcon(key);
              const selected = key === value;
              return (
                <button
                  key={key}
                  onClick={() => onSelect(key)}
                  aria-label={key}
                  className={`relative flex h-10 w-10 items-center justify-center rounded-lg border transition-colors hover:bg-muted ${
                    selected
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-transparent text-muted-foreground"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {selected && (
                    <Check className="absolute bottom-0 right-0 h-3 w-3 text-primary" />
                  )}
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
