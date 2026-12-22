import { useNavigate } from "@tanstack/react-router";
import { MessageCircle, Sparkle } from "lucide-react";
import { useEffect, useState } from "react";

import { ModelCommandMenu } from "@/components/model-command-menu";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";

export function CommandMenu({ canChangeModel }: { canChangeModel: boolean }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("default");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "k") {
          e.preventDefault();
          setTab("default");
          setOpen((open) => !open);
        }
        if (e.shiftKey) {
          if (canChangeModel && e.key === "m") {
            e.preventDefault();
            setTab("model");
            setOpen(true);
          }
          if (e.key === "o") {
            e.preventDefault();
            navigate({ to: "/" });
            setOpen(false);
          }
        }
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [canChangeModel, navigate]);

  function handleClose() {
    setOpen(false);
    setTab("default");
  }

  function handleNewThread() {
    navigate({ to: "/" });
    setOpen(false);
  }

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) {
      setTab("default");
    }
  }

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange}>
      {tab === "default" || !canChangeModel ? (
        <>
          <CommandInput placeholder="Type a command or search..." />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Suggestions">
              <CommandItem onSelect={handleNewThread}>
                <MessageCircle />
                <span>New chat</span>
                <CommandShortcut>⌘⇧O</CommandShortcut>
              </CommandItem>
              {canChangeModel && (
                <CommandItem onSelect={() => setTab("model")}>
                  <Sparkle />
                  <span>Change model</span>
                  <CommandShortcut>⌘⇧M</CommandShortcut>
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </>
      ) : tab === "model" ? (
        <ModelCommandMenu handleClose={handleClose} />
      ) : null}
    </CommandDialog>
  );
}
