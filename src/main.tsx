import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/figtree";
import "./index.css";
import App from "./App";
import { prepareStore } from "./lib/store";

// The saved lists are read before anything is drawn, so the first thing on
// screen is already yours.
void prepareStore().finally(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
