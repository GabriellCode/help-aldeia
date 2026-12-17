# Guia de Deploy — Help Aldeia (Netlify + Render / Railway)

O Help Aldeia é composto por duas partes independentes:
1. **Frontend (`site/`)** — React + Vite (publicado no **Netlify**).
2. **Backend (`backend/`)** — Java 21 + Spring Boot + PostgreSQL/PostGIS (publicado no **Render** ou **Railway**).

---

## 1. Deploy do Backend no Render (Recomendado — Blueprint automático)

O arquivo `render.yaml` na raiz já cria automaticamente o banco **PostgreSQL 16 (com PostGIS)** e o serviço Docker **`help-aldeia-api`**:

1. Acesse [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**.
2. Conecte o repositório `GabriellCode/help-aldeia` (branch `main`).
3. O Render detectará o `render.yaml` automaticamente. Preencha as variáveis solicitadas:
   - `APP_ADMIN_PASSWORD`: senha do admin principal (`helpaldeiaadmin@gmail.com`).
   - `GOOGLE_CLIENT_ID` e `APPLE_CLIENT_ID`: opcionais (deixe em branco se não for usar login social agora).
4. Clique em **Apply** e aguarde o build (o healthcheck `/api/v1/health` confirmará que a API está online).
5. Copie a URL gerada pelo Render, por exemplo: `https://help-aldeia-api.onrender.com`.

> **Alternativa — Railway:**
> 1. Crie um novo projeto no [railway.com](https://railway.com) e adicione o template **PostGIS** (`postgis/postgis:16-3.4-alpine`).
> 2. Adicione um serviço a partir do repositório GitHub `GabriellCode/help-aldeia` (o arquivo `railway.json` aponta para `backend/Dockerfile`).
> 3. Vincule as variáveis do banco (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`) e defina `JWT_SECRET` (mínimo 64 caracteres), `CORS_ALLOWED_ORIGINS`, `APP_ADMIN_EMAIL` e `APP_ADMIN_PASSWORD`.

---

## 2. Deploy do Frontend no Netlify

O arquivo `netlify.toml` (e `site/public/_redirects`) já configura build, Node 22 e roteamento SPA (`/* -> /index.html`).

1. Acesse [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project**.
2. Escolha **GitHub** e selecione `GabriellCode/help-aldeia`.
3. O Netlify preencherá automaticamente a partir do `netlify.toml`:
   - **Base directory:** `site`
   - **Build command:** `npm run build`
   - **Publish directory:** `site/dist`
4. Em **Environment variables**, adicione:
   - `VITE_API_BASE_URL` = `https://SUA-API.onrender.com/api/v1` *(substitua pela URL real do Render/Railway)*
   - *(Opcional)* `VITE_GOOGLE_CLIENT_ID` e `VITE_APPLE_CLIENT_ID`
5. Clique em **Deploy site**.

---

## 3. Liberar CORS no Backend (passo final obrigatório)

Assim que o Netlify gerar a URL pública (ex.: `https://help-aldeia.netlify.app`):

1. Volte ao painel do **Render** (ou **Railway**) no serviço `help-aldeia-api` → **Environment**.
2. Atualize a variável `CORS_ALLOWED_ORIGINS` para incluir a URL do Netlify (sem barra no final):
   ```env
   CORS_ALLOWED_ORIGINS=https://SEU-SITE.netlify.app,http://localhost:5173
   ```
3. Salve (o serviço reinicia automaticamente).
4. Teste abrindo seu site no Netlify e fazendo login em `/entrar` com a conta admin (`helpaldeiaadmin@gmail.com`).

> **Nota sobre JWT_SECRET no Render:** o `generateValue: true` do Render gera uma chave aleatória segura; caso precise garantir mínimo de 64 caracteres para HS512, informe manualmente uma string aleatória de 64+ caracteres em `JWT_SECRET`.
