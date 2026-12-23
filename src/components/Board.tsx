import { useState, type DragEvent } from "react";
import { useUpdateStory } from "../api/queries";
import {
  STATUSES,
  STATUS_LABELS,
  type Status,
  type Story,
} from "../api/types";
import { StoryCard } from "./StoryCard";

interface BoardProps {
  stories: Story[];
  onOpen: (id: string) => void;
}

export function Board({ stories, onOpen }: BoardProps) {
  const update = useUpdateStory();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [target, setTarget] = useState<Status | null>(null);

  const endDrag = () => {
    setDraggedId(null);
    setTarget(null);
  };

  const drop = (event: DragEvent, status: Status) => {
    event.preventDefault();
    const story = stories.find((item) => item.id === draggedId);
    if (story && story.status !== status) {
      update.mutate({ id: story.id, patch: { status } });
    }
    endDrag();
  };

  return (
    <div className="board">
      {STATUSES.map((status) => {
        const column = stories.filter((story) => story.status === status);
        const points = column.reduce((sum, story) => sum + story.points, 0);
        const headingId = `column-${status}`;

        return (
          <section
            key={status}
            className={`column${target === status ? " is-target" : ""}`}
            aria-labelledby={headingId}
            onDragOver={(event) => {
              if (!draggedId) return;
              event.preventDefault();
              setTarget(status);
            }}
            onDrop={(event) => drop(event, status)}
          >
            <header className="column__header">
              <h2 id={headingId}>{STATUS_LABELS[status]}</h2>
              <span
                className="column__stats"
                title={`${points} story points`}
              >
                {column.length}
                <span className="visually-hidden">
                  {column.length === 1 ? " story" : " stories"}, {points} points
                </span>
              </span>
            </header>

            <div className="column__cards">
              {column.length === 0 ? (
                <p className="column__empty">Drop a story here</p>
              ) : (
                column.map((story) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    onOpen={onOpen}
                    isDragging={story.id === draggedId}
                    onDragStart={() => setDraggedId(story.id)}
                    onDragEnd={endDrag}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
