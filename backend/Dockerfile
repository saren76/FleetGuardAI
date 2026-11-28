FROM python:3.12-slim

WORKDIR /app
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./backend/
COPY condense/ ./condense/
COPY schemas/ ./schemas/

CMD ["python", "-u", "backend/telemetry_producer.py"]

