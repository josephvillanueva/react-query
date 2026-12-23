import {
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import {
  EPICS,
  PRIORITIES,
  PRIORITY_LABELS,
  STORY_POINTS,
  type Epic,
  type Priority,
  type StoryPoints,
} from "../api/types";
import { useCreateStory } from "../api/queries";
import { Modal } from "./Modal";

interface NewStoryDialogProps {
  open: boolean;
  onClose: () => void;
}

interface Draft {
  title: string;
  description: string;
  criteria: string;
  epic: Epic;
  priority: Priority;
  points: StoryPoints;
}

const EMPTY_DRAFT: Draft = {
  title: "",
  description: "As a ..., I want ..., so that ...",
  criteria: "",
  epic: "Checkout",
  priority: "medium",
  points: 3,
};

export function NewStoryDialog({ open, onClose }: NewStoryDialogProps) {
  // Survives closing by Escape, Back, or a stray click outside the dialog.
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);

  return (
    <Modal open={open} onClose={onClose} labelledBy="new-story-title">
      <NewStoryForm onClose={onClose} draft={draft} setDraft={setDraft} />
    </Modal>
  );
}

function NewStoryForm({
  onClose,
  draft,
  setDraft,
}: {
  onClose: () => void;
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
}) {
  const create = useCreateStory();
  const { title, description, criteria, epic, priority, points } = draft;
  const set = (patch: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...patch }));
  // A second click can land before the button re-renders as disabled.
  const submitting = useRef(false);

  const discard = () => {
    setDraft(EMPTY_DRAFT);
    onClose();
  };

  const acceptanceCriteria = criteria
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const canSubmit = title.trim().length > 0 && acceptanceCriteria.length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || submitting.current) return;
    submitting.current = true;
    create.mutate(
      {
        title: title.trim(),
        description: description.trim(),
        acceptanceCriteria,
        epic,
        priority,
        points,
        status: "backlog",
      },
      // Unlike the optimistic paths, this waits for the server to confirm
      // before the form closes, because the server assigns the story ID.
      {
        onSuccess: discard,
        onError: () => {
          submitting.current = false;
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <header className="modal__header">
        <h2 id="new-story-title">New story</h2>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Close"
        >
          ×
        </button>
      </header>

      <label className="field">
        <span className="field__label">Title</span>
        <input
          value={title}
          onChange={(e) => set({ title: e.target.value })}
          required
          autoFocus
        />
      </label>

      <label className="field">
        <span className="field__label">User story</span>
        <textarea
          value={description}
          onChange={(e) => set({ description: e.target.value })}
          rows={2}
        />
      </label>

      <label className="field">
        <span className="field__label">
          Acceptance criteria <span className="field__hint">one per line</span>
        </span>
        <textarea
          value={criteria}
          onChange={(e) => set({ criteria: e.target.value })}
          rows={4}
          placeholder="Given ..., when ..., then ..."
          required
        />
      </label>

      <div className="modal__fields">
        <label className="field">
          <span className="field__label">Epic</span>
          <select
            value={epic}
            onChange={(e) => set({ epic: e.target.value as Epic })}
          >
            {EPICS.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Priority</span>
          <select
            value={priority}
            onChange={(e) => set({ priority: e.target.value as Priority })}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Story points</span>
          <select
            value={points}
            onChange={(e) => 
              set({ points: Number(e.target.value) as StoryPoints })
            }
          >
            {STORY_POINTS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>

      <footer className="modal__footer">
        <button type="button" className="btn btn--ghost" onClick={discard}>
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn--primary"
          disabled={!canSubmit || create.isPending}
        >
          {create.isPending ? "Saving..." : "Add to backlog"}
        </button>
      </footer>
    </form>
  );
}
