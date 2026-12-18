import os
import hmac
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.routes.chat import router as chat_router
from app.routes.documents import router as documents_router
from app.routes.search import router as search_router

# Explicitly load .env from ai-service directory and root
load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")
load_dotenv()

IS_PRODUCTION = os.getenv("NODE_ENV", "").lower() == "production" or os.getenv("ENV", "").lower() == "production"

app = FastAPI(
    title="My Academia AI Service",
    description="Document processing, semantic retrieval and citation-based academic chatbot service.",
    version="0.3.0",
    docs_url=None if IS_PRODUCTION else "/docs",
    redoc_url=None if IS_PRODUCTION else "/redoc",
    openapi_url=None if IS_PRODUCTION else "/openapi.json",
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    if not IS_PRODUCTION:
        print(f"422 VALIDATION ERROR on {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={"detail": "Invalid request payload." if IS_PRODUCTION else exc.errors()},
    )


allowed_origins_raw = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:8080,http://localhost:4721,http://localhost:5001,http://127.0.0.1:8294",
)
allowed_origins = [origin.strip() for origin in allowed_origins_raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Internal-Token"],
)


# Internal service token verification middleware
@app.middleware("http")
async def verify_internal_token(request: Request, call_next):
    public_paths = {"/", "/health", "/api/v1/health"}
    if not IS_PRODUCTION:
        public_paths.update({"/docs", "/openapi.json", "/redoc"})

    if request.url.path in public_paths or request.method == "OPTIONS":
        return await call_next(request)

    expected_token = os.getenv("INTERNAL_SERVICE_KEY", "")
    provided_token = request.headers.get("x-internal-token", "")

    if IS_PRODUCTION and not expected_token:
        return JSONResponse(
            status_code=503,
            content={"detail": "Service authentication is not configured."},
        )

    if expected_token and not hmac.compare_digest(provided_token, expected_token):
        if os.getenv("DEV_MODE", "false").lower() != "true":
            return JSONResponse(
                status_code=403,
                content={"detail": "Forbidden: Invalid or missing X-Internal-Token header"},
            )

    return await call_next(request)


app.include_router(
    documents_router,
    prefix="/api/v1",
)

app.include_router(
    search_router,
    prefix="/api/v1",
)

app.include_router(
    chat_router,
    prefix="/api/v1",
)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "My Academia AI Service",
        "status": "running",
        "version": "0.3.0",
    }


@app.get("/health")
@app.get("/api/v1/health")
def health_check() -> dict[str, str]:
    return {
        "status": "healthy",
    }
