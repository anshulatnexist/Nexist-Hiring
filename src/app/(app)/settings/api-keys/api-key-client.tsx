"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Copy } from "lucide-react";
import { createApiKeyAction, revokeApiKeyAction } from "@/actions/settings";
import { formatDate } from "@/lib/utils";

type Key = { id: string; description: string; prefix: string; status: string; createdAt: Date };

export function ApiKeyClient({ keys }: { keys: Key[] }) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          <Plus size={15} /> Create Key
        </button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase text-muted">
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">Prefix</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Created</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3">{k.description}</td>
                <td className="px-5 py-3 font-mono text-xs">{k.prefix}...</td>
                <td className="px-5 py-3">
                  <span className={k.status === "active" ? "text-emerald-600" : "text-muted"}>{k.status}</span>
                </td>
                <td className="px-5 py-3 text-muted">{formatDate(k.createdAt)}</td>
                <td className="px-5 py-3 text-right">
                  {k.status === "active" && (
                    <button
                      onClick={() =>
                        startTransition(async () => {
                          await revokeApiKeyAction(k.id);
                          router.refresh();
                        })
                      }
                      className="text-xs font-medium text-accent-rose hover:underline"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {keys.length === 0 && <p className="py-16 text-center text-sm text-muted">No API Keys found.</p>}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">Create API Key</h3>
              <button onClick={() => { setOpen(false); setNewKey(null); }} className="text-muted hover:text-foreground">
                <X size={18} />
              </button>
            </div>
            {newKey ? (
              <div>
                <p className="mb-2 text-xs text-muted">Copy this key now — you won&apos;t see it again.</p>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-gray-50 px-3 py-2">
                  <code className="flex-1 truncate text-xs">{newKey}</code>
                  <button onClick={() => navigator.clipboard.writeText(newKey)} className="text-muted hover:text-foreground">
                    <Copy size={14} />
                  </button>
                </div>
                <button
                  onClick={() => { setOpen(false); setNewKey(null); setDescription(""); router.refresh(); }}
                  className="mt-4 w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this key for?"
                  className="mb-4 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <button
                  disabled={pending || !description}
                  onClick={() =>
                    startTransition(async () => {
                      const key = await createApiKeyAction(description);
                      setNewKey(key);
                    })
                  }
                  className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {pending ? "Creating..." : "Create Key"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
