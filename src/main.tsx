import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { STORAGE_KEY } from "./api/mockApi";
import { storyKeys } from "./api/queries";
import { queryClient } from "./queryClient";
import App from "./App.tsx";
import "./index.css";

// Fires only for changes made in other tabs.
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    queryClient.invalidateQueries({ queryKey: storyKeys.all });
  }
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
