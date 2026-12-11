
"use client";

import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  Network,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  MoreHorizontal,
  Upload,
  ChevronDown,
  Command,
} from "lucide-react";

const projects = [
  {
    name: "E-Commerce Platform",
    description: "Online shopping and order management",
    requirements: 42,
    status: "In Progress",
    updated: "2 hours ago",
    color: "bg-violet-500",
    progress: 72,
  },
  {
    name: "AI Learning Assistant",
    description: "Personalized AI-powered learning",
    requirements: 28,
    status: "In Progress",
    updated: "Yesterday",
    color: "bg-blue-500",
    progress: 48,
  },
  {
    name: "Task Management System",
    description: "Team collaboration and productivity",
    requirements: 16,
    status: "Completed",
    updated: "3 days ago",
    color: "bg-emerald-500",
    progress: 100,
  },
];

const activity = [
  {
    title: "Requirements extracted",
    description: "E-Commerce Platform · 12 new requirements",
    time: "2 hours ago",
    icon: FileText,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
  },
  {
    title: "Project created",
    description: "AI Learning Assistant",
    time: "Yesterday",
    icon: FolderKanban,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    title: "Requirements approved",
    description: "Task Management System · 8 approved",
    time: "3 days ago",
    icon: CheckCircle2,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
];

const navigation = [
  { name: "Overview", icon: LayoutDashboard, active: true },
  { name: "Projects", icon: FolderKanban },
  { name: "Documents", icon: FileText },
  { name: "Dependency Graph", icon: Network },
];

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-[#09090d] text-white">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-white/[0.07] bg-[#0c0c12] lg:flex lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-white/[0.07] px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-600/20">
            <Sparkles size={19} />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Nexora</h1>
            <p className="text-[10px] tracking-[0.2em] text-zinc-500">
              REQUIREMENTS INTELLIGENCE
            </p>
          </div>
        </div>

        <div className="p-4">
          <button className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-left hover:bg-white/[0.06]">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                S
              </div>
              <div>
                <p className="text-sm font-medium">My Workspace</p>
                <p className="text-xs text-zinc-500">Free Plan</p>
              </div>
            </div>
            <ChevronDown size={15} className="text-zinc-500" />
          </button>
        </div>

        <div className="px-4 pt-5">
          <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.18em] text-zinc-600">
            WORKSPACE
          </p>
          <nav className="space-y-1">
            {navigation.map((item) => (
              <a
                key={item.name}
                href="#"
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  item.active
                    ? "bg-violet-500/10 text-violet-300"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <item.icon size={17} />
                {item.name}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-auto space-y-1 border-t border-white/[0.07] p-4">
          <a
            href="#"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-400 hover:bg-white/[0.04] hover:text-white"
          >
            <Settings size={17} />
            Settings
          </a>
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-sm font-semibold">
              S
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">Shashank Rawat</p>
              <p className="text-xs text-zinc-500">Workspace Admin</p>
            </div>
            <MoreHorizontal size={18} className="ml-auto text-zinc-500" />
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="lg:ml-64">
        {/* Topbar */}
        <header className="flex h-20 items-center justify-between border-b border-white/[0.07] px-5 sm:px-8">
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            Workspace <span>/</span>
            <span className="text-white">Overview</span>
          </div>

          <div className="flex items-center gap-3">
            <button className="hidden items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-zinc-500 sm:flex">
              <Search size={14} />
              Search
              <Command size={12} />
              K
            </button>
            <button className="relative rounded-lg border border-white/[0.08] p-2.5 text-zinc-400 hover:bg-white/[0.05]">
              <Bell size={17} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-400" />
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">
          {/* Welcome */}
          <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm text-violet-400">
                Thursday, December 11, 2026
              </p>
              <h2 className="text-3xl font-semibold tracking-tight">
                Welcome back, Shashank <span>👋</span>
              </h2>
              <p className="mt-2 text-sm text-zinc-500">
                Here's what's happening with your requirements today.
              </p>
            </div>

            <button className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium shadow-lg shadow-violet-600/20 transition hover:bg-violet-500">
              <Plus size={17} />
              New Project
            </button>
          </section>

          {/* Stats */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: "Total Projects",
                value: "03",
                change: "Across your workspace",
                icon: FolderKanban,
                color: "text-violet-400",
                bg: "bg-violet-500/10",
              },
              {
                title: "Requirements",
                value: "86",
                change: "Extracted & organized",
                icon: FileText,
                color: "text-blue-400",
                bg: "bg-blue-500/10",
              },
              {
                title: "Pending Review",
                value: "12",
                change: "Needs your attention",
                icon: Clock,
                color: "text-amber-400",
                bg: "bg-amber-500/10",
              },
              {
                title: "Approved",
                value: "64",
                change: "Ready for development",
                icon: CheckCircle2,
                color: "text-emerald-400",
                bg: "bg-emerald-500/10",
              },
            ].map((stat) => (
              <div
                key={stat.title}
                className="rounded-2xl border border-white/[0.07] bg-[#111118] p-5 transition hover:border-white/[0.12]"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-500">{stat.title}</p>
                  <div className={`rounded-lg p-2 ${stat.bg} ${stat.color}`}>
                    <stat.icon size={17} />
                  </div>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight">
                  {stat.value}
                </p>
                <p className="mt-2 text-xs text-zinc-500">{stat.change}</p>
              </div>
            ))}
          </section>

          {/* AI Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-r from-violet-950/40 via-[#171324] to-[#111118] p-6 sm:p-8">
            <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/10 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-violet-300">
                  <Sparkles size={15} />
                  NEXORA INTELLIGENCE
                </div>
                <h3 className="text-xl font-semibold">
                  Turn documents into engineering clarity.
                </h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Upload your project documents and let AI extract requirements,
                  identify ambiguities, and generate structured engineering
                  insights.
                </p>
              </div>
              <button className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-5 py-3 text-sm text-violet-200 transition hover:bg-violet-500/20">
                <Upload size={16} />
                Upload Document
                <ArrowUpRight size={15} />
              </button>
            </div>
          </section>

          {/* Projects and Activity */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="space-y-4 xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Recent Projects</h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    Your active engineering workspaces
                  </p>
                </div>
                <button className="text-sm text-violet-400 hover:text-violet-300">
                  View all <ArrowUpRight size={14} className="inline" />
                </button>
              </div>

              <div className="space-y-3">
                {projects.map((project) => (
                  <div
                    key={project.name}
                    className="rounded-2xl border border-white/[0.07] bg-[#111118] p-5 transition hover:border-violet-500/20"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex gap-3">
                        <div
                          className={`mt-1 h-10 w-1 rounded-full ${project.color}`}
                        />
                        <div>
                          <h4 className="font-medium">{project.name}</h4>
                          <p className="mt-1 text-xs text-zinc-500">
                            {project.description}
                          </p>
                        </div>
                      </div>
                      <button className="text-zinc-500 hover:text-white">
                        <MoreHorizontal size={18} />
                      </button>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4 text-xs text-zinc-500">
                        <span className="flex items-center gap-1.5">
                          <FileText size={14} />
                          {project.requirements} requirements
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock size={14} />
                          {project.updated}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] ${
                          project.status === "Completed"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-violet-500/10 text-violet-300"
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className={`h-full rounded-full ${project.color}`}
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-zinc-500">
                        {project.progress}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Activity */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">Recent Activity</h3>
                <p className="mt-1 text-xs text-zinc-500">
                  Latest workspace updates
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#111118] p-5">
                <div className="space-y-6">
                  {activity.map((item, index) => (
                    <div key={item.title} className="relative flex gap-3">
                      {index !== activity.length - 1 && (
                        <div className="absolute left-4 top-10 h-10 w-px bg-white/[0.07]" />
                      )}
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.bg} ${item.color}`}
                      >
                        <item.icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="mt-1 text-xs leading-5 text-zinc-500">
                          {item.description}
                        </p>
                        <p className="mt-2 text-[10px] text-zinc-600">
                          {item.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="mt-6 w-full rounded-lg border border-white/[0.07] py-2.5 text-xs text-zinc-400 transition hover:bg-white/[0.03] hover:text-white">
                  View activity log
                </button>
              </div>

              <div className="rounded-2xl border border-amber-500/15 bg-amber-500/[0.04] p-5">
                <div className="flex items-center gap-2 text-amber-400">
                  <AlertCircle size={17} />
                  <p className="text-sm font-medium">Review needed</p>
                </div>
                <p className="mt-2 text-xs leading-5 text-zinc-400">
                  12 requirements are waiting for your approval.
                </p>
                <button className="mt-4 text-xs font-medium text-amber-400 hover:text-amber-300">
                  Review requirements →
                </button>
              </div>
            </div>
          </section>

          <footer className="border-t border-white/[0.07] py-6 text-center text-xs text-zinc-600">
            Nexora · AI Requirements Intelligence Platform
          </footer>
        </div>
      </main>
    </div>
  );
}
