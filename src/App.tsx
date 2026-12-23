import { lazy, Suspense, useDeferredValue, useEffect, useRef, useState } from "react";
import { useStories, useResetStories } from "./api/queries";
import { networkSettings } from "./api/mockApi";
import type { StoryFilters } from "./api/types";
import { Board } from "./components/Board";
import { CacheStatus } from "./components/CacheStatus";
import { HowItWorks } from "./components/HowItWorks";
import { NewStoryDialog } from "./components/NewStoryDialog";
import { StoryDialog } from "./components/StoryDialog";
import { Toasts } from "./components/Toasts";
import { Toolbar } from "./components/Toolbar";
import { showToast } from "./toasts";

// Loaded only when a visitor asks for it, so it adds nothing to the initial
// bundle of the production site.
const QueryDevtools = lazy(() =>
  import("@tanstack/react-query-devtools/production").then((module) => ({
    default: module.ReactQueryDevtools,
  })),
);

const FAILURE_RATE = 0.4;

export default function App() {
  const [filters, setFilters] = useState<StoryFilters>({
    search: "",
    priority: "all",
    epic: "all",
  });
  // Typing stays responsive while the query key trails slightly behind.
  const deferredFilters = useDeferredValue(filters);
  const { data: stories, isPending, isError, error, isFetching, refetch } =
    useStories(deferredFilters);

  const [openStoryId, setOpenStoryId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [failuresOn, setFailuresOn] = useState(false);
  const [showDevtools, setShowDevtools] = useState(false);
  const reset = useResetStories();

  // A details element stays open until told otherwise; close it like a menu.
  const toolsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const tools = toolsRef.current;
      if (tools?.open && !tools.contains(event.target as Node)) {
        tools.open = false;
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const tools = toolsRef.current;
      if (event.key === "Escape" && tools?.open) {
        tools.open = false;
        tools.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const toggleFailures = (on: boolean) => {
    networkSettings.failureRate = on ? FAILURE_RATE : 0;
    setFailuresOn(on);
  };

  return (
    <>
      <a className="skip-link" href="#board">
        Skip to board
      </a>

      <header className="app-header">
        <h1>Backlog Board</h1>

        <div className="app-header__actions">
          <details className="tools" ref={toolsRef}>
            <summary className="btn btn--ghost">Demo tools</summary>
            <div className="tools__panel">
              <p className="tools__intro">
                This board demonstrates TanStack Query. Use these to see how it
                behaves.
              </p>
              <CacheStatus />
              <label className="switch">
                <input
                  type="checkbox"
                  checked={failuresOn}
                  onChange={(e) => toggleFailures(e.target.checked)}
                />
                <span className="switch__track" aria-hidden="true" />
                <span>Make some saves fail</span>
              </label>
              <div className="tools__row">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setShowDevtools((v) => !v)}
                  aria-pressed={showDevtools}
                >
                  {showDevtools ? "Hide" : "Open"} Query Devtools
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() =>
                    reset.mutate(undefined, {
                      onSuccess: () => showToast("Demo data restored.", "info"),
                    })
                  }
                  disabled={reset.isPending}
                >
                  {reset.isPending ? "Resetting..." : "Reset data"}
                </button>
              </div>
              <HowItWorks />
            </div>
          </details>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setCreating(true)}
          >
            New story
          </button>
        </div>
      </header>

      <main id="board" className="app-main">
        <Toolbar
          filters={filters}
          onChange={setFilters}
          isRefreshing={isFetching && !isPending}
        />

        {isPending ? (
          <p className="board-state">Loading backlog...</p>
        ) : isError ? (
          <div className="board-state">
            <p>Could not load the backlog: {error.message}</p>
            <button type="button" className="btn" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : stories.length === 0 ? (
          <p className="board-state">No stories match these filters.</p>
        ) : (
          <Board stories={stories} onOpen={setOpenStoryId} />
        )}
      </main>

      <footer className="app-footer">
        Built by{" "}
        <a href="https://joseph-villanueva-portfolio.vercel.app">
          Joseph Villanueva
        </a>
      </footer>

      <StoryDialog storyId={openStoryId} onClose={() => setOpenStoryId(null)} />
      <NewStoryDialog open={creating} onClose={() => setCreating(false)} />
      <Toasts />

      {showDevtools && (
        <Suspense fallback={null}>
          <QueryDevtools initialIsOpen buttonPosition="bottom-left" />
        </Suspense>
      )}
    </>
  );
}
