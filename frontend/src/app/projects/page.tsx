
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  FolderKanban,
  Search,
  Loader2,
  ArrowUpRight,
  ArrowLeft,
  X,
  LogOut,
} from "lucide-react";
import { apiFetch, getAccessToken, logout } from "@/lib/api";

interface Project {
  id: number;
  workspace_id: number;
  name: string;
  slug: string;
  description: string;
  status: string;
  created_by_id: number;
  created_at: string;
  updated_at: string;
}

export default function ProjectsPage() {
  const workspaceId = process.env.NEXT_PUBLIC_WORKSPACE_ID;
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function loadProjects() {
    if (!workspaceId) {
      setError("Configure NEXT_PUBLIC_WORKSPACE_ID in .env.local");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiFetch<Project[]>(
        `/workspaces/${workspaceId}/projects`
      );

      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects");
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
    void loadProjects();
  }, [router]);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();

    if (!workspaceId) {
      setError("Configure NEXT_PUBLIC_WORKSPACE_ID in .env.local");
      return;
    }

    try {
      setCreating(true);
      setError("");

      const project = await apiFetch<Project>(
        `/workspaces/${workspaceId}/projects`,
        {
          method: "POST",
          body: JSON.stringify({
            name,
            description,
          }),
        }
      );

      setProjects((prev) => [project, ...prev]);
      setName("");
      setDescription("");
      setModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Creation failed");
    } finally {
      setCreating(false);
    }
  }

  const filteredProjects = projects.filter((project) =>
    project.name.toLowerCase().includes(search.toLowerCase())
  );

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090d] text-white">
        <Loader2 className="animate-spin text-violet-400" />
        <span className="ml-3 text-sm text-zinc-400">
          Checking session...
        </span>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090d] p-6 text-white sm:p-10">
      <div className="mx-auto max-w-7xl">
        {/* Back to Dashboard */}
        <button
          onClick={() => router.push("/")}
          className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-violet-400"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-violet-400">
              Workspace / Projects
            </p>
            <h1 className="text-3xl font-semibold">Projects</h1>
            <p className="mt-2 text-sm text-zinc-500">
              Manage your engineering projects and requirements.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={logout}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-white"
            >
              <LogOut size={16} />
              Logout
            </button>

            <button
              onClick={() => setModal(true)}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium hover:bg-violet-500"
            >
              <Plus size={17} />
              New Project
            </button>
          </div>
        </div>

        <div className="mb-6 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#111118] px-4 py-3">
          <Search size={17} className="text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-600"
          />
        </div>

        {loading && (
          <div className="flex justify-center py-20 text-zinc-500">
            <Loader2 className="mr-3 animate-spin" />
            Loading projects...
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
            <button
              onClick={() => void loadProjects()}
              className="ml-3 underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && filteredProjects.length === 0 && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#111118] py-20 text-center">
            <FolderKanban
              className="mx-auto mb-4 text-zinc-600"
              size={36}
            />
            <h2 className="text-lg font-medium">No projects found</h2>
            <p className="mt-2 text-sm text-zinc-500">
              Create a project to get started with Nexora.
            </p>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => router.push(`/projects/${project.id}`)}
              className="group cursor-pointer rounded-2xl border border-white/[0.07] bg-[#111118] p-6 text-left transition hover:border-violet-500/40 hover:bg-[#15151f] focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <div className="mb-5 flex items-start justify-between">
                <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                  <FolderKanban size={21} />
                </div>

                <ArrowUpRight
                  size={17}
                  className="text-zinc-600 transition group-hover:text-violet-400"
                />
              </div>

              <h2 className="text-lg font-medium">{project.name}</h2>

              <p className="mt-2 min-h-10 text-sm leading-5 text-zinc-500">
                {project.description || "No description provided."}
              </p>

              <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4">
                <span className="text-xs text-zinc-500">
                  {project.status}
                </span>
                <span className="text-xs text-zinc-600">
                  {new Date(project.created_at).toLocaleDateString()}
                </span>
              </div>
            </button>
          ))}
        </div>

        {modal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <form
              onSubmit={createProject}
              className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111118] p-6"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Create Project</h2>
                <button
                  type="button"
                  onClick={() => setModal(false)}
                >
                  <X size={20} className="text-zinc-500" />
                </button>
              </div>

              <label className="mb-2 block text-sm text-zinc-400">
                Project name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. AI Learning Platform"
                className="mb-5 w-full rounded-xl border border-white/10 bg-[#09090d] p-3 text-sm outline-none focus:border-violet-500"
              />

              <label className="mb-2 block text-sm text-zinc-400">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your project..."
                rows={4}
                className="mb-6 w-full resize-none rounded-xl border border-white/10 bg-[#09090d] p-3 text-sm outline-none focus:border-violet-500"
              />

              <button
                disabled={creating}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-medium hover:bg-violet-500 disabled:opacity-50"
              >
                {creating && (
                  <Loader2 size={16} className="animate-spin" />
                )}
                {creating ? "Creating..." : "Create Project"}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
