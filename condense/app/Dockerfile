FROM python:3.12-slim

WORKDIR /app
COPY wheels /wheels
RUN pip install --no-cache-dir --no-index --find-links=/wheels kafka-python-ng

COPY transforms.py main.py ./
ENV PYTHONUNBUFFERED=1
EXPOSE 8080

CMD ["python", "main.py"]

