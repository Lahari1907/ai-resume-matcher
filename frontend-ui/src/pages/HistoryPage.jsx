import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, ExternalLink, Search } from "lucide-react";
import { API_URL, parseResponseSafe, useAuth } from "../context/AuthContext";

export default function HistoryPage() {
  const { token, logout, setLatestAnalysis, setLatestJd } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401 || res.status === 403) return logout();
        const data = await parseResponseSafe(res);
        if (res.ok && Array.isArray(data)) setItems(data);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const handleDelete = async (id) => {
    const res = await fetch(`${API_URL}/api/history/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const filtered = items.filter((i) =>
    i.resumeFilename?.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Cloud Scan History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Reload any historical resume evaluation or remove outdated records.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by filename..."
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-9 pr-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-400">Loading scan history...</p>
        ) : !filtered.length ? (
          <p className="p-6 text-sm text-slate-400">
            No matching scan records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/50">
                  <th className="py-3.5 px-5">Resume File</th>
                  <th className="py-3.5 px-5">Match Score</th>
                  <th className="py-3.5 px-5">Skills (Matched / Missing)</th>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-4 px-5 font-medium text-white">
                      {row.resumeFilename}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          row.matchScore >= 70
                            ? "bg-emerald-500/15 text-emerald-300"
                            : row.matchScore >= 40
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {row.matchScore}%
                      </span>
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-300">
                      <span className="text-emerald-400 font-semibold">
                        {row.matchedSkills?.length || 0}
                      </span>{" "}
                      matched /{" "}
                      <span className="text-rose-400 font-semibold">
                        {row.missingSkills?.length || 0}
                      </span>{" "}
                      missing
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-400">
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className="py-4 px-5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLatestJd(row.jobDescription || "");
                          setLatestAnalysis({
                            matchScore: row.matchScore,
                            matchedSkills: row.matchedSkills || [],
                            missingSkills: row.missingSkills || [],
                            suggestions: row.suggestions || [],
                          });
                          navigate("/matcher");
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 text-xs font-medium cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-medium cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
