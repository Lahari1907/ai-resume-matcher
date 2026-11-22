import { useState } from "react";
import { Map, Sparkles, CheckSquare, Square } from "lucide-react";
import { API_URL, parseResponseSafe, useAuth } from "../context/AuthContext";

export default function RoadmapPage() {
  const { token, latestAnalysis, latestJd, targetRole } = useAuth();
  const [skillsInput, setSkillsInput] = useState(
    latestAnalysis?.missingSkills?.join(", ") ||
      "Docker, Kubernetes, AWS, System Design",
  );
  const [weeks, setWeeks] = useState([]);
  const [completed, setCompleted] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async (e) => {
    e.preventDefault();
    const missingSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!missingSkills.length)
      return setError("Enter at least one target skill.");

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/roadmap`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          missingSkills,
          targetRole,
          jobDescription: latestJd,
        }),
      });
      const data = await parseResponseSafe(res);
      if (!res.ok) throw new Error(data.error || "Failed to generate roadmap");
      setWeeks(data.weeks || []);
      setCompleted({});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const doneCount = Object.values(completed).filter(Boolean).length;
  const pct = weeks.length ? Math.round((doneCount / weeks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          4-Week Skill-Gap Roadmap
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Convert missing job requirements into a structured 4-week execution
          sprint.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row gap-4 items-end"
      >
        <div className="flex-1 w-full">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Missing Skills to Master (comma-separated)
          </label>
          <input
            type="text"
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 px-3.5 py-2.5 text-sm text-white outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          {loading ? "Generating..." : "Generate Roadmap"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {weeks.length > 0 && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium mb-2">
              <span className="text-slate-300">Sprint Completion Progress</span>
              <span className="text-emerald-400 font-bold">
                {pct}% ({doneCount}/{weeks.length} Weeks)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {weeks.map((w, idx) => {
              const isDone = !!completed[idx];
              return (
                <div
                  key={idx}
                  onClick={() =>
                    setCompleted((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className={`border rounded-2xl p-5 transition cursor-pointer ${
                    isDone
                      ? "bg-emerald-950/20 border-emerald-500/30"
                      : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 text-xs font-bold">
                      WEEK {w.week || idx + 1}
                    </span>
                    {isDone ? (
                      <CheckSquare className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-600" />
                    )}
                  </div>
                  <h3
                    className={`text-base font-semibold ${isDone ? "line-through text-slate-500" : "text-white"}`}
                  >
                    {w.focus}
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    <strong className="text-slate-300">
                      Capstone Deliverable:
                    </strong>{" "}
                    {w.project}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
