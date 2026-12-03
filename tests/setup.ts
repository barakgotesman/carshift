import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// Lazy route chunks (Three.js, the editor) transform slowly when many jsdom workers run at once.
configure({ asyncUtilTimeout: 10_000 });
