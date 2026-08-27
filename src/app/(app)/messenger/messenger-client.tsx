"use client";

import { useEffect, useState, useTransition } from "react";
import { Send } from "lucide-react";
import { initials, relativeTime } from "@/lib/utils";
import {
  listMessages,
  sendMessageAction,
  getOrCreateCandidateConversation,
} from "@/actions/messenger";

type Conversation = {
  id: string;
  title: string | null;
  candidateId: string | null;
  lastMessageAt: Date | null;
};
type Message = {
  id: string;
  senderType: string;
  body: string;
  createdAt: Date;
};

export function MessengerClient({
  candidateConversations,
  teamConversations,
  initialCandidateId,
}: {
  candidateConversations: Conversation[];
  teamConversations: Conversation[];
  initialCandidateId?: string;
}) {
  const [tab, setTab] = useState<"candidate" | "team">("candidate");
  const [selected, setSelected] = useState<Conversation | null>(candidateConversations[0] ?? null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (initialCandidateId) {
      startTransition(async () => {
        const convo = await getOrCreateCandidateConversation(initialCandidateId);
        setSelected(convo as Conversation);
      });
    }
  }, [initialCandidateId]);

  useEffect(() => {
    if (!selected) return;
    listMessages(selected.id).then((m) => setMsgs(m as Message[]));
  }, [selected]);

  function handleSend() {
    if (!draft.trim() || !selected) return;
    const body = draft;
    setDraft("");
    startTransition(async () => {
      await sendMessageAction(selected.id, body);
      const m = await listMessages(selected.id);
      setMsgs(m as Message[]);
    });
  }

  const list = tab === "candidate" ? candidateConversations : teamConversations;

  return (
    <div className="flex h-[calc(100vh-73px)]">
      <div className="w-80 shrink-0 border-r border-border bg-surface">
        <div className="flex border-b border-border">
          <button
            onClick={() => setTab("candidate")}
            className={`flex-1 py-3 text-sm font-medium ${tab === "candidate" ? "border-b-2 border-brand-500 text-brand-600" : "text-muted"}`}
          >
            Candidates
          </button>
          <button
            onClick={() => setTab("team")}
            className={`flex-1 py-3 text-sm font-medium ${tab === "team" ? "border-b-2 border-brand-500 text-brand-600" : "text-muted"}`}
          >
            Team
          </button>
        </div>
        <div className="overflow-y-auto">
          {list.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c)}
              className={`flex w-full items-center gap-2 px-4 py-3 text-left hover:bg-gray-50 ${selected?.id === c.id ? "bg-brand-50" : ""}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">
                {initials(c.title ?? "?")}
              </span>
              <span className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{c.title}</p>
                <p className="text-xs text-muted">{relativeTime(c.lastMessageAt)}</p>
              </span>
            </button>
          ))}
          {list.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted">No conversations yet.</p>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        {selected ? (
          <>
            <div className="border-b border-border bg-surface px-6 py-3">
              <p className="text-sm font-semibold">{selected.title}</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
              {msgs.map((m) => (
                <div key={m.id} className={`flex ${m.senderType === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-md rounded-2xl px-4 py-2 text-sm ${
                      m.senderType === "user" ? "bg-brand-500 text-white" : "bg-gray-100 text-foreground"
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              ))}
              {msgs.length === 0 && <p className="py-10 text-center text-sm text-muted">No messages yet — say hello.</p>}
            </div>
            <div className="flex items-center gap-2 border-t border-border p-4">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Type a message..."
                className="flex-1 rounded-full border border-border px-4 py-2 text-sm outline-none focus:border-brand-500"
              />
              <button
                onClick={handleSend}
                disabled={pending || !draft.trim()}
                className="rounded-full bg-brand-500 p-2.5 text-white hover:bg-brand-600 disabled:opacity-60"
              >
                <Send size={16} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-muted">
            Select a conversation to start messaging
          </div>
        )}
      </div>
    </div>
  );
}
