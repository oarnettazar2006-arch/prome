// Minimal CSV reader, no dependency. Handles quotes, doubled quotes,
// embedded newlines, CRLF, a UTF-8 BOM and any one-character delimiter.
import { readFileSync } from "node:fs";

export function parseCsv(text, delimiter = ",") {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Reads a CSV file and returns one object per data row (header row = keys). */
export function readCsv(path, delimiter = ",") {
  const rows = parseCsv(readFileSync(path, "utf8"), delimiter);
  const head = rows[0].map((h) => h.trim());
  const out = [];
  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    if (cells.length === 1 && cells[0] === "") continue;
    const o = {};
    for (let c = 0; c < head.length; c++) o[head[c]] = cells[c] ?? "";
    out.push(o);
  }
  return out;
}
