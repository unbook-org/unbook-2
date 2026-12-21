# Deploy em Produção: Render + Supabase

Guia enxuto para colocar o **UnBook 2.0** no ar usando **Render** (Frontend Static Site + Backend Docker) e **Supabase** (PostgreSQL já existente).

## 1. Pegar a URL do Supabase (Session Pooler IPv4)
1. Acesse o painel do projeto no Supabase (reativando-o se estiver pausado).
2. Clique em **Connect** → **Session pooler** (porta `5432`, compatível com IPv4 do Render).
3. Copie a URI no formato:
   ```text
   postgresql://postgres.<ref>:<SENHA>@aws-0-<regiao>.pooler.supabase.com:5432/postgres?sslmode=require
   ```

## 2. Subir o banco local limpo para o Supabase
Com os containers locais ativos (`unbook-postgres` já corrigido com turmas/níveis e migrações `0007` + `0003`):
```bash
chmod +x infra/postgres/export_to_supabase.sh
./infra/postgres/export_to_supabase.sh "postgresql://postgres.<ref>:<SENHA>@aws-0-<regiao>.pooler.supabase.com:5432/postgres?sslmode=require"
```
O script gera o dump (~39 MB), ativa `unaccent`, restaura o schema `public` e imprime as contagens (`materias`, `turmas`, `professores`, `avaliacoes`).

## 3. Conectar o repositório no Render (Blueprint)
1. No Render, vá em **New → Blueprint** e selecione este repositório.
2. O arquivo [render.yaml](../render.yaml) cria automaticamente dois serviços:
   - `unbook-backend` (Web Service Docker, health check `/api/catalog/health`)
   - `unbook-frontend` (Static Site Expo Web, rewrite SPA `/* -> /index.html`)

## 4. Preencher as variáveis de ambiente
No **`unbook-backend`**:
- `DATABASE_URL`: a URI **Session pooler** do Supabase (com `?sslmode=require`).
- `ALLOWED_HOSTS`: `<seu-backend>.onrender.com` (o Render também injeta `RENDER_EXTERNAL_HOSTNAME` automaticamente).
- `CORS_ALLOWED_ORIGINS`: `https://<seu-frontend>.onrender.com`
- `CSRF_TRUSTED_ORIGINS`: `https://<seu-backend>.onrender.com,https://<seu-frontend>.onrender.com`
- `MEILISEARCH_URL`: deixe vazio (`""`) — o backend usa fallback instantâneo no PostgreSQL sem precisar subir Meilisearch pago.

No **`unbook-frontend`**:
- `EXPO_PUBLIC_API_URL`: `https://<seu-backend>.onrender.com/api`

> Após preencher `EXPO_PUBLIC_API_URL`, dispare **Manual Deploy → Clear build cache & deploy** no frontend para embutir a URL no bundle estático.

## 5. Verificação final
- `https://<seu-backend>.onrender.com/api/catalog/health` → `{"status": "ok", "module": "catalog"}`
- `https://<seu-backend>.onrender.com/api/catalog/autocomplete?termo=CIC0004&tipo=todos` → `fonte: "postgres"` com **24 turmas** em Algoritmos.
- Abra o frontend, crie uma conta `@aluno.unb.br`, avalie uma turma e confirme o toast de `+10 U$` / `+15 U$` e a tela `/perfil`.
