# My Academia — AI-Powered Academic Workspace

**My Academia** is a full-stack academic workspace for university students that brings together **GPA & transcript analytics**, **coursework & attendance tracking**, **weekly timetables & exam countdowns**, and a **document-grounded RAG AI Tutor** that answers questions and generates interactive quizzes directly from uploaded lecture PDFs.

---

## Key Features

- **Document-Grounded AI Tutor (RAG):** Upload lecture PDFs per module, scope conversations to specific documents, and get page-cited answers with Markdown, KaTeX math rendering, and interactive multiple-choice quizzes.
- **GPA Engine & Degree Forecaster:** Calculates Semester GPA (SGPA), cumulative OGPA, weighted grade points, and degree classification, plus a target GPA forecaster for remaining credits.
- **Coursework & Attendance Tracker:** Organize modules by semester with department color coding, lecture attendance progress indicators, assignments, labs, and exam attempt history.
- **Timetable & Exam Series:** Interactive weekly class grid and exam series manager with live paper countdowns.
- **Editorial UI with Dark Mode & Avatars:** High-density Light/Dark theme (`Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono`) and customizable student avatar presets.
- **Cross-Platform Ready:** Includes a React web app, Node.js API Gateway, Express + Prisma backend, FastAPI + ChromaDB AI microservice, and a Flutter mobile client.

---

## System Architecture

```mermaid
flowchart LR
    Client["React Web / Flutter Mobile"] --> Gateway["API Gateway (Express Proxy + Helmet + CORS)"]
    Gateway --> Backend["Core Backend (Express + Prisma + JWT)"]
    Backend --> DB[("PostgreSQL / SQLite")]
    Backend -->|"X-Internal-Token"| AI["AI Microservice (FastAPI + PyMuPDF)"]
    AI --> Chroma[("ChromaDB Vector Store")]
    AI --> Gemini["Google Gemini API"]
```

### Security Highlights
- **Authentication & Access Control:** JWT (`HS256` with `iss`/`aud` validation), `bcrypt` password hashing, and strict per-user ownership checks across modules, exams, timetables, documents, and AI chat threads.
- **Internal Service Isolation:** Public clients communicate only with the API Gateway / authenticated backend; the AI microservice validates `X-Internal-Token` using constant-time comparison.
- **Hardened Endpoints & Containers:** Rate limiting on login, registration, uploads, and AI chat; PDF-only 25 MB upload validation; sanitized `Content-Disposition` headers; Helmet & Nginx security headers; and non-root Docker images.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Web Frontend** | React 19, Tailwind CSS (Light/Dark), Framer Motion, React Markdown, KaTeX |
| **Mobile App** | Flutter, Provider, Secure Storage |
| **API Gateway** | Node.js, Express, `http-proxy-middleware`, Helmet |
| **Core Backend** | Node.js, Express, Prisma ORM, PostgreSQL / SQLite, Multer, JWT |
| **AI Microservice** | Python, FastAPI, PyMuPDF (`fitz`), Sentence-Transformers (`all-MiniLM-L6-v2`), ChromaDB, Google Gemini API |
| **DevOps & CI/CD** | Docker, Docker Compose, GitHub Actions, Jenkins, SonarQube |

---

## Local Quickstart

### 1. Clone & Configure Environment Variables
Copy the example environment files and fill in your own secrets:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp ai-service/.env.example ai-service/.env
cp api-gateway/.env.example api-gateway/.env
cp frontend/.env.example frontend/.env
```

> Make sure `INTERNAL_SERVICE_KEY` matches across `backend/.env`, `ai-service/.env`, and `api-gateway/.env`, and set your `GEMINI_API_KEY` in `ai-service/.env`.

### 2. Run with Docker Compose (Recommended)
```bash
docker compose up -d --build
```
The app will be available at `http://localhost:8080`.

### 3. Or Run Services Manually
```bash
# 1. Backend (Port 8294)
cd backend && npm install && npx prisma db push && node seed.js && npm start

# 2. AI Service (Port 9142)
cd ai-service && python -m venv .venv && .venv/Scripts/activate && pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 9142

# 3. API Gateway (Port 8080)
cd api-gateway && npm install && node server.js

# 4. Frontend (Port 4721)
cd frontend && npm install && npm start
```

> To seed a demo account (`EG/2024/0001` with sample engineering modules), set `SEED_USER_PASSWORD` in `backend/.env` before running `node seed.js`.

---

## Project Structure

```text
my_academia/
├── api-gateway/      # Express reverse proxy & security boundary
├── backend/          # Express + Prisma REST API, GPA engine & auth
├── ai-service/       # FastAPI RAG pipeline (PyMuPDF + ChromaDB + Gemini)
├── frontend/         # React + Tailwind CSS web application
├── mobile/           # Flutter mobile application
├── documentation/    # Architecture, testing & DevOps documentation
└── docker-compose.yml
```

---

## Author

**Mesith Rathnayake**
- GitHub: [@Mesit-Rathnayake](https://github.com/Mesit-Rathnayake)
- LinkedIn: [Mesith Rathnayake](https://www.linkedin.com/in/mesith-rathnayake-37647a213/)
