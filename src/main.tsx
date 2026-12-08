import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { startInstallPromptListener } from "./services/install/install-prompt";
// Fonts are bundled (no external requests): Archivo (weight + width axes) for Latin, Heebo for Hebrew.
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/heebo";
import "./styles/index.css";

// The browser fires its "can be installed" event once, possibly before the home screen is shown.
startInstallPromptListener();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
