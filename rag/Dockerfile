FROM python:3.12-slim

# Hugging Face Spaces menjalankan container sebagai user non-root dengan UID 1000.
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    HF_HOME=/home/user/.cache/huggingface \
    ANONYMIZED_TELEMETRY=False
WORKDIR /home/user/app

COPY --chown=user requirements.txt .
# torch versi CPU supaya image tidak membawa pustaka CUDA yang besar.
RUN pip install --no-cache-dir --user --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt

# Unduh model embedding saat build, supaya container cepat siap saat dipanggil.
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('intfloat/multilingual-e5-small')"

COPY --chown=user . .

EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
