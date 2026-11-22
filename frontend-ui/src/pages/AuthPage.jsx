import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import { API_URL, parseResponseSafe, useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await parseResponseSafe(res);
      if (!res.ok) throw new Error(data.error || "Authentication failed");
      saveSession(data.token, data.email);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/guest`, { method: "POST" });
      const data = await parseResponseSafe(res);
      if (!res.ok) throw new Error(data.error || "Guest login failed");
      saveSession(data.token, data.email);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 grid lg:grid-cols-2">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-indigo-950/40 to-slate-950 border-r border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white tracking-tight">
            SkillMatch AI
          </span>
        </div>

        <div className="space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            NLP + ATS Career Optimization Suite
          </div>
          <h1 className="text-4xl font-bold text-white leading-tight">
            Beat ATS filters with data-driven precision.
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Benchmark your PDF resume against live job descriptions, uncover
            missing stack skills, generate a 4-week study roadmap, and export
            quantified ATS bullets.
          </p>
          <ul className="space-y-3 text-sm text-slate-300 pt-2">
            {[
              "Instant hybrid TF-IDF & skill taxonomy scoring",
              "Cloud-persisted scan history across target roles",
              "Interactive 4-week project & skill roadmap",
              "Inline ATS bullet rewriter with print-ready PDF export",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          Enterprise Edition • Secure Stateless JWT Auth
        </p>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6 bg-slate-900/70 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {mode === "register" ? "Create your workspace" : "Welcome back"}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {mode === "register"
                ? "Start tracking your resume match scores"
                : "Sign in to access your ATS dashboard"}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGuest}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 font-semibold text-sm text-white transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer"
          >
            Continue as Guest (1-Click Demo)
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="relative flex items-center justify-center">
            <span className="border-t border-slate-800 w-full" />
            <span className="bg-slate-900 px-3 text-[11px] text-slate-500 uppercase tracking-wider">
              or with email
            </span>
            <span className="border-t border-slate-800 w-full" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 px-3.5 py-2.5 text-sm text-white outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 px-3.5 py-2.5 text-sm text-white outline-none transition"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 font-semibold text-sm text-white transition cursor-pointer"
            >
              {loading
                ? "Please wait..."
                : mode === "register"
                  ? "Create Account"
                  : "Sign In"}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400">
            {mode === "register"
              ? "Already have an account?"
              : "New to SkillMatch AI?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setError("");
              }}
              className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
            >
              {mode === "register" ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
