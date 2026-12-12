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
  Sparkles,
  ShieldAlert,
  SearchCheck,
  ChevronDown,
  ChevronUp,
  Pencil,
  Eye,
  History,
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


interface IntelligenceFinding {
  requirement_id: number;
  requirement_key: string;
  category: string;
  severity: string;
  title: string;
  explanation: string;
  evidence: string;
  recommendation: string;
}

interface RequirementQuality {
  requirement_id: number;
  requirement_key: string;
  clarity: number;
  testability: number;
  completeness: number;
  specificity: number;
  total: number;
  rationale: string;
  improvement_suggestion: string;
}

interface IntelligenceResults {
  overall_score: number;
  summary: string;
  findings: IntelligenceFinding[];
  quality_scores: RequirementQuality[];
  analyzed_requirement_ids: number[];
}

interface IntelligenceReport {
  id: number;
  project_id: number;
  created_by_id: number | null;
  model_name: string;
  overall_score: number;
  summary: string;
  results: IntelligenceResults;
  created_at: string;
}

interface RequirementHistoryItem {
  id: number;
  requirement_id: number;
  changed_by_id: number;
  change_type: string;
  previous_values: Record<string, unknown>;
  new_values: Record<string, unknown>;
  created_at: string;
}

interface RequirementImprovement {
  improved_title: string;
  improved_description: string;
  acceptance_criteria: string[];
  test_scenarios: string[];
  rationale: string;
}

function uniqueRequirements(items: RequirementItem[]): RequirementItem[] {
  const seen = new Set<number>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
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
  const [detailRequirement, setDetailRequirement] = useState<RequirementItem | null>(null);
  const [historyRequirement, setHistoryRequirement] = useState<RequirementItem | null>(null);
  const [requirementHistory, setRequirementHistory] = useState<RequirementHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const [improvingRequirement, setImprovingRequirement] = useState<RequirementItem | null>(null);
  const [improvement, setImprovement] = useState<RequirementImprovement | null>(null);
  const [improvementLoading, setImprovementLoading] = useState(false);
  const [improvementSaving, setImprovementSaving] = useState(false);
  const [improvementError, setImprovementError] = useState("");
  const [improvementForm, setImprovementForm] = useState({
    title: "",
    description: "",
  });

  const [requirementFilter, setRequirementFilter] = useState("all");
  const [requirementSearch, setRequirementSearch] = useState("");

  const [intelligenceReports, setIntelligenceReports] = useState<IntelligenceReport[]>([]);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  const [intelligenceRunning, setIntelligenceRunning] = useState(false);
  const [intelligenceError, setIntelligenceError] = useState("");
  const [selectedIntelligenceReport, setSelectedIntelligenceReport] = useState<IntelligenceReport | null>(null);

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
      setRequirements(uniqueRequirements(requirementData));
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
    void loadIntelligenceReports();
  }, [projectId, router]);


  async function loadIntelligenceReports() {
    try {
      setIntelligenceLoading(true);
      setIntelligenceError("");
      const reports = await apiFetch<IntelligenceReport[]>(
        `/projects/${projectId}/requirements/intelligence`
      );
      setIntelligenceReports(reports);
    } catch (err) {
      setIntelligenceError(
        err instanceof Error ? err.message : "Failed to load intelligence reports"
      );
    } finally {
      setIntelligenceLoading(false);
    }
  }

  async function runRequirementIntelligence() {
    try {
      setIntelligenceRunning(true);
      setIntelligenceError("");
      const report = await apiFetch<IntelligenceReport>(
        `/projects/${projectId}/requirements/analyze`,
        { method: "POST" }
      );
      setIntelligenceReports((prev) => [report, ...prev]);
      setSelectedIntelligenceReport(report);
    } catch (err) {
      setIntelligenceError(
        err instanceof Error ? err.message : "Requirement intelligence analysis failed"
      );
    } finally {
      setIntelligenceRunning(false);
    }
  }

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
        return uniqueRequirements([...otherDocs, ...extracted]);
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

  async function generateImprovement(req: RequirementItem) {
    setImprovingRequirement(req);
    setImprovement(null);
    setImprovementError("");
    setImprovementForm({ title: req.title, description: req.description });
    setImprovementLoading(true);

    try {
      const result = await apiFetch<RequirementImprovement>(
        `/requirements/${req.id}/improve`,
        { method: "POST" }
      );

      setImprovement(result);
      setImprovementForm({
        title: result.improved_title,
        description: result.improved_description,
      });
    } catch (err) {
      setImprovementError(
        err instanceof Error ? err.message : "AI requirement improvement failed"
      );
    } finally {
      setImprovementLoading(false);
    }
  }

  async function applyImprovement() {
    if (!improvingRequirement) return;

    try {
      setImprovementSaving(true);
      setImprovementError("");

      const updated = await apiFetch<RequirementItem>(
        `/requirements/${improvingRequirement.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(improvementForm),
        }
      );

      setRequirements((prev) =>
        prev.map((req) => (req.id === updated.id ? updated : req))
      );
      setImprovingRequirement(null);
      setImprovement(null);
    } catch (err) {
      setImprovementError(
        err instanceof Error ? err.message : "Could not apply the AI improvement"
      );
    } finally {
      setImprovementSaving(false);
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

  async function openRequirementHistory(req: RequirementItem) {
    setHistoryRequirement(req);
    setRequirementHistory([]);
    setHistoryError("");
    setHistoryLoading(true);

    try {
      const history = await apiFetch<RequirementHistoryItem[]>(
        `/requirements/${req.id}/history`
      );
      setRequirementHistory(history);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load requirement history"
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  function formatHistoryValue(value: unknown): string {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "object") return JSON.stringify(value, null, 2);
    return String(value).replaceAll("_", " ");
  }

  const historyFields = [
    ["title", "Title"],
    ["description", "Description"],
    ["requirement_type", "Type"],
    ["priority", "Priority"],
    ["review_status", "Review status"],
    ["confidence_score", "Confidence"],
    ["source_page", "Source page"],
    ["source_text", "Source evidence"],
  ] as const;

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
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-400 transition hover:border-white/20 hover:text-white"
          >
            <LayoutDashboard size={16} />
            Back to Dashboard
          </Link>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-400 transition hover:border-white/20 hover:text-white"
          >
            <ArrowLeft size={16} />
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

        <section className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Documents" value={documents.length} />
          <Stat label="Requirements" value={requirements.length} />
          <Stat label="Pending Review" value={requirements.filter((r) => r.review_status === "pending").length} />
          <Stat label="Approved" value={requirements.filter((r) => r.review_status === "approved").length} />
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


        <section className="mb-10 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-[#171323] to-[#111118] p-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-violet-500/15 p-3 text-violet-300">
                <Sparkles size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-semibold">Requirement Intelligence</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                  Analyze requirement quality, ambiguity, duplicate specifications, and testability.
                  Reports are advisory snapshots and never modify your requirement records.
                </p>
              </div>
            </div>
            <button
              disabled={intelligenceRunning || requirements.length === 0}
              onClick={() => void runRequirementIntelligence()}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {intelligenceRunning ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <BrainCircuit size={17} />
              )}
              {intelligenceRunning ? "Analyzing requirements..." : "Run AI Intelligence"}
            </button>
          </div>

          {intelligenceError && (
            <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{intelligenceError}</span>
              <button onClick={() => setIntelligenceError("")} className="ml-auto underline">Dismiss</button>
            </div>
          )}

          {intelligenceLoading ? (
            <div className="mt-6 flex items-center gap-2 text-sm text-zinc-500">
              <Loader2 size={16} className="animate-spin" /> Loading saved reports...
            </div>
          ) : intelligenceReports.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-white/10 p-6 text-center">
              <SearchCheck size={28} className="mx-auto mb-3 text-zinc-600" />
              <p className="font-medium text-zinc-300">No intelligence reports yet</p>
              <p className="mt-1 text-sm text-zinc-500">
                Run an analysis when this project has extracted requirements.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {intelligenceReports.map((report) => (
                <button
                  key={report.id}
                  onClick={() => setSelectedIntelligenceReport(report)}
                  className="text-left rounded-xl border border-white/10 bg-[#09090d]/70 p-5 transition hover:border-violet-500/40 hover:bg-violet-500/5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-zinc-500">Report #{report.id}</span>
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      report.overall_score >= 80
                        ? "bg-emerald-500/10 text-emerald-300"
                        : report.overall_score >= 60
                        ? "bg-amber-500/10 text-amber-300"
                        : "bg-red-500/10 text-red-300"
                    }`}>{report.overall_score}/100</span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-zinc-300">{report.summary}</p>
                  <p className="mt-4 text-xs text-zinc-500">
                    {report.results.findings.length} findings · {report.results.quality_scores.length} scored · {new Date(report.created_at).toLocaleString()}
                  </p>
                  <span className="mt-3 inline-block text-xs font-medium text-violet-300">View report →</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Extracted Requirements</h2>
              <p className="mt-2 text-sm text-zinc-500">
                Inspect AI results, verify source evidence, and approve or reject each requirement.
              </p>
            </div>
            <span className="w-fit rounded-full border border-white/10 px-3 py-1 text-sm text-zinc-400">
              {requirements.length} total
            </span>
          </div>

          {requirements.length > 0 && (
            <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <input
                value={requirementSearch}
                onChange={(e) => setRequirementSearch(e.target.value)}
                placeholder="Search requirement key, title, or description..."
                className="w-full rounded-lg border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-violet-500"
              />
              <select
                value={requirementFilter}
                onChange={(e) => setRequirementFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#09090d] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          )}

          {requirements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-sm text-zinc-500">
              No requirements yet. Run AI Extract Requirements on a document.
            </div>
          ) : (
            <div className="space-y-3">
              {requirements
                .filter((req) => requirementFilter === "all" || req.review_status === requirementFilter)
                .filter((req) => {
                  const query = requirementSearch.trim().toLowerCase();
                  return !query || `${req.requirement_key} ${req.title} ${req.description}`.toLowerCase().includes(query);
                })
                .map((req) => (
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
                          onClick={() => setDetailRequirement(req)}
                          className="inline-flex items-center gap-2 rounded-lg border border-violet-500/30 px-3 py-2 text-sm text-violet-300 hover:bg-violet-500/10"
                        >
                          <Eye size={14} />
                          Details & Source
                        </button>
                        <button
                          onClick={() => void openRequirementHistory(req)}
                          className="inline-flex items-center gap-2 rounded-lg border border-sky-500/30 px-3 py-2 text-sm text-sky-300 hover:bg-sky-500/10"
                        >
                          <History size={14} />
                          History
                        </button>
                        <button
                          onClick={() => void generateImprovement(req)}
                          disabled={improvementLoading}
                          className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 px-3 py-2 text-sm text-amber-300 hover:bg-amber-500/10 disabled:opacity-50"
                        >
                          {improvementLoading && improvingRequirement?.id === req.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Sparkles size={14} />
                          )}
                          AI Improve
                        </button>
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
              {requirements
                .filter((req) => requirementFilter === "all" || req.review_status === requirementFilter)
                .filter((req) => {
                  const query = requirementSearch.trim().toLowerCase();
                  return !query || `${req.requirement_key} ${req.title} ${req.description}`.toLowerCase().includes(query);
                }).length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-zinc-500">
                    No requirements match the current search or status filter.
                  </div>
                )}
            </div>
          )}
        </section>


        {selectedIntelligenceReport && (
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 sm:p-8"
            onClick={() => setSelectedIntelligenceReport(null)}
          >
            <div
              className="mx-auto max-w-5xl rounded-2xl border border-white/10 bg-[#111118] p-6 sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-violet-300">Nexora Intelligence · Report #{selectedIntelligenceReport.id}</p>
                  <h2 className="mt-2 text-2xl font-semibold">Requirement Quality Analysis</h2>
                  <p className="mt-2 text-sm text-zinc-500">
                    {selectedIntelligenceReport.model_name} · {new Date(selectedIntelligenceReport.created_at).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedIntelligenceReport(null)}
                  className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white"
                  aria-label="Close report"
                ><X size={18} /></button>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-[#09090d] p-5">
                  <p className="text-sm text-zinc-500">Overall quality</p>
                  <p className="mt-2 text-3xl font-semibold text-violet-300">{selectedIntelligenceReport.overall_score}<span className="text-base text-zinc-500">/100</span></p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#09090d] p-5">
                  <p className="text-sm text-zinc-500">Findings</p>
                  <p className="mt-2 text-3xl font-semibold">{selectedIntelligenceReport.results.findings.length}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#09090d] p-5">
                  <p className="text-sm text-zinc-500">Requirements scored</p>
                  <p className="mt-2 text-3xl font-semibold">{selectedIntelligenceReport.results.quality_scores.length}</p>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-white/10 bg-[#09090d] p-5">
                <h3 className="font-semibold">Executive summary</h3>
                <p className="mt-3 text-sm leading-6 text-zinc-300">{selectedIntelligenceReport.results.summary || selectedIntelligenceReport.summary}</p>
              </div>

              <div className="mt-8">
                <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold"><ShieldAlert size={19} className="text-amber-300" /> Findings & recommendations</h3>
                {selectedIntelligenceReport.results.findings.length === 0 ? (
                  <p className="rounded-xl border border-white/10 p-5 text-sm text-zinc-500">No findings returned for this analysis.</p>
                ) : (
                  <div className="space-y-3">
                    {selectedIntelligenceReport.results.findings.map((finding, index) => (
                      <article key={`${finding.requirement_id}-${finding.category}-${index}`} className="rounded-xl border border-white/10 bg-[#09090d] p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-violet-300">{finding.requirement_key}</span>
                          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">{finding.category.replaceAll("_", " ")}</span>
                          <span className={`rounded-full px-3 py-1 text-xs ${
                            finding.severity === "high" ? "bg-red-500/10 text-red-300" :
                            finding.severity === "medium" ? "bg-amber-500/10 text-amber-300" :
                            "bg-blue-500/10 text-blue-300"
                          }`}>{finding.severity} severity</span>
                        </div>
                        <h4 className="mt-3 font-medium">{finding.title}</h4>
                        <p className="mt-2 text-sm leading-6 text-zinc-400">{finding.explanation}</p>
                        <div className="mt-3 rounded-lg border-l-2 border-zinc-600 bg-white/[0.03] p-3">
                          <p className="text-xs uppercase tracking-wide text-zinc-500">Evidence</p>
                          <p className="mt-1 text-sm text-zinc-300">{finding.evidence}</p>
                        </div>
                        <div className="mt-3">
                          <p className="text-xs uppercase tracking-wide text-emerald-400">Suggested improvement</p>
                          <p className="mt-1 text-sm leading-6 text-zinc-300">{finding.recommendation}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-8">
                <h3 className="mb-4 text-lg font-semibold">Requirement quality scores</h3>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-white/[0.04] text-zinc-400">
                      <tr>
                        <th className="p-3">Requirement</th><th className="p-3">Clarity /30</th><th className="p-3">Testability /30</th><th className="p-3">Completeness /20</th><th className="p-3">Specificity /20</th><th className="p-3">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedIntelligenceReport.results.quality_scores.map((quality) => (
                        <tr key={quality.requirement_id} className="border-t border-white/10">
                          <td className="p-3"><span className="text-violet-300">{quality.requirement_key}</span><p className="mt-1 text-xs text-zinc-500">{quality.improvement_suggestion}</p></td>
                          <td className="p-3">{quality.clarity}</td><td className="p-3">{quality.testability}</td><td className="p-3">{quality.completeness}</td><td className="p-3">{quality.specificity}</td>
                          <td className="p-3"><span className={`rounded-md px-2 py-1 font-semibold ${
                            quality.total >= 80 ? "bg-emerald-500/10 text-emerald-300" :
                            quality.total >= 60 ? "bg-amber-500/10 text-amber-300" :
                            "bg-red-500/10 text-red-300"
                          }`}>{quality.total}/100</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="mt-6 text-xs text-zinc-500">
                This report is an AI-generated advisory snapshot. It does not alter requirement records or replace human review.
              </p>
              <button onClick={() => setSelectedIntelligenceReport(null)} className="mt-5 rounded-xl border border-white/10 px-5 py-3 text-sm hover:bg-white/5">Close report</button>
            </div>
          </div>
        )}

        {historyRequirement && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="requirement-history-title"
            onClick={() => setHistoryRequirement(null)}
          >
            <section
              className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111118] p-6 shadow-2xl sm:p-8"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-sky-400">
                    {historyRequirement.requirement_key} · Audit Trail
                  </p>
                  <h2 id="requirement-history-title" className="mt-2 text-2xl font-semibold">
                    Requirement History
                  </h2>
                  <p className="mt-2 text-sm text-zinc-400">
                    {historyRequirement.title}
                  </p>
                </div>
                <button
                  onClick={() => setHistoryRequirement(null)}
                  aria-label="Close requirement history"
                  className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#09090d] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-zinc-500">Current status</span>
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300">
                    {historyRequirement.review_status}
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-white">
                  {historyRequirement.title}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-400">
                  {historyRequirement.description}
                </p>
              </div>

              {historyLoading && (
                <div className="flex items-center justify-center gap-3 py-12 text-sm text-zinc-400">
                  <Loader2 size={18} className="animate-spin" />
                  Loading change history...
                </div>
              )}

              {historyError && (
                <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                  {historyError}
                  <button
                    onClick={() => void openRequirementHistory(historyRequirement)}
                    className="ml-3 underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!historyLoading && !historyError && requirementHistory.length === 0 && (
                <div className="mt-6 rounded-xl border border-dashed border-white/10 py-12 text-center">
                  <History size={30} className="mx-auto mb-3 text-zinc-600" />
                  <p className="font-medium text-zinc-300">No history recorded yet</p>
                  <p className="mt-2 text-sm text-zinc-500">
                    Changes made after history tracking was enabled will appear here.
                  </p>
                </div>
              )}

              {!historyLoading && requirementHistory.length > 0 && (
                <div className="mt-6 space-y-4">
                  <p className="text-xs uppercase tracking-wider text-zinc-500">
                    {requirementHistory.length} recorded change{requirementHistory.length === 1 ? "" : "s"}
                  </p>
                  {requirementHistory.map((entry) => (
                    <article
                      key={entry.id}
                      className="relative rounded-xl border border-white/[0.08] bg-[#09090d] p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="inline-flex rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs text-sky-300">
                            {entry.change_type.replaceAll("_", " ")}
                          </span>
                          <p className="mt-3 text-sm text-zinc-300">
                            Changed by user #{entry.changed_by_id}
                          </p>
                        </div>
                        <time className="text-xs text-zinc-500">
                          {new Date(entry.created_at).toLocaleString()}
                        </time>
                      </div>

                      <div className="mt-5 space-y-3">
                        {historyFields
                          .filter(([field]) =>
                            field in (entry.previous_values ?? {}) ||
                            field in (entry.new_values ?? {})
                          )
                          .map(([field, label]) => {
                            const previous = entry.previous_values?.[field];
                            const next = entry.new_values?.[field];
                            return (
                              <div
                                key={`${entry.id}-${field}`}
                                className="grid gap-2 rounded-lg border border-white/[0.05] bg-[#111118] p-3 sm:grid-cols-2"
                              >
                                <div className="min-w-0">
                                  <p className="mb-1 text-xs text-zinc-500">{label} · Before</p>
                                  <pre className="whitespace-pre-wrap break-words text-xs leading-5 text-zinc-400">
                                    {formatHistoryValue(previous)}
                                  </pre>
                                </div>
                                <div className="min-w-0">
                                  <p className="mb-1 text-xs text-emerald-400">{label} · After</p>
                                  <pre className="whitespace-pre-wrap break-words text-xs leading-5 text-zinc-300">
                                    {formatHistoryValue(next)}
                                  </pre>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setHistoryRequirement(null)}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500"
                >
                  Close history
                </button>
              </div>
            </section>
          </div>
        )}

        {improvingRequirement && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="requirement-improvement-title"
            onClick={() => {
              if (!improvementSaving) {
                setImprovingRequirement(null);
                setImprovement(null);
                setImprovementError("");
              }
            }}
          >
            <section
              className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-amber-500/20 bg-[#111118] p-6 shadow-2xl sm:p-8"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-amber-300">
                    {improvingRequirement.requirement_key} · AI Requirement Improvement
                  </p>
                  <h2 id="requirement-improvement-title" className="mt-2 text-2xl font-semibold">
                    Review AI-generated draft
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    Nexora will not change the requirement until you choose Apply. Review and edit the draft first.
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (!improvementSaving) {
                      setImprovingRequirement(null);
                      setImprovement(null);
                      setImprovementError("");
                    }
                  }}
                  disabled={improvementSaving}
                  aria-label="Close AI improvement"
                  className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-50"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#09090d] p-4">
                  <p className="mb-2 text-xs uppercase tracking-wide text-zinc-500">Original title</p>
                  <p className="text-sm font-medium text-zinc-300">{improvingRequirement.title}</p>
                  <p className="mb-2 mt-4 text-xs uppercase tracking-wide text-zinc-500">Original description</p>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-400">{improvingRequirement.description}</p>
                </div>

                <div className="space-y-3">
                  <label className="block text-sm font-medium text-zinc-300">
                    Improved title
                    <input
                      value={improvementForm.title}
                      onChange={(event) => setImprovementForm((form) => ({ ...form, title: event.target.value }))}
                      maxLength={255}
                      className="mt-2 w-full rounded-lg border border-white/10 bg-[#09090d] px-3 py-2 text-white outline-none focus:border-amber-500"
                    />
                  </label>
                  <label className="block text-sm font-medium text-zinc-300">
                    Improved description
                    <textarea
                      value={improvementForm.description}
                      onChange={(event) => setImprovementForm((form) => ({ ...form, description: event.target.value }))}
                      rows={7}
                      maxLength={5000}
                      className="mt-2 w-full rounded-lg border border-white/10 bg-[#09090d] px-3 py-2 text-white outline-none focus:border-amber-500"
                    />
                  </label>
                </div>
              </div>

              {improvementLoading && (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200">
                  <Loader2 size={18} className="animate-spin" />
                  Gemini is preparing an improved requirement draft...
                </div>
              )}

              {improvementError && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{improvementError}</span>
                </div>
              )}

              {improvement && (
                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-[#09090d] p-4">
                    <h3 className="font-semibold text-emerald-300">Acceptance criteria</h3>
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-300">
                      {improvement.acceptance_criteria.map((item, index) => (
                        <li key={`criteria-${index}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#09090d] p-4">
                    <h3 className="font-semibold text-sky-300">Test scenarios</h3>
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-300">
                      {improvement.test_scenarios.map((item, index) => (
                        <li key={`scenario-${index}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#09090d] p-4">
                    <h3 className="font-semibold text-violet-300">AI rationale</h3>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{improvement.rationale}</p>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => {
                    if (!improvementSaving) {
                      setImprovingRequirement(null);
                      setImprovement(null);
                      setImprovementError("");
                    }
                  }}
                  disabled={improvementSaving}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => void applyImprovement()}
                  disabled={!improvement || improvementLoading || improvementSaving || !improvementForm.title.trim() || !improvementForm.description.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {improvementSaving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                  {improvementSaving ? "Applying..." : "Apply improvement"}
                </button>
              </div>
            </section>
          </div>
        )}

        {detailRequirement && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="requirement-detail-title"
            onClick={() => setDetailRequirement(null)}
          >
            <section
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111118] p-6 shadow-2xl sm:p-8"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-violet-400">
                    {detailRequirement.requirement_key} · Requirement Details
                  </p>
                  <h2 id="requirement-detail-title" className="mt-2 text-2xl font-semibold">
                    {detailRequirement.title}
                  </h2>
                </div>
                <button
                  onClick={() => setDetailRequirement(null)}
                  aria-label="Close requirement details"
                  className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {[detailRequirement.requirement_type.replaceAll("_", " "), detailRequirement.priority, detailRequirement.review_status].map((label, index) => (
                  <span key={`${detailRequirement.id}-meta-${index}`} className="rounded-full border border-white/10 px-3 py-1.5 text-zinc-300">
                    {label}
                  </span>
                ))}
                {detailRequirement.confidence_score !== null && (
                  <span className="rounded-full border border-violet-500/30 px-3 py-1.5 text-violet-300">
                    {Math.round(detailRequirement.confidence_score * 100)}% confidence
                  </span>
                )}
              </div>

              <div className="mt-6">
                <h3 className="text-sm font-medium text-zinc-300">Requirement description</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-zinc-400">
                  {detailRequirement.description || "No description provided."}
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#09090d] p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                  <FileText size={16} className="text-violet-400" /> Source traceability
                </div>
                <p className="mt-3 text-sm text-zinc-400">
                  Document: {documents.find((doc) => doc.id === detailRequirement.document_id)?.original_filename || `Document #${detailRequirement.document_id}`}
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  Source page: {detailRequirement.source_page ?? "Not available"}
                </p>
                <blockquote className="mt-4 whitespace-pre-wrap border-l-2 border-violet-500/50 pl-4 text-sm leading-6 text-zinc-400">
                  {detailRequirement.source_text || "Source excerpt was not provided for this requirement."}
                </blockquote>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
                <span>Created: {new Date(detailRequirement.created_at).toLocaleString()}</span>
                <span>Updated: {new Date(detailRequirement.updated_at).toLocaleString()}</span>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setDetailRequirement(null)}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500"
                >
                  Close details
                </button>
              </div>
            </section>
          </div>
        )}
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