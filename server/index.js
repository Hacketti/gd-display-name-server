import express from "express";
import fs from "node:fs";
import path from "node:path";

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.resolve("./names.json");

app.use(express.json({ limit: "16kb" }));

/** @type {Map<number, string>} */
const displayNames = new Map();

function loadFromDisk() {
  if (!fs.existsSync(DATA_FILE)) return;
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    for (const [idStr, name] of Object.entries(raw)) {
      const id = Number(idStr);
      if (Number.isInteger(id) && id > 0 && typeof name === "string" && name.trim()) {
        displayNames.set(id, name.trim().slice(0, 32));
      }
    }
  } catch (err) {
    console.error("Failed to load names.json:", err);
  }
}

function saveToDisk() {
  const obj = Object.fromEntries(displayNames.entries());
  fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2));
}

loadFromDisk();

app.post("/v1/username", (req, res) => {
  const accountId = Number(req.body?.accountId);
  const rawDisplay = req.body?.displayName ?? req.body?.customName;

  if (!Number.isInteger(accountId) || accountId <= 0) {
    return res.status(400).json({ error: "Invalid accountId" });
  }
  if (typeof rawDisplay !== "string") {
    return res.status(400).json({ error: "Invalid displayName" });
  }

  const trimmed = rawDisplay.trim().slice(0, 32);
  if (trimmed.length === 0) {
    displayNames.delete(accountId);
  } else {
    displayNames.set(accountId, trimmed);
  }

  saveToDisk();
  return res.json({ ok: true, accountId, displayName: trimmed });
});

app.get("/v1/username", (req, res) => {
  const accountId = Number(req.query?.accountId);
  if (!Number.isInteger(accountId) || accountId <= 0) {
    return res.status(400).json({ error: "Invalid accountId" });
  }

  const displayName = displayNames.get(accountId) ?? "";
  return res.json({ accountId, displayName });
});

app.listen(PORT, () => {
  console.log(`GD Display Name server running on http://localhost:${PORT}`);
});