import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// Lazy route chunks (Three.js, the editor) transform slowly when many jsdom workers run at once.
configure({ asyncUtilTimeout: 10_000 });

// jsdom does not implement scrolling and logs "Not implemented" on every route change, because the
// app scrolls to the top on navigation. Pure-logic test files run in node, where there is no window.
if (typeof window !== "undefined") window.scrollTo = () => {};
