import { SEED_STORIES } from "./seed";
import {
  EPICS,
  PRIORITIES,
  STATUSES,
  STORY_POINTS,
  type NewStory,
  type Story,
  type StoryFilters,
  type StoryPatch,
} from "./types";

/**
 * A stand-in for a REST backend so the demo deploys as a static site. It adds
 * realistic latency, persists to localStorage, and can fail mutations on
 * demand so optimistic updates and rollback are visible.
 */

export const STORAGE_KEY = "backlog-board:stories:v1";

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export const networkSettings = {
  /** Probability from 0 to 1 that any mutation is rejected. */
  failureRate: 0,
};

function seed(): Story[] {
  const now = Date.now();
  return SEED_STORIES.map((story, index) => ({
    ...story,
    id: `STORY-${101 + index}`,
    updatedAt: new Date(now - index * 3_600_000).toISOString(),
  }));
}

const includes = (list: readonly unknown[], value: unknown) =>
  list.includes(value);

/** Saved data can be edited, truncated, or written by an older version. */
function isStory(value: unknown): value is Story {
  if (typeof value !== "object" || value === null) return false;
  const story = value as Record<keyof Story, unknown>;
  return (
    [story.id, story.title, story.description, story.updatedAt].every(
      (field) => typeof field === "string",
    ) &&
    !Number.isNaN(Date.parse(story.updatedAt as string)) &&
    Array.isArray(story.acceptanceCriteria) &&
    story.acceptanceCriteria.every((line) => typeof line === "string") &&
    includes(STATUSES, story.status) &&
    includes(PRIORITIES, story.priority) &&
    includes(EPICS, story.epic) &&
    includes(STORY_POINTS, story.points)
  );
}

/** The saved board, or null when there is none that can be read. */
function readSaved(): Story[] | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "");
    if (!Array.isArray(saved)) return null;
    const usable = saved.filter(isStory);
    // An empty board is a valid one; a board where nothing is readable is not.
    return usable.length > 0 || saved.length === 0 ? usable : null;
  } catch {
    // Storage unavailable or corrupt.
    return null;
  }
}

let stories: Story[] = readSaved() ?? seed();

/** Another tab may have saved since this one last looked. */
function sync() {
  stories = readSaved() ?? stories;
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stories));
  } catch {
    // Private browsing or quota exceeded: keep working in memory.
  }
}

function delay(min = 350, max = 900) {
  const ms = min + Math.random() * (max - min);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function mutation<T>(run: () => T): Promise<T> {
  await delay(500, 1100);
  if (Math.random() < networkSettings.failureRate) {
    throw new ApiError("The server rejected the change (simulated failure).");
  }
  sync();
  const result = run();
  persist();
  return result;
}

function matches(story: Story, filters: StoryFilters) {
  if (filters.priority !== "all" && story.priority !== filters.priority) {
    return false;
  }
  if (filters.epic !== "all" && story.epic !== filters.epic) return false;
  const term = filters.search.trim().toLowerCase();
  if (!term) return true;
  return [story.id, story.title, story.description]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

function nextId() {
  const highest = stories.reduce((max, story) => {
    const n = Number(story.id.replace("STORY-", ""));
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 100);
  return `STORY-${highest + 1}`;
}

export const api = {
  async listStories(filters: StoryFilters): Promise<Story[]> {
    await delay();
    sync();
    return stories.filter((story) => matches(story, filters));
  },

  async getStory(id: string): Promise<Story> {
    await delay(250, 600);
    sync();
    const story = stories.find((s) => s.id === id);
    if (!story) throw new ApiError(`${id} was not found.`);
    return story;
  },

  createStory(input: NewStory): Promise<Story> {
    return mutation(() => {
      const story: Story = {
        ...input,
        id: nextId(),
        updatedAt: new Date().toISOString(),
      };
      stories = [story, ...stories];
      return story;
    });
  },

  updateStory(id: string, patch: StoryPatch): Promise<Story> {
    return mutation(() => {
      const existing = stories.find((s) => s.id === id);
      if (!existing) throw new ApiError(`${id} was not found.`);
      const updated: Story = {
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      stories = stories.map((s) => (s.id === id ? updated : s));
      return updated;
    });
  },

  deleteStory(id: string): Promise<void> {
    return mutation(() => {
      stories = stories.filter((s) => s.id !== id);
    });
  },

  async resetStories(): Promise<void> {
    await delay(300, 500);
    stories = seed();
    persist();
  },
};
