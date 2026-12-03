# Level format and sharing

Code: `src/game/engine/validation.ts` (schema and rules),
`src/services/import-export/level-share.ts` (map files),
`src/services/sharing/share-level.ts` (share, copy, download),
`src/features/sharing` (screens). Maps are exchanged as plain `.json` files; no
server, account or upload is involved.

## Map file

One map is one JSON object with `schemaVersion: 1`. The shape is the
`LevelDefinition` in `src/game/engine/types.ts`:

```json
{
  "schemaVersion": 1,
  "id": "custom-1f3a9c2e",
  "title": "First Escape",
  "board": { "rows": 6, "cols": 6, "exit": { "side": "right", "index": 2 } },
  "escapeVehicleId": "escape",
  "difficulty": "easy",
  "vehicles": [
    { "id": "escape", "kind": "escape", "row": 2, "col": 0, "length": 2, "orientation": "horizontal" }
  ]
}
```

Optional fields: `description` (500), `author.displayName` (60), `createdAt`, `tags`
(10 x 30), vehicle `color` (`#rrggbb`). Unknown fields are rejected (the schema
is strict), so scripts or extra data cannot ride along. Coordinates are
zero-based; `row` and `col` are the top-most / left-most cell.

The file format is unchanged by sharing. Changing it needs a new
`schemaVersion` and a migration.

## Export

- **Share map** (My Maps, and the Map Creator once a map is saved) validates the
  map, then uses the Web Share API with the file when the browser supports
  sharing files. Otherwise it downloads the file and tells the person to send it
  to a friend. Closing the share sheet is a cancel, not an error.
- **Copy JSON** puts the same formatted text on the clipboard.
- Filename: `<title>-<id>.json`, lowercase `a-z0-9` and dashes only; titles with
  no Latin letters use the id alone.
- Only saved maps can be shared, and saving requires solver verification.

## Import

My Maps > **Import map**, by file or pasted JSON. The steps, in order:

1. Size limit: 200 KB (`MAX_LEVEL_FILE_BYTES`). A real map is a few KB.
2. `JSON.parse`; the text is never evaluated.
3. Schema and rules validation (`validateLevel`) with readable messages.
4. A clashing id (saved map or built-in level) gets a new `imported-xxxxxxxx` id.
   An existing map is never overwritten, and the id is re-checked right before
   the write.
5. `verifyLevel`: BFS solve within a budget, then replay through `applyMove`.
6. A preview (board, title, difficulty, vehicles, solver verdict) is shown.
   Only a `verified` map can be added; "not verified within the current search
   limit" is reported as that, never as unsolvable.
7. **Add to My Maps** saves with source `imported`.

Titles and descriptions are rendered as text by React, never as HTML.

The original id of a renamed import is shown in the preview but not stored;
the stored record format is unchanged.
