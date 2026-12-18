FROM python:3.11-slim

WORKDIR /app

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=7860 \
    CHROMA_PATH=/tmp/chroma_data \
    CHROMA_PERSIST_DIRECTORY=/tmp/chroma_data

# Install system dependencies if required for compilation / pdf processing
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install lightweight CPU-only PyTorch first (saves ~3.5GB of GPU/CUDA downloads)
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

# Copy and install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download the sentence-transformers embedding model during build for fast startup
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')"

# Copy application source code
COPY . .

# Ensure writable chroma data directory only (keep /app read-only for non-root user)
RUN useradd -m -u 1000 appuser \
    && mkdir -p /tmp/chroma_data \
    && chown -R appuser:appuser /tmp/chroma_data /app \
    && chmod 750 /tmp/chroma_data

USER appuser

EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
