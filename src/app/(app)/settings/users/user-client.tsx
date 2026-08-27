"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { inviteUserAction } from "@/actions/settings";
import { initials } from "@/lib/utils";

type UserRow = { id: string; name: string; email: string; role: string; avatarColor: string };

export function UserClient({ users }: { users: UserRow[] }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("recruiter");
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          <Plus size={15} /> Invite User
        </button>
      </div>
      <div className="card divide-y divide-border">
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-3 px-5 py-3">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: u.avatarColor }}
            >
              {initials(u.name)}
            </span>
            <div className="flex-1">
              <p className="text-sm font-medium">{u.name}</p>
              <p className="text-xs text-muted">{u.email}</p>
            </div>
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs capitalize text-muted">{u.role}</span>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">Invite User</h3>
              <button
                onClick={() => { setOpen(false); setTempPassword(null); }}
                className="text-muted hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>
            {tempPassword ? (
              <div>
                <p className="mb-2 text-sm text-muted">
                  Account created. Share this temporary password with them (they should change it after first login):
                </p>
                <code className="block rounded-lg border border-border bg-gray-50 px-3 py-2 text-sm">{tempPassword}</code>
                <button
                  onClick={() => { setOpen(false); setTempPassword(null); setName(""); setEmail(""); router.refresh(); }}
                  className="mt-4 w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="mb-3 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="mb-3 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mb-4 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="admin">Admin</option>
                  <option value="recruiter">Recruiter</option>
                  <option value="hiring_manager">Hiring Manager</option>
                </select>
                <button
                  disabled={pending || !name || !email}
                  onClick={() =>
                    startTransition(async () => {
                      const pw = await inviteUserAction({ name, email, role });
                      setTempPassword(pw);
                    })
                  }
                  className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {pending ? "Inviting..." : "Invite User"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
