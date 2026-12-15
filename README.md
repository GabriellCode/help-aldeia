# Help Aldeia — Conectando quem precisa a quem faz

Plataforma local de conexão entre clientes e prestadores de serviços, iniciada na região piloto de **Aldeia dos Camarás e Camaragibe (PE)**.

---

## Arquitetura do Projeto (4 Pilares)

| Pasta | Camada | Tecnologia | Papel Principal |
| --- | --- | --- | --- |
| `site/` | Frontend Web | React.js + Vite + TypeScript | Interface web para Cliente, Painel do Prestador e Moderação Administrativa |
| `backend/` | Backend e Segurança | Java 21 + Spring Boot 3.4 + Spring Security (JWT) + WebSocket | Regras de negócio, APIs REST, chat em tempo real, privacidade e controle de acesso |
| `docker-compose.yml` + `backend/.../db/migration` | Banco de Dados | PostgreSQL 16 + PostGIS + Flyway | Armazenamento relacional ACID, filtros combinados e busca geográfica por raio (até 20 km) |
| `app/` | Mobile (Android / iOS) | Kotlin + Jetpack Compose / Compose Multiplatform (KMP) | Aplicativo Android nativo preparado para reaproveitamento em iOS via KMP |

---

## Perfis de Acesso & Telas do MVP

1. **Para todos:** Boas-vindas (`/`), Cadastro e Login (`/entrar`, `/criar-conta`), Escolha de Perfil (`/escolher-perfil`).
2. **Cliente:** Início (`/cliente`), Resultados com filtros (`/buscar`), Perfil do Prestador (`/profissional/:id`), Favoritos (`/favoritos`), Chat (`/mensagens`), Avaliação pós-atendimento (`/avaliar/:serviceRecordId`).
3. **Prestador:** Painel / Visão Geral (`/prestador`), Meu Perfil (`/prestador/perfil`), Serviços (`/prestador/servicos`), Portfólio (`/prestador/portfolio`), Mensagens (`/prestador/mensagens`), Avaliações (`/prestador/avaliacoes`).
4. **Equipe Help (Administração):** Moderação de Denúncias (`/admin`), Contas (`/admin/contas`), Categorias (`/admin/categorias`), Conteúdo (`/admin/conteudo`).

> **Fora da primeira versão (evoluções futuras):** agendamento com calendário em tempo real, pagamento intermediado no app e orçamento formal.

---

## Regras Críticas de Negócio e Privacidade (LGPD)

- **Privacidade no chat:** telefone e endereço residencial nunca são expostos automaticamente nas conversas nem nos perfis públicos.
- **Avaliação vinculada a serviço concluído:** somente clientes com registro `service_records` em status `COMPLETED` podem avaliar (1 a 5 estrelas), garantindo **exatamente uma avaliação por atendimento** via constraint `UNIQUE(service_record_id)` no PostgreSQL.
- **Preço médio como referência:** todos os preços cadastrados deixam claro que o valor final varia conforme escopo, materiais e deslocamento.
- **Autorização de portfólio:** publicação de fotos/vídeos requer confirmação de autorização de imagem pelo prestador.

---

## Identidade Visual (Redesign Help Aldeia)

- **Verde Floresta Escuro (Navbar / Sidebar / Títulos):** `#0F2A1A`
- **Verde Primário (Hero / Botões / Destaques):** `#1F4D2E`
- **Verde Folha (Ícone / Hover):** `#2E6A3E`
- **Creme Acolhedor (Fundo principal):** `#F4F1E6`
- **Areia (Superfícies secundárias / Chat recebido / Pills):** `#E8E5D3`
- **Sálvia Suave (Badges Ativo / Prestador):** `#DDE8D2`
- **Dourado (CTA principal / Estrelas / Subtítulo ALDEIA):** `#D4B051`

---

## Como Rodar Localmente

### 1. Banco de Dados (PostgreSQL + PostGIS)
```bash
cp .env.example .env
docker compose up -d postgres
```

### 2. Backend (Java + Spring Boot)
Pré-requisitos: JDK 21+ e Maven 3.9+ (ou `docker compose --profile full up --build`).
```bash
cd backend
mvn spring-boot:run
```
- API base: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Healthcheck: `http://localhost:8080/api/v1/health`

### 3. Frontend Web (React.js + Vite)
Pré-requisitos: Node.js 20+ e npm.
```bash
cd site
npm install
npm run dev
```
- Acesso web: `http://localhost:5173`

### 4. Aplicativo Mobile (Kotlin + Compose Multiplatform)
Pré-requisitos: Android Studio Ladybug+ com JDK 21 e Android SDK 35.
- Abra a pasta `app/` no Android Studio e execute o módulo `androidApp`.
