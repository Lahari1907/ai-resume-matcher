import io
import json
import os
import re
import urllib.request
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
import pdfplumber
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import spacy

app = FastAPI(title="AI Resume NLP Microservice")
nlp = spacy.load("en_core_web_sm")

SKILL_TAXONOMY = {
    "python", "java", "javascript", "typescript", "c++", "c#", "go", "rust", "sql",
    "html", "html5", "css", "css3", "tailwind", "react", "angular", "vue", "next.js", "node.js", "express",
    "spring boot", "spring", "spring security", "hibernate", "jpa", "maven", "gradle",
    "fastapi", "flask", "django", ".net", "postgresql", "mysql", "mongodb", "redis",
    "elasticsearch", "docker", "kubernetes", "aws", "azure", "gcp", "terraform",
    "git", "github", "github actions", "ci/cd", "linux", "bash", "rest api", "rest",
    "graphql", "microservices", "spacy", "scikit-learn", "pandas", "numpy", "nlp",
    "machine learning", "deep learning", "tensorflow", "pytorch", "power bi", "tableau",
    "spark", "kafka", "data structures", "algorithms", "oop", "system design", "agile",
    "adobe experience manager", "aem"
}

SHORT_SKILLS = {"c", "go", "r", "sql", "git", "css", "aws", "gcp", "nlp", "oop", "jpa", "aem", "rest"}


class AnalysisResult(BaseModel):
    matchScore: int
    matchedSkills: list[str]
    missingSkills: list[str]
    suggestions: list[str]


class RoadmapRequest(BaseModel):
    missingSkills: list[str]
    targetRole: str = "Software Engineer"
    jobDescription: str = ""


class RewriteRequest(BaseModel):
    resumeBullets: list[str]
    jobDescription: str = ""
    targetRole: str = "Software Engineer"


def extract_pdf_text(pdf_bytes: bytes) -> str:
    pages_text: list[str] = []
    try:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    pages_text.append(text)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Unable to parse PDF file: {exc}")
    return "\n".join(pages_text).strip()


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def extract_skills(text: str) -> set[str]:
    lowered = normalize_text(text)
    found: set[str] = set()
    for skill in SKILL_TAXONOMY:
        if skill in SHORT_SKILLS:
            pattern = r"(?<![a-z0-9+#.])" + re.escape(skill) + r"(?![a-z0-9+#.])"
            if re.search(pattern, lowered):
                found.add(skill)
        else:
            # Handles both normal text and concatenated Naukri tags like "javacss3deployment"
            if skill in lowered:
                found.add(skill)

    # Also detect glued short skills inside Naukri skill dumps (e.g., "systemsgithtml5javajava")
    for short_kw in ("git", "css", "sql", "aws", "gcp", "aem", "jpa", "oop"):
        if short_kw in lowered:
            found.add(short_kw)

    doc = nlp(lowered[:100000])
    for chunk in doc.noun_chunks:
        chunk_clean = chunk.text.strip()
        if chunk_clean in SKILL_TAXONOMY:
            found.add(chunk_clean)
    return found


def compute_match_score(resume_text: str, jd_text: str, matched: set[str], jd_skills: set[str]) -> int:
    try:
        vectorizer = TfidfVectorizer(stop_words="english")
        tfidf_matrix = vectorizer.fit_transform([resume_text, jd_text])
        tfidf_sim = float(cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0])
    except ValueError:
        tfidf_sim = 0.0

    skill_coverage = (len(matched) / len(jd_skills)) if jd_skills else tfidf_sim
    blended = (0.65 * skill_coverage) + (0.35 * tfidf_sim)
    return max(0, min(100, round(blended * 100)))


def build_suggestions(missing_skills: list[str], match_score: int) -> list[str]:
    suggestions: list[str] = []
    if missing_skills:
        top_missing = ", ".join(missing_skills[:5])
        suggestions.append(f"Add concrete project or work experience bullets demonstrating {top_missing} where genuinely applicable.")
    else:
        suggestions.append("Your core technical skills align well with the job description—highlight measurable outcomes in your experience bullets.")
    suggestions.append("Mirror exact role terminology and tool names from the job description in your summary and skills section.")
    if match_score < 70:
        suggestions.append("Quantify impact (latency reductions, throughput gains, cost savings, or scale) for projects matching the role's stack.")
    else:
        suggestions.append("Keep your top-matched skills near the top of your resume so recruiters and ATS scanners spot them immediately.")
    return suggestions[:3]


def call_gemini_json(prompt: str) -> dict | list | None:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json"}
    }).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
            text = raw["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)
    except Exception:
        return None


@app.post("/nlp/analyze", response_model=AnalysisResult)
async def analyze_resume(
    file: UploadFile = File(...),
    job_description: str = Form(...),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    if not job_description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty.")

    pdf_bytes = await file.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")

    resume_text = extract_pdf_text(pdf_bytes)
    if not resume_text:
        raise HTTPException(status_code=422, detail="Could not extract text from the PDF (it may be a scanned image).")

    resume_skills = extract_skills(resume_text)
    jd_skills = extract_skills(job_description)

    matched = sorted(resume_skills.intersection(jd_skills))
    missing = sorted(jd_skills.difference(resume_skills))
    score = compute_match_score(resume_text, job_description, set(matched), jd_skills)
    suggestions = build_suggestions(missing, score)

    return AnalysisResult(
        matchScore=score,
        matchedSkills=matched,
        missingSkills=missing,
        suggestions=suggestions,
    )


@app.post("/nlp/roadmap")
async def generate_roadmap(req: RoadmapRequest):
    skills = req.missingSkills or ["system design", "docker", "ci/cd", "testing"]
    prompt = (
        f"Create a concise 4-week study & project roadmap for a {req.targetRole} candidate to master these missing skills: {', '.join(skills)}. "
        'Return strict JSON in this format: {"weeks": [{"week": 1, "focus": "...", "project": "..."}]}'
    )
    ai_res = call_gemini_json(prompt)
    if isinstance(ai_res, dict) and "weeks" in ai_res:
        return ai_res

    chunks = [skills[i::4] or [skills[0]] for i in range(4)]
    weeks = [
        {
            "week": i + 1,
            "focus": f"Core foundations & hands-on practice in {', '.join(chunks[i])}",
            "project": f"Build and deploy a {req.targetRole} mini-feature integrating {chunks[i][0]} with unit tests and README docs."
        }
        for i in range(4)
    ]
    return {"weeks": weeks}


@app.post("/nlp/rewrite")
async def rewrite_bullets(req: RewriteRequest):
    candidate_bullets = [b.strip("•-* \t") for b in req.resumeBullets if b.strip()]
    if not candidate_bullets:
        raise HTTPException(status_code=400, detail="Please provide at least one resume bullet.")

    prompt = (
        f"Rewrite these resume bullets for a {req.targetRole} role into strong, quantified, ATS-optimized resume bullet points "
        f"using strong action verbs aligned with this job description:\nJD: {req.jobDescription[:1500]}\nResume bullets:\n"
        + "\n".join(candidate_bullets)
        + '\nReturn strict JSON: {"bullets": ["bullet 1", "bullet 2", ...]}'
    )
    ai_res = call_gemini_json(prompt)
    if isinstance(ai_res, dict) and isinstance(ai_res.get("bullets"), list):
        return {"bullets": ai_res["bullets"]}

    jd_keywords = sorted(extract_skills(req.jobDescription))[:4]
    kw_note = f" leveraging {', '.join(jd_keywords)}" if jd_keywords else ""
    rewritten = [
        f"Engineered and optimized {line[0].lower() + line[1:].rstrip('.')}{kw_note}, improving reliability, maintainability, and end-to-end delivery speed."
        for line in candidate_bullets[:6]
    ]
    return {"bullets": rewritten}
@app.post("/nlp/extract-resume")
async def extract_resume_details(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    pdf_bytes = await file.read()
    resume_text = extract_pdf_text(pdf_bytes)
    if not resume_text:
        raise HTTPException(status_code=422, detail="Could not extract text from PDF.")

    lines = [line.strip() for line in resume_text.splitlines() if line.strip()]
    bullets = [
        line.lstrip("•-*▪◦ \t").strip()
        for line in lines
        if line.startswith(("•", "-", "*", "▪", "◦")) or len(line) > 45
    ][:10]

    return {
        "fullText": resume_text,
        "bullets": bullets,
    }