import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileSearch,
  Map,
  Sparkles,
  TrendingUp,
  ArrowUpRight,
  Layers,
} from "lucide-react";
import { API_URL, parseResponseSafe, useAuth } from "../context/AuthContext";

export default function DashboardPage() {
  const { token, logout, setLatestAnalysis, setLatestJd } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401 || res.status === 403) return logout();
        const data = await parseResponseSafe(res);
        if (res.ok && Array.isArray(data)) setHistory(data);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const avgScore = history.length
    ? Math.round(
        history.reduce((acc, item) => acc + item.matchScore, 0) /
          history.length,
      )
    : 0;
  const bestScore = history.length
    ? Math.max(...history.map((i) => i.matchScore))
    : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Workspace Overview
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track your ATS readiness, skill gaps, and tailored resume
            improvements.
          </p>
        </div>
        <Link
          to="/matcher"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition shadow-lg shadow-indigo-600/20"
        >
          <FileSearch className="w-4 h-4" />
          New Resume Scan
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>TOTAL SCANS</span>
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-3xl font-bold text-white mt-2">{history.length}</p>
          <p className="text-xs text-slate-500 mt-1">Saved in cloud history</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>AVERAGE MATCH</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-bold text-white mt-2">{avgScore}%</p>
          <p className="text-xs text-slate-500 mt-1">
            Across all analyzed roles
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>PEAK ATS SCORE</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-white mt-2">{bestScore}%</p>
          <p className="text-xs text-slate-500 mt-1">Highest recorded match</p>
        </div>
      </div>

      {/* Quick Tools */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            to: "/matcher",
            title: "Resume & JD Matcher",
            desc: "Upload a PDF resume and compare skills + TF-IDF relevance.",
            icon: FileSearch,
            accent: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
          },
          {
            to: "/roadmap",
            title: "4-Week Skill Roadmap",
            desc: "Turn missing job keywords into a weekly hands-on build plan.",
            icon: Map,
            accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
          },
          {
            to: "/rewriter",
            title: "ATS Bullet Studio",
            desc: "Quantify weak resume bullets and export a clean ATS PDF.",
            icon: Sparkles,
            accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
          },
        ].map(({ to, title, desc, icon: Icon, accent }) => (
          <Link
            key={to}
            to={to}
            className="group bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 transition flex flex-col justify-between"
          >
            <div>
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center ${accent}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-white mt-4 flex items-center justify-between">
                {title}
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {desc}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Scans */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">
            Recent Resume Evaluations
          </h2>
          <Link
            to="/history"
            className="text-xs text-indigo-400 hover:underline font-medium"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">
            Loading workspace activity...
          </p>
        ) : !history.length ? (
          <p className="text-sm text-slate-400">
            No evaluations yet. Launch your first scan in the Resume Matcher.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {history.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    {item.resumeFilename}
                  </p>
                  <p className="text-xs text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString()} •{" "}
                    {item.matchedSkills?.length || 0} matched skills
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      item.matchScore >= 70
                        ? "bg-emerald-500/15 text-emerald-300"
                        : item.matchScore >= 40
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {item.matchScore}%
                  </span>
                  <Link
                    to="/matcher"
                    onClick={() => {
                      setLatestJd(item.jobDescription || "");
                      setLatestAnalysis({
                        matchScore: item.matchScore,
                        matchedSkills: item.matchedSkills || [],
                        missingSkills: item.missingSkills || [],
                        suggestions: item.suggestions || [],
                      });
                    }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
