"use client";

import { Fragment, useState, useEffect, useRef } from "react";
import {
  CornerDownLeft,
  File,
  MessageCircle,
  Sparkles,
  WandSparkles,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

import { ItemIcon } from "@/components/item-icon";
import { CommandRows } from "@/components/command-menu/command-rows";
import {
  commands,
  commandsIn,
  groupHeading,
} from "@/components/command-menu/commands";
import {
  ASK,
  commandFilter,
  commandValue,
} from "@/components/command-menu/filter";
import { matchesShortcut } from "@/components/command-menu/shortcuts";
import { TrashDialog } from "@/components/command-menu/trash-dialog";
import type {
  Command,
  CommandGroupId,
} from "@/components/command-menu/types";
import { useCommandContext } from "@/components/command-menu/use-command-context";
import { reportGettingStarted } from "@/hooks/use-getting-started";
import { useSearch } from "@/hooks/use-search";
import {
  useAllChats,
  useAllDocuments,
  useAllFlashcardDecks,
  useAllQuizzes,
} from "@/hooks/use-live-data";
import { toMillis } from "@/lib/utils";
import { useRecents } from "@/hooks/use-item-state";
import { itemHref, itemKinds } from "@/lib/item-state";
import { TimeAgo } from "@/components/time-ago";

export const SearchCommand = () => {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  // What's typed in the box; "Recent" is only shown while it's empty.
  const [search, setSearch] = useState("");
  const { recents } = useRecents(5);
  const {
    documents,
    isLoading: isDocumentsLoading,
    error: documentsError,
  } = useAllDocuments();
  const {
    flashcardDecks,
    isLoading: isLoadingFlashcardDecks,
    error: flashcardDeckError,
  } = useAllFlashcardDecks();
  const {
    quizzes,
    isLoading: isLoadingQuizzes,
    error: quizzesError,
  } = useAllQuizzes();

  const { chats } = useAllChats();
  const recentChats = [...chats].sort(
    (a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt)
  );

  const toggle = useSearch((store) => store.toggle);
  const isOpen = useSearch((store) => store.isOpen);
  const onClose = useSearch((store) => store.onClose);

  // Actions come from the registry in components/command-menu/commands.ts.
  const [trashOpen, setTrashOpen] = useState(false);
  const context = useCommandContext(() => setTrashOpen(true));
  // A command that is waiting for a line of text (a new name, a question).
  // The box then holds that text instead of a search.
  const [asking, setAsking] = useState<Command | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) reportGettingStarted("search");
  }, [isOpen]);

  // A name to change starts out selected, so typing replaces it.
  useEffect(() => {
    if (asking) inputRef.current?.select();
  }, [asking]);

  const close = () => {
    onClose();
    setSearch("");
    setAsking(null);
  };

  const run = (command: Command, text?: string) => {
    if (command.input && text === undefined) {
      setAsking(command);
      setSearch(command.input.initial?.(context) ?? "");
      return;
    }
    close();
    command.run(context, text);
  };

  // Global shortcuts: ⌘K for the menu, and the ones commands name. The
  // handler is kept in a ref so it always sees the current page.
  const onKeyDown = useRef<(e: KeyboardEvent) => void>(undefined);
  useEffect(() => {
    onKeyDown.current = (e) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearch("");
        setAsking(null);
        toggle();
        return;
      }
      const command = commands.find(
        ({ shortcut, when }) =>
          shortcut && matchesShortcut(e, shortcut) && (when?.(context) ?? true)
      );
      if (!command) return;
      e.preventDefault();
      run(command);
    };
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => onKeyDown.current?.(e);
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const onSelect = (path: string, documentId: string | undefined) => {
    if (!documentId) return;
    router.push(`/${path}/${documentId}`);
    close();
  };

  if (!isMounted) return null;

  const query = search.trim();

  // The menu is a list of groups. With nothing typed they keep the order
  // below; while typing, the group with the best match comes first (cmdk
  // sorts the rows inside a group, but not the groups).
  type Row = { value: string; keywords?: string[] };
  type Section = { id: string; rows: Row[]; node: React.ReactNode };
  const titled = (items: { id?: string; title: string }[]): Row[] =>
    items.map((item) => ({ value: `${item.id}-${item.title}` }));

  /** A group of actions from the registry. */
  const actions = (id: CommandGroupId): Section => {
    const rows = commandsIn(id, context);
    // "Ask NotePal: ..." joins the NotePal AI group once something is typed.
    const ask = id === "ai" && query !== "";
    return {
      id,
      rows: [
        ...rows.map(({ label, keywords, destructive }) => ({
          value: commandValue(label, destructive),
          keywords,
        })),
        ...(ask ? [{ value: ASK }] : []),
      ],
      node: (
        <CommandGroup heading={groupHeading(id, context)}>
          <CommandRows
            commands={rows}
            context={context}
            onSelect={run}
          />
          {ask && (
            <CommandItem
              value={ASK}
              title={query}
              onSelect={() => {
                close();
                context.ask(query);
              }}
              className="cursor-pointer"
            >
              <Sparkles className="mr-2 shrink-0 text-muted-foreground" />
              <span className="truncate">Ask NotePal: {query}</span>
            </CommandItem>
          )}
        </CommandGroup>
      ),
    };
  };

  const sections: Section[] = [
    {
      id: "recent",
      // Only shown while nothing is typed.
      rows: query === "" ? titled(recents) : [],
      node: (
        <CommandGroup heading="Recent">
          {recents.map((item) => (
            <CommandItem
              key={item.id}
              value={`recent-${item.id}-${item.title}`}
              title={item.title}
              onSelect={() => {
                router.push(itemHref(item.entity, item.id));
                close();
              }}
              className="cursor-pointer"
            >
              <ItemIcon
                icon={item.icon}
                fallback={itemKinds[item.entity].fallback}
                className="mr-2"
              />
              <span className="truncate">{item.title}</span>
              <span className="ml-auto shrink-0 pl-3 text-xs text-muted-foreground">
                <TimeAgo time={item.lastOpenedAt!} />
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      ),
    },
    actions("context"),
    actions("create"),
    actions("ai"),
    actions("navigation"),
    {
      id: "notes",
      rows: titled(documents),
      node: (
        <CommandGroup heading="Notes">
          {documents.map((document) => (
            <CommandItem
              key={document.id}
              value={`${document.id}-${document.title}`}
              title={document.title}
              onSelect={() => onSelect("documents", document.id)}
              className="cursor-pointer"
            >
              <ItemIcon
                icon={document.icon}
                fallback={File}
                className="mr-2"
              />
              <span>{document.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      ),
    },
    {
      id: "flashcards",
      rows: titled(flashcardDecks),
      node: (
        <CommandGroup heading="Flashcards">
          {flashcardDecks.map((deck) => (
            <CommandItem
              key={deck.id}
              value={`${deck.id}-${deck.title}`}
              title={deck.title}
              onSelect={() => onSelect("flashcards", deck.id)}
              className="cursor-pointer"
            >
              <ItemIcon
                icon={deck.icon}
                fallback={Zap}
                className="mr-2"
              />
              <span>{deck.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      ),
    },
    {
      id: "quizzes",
      rows: titled(quizzes),
      node: (
        <CommandGroup heading="Quizzes">
          {quizzes.map((quiz) => (
            <CommandItem
              key={quiz.id}
              value={`${quiz.id}-${quiz.title}`}
              title={quiz.title}
              onSelect={() => onSelect("quiz", quiz.id)}
              className="cursor-pointer"
            >
              <ItemIcon
                icon={quiz.icon}
                fallback={WandSparkles}
                className="mr-2"
              />
              <span>{quiz.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      ),
    },
    {
      id: "chats",
      rows: titled(recentChats),
      node: (
        <CommandGroup heading="Chats">
          {recentChats.map((chat) => (
            <CommandItem
              key={chat.id}
              value={`${chat.id}-${chat.title}`}
              title={chat.title}
              onSelect={() => onSelect("ai", chat.id)}
              className="cursor-pointer"
            >
              <MessageCircle className="mr-2 text-muted-foreground" />
              <span>{chat.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      ),
    },
  ];

  const shown = sections.filter(({ rows }) => rows.length !== 0);
  if (query !== "") {
    const score = new Map(
      shown.map(({ id, rows }) => [
        id,
        Math.max(
          ...rows.map((row) => commandFilter(row.value, query, row.keywords))
        ),
      ])
    );
    // Groups that match equally well keep the order above.
    shown.sort((a, b) => score.get(b.id)! - score.get(a.id)!);
  }

  return (
    <>
      <CommandDialog
        open={isOpen}
        onOpenChange={close}
        // A line of text for a command isn't a search: its one row always shows.
        filter={asking ? () => 1 : commandFilter}
      >
        <CommandInput
          ref={inputRef}
          placeholder={
            asking?.input?.placeholder ?? "Search or run a command..."
          }
          value={search}
          onValueChange={setSearch}
          onKeyDown={(e) => {
            // Backspace in the empty box goes back to the full menu.
            if (asking && e.key === "Backspace" && search === "") {
              e.preventDefault();
              setAsking(null);
            }
          }}
        />
        {asking ? (
          <CommandList>
            <CommandGroup heading={asking.label}>
              <CommandItem
                value={ASK}
                disabled={query === ""}
                onSelect={() => run(asking, query)}
                className="cursor-pointer"
              >
                <asking.icon className="mr-2 shrink-0 text-muted-foreground" />
                <span className="truncate">
                  {query === ""
                    ? asking.input!.placeholder
                    : asking.input!.confirmLabel(query)}
                </span>
                <CornerDownLeft className="ml-auto shrink-0 pl-1 text-muted-foreground" />
              </CommandItem>
            </CommandGroup>
          </CommandList>
        ) : (
          <CommandList className="max-h-[min(420px,60vh)]">
            <CommandEmpty>No results found</CommandEmpty>
            {/* cmdk moves rows around to sort them and doesn't put them back
              when the box is cleared, so the two states are separate lists. */}
            <Fragment key={query === "" ? "all" : "results"}>
              {shown.map(({ id, node }, index) => (
                <Fragment key={id}>
                  {index !== 0 && <CommandSeparator className="mb-1" />}
                  {node}
                </Fragment>
              ))}
            </Fragment>
          </CommandList>
        )}
      </CommandDialog>
      <TrashDialog
        open={trashOpen}
        onClose={() => setTrashOpen(false)}
      />
    </>
  );
};
