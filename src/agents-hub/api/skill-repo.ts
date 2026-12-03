// ============================================================
// Per-file skill resource API helpers (T8: repo, T10: workspace).
//
// These endpoints exist alongside the flat list endpoints:
//   GET  /api/skill-repos/{rowId}/resources/{relPath}       → TextContent   (repo read)
//   PUT  /api/skill-repos/{rowId}/resources/{relPath}       → TextContent   (repo save)
//   GET  /api/agents/{id}/skills/workspace/{skill}/resources/{relPath} → TextContent (workspace read)
//
// The list endpoints return SkillResource[] (path, size, isText[]) —
// the tree widget builds the tree client-side and fetches content
// per-file via these helpers when the user clicks a node.
// ============================================================
import type { SkillResourceInfo } from '../types';

const TOKEN_KEY = 'claw_token';

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function readError(res: Response, fallback: string): Promise<Error> {
  try {
    const body = await res.json();
    if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
      return new Error(body.message);
    }
  } catch {
    // ignore
  }
  return new Error(`${fallback} (${res.status})`);
}

/**
 * Read a single resource file from the central skill repo.
 * Returns the file content as text (or null for binary files).
 */
export async function readSkillResource(rowId: string, relPath: string): Promise<string | null> {
  const res = await fetch(
    `/api/skill-repos/${encodeURIComponent(rowId)}/resources/${relPath}`,
    { headers: authHeaders() },
  );
  if (!res.ok) throw await readError(res, 'Failed to read resource');
  const text = await res.text();
  // Binary files come back as base64 with a "base64:" prefix (per T9 market convention)
  // or empty; for text files the body is the raw file content.
  if (text === '' && res.headers.get('content-type')?.includes('application/octet-stream')) {
    return null;
  }
  return text;
}

/**
 * Save a single resource file to the central skill repo.
 * Only text files (isText=true) can be saved; binaries return 405.
 */
export async function saveSkillResource(rowId: string, relPath: string, content: string): Promise<void> {
  const res = await fetch(
    `/api/skill-repos/${encodeURIComponent(rowId)}/resources/${relPath}`,
    {
      method: 'PUT',
      headers: {
        ...authHeaders(),
        'Content-Type': 'text/plain',
      },
      body: content,
    },
  );
  if (!res.ok) throw await readError(res, 'Failed to save resource');
}

/**
 * Read a single resource file from an agent's workspace skill directory.
 * View-only — no corresponding write endpoint.
 */
export async function readWorkspaceSkillResource(
  agentId: string,
  skillName: string,
  relPath: string,
): Promise<string | null> {
  const res = await fetch(
    `/api/agents/${encodeURIComponent(agentId)}/skills/workspace/${encodeURIComponent(skillName)}/resources/${relPath}`,
    { headers: authHeaders() },
  );
  if (!res.ok) throw await readError(res, 'Failed to read workspace resource');
  const text = await res.text();
  return text;
}

/**
 * Build a client-side tree from a flat SkillResourceInfo[] list.
 * Returns a nested TreeNode hierarchy (dirs first, sorted alphabetically).
 */
export interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  isText?: boolean;
  size?: number;
  children?: TreeNode[];
}

export function buildResourceTree(resources: SkillResourceInfo[]): TreeNode {
  const root: TreeNode = { name: 'skill', path: '', isDir: true, children: [] };
  for (const r of resources) {
    const parts = r.path.split('/');
    let node = root;
    let prefix = '';
    for (let i = 0; i < parts.length - 1; i++) {
      prefix = prefix ? prefix + '/' + parts[i] : parts[i];
      let child = node.children!.find((c) => c.name === parts[i]);
      if (!child) {
        child = { name: parts[i], path: prefix, isDir: true, children: [] };
        node.children!.push(child);
      }
      node = child;
    }
    const leafName = parts[parts.length - 1];
    node.children!.push({
      name: leafName,
      path: r.path,
      isDir: false,
      isText: r.isText,
      size: r.size,
    });
  }
  sortTreeNode(root);
  return root;
}

function sortTreeNode(node: TreeNode) {
  if (!node.children) return;
  node.children.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const c of node.children) sortTreeNode(c);
}
