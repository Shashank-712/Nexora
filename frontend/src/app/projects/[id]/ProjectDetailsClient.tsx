"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LayoutDashboard,
  Upload,
  FileText,
  Loader2,
  AlertCircle,
  ScanText,
  BrainCircuit,
  ChevronDown,
  ChevronUp,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { apiFetch, getAccessToken } from "@/lib/api";

interface Project {
  id: number;
  name: string;
  description: string;
  status: string;
}

interface DocumentItem {
  id: number;
  original_filename: string;
  file_size: number;
  mime_type: string;
  status: string;
  uploaded_at: string;
}

interface DocumentProcessingResult {
  id: number;
  status: string;
  extracted_text: string | null;
  failure_reason: string | null;
}

interface RequirementItem {
  id: number;
  project_id: number;
  document_id: number;
  requirement_key: string;
  title: string;
  description: string;
  requirement_type: string;
  priority: string;
  confidence_score: number | null;
  review_status: string;
  source_page: number | null;
  source_text: string | null;
  created_at: string;
  updated_at: string;
}

export default function ProjectDetailsClient({
  projectId,
}: {
  projectId: number;
}) {
  const router = useRouter();

  const [authenticated, setAuthenticated] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [requirements, setRequirements] = useState<RequirementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [extractingId, setExtractingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [extractedTexts, setExtractedTexts] = useState<Record<number, string>>({});
  const [expandedTextId, setExpandedTextId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [reviewingId, setReviewingId] = useState<number | null>(null);

  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    requirement_type: "functional",
    priority: "medium",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [projectData, documentData, requirementData] = await Promise.all([
        apiFetch<Project>(`/projects/${projectId}`),
        apiFetch<DocumentItem[]>(`/projects/${projectId}/documents`),
        apiFetch<RequirementItem[]>(`/projects/${projectId}/requirements`),
      ]);

      setProject(projectData);
      setDocuments(documentData);
      setRequirements(requirementData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load project");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }

    setAuthenticated(true);
    void loadData();
  }, [projectId, router]);

  async function uploadDocument(file: File) {
    try {
      setUploading(true);
      setError("");

      const formData = new FormData();
      formData.append("file", file);

      const uploaded = await apiFetch<DocumentItem>(
        `/projects/${projectId}/documents`,
        {
          method: "POST",
          body: formData,
        }
      );

      setDocuments((prev) => [uploaded, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function processDocument(documentId: number) {
    try {
      setProcessingId(documentId);
      setError("");

      const result = await apiFetch<DocumentProcessingResult>(
        `/documents/${documentId}/process`,
        { method: "POST" }
      );

      if (result.failure_reason) {
        throw new Error(result.failure_reason);
      }

      const textResult = await apiFetch<DocumentProcessingResult>(
        `/documents/${documentId}/text`
      );

      setExtractedTexts((prev) => ({
        ...prev,
        [documentId]: textResult.extracted_text ?? result.extracted_text ?? "",
      }));

      setExpandedTextId(documentId);

      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === documentId ? { ...doc, status: result.status } : doc
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Document processing failed");
    } finally {
      setProcessingId(null);
    }
  }

  async function extractRequirements(documentId: number) {
    try {
      setExtractingId(documentId);
      setError("");

      const extracted = await apiFetch<RequirementItem[]>(
        `/documents/${documentId}/extract-requirements`,
        { method: "POST" }
      );

      setRequirements((prev) => {
        const otherDocs = prev.filter((req) => req.document_id !== documentId);
        return [...otherDocs, ...extracted];
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Requirement extraction failed");
    } finally {
      setExtractingId(null);
    }
  }

  function startEditing(req: RequirementItem) {
    setEditingId(req.id);
    setEditForm({
      title: req.title,
      description: req.description,
      requirement_type: req.requirement_type,
      priority: req.priority,
    });
  }

  async function saveRequirement(requirementId: number) {
    try {
      setSavingId(requirementId);
      setError("");

      const updated = await apiFetch<RequirementItem>(
        `/requirements/${requirementId}`,
        {
          method: "PATCH",
          body: JSON.stringify(editForm),
        }
      );

      setRequirements((prev) =>
        prev.map((req) => (req.id === requirementId ? updated : req))
      );

      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Requirement update failed");
    } finally {
      setSavingId(null);
    }
  }

  async function reviewRequirement(
    requirementId: number,
    reviewStatus: "approved" | "rejected"
  ) {
    try {
      setReviewingId(requirementId);
      setError("");

      const updated = await apiFetch<RequirementItem>(
        `/requirements/${requirementId}/review`,
        {
          method: "POST",
          body: JSON.stringify({ review_status: reviewStatus }),
        }
      );

      setRequirements((prev) =>
        prev.map((req) => (req.id === requirementId ? updated : req))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Requirement review failed");
    } finally {
      setReviewingId(null);
    }
  }

  const totalSize = (bytes: number) =>
    bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  if (!authenticated || loading) {
    return (
      <main className="min-h-screen bg-[#09090d] p-10 text-center text-zinc-500">
        <Loader2 className="mx-auto mb-3 animate-spin" />
        Loading project...
      </main>
    );
  }

  if (!project) {
    return (
      <main className="min-h-screen bg-[#09090d] p-10 text-white">
        <p className="text-red-400">
          {error || "Project could not be loaded."}
        </p>
        <button onClick={() => void loadData()} className="mt-4 underline">
          Retry
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090d] p-6 text-white sm:p-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center gap-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-zinc-400 transition hover:text-violet-400"
          >
            <LayoutDashboard size={17} />
            Back to Dashboard
          </Link>

          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-zinc-400 transition hover:text-violet-400"
          >
            <ArrowLeft size={17} />
            Back to Projects
          </Link>
        </div>

        <section className="mb-10 rounded-2xl border border-white/[0.08] bg-[#111118] p-8">
          <p className="mb-3 text-sm text-violet-400">
            Workspace / Projects / Overview
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-semibold">{project.name}</h1>

            <span className="rounded-full border border-emerald-500/30 px-5 py-2 text-sm text-emerald-400">
              {project.status}
            </span>
          </div>

          <p className="mt-4 max-w-3xl text-zinc-400">
            {project.description || "No project description provided."}
          </p>
        </section>

        <section className="mb-10 grid gap-4 sm:grid-cols-3">
          <Stat label="Documents" value={documents.length} />
          <Stat label="Requirements" value={requirements.length} />
          <Stat
            label="Approved"
            value={requirements.filter((r) => r.review_status === "approved").length}
          />
        </section>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>{error}</div>
            <button onClick={() => setError("")} className="ml-auto underline">
              Dismiss
            </button>
          </div>
        )}

        <section className="mb-10 rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold">Documents</h2>
              <p className="mt-2 text-sm text-zinc-500">
                Upload software specifications for AI analysis.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadDocument(file);
              }}
            />

            <button
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium hover:bg-violet-500 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Upload size={17} />
              )}
              {uploading ? "Uploading..." : "Upload Document"}
            </button>
          </div>

          {documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-20 text-center">
              <FileText className="mx-auto mb-4 text-zinc-600" size={36} />
              <h3 className="text-lg font-medium">No documents uploaded</h3>
              <p className="mt-2 text-sm text-zinc-500">
                Upload a PRD, BRD, or specification to begin.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-white/[0.07] bg-[#09090d] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="rounded-lg bg-violet-500/10 p-3 text-violet-400">
                        <FileText size={21} />
                      </div>

                      <div>
                        <p className="font-medium">{doc.original_filename}</p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {totalSize(doc.file_size)} ·{" "}
                          {new Date(doc.uploaded_at).toLocaleDateString()}
                        </p>
                        <span className="mt-2 inline-block rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">
                          {doc.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={processingId === doc.id}
                        onClick={() => void processDocument(doc.id)}
                        className="flex items-center gap-2 rounded-lg border border-violet-500/30 px-4 py-2 text-sm text-violet-300 hover:bg-violet-500/10 disabled:opacity-50"
                      >
                        {processingId === doc.id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <ScanText size={15} />
                        )}
                        {processingId === doc.id ? "Processing..." : "Extract Text"}
                      </button>

                      <button
                        disabled={extractingId === doc.id}
                        onClick={() => void extractRequirements(doc.id)}
                        className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm hover:bg-violet-500 disabled:opacity-50"
                      >
                        {extractingId === doc.id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <BrainCircuit size={15} />
                        )}
                        {extractingId === doc.id
                          ? "Analyzing..."
                          : "AI Extract Requirements"}
                      </button>
                    </div>
                  </div>

                  {extractedTexts[doc.id] !== undefined && (
                    <div className="mt-4 rounded-lg border border-white/10 bg-[#111118] p-4">
                      <button
                        onClick={() =>
                          setExpandedTextId(
                            expandedTextId === doc.id ? null : doc.id
                          )
                        }
                        className="flex w-full items-center justify-between text-sm font-medium"
                      >
                        Extracted Text Preview
                        {expandedTextId === doc.id ? (
                          <ChevronUp size={16} />
                        ) : (
                          <ChevronDown size={16} />
                        )}
                      </button>

                      {expandedTextId === doc.id && (
                        <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                          {extractedTexts[doc.id] ||
                            "No text was extracted from this document."}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Extracted Requirements</h2>
              <p className="mt-2 text-sm text-zinc-500">
                AI-generated requirements ready for review.
              </p>
            </div>

            <span className="rounded-full border border-white/10 px-3 py-1 text-sm text-zinc-400">
              {requirements.length} total
            </span>
          </div>

          {requirements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-sm text-zinc-500">
              No requirements yet. Run AI Extract Requirements on a document.
            </div>
          ) : (
            <div className="space-y-3">
              {requirements.map((req) => (
                <article
                  key={req.id}
                  className="rounded-xl border border-white/[0.07] bg-[#09090d] p-5"
                >
                  {editingId === req.id ? (
                    <div className="space-y-4">
                      <input
                        value={editForm.title}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, title: e.target.value }))
                        }
                        maxLength={255}
                        className="w-full rounded-lg border border-white/10 bg-[#111118] px-3 py-2 text-white outline-none focus:border-violet-500"
                        placeholder="Requirement title"
                      />

                      <textarea
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            description: e.target.value,
                          }))
                        }
                        rows={4}
                        className="w-full rounded-lg border border-white/10 bg-[#111118] px-3 py-2 text-white outline-none focus:border-violet-500"
                        placeholder="Requirement description"
                      />

                      <div className="grid gap-3 sm:grid-cols-2">
                        <select
                          value={editForm.requirement_type}
                          onChange={(e) =>
                            setEditForm((f) => ({
                              ...f,
                              requirement_type: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-white/10 bg-[#111118] px-3 py-2 text-white"
                        >
                          <option value="functional">Functional</option>
                          <option value="non_functional">Non-functional</option>
                        </select>

                        <select
                          value={editForm.priority}
                          onChange={(e) =>
                            setEditForm((f) => ({
                              ...f,
                              priority: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-white/10 bg-[#111118] px-3 py-2 text-white"
                        >
                          <option value="critical">Critical</option>
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <button
                          disabled={
                            savingId === req.id ||
                            !editForm.title.trim() ||
                            !editForm.description.trim()
                          }
                          onClick={() => void saveRequirement(req.id)}
                          className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm hover:bg-violet-500 disabled:opacity-50"
                        >
                          {savingId === req.id ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Check size={15} />
                          )}
                          Save
                        </button>

                        <button
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5"
                        >
                          <X size={15} />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-violet-400">
                            {req.requirement_key} ·{" "}
                            {req.requirement_type.replaceAll("_", " ")}
                          </p>
                          <h3 className="mt-2 text-lg font-medium">{req.title}</h3>
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="rounded-full border border-white/10 px-3 py-1 text-zinc-300">
                            {req.priority}
                          </span>
                          <span className="rounded-full border border-white/10 px-3 py-1 text-zinc-300">
                            {req.review_status}
                          </span>

                          {req.confidence_score !== null && (
                            <span className="rounded-full border border-white/10 px-3 py-1 text-zinc-300">
                              {Math.round(req.confidence_score * 100)}% confidence
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-6 text-zinc-400">
                        {req.description}
                      </p>

                      {req.source_text && (
                        <blockquote className="mt-4 border-l-2 border-violet-500/40 pl-3 text-xs text-zinc-500">
                          Source: {req.source_text}
                          {req.source_page ? ` (page ${req.source_page})` : ""}
                        </blockquote>
                      )}

                      <div className="mt-5 flex flex-wrap gap-2">
                        <button
                          onClick={() => startEditing(req)}
                          disabled={reviewingId === req.id}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 disabled:opacity-50"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        {req.review_status !== "approved" && (
                          <button
                            onClick={() => void reviewRequirement(req.id, "approved")}
                            disabled={reviewingId === req.id}
                            className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50"
                          >
                            {reviewingId === req.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Check size={14} />
                            )}
                            Approve
                          </button>
                        )}

                        {req.review_status !== "rejected" && (
                          <button
                            onClick={() => void reviewRequirement(req.id, "rejected")}
                            disabled={reviewingId === req.id}
                            className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                          >
                            {reviewingId === req.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <X size={14} />
                            )}
                            Reject
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
    </div>
  );
}