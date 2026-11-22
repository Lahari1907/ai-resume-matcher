import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Map,
  Sparkles,
} from "lucide-react";
import { API_URL, parseResponseSafe, useAuth } from "../context/AuthContext";

export default function MatcherPage() {
  const {
    token,
    logout,
    latestAnalysis,
    setLatestAnalysis,
    latestJd,
    setLatestJd,
    targetRole,
    setTargetRole,
    uploadedFile: file,
    setUploadedFile: setFile,
  } = useAuth();
  const navigate = useNavigate();

  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileSelect = (selected) => {
    setError("");
    if (!selected) return;
    if (
      selected.type !== "application/pdf" &&
      !selected.name.toLowerCase().endsWith(".pdf")
    ) {
      return setError("Please upload a valid PDF resume.");
    }
    setFile(selected);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError("");
    if (!file) return setError("Please upload a PDF resume first.");
    if (!latestJd.trim())
      return setError("Please paste the target job description.");

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("jobDescription", latestJd);

      const res = await fetch(`${API_URL}/api/analyze`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.status === 401 || res.status === 403) return logout();
      const data = await parseResponseSafe(res);
      if (!res.ok)
        throw new Error(data.error || `Request failed (${res.status})`);
      setLatestAnalysis(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const score = latestAnalysis?.matchScore ?? 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Resume &amp; JD Skill Matcher
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Evaluate keyword coverage, semantic relevance, and skill gaps in
          seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              1. Upload Resume (PDF)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFileSelect(e.dataTransfer.files?.[0]);
              }}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition ${isDragging ? "border-indigo-400 bg-indigo-500/10" : "border-slate-700 hover:border-slate-600 bg-slate-950/60"}`}
            >
              {" "}
              <input
                id="resume-file"
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
                className="hidden"
              />{" "}
              <label
                htmlFor="resume-file"
                className="cursor-pointer flex flex-col items-center"
              >
                {" "}
                {file ? (
                  <FileText className="w-8 h-8 text-emerald-400 mb-2" />
                ) : (
                  <UploadCloud className="w-8 h-8 text-indigo-400 mb-2" />
                )}{" "}
                <span className="text-sm font-medium text-slate-200">
                  {" "}
                  {file ? file.name : "Drop PDF here or click to browse"}{" "}
                </span>{" "}
                <span className="text-xs text-slate-500 mt-1">
                  {" "}
                  {file
                    ? `${(file.size / 1024).toFixed(1)} KB`
                    : "Up to 5MB • Text-based PDF"}
                </span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              2. Target Job Title
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              3. Job Description &amp; Key Skills
            </label>
            <textarea
              rows={7}
              value={latestJd}
              onChange={(e) => setLatestJd(e.target.value)}
              placeholder="Paste full job description including Key Skills and Responsibilities..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 p-3.5 text-sm text-slate-100 placeholder-slate-600 outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 font-semibold text-sm text-white transition shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            {loading ? "Running NLP Analysis..." : "Analyze Resume Match"}
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
          {!latestAnalysis ? (
            <div className="min-h-[420px] flex flex-col items-center justify-center text-center p-6">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6 text-slate-500" />
              </div>
              <p className="text-base font-semibold text-slate-300">
                Ready for evaluation
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Upload your resume and paste the job requirements on the left to
                inspect your ATS compatibility breakdown.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-800">
                <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                  <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      stroke="currentColor"
                      strokeWidth="10"
                      fill="transparent"
                      className="text-slate-800"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      stroke="currentColor"
                      strokeWidth="10"
                      fill="transparent"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      className={
                        score >= 70
                          ? "text-emerald-400"
                          : score >= 40
                            ? "text-amber-400"
                            : "text-rose-400"
                      }
                    />
                  </svg>
                  <span className="absolute text-2xl font-bold text-white">
                    {score}%
                  </span>
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <h2 className="text-lg font-bold text-white">
                    ATS Compatibility Score
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Weighted blend of required technical skill overlap (65%) and
                    TF-IDF semantic similarity (35%).
                  </p>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate("/roadmap")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 text-xs font-medium cursor-pointer"
                    >
                      Build 4-Week Roadmap
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/rewriter")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 text-xs font-medium cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Optimize Bullets
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-3">
                    Matched Skills ({latestAnalysis.matchedSkills?.length || 0})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {latestAnalysis.matchedSkills?.length ? (
                      latestAnalysis.matchedSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">
                        No overlapping keywords detected.
                      </span>
                    )}
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-400 mb-3">
                    Missing Skills ({latestAnalysis.missingSkills?.length || 0})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {latestAnalysis.missingSkills?.length ? (
                      latestAnalysis.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/15 text-rose-300 border border-rose-500/25"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">
                        Zero missing taxonomy skills!
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-2.5">
                  Actionable Recommendations
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300 list-disc pl-5">
                  {latestAnalysis.suggestions?.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
