"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import type { ReorderState } from "@/lib/chapters/actions";
import { describePhotoCount } from "@/lib/chapters/order";
import type { ChapterListItem } from "@/lib/chapters/queries";

import styles from "./chapter-list.module.scss";

type ChapterListProps = {
  chapters: ChapterListItem[];
  /** reorderChapters for editors; null for viewers (no moving). */
  reorderAction:
    | ((shownOrder: number[], newOrder: number[]) => Promise<ReorderState>)
    | null;
};

type Direction = "up" | "down";
type Status = { message: string; isError: boolean };

// The chapters in book order. Editors move them by drag and drop (mouse,
// finger or keyboard, through the handle) or with the "Monter / Descendre"
// buttons. The new order shows at once and is saved in the background; if
// the server refuses, the previous order comes back.
export function ChapterList({ chapters, reorderAction }: ChapterListProps) {
  const [items, setItems] = useState(chapters);
  // New chapters from the server (after saving, or another visit): start
  // again from them. React's "adjusting state when a prop changes" pattern.
  const [serverChapters, setServerChapters] = useState(chapters);
  if (chapters !== serverChapters) {
    setServerChapters(chapters);
    setItems(chapters);
  }
  const router = useRouter();
  const [status, setStatus] = useState<Status | null>(null);
  const [, startTransition] = useTransition();
  const listRef = useRef<HTMLOListElement>(null);
  // The arrow button just used, to focus again once the row has moved. A ref:
  // it changes nothing on screen by itself.
  const focusAfterMove = useRef<{ id: number; direction: Direction } | null>(
    null,
  );
  // dnd-kit's ids for screen reader texts: the same on server and browser.
  const dndId = useId();
  // The place last announced while dragging (see the announcements below).
  const lastOverId = useRef<UniqueIdentifier | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // A moved row may lose the focus (React moves it in the page): give it back
  // to the button that was used, or to the other one at the top or bottom.
  useEffect(() => {
    if (!focusAfterMove.current) return;
    const { id, direction } = focusAfterMove.current;
    focusAfterMove.current = null;
    const find = (target: Direction) =>
      listRef.current?.querySelector<HTMLButtonElement>(
        `[data-move="${target}-${id}"]`,
      );
    const button = find(direction);
    const other = find(direction === "up" ? "down" : "up");
    (button?.getAttribute("aria-disabled") === "true"
      ? other
      : button
    )?.focus();
  }, [items]);

  function saveOrder(next: ChapterListItem[], movedId: number) {
    if (!reorderAction) return;
    const previous = items;
    setItems(next);
    setStatus(null);
    const moved = next.find((chapter) => chapter.id === movedId);
    const position = next.findIndex((chapter) => chapter.id === movedId) + 1;
    startTransition(async () => {
      const result = await reorderAction(
        previous.map((chapter) => chapter.id),
        next.map((chapter) => chapter.id),
      );
      if (result.error) {
        setItems(previous);
        // Changed by someone else: show the list as it is now.
        if (result.isOutdated) router.refresh();
        setStatus({ message: result.error, isError: true });
      } else {
        setStatus({
          message: `Ordre enregistré : « ${moved?.title} » est maintenant le chapitre ${position}.`,
          isError: false,
        });
      }
    });
  }

  function move(id: number, direction: Direction) {
    const from = items.findIndex((chapter) => chapter.id === id);
    const to = direction === "up" ? from - 1 : from + 1;
    if (from === -1 || to < 0 || to >= items.length) return;
    focusAfterMove.current = { id, direction };
    saveOrder(arrayMove(items, from, to), id);
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((chapter) => chapter.id === active.id);
    const to = items.findIndex((chapter) => chapter.id === over.id);
    saveOrder(arrayMove(items, from, to), Number(active.id));
  }

  const statusMessage = (
    <p
      role="status"
      className={status?.isError ? styles.statusError : styles.status}
    >
      {status?.message}
    </p>
  );

  if (!reorderAction) {
    return (
      <ol className={styles.list} aria-label="Chapitres du livre">
        {items.map((chapter, index) => (
          <li key={chapter.id} className={styles.row}>
            <ChapterSummary chapter={chapter} position={index + 1} />
          </li>
        ))}
      </ol>
    );
  }

  // Texts read by screen readers while moving with the keyboard.
  const titleOf = (id: UniqueIdentifier) =>
    items.find((chapter) => chapter.id === id)?.title ?? "";
  const positionOf = (id: UniqueIdentifier) =>
    items.findIndex((chapter) => chapter.id === id) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `« ${titleOf(active.id)} » saisi, chapitre ${positionOf(active.id)} sur ${items.length}.`,
    onDragOver: ({ active, over }) => {
      // Also fired at once over the starting place, which would cover
      // "saisi": say something only when the place changes.
      if (!over || over.id === lastOverId.current) return undefined;
      lastOverId.current = over.id;
      return `« ${titleOf(active.id)} » placé en position ${positionOf(over.id)} sur ${items.length}.`;
    },
    onDragEnd: ({ active, over }) =>
      over
        ? `« ${titleOf(active.id)} » déposé en position ${positionOf(over.id)} sur ${items.length}.`
        : `« ${titleOf(active.id)} » déposé.`,
    onDragCancel: ({ active }) =>
      `Déplacement annulé : « ${titleOf(active.id)} » reste à sa place.`,
  };

  return (
    <div className={styles.layout}>
      <p className={styles.help}>
        Pour changer l’ordre du livre, faites glisser un chapitre par sa poignée
        ou utilisez les flèches. L’ordre est enregistré aussitôt.
      </p>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={({ active }) => {
          lastOverId.current = active.id;
        }}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "Pour déplacer ce chapitre, appuyez sur Espace ou Entrée, puis sur les flèches haut et bas. Appuyez de nouveau sur Espace ou Entrée pour le déposer, ou sur Échap pour annuler.",
          },
        }}
      >
        <SortableContext
          items={items.map((chapter) => chapter.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol
            ref={listRef}
            className={styles.list}
            aria-label="Chapitres du livre"
          >
            {items.map((chapter, index) => (
              <SortableRow
                key={chapter.id}
                id={chapter.id}
                title={chapter.title}
              >
                <ChapterSummary chapter={chapter} position={index + 1} />
                <div className={styles.moveButtons}>
                  <MoveButton
                    chapter={chapter}
                    direction="up"
                    isDisabled={index === 0}
                    onMove={move}
                  />
                  <MoveButton
                    chapter={chapter}
                    direction="down"
                    isDisabled={index === items.length - 1}
                    onMove={move}
                  />
                </div>
              </SortableRow>
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {statusMessage}
    </div>
  );
}

function SortableRow({
  id,
  title,
  children,
}: {
  id: number;
  title: string;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    // Read by screen readers instead of the default English "sortable".
    attributes: { roleDescription: "chapitre déplaçable" },
  });

  return (
    <li
      ref={setNodeRef}
      className={styles.row}
      data-dragging={isDragging || undefined}
      style={{
        // Translate only: Transform would also stretch the row.
        transform: CSS.Translate.toString(transform),
        transition,
      }}
    >
      {/* Only the handle starts a drag: the link and buttons stay usable. */}
      <button
        type="button"
        ref={setActivatorNodeRef}
        className={styles.handle}
        {...attributes}
        {...listeners}
        aria-label={`Déplacer « ${title} »`}
      >
        <GripVertical aria-hidden size={18} />
      </button>
      {children}
    </li>
  );
}

function ChapterSummary({
  chapter,
  position,
}: {
  chapter: ChapterListItem;
  position: number;
}) {
  return (
    <>
      {/* aria-hidden: the numbered list (<ol>) already gives the position. */}
      <span className={styles.position} aria-hidden>
        {position}
      </span>
      <div className={styles.main}>
        <Link href={`/chapters/${chapter.id}`} className={styles.title}>
          {chapter.title}
        </Link>
        {chapter.description && (
          <p className={styles.description}>{chapter.description}</p>
        )}
      </div>
      <span className={styles.photoCount}>
        {describePhotoCount(chapter.photoCount)}
      </span>
    </>
  );
}

function MoveButton({
  chapter,
  direction,
  isDisabled,
  onMove,
}: {
  chapter: ChapterListItem;
  direction: Direction;
  isDisabled: boolean;
  onMove: (id: number, direction: Direction) => void;
}) {
  const Icon = direction === "up" ? ArrowUp : ArrowDown;
  return (
    <Button
      variant="ghost"
      size="sm"
      className={styles.moveButton}
      data-move={`${direction}-${chapter.id}`}
      // aria-disabled rather than disabled: a disabled button would lose the
      // focus when its chapter reaches the top or the bottom.
      aria-disabled={isDisabled || undefined}
      aria-label={`${direction === "up" ? "Monter" : "Descendre"} « ${chapter.title} »`}
      onClick={() => {
        if (!isDisabled) onMove(chapter.id, direction);
      }}
    >
      <Icon aria-hidden size={16} />
    </Button>
  );
}
