FROM python:3.12-slim

# Evita criação de arquivos .pyc e garante logs em tempo real
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Copia e instala as dependências Python (camada em cache e sem verificação de versão do pip)
COPY requirements.txt ./
RUN pip install --no-cache-dir --disable-pip-version-check -r requirements.txt

# Copia o código da aplicação
COPY . ./

# Porta padrão de exposição
EXPOSE 8080

# Comando padrão para produção (Render injeta $PORT); executa migrations sem statement_timeout antes de subir o servidor
CMD ["sh", "-c", "POSTGRES_STATEMENT_TIMEOUT_MS=0 python manage.py migrate --noinput && uvicorn config.asgi:application --host 0.0.0.0 --port ${PORT:-8080} --workers ${WEB_CONCURRENCY:-1} --proxy-headers --forwarded-allow-ips='*' --timeout-keep-alive ${UVICORN_TIMEOUT_KEEP_ALIVE:-30} --limit-concurrency ${UVICORN_LIMIT_CONCURRENCY:-100}"]
