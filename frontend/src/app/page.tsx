"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FolderKanban,
  FileText,
  CheckCircle2,
  Clock3,
  ArrowUpRight,
  Loader2,
  LogOut,
  RefreshCw,
  BrainCircuit,
  Plus,
} from "lucide-react";
import { apiFetch, getAccessToken, logout } from "@/lib/api";

const WORKSPACE_ID = process.env.NEXT_PUBLIC_WORKSPACE_ID;

interface User {
  id: number;
  email: string;
  username?: string;
  full_name?: string;
}

interface Project {
  id: number;
  name: string;
  description: string;
  status: string;
  created_at: string;
}

interface Requirement {
  id: number;
  requirement_key: string;
  title: string;
  review_status: string;
  priority: string;
  requirement_type: string;
  project_id: number;
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }

    if (!WORKSPACE_ID) {
      setError("Missing NEXT_PUBLIC_WORKSPACE_ID in frontend/.env.local");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [userData, projectData] = await Promise.all([
        apiFetch<User>("/auth/me"),
        apiFetch<Project[]>(`/workspaces/${WORKSPACE_ID}/projects`),
      ]);

      setUser(userData);
      setProjects(projectData);

      const requirementResults = await Promise.all(
        projectData.map((project) =>
          apiFetch<Requirement[]>(`/projects/${project.id}/requirements`)
        )
      );

      setRequirements(requirementResults.flat());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dashboard failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  const pending = requirements.filter(
    (req) => req.review_status === "pending"
  ).length;

  const approved = requirements.filter(
    (req) => req.review_status === "approved"
  ).length;

  const rejected = requirements.filter(
    (req) => req.review_status === "rejected"
  ).length;

  const displayName =
    user?.full_name || user?.username || user?.email || "User";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090d] text-white">
        <Loader2 className="animate-spin text-violet-400" />
        <span className="ml-3 text-sm text-zinc-400">
          Loading Nexora workspace...
        </span>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090d] p-6 text-white sm:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="mb-2 text-sm text-violet-400">
              Nexora / Workspace
            </p>
            <h1 className="text-3xl font-semibold">
              Welcome back, {displayName}
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Your AI requirements intelligence workspace.
            </p>
            {user?.email && (
              <p className="mt-1 text-xs text-zinc-600">{user.email}</p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => void loadDashboard()}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-400 hover:bg-white/5 hover:text-white"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={logout}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-400 hover:bg-white/5 hover:text-white"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
            <button
              onClick={() => void loadDashboard()}
              className="ml-3 underline"
            >
              Retry
            </button>
          </div>
        )}

        <section className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Projects"
            value={projects.length}
            icon={<FolderKanban size={20} />}
            color="violet"
          />

          <StatCard
            title="Requirements"
            value={requirements.length}
            icon={<BrainCircuit size={20} />}
            color="blue"
          />

          <StatCard
            title="Pending Review"
            value={pending}
            icon={<Clock3 size={20} />}
            color="amber"
          />

          <StatCard
            title="Approved"
            value={approved}
            icon={<CheckCircle2 size={20} />}
            color="emerald"
          />
        </section>

        <section className="mb-10 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
            <p className="text-sm text-zinc-500">Review Progress</p>
            <div className="mt-4 flex items-end justify-between">
              <p className="text-3xl font-semibold">
                {requirements.length
                  ? Math.round((approved / requirements.length) * 100)
                  : 0}
                %
              </p>
              <p className="text-xs text-zinc-500">
                {approved} of {requirements.length} approved
              </p>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{
                  width: `${
                    requirements.length
                      ? (approved / requirements.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
            <p className="text-sm text-zinc-500">Rejected Requirements</p>
            <p className="mt-4 text-3xl font-semibold">{rejected}</p>
            <p className="mt-2 text-xs text-zinc-600">
              Requirements marked for revision
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
            <p className="text-sm text-zinc-500">Workspace Overview</p>
            <p className="mt-4 text-3xl font-semibold">
              {projects.length} <span className="text-base text-zinc-500">projects</span>
            </p>
            <p className="mt-2 text-xs text-zinc-600">
              {requirements.length} extracted requirements across all projects
            </p>
          </div>
        </section>

        <section className="mb-10">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Your Projects</h2>
              <p className="mt-2 text-sm text-zinc-500">
                Open a project to manage documents and requirements.
              </p>
            </div>

            <button
              onClick={() => router.push("/projects")}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm hover:bg-violet-500"
            >
              <Plus size={16} />
              Projects
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
              <FolderKanban className="mx-auto mb-4 text-zinc-600" size={36} />
              <h3 className="font-medium">No projects yet</h3>
              <p className="mt-2 text-sm text-zinc-500">
                Create your first project to start using Nexora.
              </p>
              <button
                onClick={() => router.push("/projects")}
                className="mt-5 rounded-xl bg-violet-600 px-5 py-3 text-sm hover:bg-violet-500"
              >
                Create Project
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {projects
                .slice()
                .sort(
                  (a, b) =>
                    new Date(b.created_at).getTime() -
                    new Date(a.created_at).getTime()
                )
                .slice(0, 6)
                .map((project) => {
                  const projectRequirements = requirements.filter(
                    (req) => req.project_id === project.id
                  );

                  const projectApproved = projectRequirements.filter(
                    (req) => req.review_status === "approved"
                  ).length;

                  return (
                    <button
                      key={project.id}
                      onClick={() => router.push(`/projects/${project.id}`)}
                      className="group rounded-2xl border border-white/[0.08] bg-[#111118] p-6 text-left transition hover:border-violet-500/40 hover:bg-[#15151f]"
                    >
                      <div className="mb-5 flex items-start justify-between">
                        <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                          <FolderKanban size={21} />
                        </div>
                        <ArrowUpRight
                          size={17}
                          className="text-zinc-600 group-hover:text-violet-400"
                        />
                      </div>

                      <h3 className="text-lg font-medium">{project.name}</h3>

                      <p className="mt-2 min-h-10 text-sm leading-5 text-zinc-500">
                        {project.description || "No description provided."}
                      </p>

                      <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4">
                        <span className="text-xs text-zinc-500">
                          {projectRequirements.length} requirements
                        </span>
                        <span className="text-xs text-emerald-400">
                          {projectApproved} approved
                        </span>
                      </div>
                    </button>
                  );
                })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Recent Requirements</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Latest extracted requirements across your projects.
              </p>
            </div>
          </div>

          {requirements.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              No requirements extracted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {requirements.slice(0, 5).map((req) => {
                const project = projects.find((p) => p.id === req.project_id);

                return (
                  <button
                    key={req.id}
                    onClick={() => router.push(`/projects/${req.project_id}`)}
                    className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#09090d] p-4 text-left hover:border-violet-500/30"
                  >
                    <div>
                      <p className="text-xs text-violet-400">
                        {req.requirement_key} · {project?.name ?? "Project"}
                      </p>
                      <p className="mt-2 text-sm font-medium">{req.title}</p>
                    </div>

                    <div className="flex gap-2 text-xs">
                      <span className="rounded-full border border-white/10 px-3 py-1 text-zinc-400">
                        {req.priority}
                      </span>
                      <span className="rounded-full border border-white/10 px-3 py-1 text-zinc-400">
                        {req.review_status}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-10 text-center text-xs text-zinc-700">
          Nexora · AI Requirements Intelligence Platform
        </footer>
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "violet" | "blue" | "amber" | "emerald";
}) {
  const colors = {
    violet: "bg-violet-500/10 text-violet-400",
    blue: "bg-blue-500/10 text-blue-400",
    amber: "bg-amber-500/10 text-amber-400",
    emerald: "bg-emerald-500/10 text-emerald-400",
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#111118] p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">{title}</p>
        <div className={`rounded-xl p-3 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-5 text-3xl font-semibold">{value}</p>
    </div>
  );
}