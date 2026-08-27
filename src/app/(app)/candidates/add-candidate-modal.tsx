"use client";

import { useRef, useState, useTransition } from "react";
import { Plus, X, Loader2 } from "lucide-react";
import { createCandidateAction, bulkImportCandidatesAction } from "@/actions/candidates";
import { useRouter } from "next/navigation";

export function AddCandidateModal() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"manual" | "import">("manual");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");
  const [skills, setSkills] = useState("");
  const [pending, startTransition] = useTransition();
  const [importSummary, setImportSummary] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function reset() {
    setName("");
    setEmail("");
    setPhone("");
    setDesignation("");
    setSkills("");
    setImportSummary(null);
  }

  function handleManualSubmit() {
    if (!name || !email) return;
    startTransition(async () => {
      await createCandidateAction({
        name,
        email,
        phone,
        designation,
        skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
      });
      reset();
      setOpen(false);
      router.refresh();
    });
  }

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const [headerLine, ...lines] = text.split(/\r?\n/).filter(Boolean);
      const headers = headerLine.split(",").map((h) => h.trim());
      const rows = lines.map((line) => {
        const cells = line.split(",");
        const row: Record<string, string> = {};
        headers.forEach((h, i) => (row[h] = (cells[i] ?? "").trim()));
        return row;
      });
      startTransition(async () => {
        const res = await bulkImportCandidatesAction(rows);
        setImportSummary(`Imported ${res.created} candidate${res.created === 1 ? "" : "s"}.`);
        router.refresh();
      });
    };
    reader.readAsText(file);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
      >
        <Plus size={15} /> Add Candidates
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">Add Candidates</h3>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-foreground">
                <X size={18} />
              </button>
            </div>

            <div className="mb-4 flex gap-2 rounded-lg bg-gray-100 p-1 text-sm">
              <button
                onClick={() => setMode("manual")}
                className={`flex-1 rounded-md py-1.5 font-medium ${mode === "manual" ? "bg-white shadow-sm" : "text-muted"}`}
              >
                Manual
              </button>
              <button
                onClick={() => setMode("import")}
                className={`flex-1 rounded-md py-1.5 font-medium ${mode === "import" ? "bg-white shadow-sm" : "text-muted"}`}
              >
                CSV Import
              </button>
            </div>

            {mode === "manual" ? (
              <div className="space-y-3">
                <input
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <input
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <input
                  placeholder="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <input
                  placeholder="Designation"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <input
                  placeholder="Skills (comma separated)"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <button
                  onClick={handleManualSubmit}
                  disabled={pending || !name || !email}
                  className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {pending ? <Loader2 className="mx-auto animate-spin" size={15} /> : "Add Candidate"}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted">
                  CSV with headers: name, email, phone, designation, skills
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                  className="w-full rounded-lg border border-dashed border-border px-3 py-4 text-sm"
                />
                {pending && <p className="text-xs text-muted">Importing...</p>}
                {importSummary && <p className="text-xs text-emerald-600">{importSummary}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
