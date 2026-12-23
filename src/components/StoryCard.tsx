import {
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
  type Status,
  type Story,
} from "../api/types";
import { usePrefetchStory, useUpdateStory } from "../api/queries";

interface StoryCardProps {
  story: Story;
  onOpen: (id: string) => void;
  isDragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}

export function StoryCard({
  story,
  onOpen,
  isDragging,
  onDragStart,
  onDragEnd,
}: StoryCardProps) {
  const prefetch = usePrefetchStory();
  const update = useUpdateStory();
  // Pending state for this card only, so one slow save does not dim the board.
  const isSaving = update.isPending;

  return (
    <article
      className={`card${isSaving ? " is-saving" : ""}${isDragging ? " is-dragging" : ""}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", story.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onMouseEnter={() => prefetch(story.id)}
      onFocus={() => prefetch(story.id)}
    >
      {(story.priority === "critical" || story.priority === "high") && (
        <span className={`priority priority--${story.priority}`}>
          {PRIORITY_LABELS[story.priority]}
        </span>
      )}

      <h3 className="card__title">
        <button type="button" onClick={() => onOpen(story.id)}>
          {story.title}
        </button>
      </h3>

      <div className="card__footer">
        <span>{story.epic}</span>
        <label className="card__move">
          <span className="visually-hidden">Move {story.id} to</span>
          <select
            value={story.status}
            onChange={(e) =>
              update.mutate({
                id: story.id,
                patch: { status: e.target.value as Status },
              })
            }
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </article>
  );
}
