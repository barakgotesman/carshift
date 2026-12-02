import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
// Fonts are bundled (no external requests): Archivo (weight + width axes) for Latin, Heebo for Hebrew.
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/heebo";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
