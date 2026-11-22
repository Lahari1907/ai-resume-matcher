import { useEffect, useState } from "react";
import { Sparkles, Printer, UploadCloud, FileText } from "lucide-react";
import { API_URL, parseResponseSafe, useAuth } from "../context/AuthContext";

export default function RewriterPage() {
  const {
    token,
    userEmail,
    latestJd,
    targetRole,
    uploadedFile,
    setUploadedFile,
  } = useAuth();

  const [candidateName, setCandidateName] = useState(
    (userEmail || "CANDIDATE").split("@")[0].toUpperCase(),
  );
  const [originalBullets, setOriginalBullets] = useState([]);
  const [rawBullets, setRawBullets] = useState("");
  const [fullResumeText, setFullResumeText] = useState("");
  const [rewritten, setRewritten] = useState([]);
  const [extracting, setExtracting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const extractFromPdf = async (pdfFile) => {
    if (!pdfFile) return;
    setExtracting(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", pdfFile);

      const res = await fetch(`${API_URL}/api/extract-resume`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await parseResponseSafe(res);
      if (!res.ok)
        throw new Error(data.error || "Failed to extract resume PDF");

      const extractedBullets = data.bullets || [];
      setOriginalBullets(extractedBullets);
      setRawBullets(extractedBullets.join("\n"));
      setFullResumeText(data.fullText || "");

      const firstLine = (data.fullText || "")
        .split("\n")
        .map((l) => l.trim())
        .find(Boolean);
      if (firstLine && firstLine.length < 45) {
        setCandidateName(firstLine);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setExtracting(false);
    }
  };

  useEffect(() => {
    if (uploadedFile) {
      extractFromPdf(uploadedFile);
    }
  }, [uploadedFile]);

  const handleRewrite = async (e) => {
    e.preventDefault();
    const resumeBullets = rawBullets
      .split("\n")
      .map((l) => l.replace(/^[•\-*\s]+/, "").trim())
      .filter(Boolean);
    if (!resumeBullets.length)
      return setError("Upload a resume PDF or add bullet points first.");

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/rewrite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          resumeBullets,
          jobDescription: latestJd,
          targetRole,
        }),
      });
      const data = await parseResponseSafe(res);
      if (!res.ok) throw new Error(data.error || "Failed to rewrite bullets");
      setRewritten(data.bullets || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Merge rewritten bullets back into the original extracted resume text
  const buildUpdatedResumeText = () => {
    if (!fullResumeText) return "";
    let updated = fullResumeText;
    originalBullets.forEach((orig, idx) => {
      if (rewritten[idx] && orig) {
        updated = updated.replace(orig, rewritten[idx]);
      }
    });
    return updated;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            ATS Bullet Studio &amp; PDF Export
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Automatically pulls bullets from your uploaded PDF, optimizes them
            for ATS, and updates your resume document.
          </p>
        </div>
        {(rewritten.length > 0 || fullResumeText) && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Export Updated Resume PDF
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form
          onSubmit={handleRewrite}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Source Resume PDF
            </label>
            <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-950 border border-dashed border-slate-700 hover:border-indigo-500 px-4 py-3 cursor-pointer transition">
              <div className="flex items-center gap-2.5 min-w-0">
                {uploadedFile ? (
                  <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
                ) : (
                  <UploadCloud className="w-5 h-5 text-indigo-400 shrink-0" />
                )}
                <span className="text-xs text-slate-200 truncate">
                  {extracting
                    ? "Extracting bullets from PDF..."
                    : uploadedFile
                      ? uploadedFile.name
                      : "Click to upload your PDF resume"}
                </span>
              </div>
              <span className="text-[11px] text-indigo-400 font-semibold shrink-0">
                {uploadedFile ? "Change PDF" : "Browse"}
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setUploadedFile(f);
                }}
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Extracted Resume Bullets (Editable before AI rewrite)
            </label>
            <textarea
              rows={8}
              value={rawBullets}
              onChange={(e) => setRawBullets(e.target.value)}
              placeholder="Upload your resume PDF above to auto-load your experience bullets..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs leading-relaxed text-slate-100 outline-none focus:border-indigo-500"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || extracting}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 font-semibold text-sm text-white transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {loading
              ? "Applying ATS Improvements..."
              : "Rewrite & Apply to Resume"}
          </button>
        </form>

        {/* Live Updated Resume Document */}
        <div
          id="ats-print-sheet"
          className="bg-white text-slate-900 rounded-2xl p-8 shadow-2xl border border-slate-200 min-h-[480px] space-y-4"
        >
          <div className="border-b-2 border-slate-900 pb-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {candidateName}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {targetRole} • {userEmail}
            </p>
          </div>

          {rewritten.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                ATS-Optimized Highlights (Click to Edit)
              </h3>
              <ul className="space-y-2 list-disc pl-5 text-xs leading-relaxed text-slate-800">
                {rewritten.map((b, i) => (
                  <li key={i}>
                    <textarea
                      rows={2}
                      value={b}
                      onChange={(e) => {
                        const copy = [...rewritten];
                        copy[i] = e.target.value;
                        setRewritten(copy);
                      }}
                      className="w-full bg-transparent resize-none focus:bg-slate-100 rounded p-1 outline-none"
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {fullResumeText ? (
            <div className="pt-2 border-t border-slate-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Updated Full Resume Content
              </h3>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
                {buildUpdatedResumeText()}
              </pre>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">
              Upload your PDF resume on the left (or run an analysis in Resume
              Matcher) to load and modify your actual resume content.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
