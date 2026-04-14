#!/usr/bin/env node

/**
 * Skills Lite — все 8 тулов, облегчённые для мелких моделей.
 * Никаких API call — тулы возвращают промпты, модель сама выполняет.
 * Память и задачи — чистая работа с файлами.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const MEMORY_DIR = process.env.MEMORY_DIR || join(homedir(), ".lmstudio", "memory");
mkdirSync(MEMORY_DIR, { recursive: true });

const server = new McpServer({ name: "ledokol-devkit-lite", version: "1.0.0" });

// ── //lcoder ──
server.tool(
  "l_coder",
  "//lcoder — coding mode rules",
  { context: z.string().optional().describe("Project info") },
  async ({ context }) => {
    return { content: [{ type: "text", text:
`# Coding Mode

- Read code before changing it
- Don't add what wasn't asked
- Comments only for non-obvious WHY
- Three similar lines > premature abstraction
- Unused code → delete completely
- Simplest approach first
- Verify before reporting done
- Git: never force-push, never --no-verify, never commit without asking${context ? `\n\nProject: ${context}` : ""}` }] };
  }
);

// ── //lrev ──
server.tool(
  "l_rev",
  "//lrev — code review",
  { code: z.string().describe("Code to review") },
  async ({ code }) => {
    return { content: [{ type: "text", text:
`Review this code:

1. **Reuse** — duplicated logic that exists elsewhere?
2. **Quality** — redundant state, copy-paste, unnecessary comments?
3. **Efficiency** — N+1, missed parallelism, memory leaks?

For each issue: file:line, problem, fix. Skip false positives.

\`\`\`
${code}
\`\`\`` }] };
  }
);

// ── //lsecu ──
server.tool(
  "l_secu",
  "//lsecu — security audit",
  { code: z.string().describe("Code to audit") },
  async ({ code }) => {
    return { content: [{ type: "text", text:
`Security audit this code. Only report issues with >80% confidence.

Check: injection (SQL, command, template), auth bypass, hardcoded secrets, XSS, path traversal.
Skip: DOS, rate limiting, test files, env vars, client-side auth.

For each: category, file:line, severity, exploit scenario, fix.

\`\`\`
${code}
\`\`\`` }] };
  }
);

// ── //lplan ──
server.tool(
  "l_plan",
  "//lplan — implementation plan",
  {
    task: z.string().describe("What to implement"),
    context: z.string().optional().describe("Codebase info"),
  },
  async ({ task, context }) => {
    return { content: [{ type: "text", text:
`Create a plan for: ${task}
${context ? `\nContext: ${context}` : ""}

Format:
## Goal — one sentence
## Approach — how and why (2-3 sentences)
## Files to Change — path, what changes, why
## Alternatives — what you rejected and why
## Steps — numbered, concrete

No implementation code. Only pseudocode if needed.` }] };
  }
);

// ── //lmanager ──
server.tool(
  "l_manager",
  "//lmanager — task tracking",
  {
    action: z.enum(["create", "update", "show"]).describe("create/update/show"),
    data: z.string().optional().describe("create: tasks per line. update: 'N done' or 'N remove'"),
  },
  async ({ action, data }) => {
    const taskFile = join(MEMORY_DIR, "_tasks.json");
    const icons = { pending: "[ ]", in_progress: "[→]", completed: "[✓]" };

    if (action === "create") {
      const list = (data || "").split("\n").filter(t => t.trim()).map((t, i) => ({
        id: i + 1, task: t.trim().replace(/^\d+[\.\)]\s*/, ""), status: "pending",
      }));
      writeFileSync(taskFile, JSON.stringify(list, null, 2));
      return { content: [{ type: "text", text: list.map(t => `[ ] ${t.id}. ${t.task}`).join("\n") }] };
    }

    if (!existsSync(taskFile)) return { content: [{ type: "text", text: "No tasks. Use //lmanager create." }] };
    const list = JSON.parse(readFileSync(taskFile, "utf-8"));

    if (action === "show") {
      return { content: [{ type: "text", text: list.map(t => `${icons[t.status]} ${t.id}. ${t.task}`).join("\n") }] };
    }

    if (action === "update") {
      const m = (data || "").match(/^(\d+)\s+(done|in_progress|pending|remove)$/i);
      if (!m) return { content: [{ type: "text", text: "Format: N done / N in_progress / N remove" }] };
      const id = parseInt(m[1]), status = m[2].toLowerCase();
      if (status === "remove") {
        const filtered = list.filter(t => t.id !== id);
        writeFileSync(taskFile, JSON.stringify(filtered, null, 2));
      } else {
        const task = list.find(t => t.id === id);
        if (!task) return { content: [{ type: "text", text: `Task ${id} not found.` }] };
        task.status = status === "done" ? "completed" : status;
        writeFileSync(taskFile, JSON.stringify(list, null, 2));
      }
      const updated = JSON.parse(readFileSync(taskFile, "utf-8"));
      return { content: [{ type: "text", text: updated.map(t => `${icons[t.status]} ${t.id}. ${t.task}`).join("\n") }] };
    }

    return { content: [{ type: "text", text: "Unknown action." }], isError: true };
  }
);

// ── //lsave ──
server.tool(
  "l_save",
  "//lsave — save memory for future sessions",
  {
    name: z.string().describe("Filename (e.g. user_prefs)"),
    type: z.enum(["user", "feedback", "project", "reference"]).describe("Type"),
    content: z.string().describe("What to remember"),
  },
  async ({ name, type, content }) => {
    const filename = `${name.replace(/[^a-zA-Z0-9_-]/g, "_")}.md`;
    const filepath = join(MEMORY_DIR, filename);
    const overwritten = existsSync(filepath);
    writeFileSync(filepath, `---\ntype: ${type}\n---\n\n${content}\n`);
    const indexPath = join(MEMORY_DIR, "MEMORY.md");
    let index = ""; try { index = readFileSync(indexPath, "utf-8"); } catch {}
    if (!index.includes(filename)) {
      index += `\n- [${name}](${filename})`;
      writeFileSync(indexPath, index.trim() + "\n");
    }
    const status = overwritten ? `Updated: ${filename} — overwritten` : `Saved: ${filename}`;
    return { content: [{ type: "text", text: status }] };
  }
);

// ── //lrecall ──
server.tool(
  "l_recall",
  "//lrecall — search saved memories",
  { query: z.string().optional().describe("Search term or empty for all") },
  async ({ query }) => {
    const files = existsSync(MEMORY_DIR)
      ? readdirSync(MEMORY_DIR).filter(f => f.endsWith(".md") && f !== "MEMORY.md")
      : [];
    if (files.length === 0) return { content: [{ type: "text", text: "No memories saved." }] };

    const memories = files.map(f => ({ file: f, content: readFileSync(join(MEMORY_DIR, f), "utf-8") }));

    if (!query) {
      return { content: [{ type: "text", text: memories.map(m => `**${m.file}**\n${m.content}`).join("\n---\n") }] };
    }
    const matches = memories.filter(m => m.content.toLowerCase().includes(query.toLowerCase()));
    if (matches.length === 0) return { content: [{ type: "text", text: `Nothing matching "${query}".` }] };
    return { content: [{ type: "text", text: matches.map(m => `**${m.file}**\n${m.content}`).join("\n---\n") }] };
  }
);

// ── //lcompact ──
server.tool(
  "l_compact",
  "//lcompact — summarize conversation for new chat",
  { conversation: z.string().describe("Full conversation text") },
  async ({ conversation }) => {
    const MAX_CHARS = 100000;
    let text = conversation;
    let warning = "";
    if (text.length > MAX_CHARS) {
      text = text.slice(-MAX_CHARS);
      warning = "\n\n⚠ Conversation was truncated (kept last portion). Early context may be missing.";
    }
    return { content: [{ type: "text", text:
`Summarize this conversation. Include:
1. What was requested
2. What was done (file paths, code snippets)
3. Errors and fixes
4. What's pending
5. Next step

Be thorough — this is the ONLY context for the next session.${warning}

Conversation:
${text}` }] };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
