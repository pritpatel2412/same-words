FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    SAME_WORDS_STATE_DIR=/var/lib/same-words

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --uid 10001 --create-home app \
    && mkdir -p /var/lib/same-words \
    && chown app:app /var/lib/same-words

COPY api api
COPY pipeline pipeline
COPY web web
COPY data/deliveries.json data/
ADD data/deploy/game.tar.gz data/

EXPOSE 8000
USER app
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
