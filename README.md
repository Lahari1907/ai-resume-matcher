# AI Resume & Job Description Skill Matcher

A full-stack application that evaluates how well a candidate's resume aligns with a target job description. Built with a **React** frontend, a **Spring Boot** API gateway, and a **Python NLP** microservice, it provides ATS compatibility scoring, actionable skill-gap roadmaps, and tailored resume generation.

---

## Key Features

* **Semantic Skill & Keyword Matching:** Compares resume content against job descriptions using NLP embeddings and keyword extraction to calculate an ATS match score.
* **Skill-Gap Analysis & Learning Roadmap:** Identifies missing technical and domain skills and generates a structured roadmap to bridge those gaps.
* **ATS-Friendly Resume Generation:** Produces clean, structured resume suggestions tailored to the target role.
* **Authentication & Guest Access:** Supports JWT-based user registration/login for persistent scan history alongside a frictionless Guest Mode for quick evaluations.
* **Scan History Tracking:** Stores past resume-JD comparisons so authenticated users can track improvements over time.

---

## System Architecture

```text
┌─────────────────┐      REST / JWT      ┌──────────────────────┐      Internal HTTP      ┌─────────────────────┐
│   frontend-ui   │ ───────────────────▶ │   backend-gateway    │ ──────────────────────▶ │     nlp-service     │
│ (React + Vite)  │ ◀─────────────────── │    (Spring Boot)     │ ◀────────────────────── │  (Python FastAPI)   │
└─────────────────┘                      └──────────────────────┘                         └─────────────────────┘