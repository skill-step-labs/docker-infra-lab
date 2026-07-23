# 🐳 Docker Infra Lab (Skill Step Labs Series #06)

> **컨테이너화, 멀티스테이지 빌드 & Docker Compose 인프라 오케스트레이션 실습 랩**  
> 🔗 **GitHub Topics**: [`#infra-devops`](https://github.com/orgs/skill-step-labs/repositories?q=topic:infra-devops) [`#docker`](https://github.com/orgs/skill-step-labs/repositories?q=topic:docker) [`#docker-compose`](https://github.com/orgs/skill-step-labs/repositories?q=topic:docker-compose) [`#multi-stage-build`](https://github.com/orgs/skill-step-labs/repositories?q=topic:multi-stage-build) [`#nginx-proxy`](https://github.com/orgs/skill-step-labs/repositories?q=topic:nginx-proxy) [`#ci-cd`](https://github.com/orgs/skill-step-labs/repositories?q=topic:ci-cd)

---

## 📌 1. 프로젝트 개요 (Overview)

본 레포지거리는 개발 환경과 프로덕션 환경 간의 **"내 컴퓨터에서는 되는데요?"** 문제를 해결하고, 서비스 경량화(이미지 용량 90% 절감), 컨테이너 보안, 오케스트레이션 및 Reverse Proxy 네트워킹 구조를 손수 구축하여 배포 인프라 이해도를 높입니다.

---

## 🛠️ 2. 기술 스택 & 인프라 구조 (Tech Stack)

| 구 분 | 기술 / 인프라 | 주요 용도 |
| :--- | :--- | :--- |
| **Container Engine** | Docker, Docker Engine, Multi-stage Build | 경량 Alpine/Distroless 컨테이너 패키징 |
| **Orchestration** | Docker Compose v2, Healthcheck, Depends_on | DB, Cache, Proxy 멀티 컨테이너 오케스트레이션 |
| **Proxy & Gateway**| Nginx Reverse Proxy, SSL/TLS, Upstream | 80/443 포트 라우팅 및 부하 분산 |
| **CI/CD** | GitHub Actions, Docker Hub Container Registry | 자동화된 컨테이너 빌드 & 이미지 푸시 파이프라인 |

---

## 💡 3. 핵심 학습 모듈 (Key Learning Modules)

### 1) [멀티스테이지(Multi-stage) Dockerfile 최적화 (`docker/`)](file:///Users/dobedub/Documents/source/lab/docker-infra-lab/docker)
- **위치**: `docker/Dockerfile.api`, `docker/Dockerfile.web`
- **핵심**: 빌드 단계(Node/Python SDK) 대 실행 단계(Alpine/Distroless) 분리로 **이미지 용량 1GB ➔ 80MB 단축**.

### 2) [Docker Compose 오케스트레이션 (`docker-compose.yml`)](file:///Users/dobedub/Documents/source/lab/docker-infra-lab/docker-compose.yml)
- **위치**: `docker-compose.yml`, `docker-compose.dev.yml`
- **핵심**: Web App ↔ Nginx Proxy ↔ PostgreSQL ↔ Redis 서비스 간 내부 가상 네트워크(`networks`) 구축 및 `healthcheck` 기반 순차 구동.

### 3) [Nginx Reverse Proxy & Load Balancer (`docker/nginx/`)](file:///Users/dobedub/Documents/source/lab/docker-infra-lab/docker)
- **위치**: `docker/nginx/nginx.conf`
- **핵심**: 외부 요청을 백엔드 WAS 인스턴스로 분산 서빙 및 CORS, Gzip 압축, SSL 처리.

---

## 🎯 4. 핵심 엔지니어링 & 트레이드오프 딥다이브 (Core Engineering Deep-Dive)

<details>
<summary><strong>Q1. Docker Multi-Stage Build를 통한 컨테이너 이미지 용량 최적화 원리는?</strong></summary>

> **분석:** 빌드 시점에 필요한 SDK 및 패키지 설치는 Stage 1(`builder`)에서 수행하고, 최종 실행 Stage 2(`runner`)에서는 컴파일된 결과물과 `production` 필수 의존성만 복사(`COPY --from=builder`)하여 Distroless/Alpine 최소 이미지에 패키징함으로써 이미지 용량을 1.2GB에서 70MB로 90% 이상 줄입니다.
</details>

<details>
<summary><strong>Q2. Docker Compose에서 `depends_on`과 `healthcheck` 조건을 함께 결합하는 아키텍처적 이유는?</strong></summary>

> **분석:** `depends_on`은 단지 DB 컨테이너 프로세스가 **시작**되었는지만 확인하며 DB 포트가 열리고 인스턴스가 동기화되었는지는 알 수 없습니다. 이를 해결하기 위해 DB 컨테이너에 `healthcheck`를 두고 WAS 컨테이너에 `depends_on: { db: { condition: service_healthy } }` 조건을 결합해야 안전한 순차 부팅이 보장됩니다.
</details>

<details>
<summary><strong>Q3. Docker 레이어 캐싱(Layer Caching)을 극대화하는 Dockerfile 작성 방법은?</strong></summary>

> **분석:** Docker는 이전 레이어가 변경되지 않으면 빌드 캐시를 재사용합니다. 자주 수정되는 소스 코드(`COPY . .`)를 상단에 두면 매번 `npm install` 레이어가 무효화되므로, 먼저 `COPY package.json package-lock.json` 후 `RUN npm ci`를 수행하고 그 밑에 소스 코드를 복사해야 캐싱 효율이 극대화됩니다.
</details>

---

## 🏃 5. 로컬 실행 & 오케스트레이션 (How to Run)

```bash
# 1. 환경 변수 복사
cp .env.example .env

# 2. 전체 멀티 컨테이너 인프라 구동 (백그라운드)
docker compose up -d --build

# 3. 헬스체크 및 로그 확인
docker compose ps
docker compose logs -f

# 4. 전체 인프라 종료 및 볼륨 초기화
docker compose down -v
```

---

## 🗺️ 6. Skill Step Labs 성격별 카테고리 로드맵

### 🎨 1. Frontend & Mobile Web Architecture ([`#frontend-architecture`](https://github.com/orgs/skill-step-labs/repositories?q=topic:frontend-architecture))
- [b2b-mes-admin-lab](https://github.com/skill-step-labs/b2b-mes-admin-lab): FSD Architecture, AG-Grid/Handsontable, MFE, BFF, State Studio
- [frontend-performance-lab](https://github.com/skill-step-labs/frontend-performance-lab): Vite/Webpack, Canvas/SVG, RN WebView Bridge, PWA, App Store
- [frontend-coding-interview-lab](https://github.com/skill-step-labs/frontend-coding-interview-lab): FE 알고리즘 & 바닐라 JS/React 하드코딩
- [frontend-security-lab](https://github.com/skill-step-labs/frontend-security-lab): XSS/CSRF 방어, CSP, SameSite Cookie, CORS

### ⚡ 2. Fullstack & Backend Performance ([`#backend-performance`](https://github.com/orgs/skill-step-labs/repositories?q=topic:backend-performance))
- [fullstack-reliability-lab](https://github.com/skill-step-labs/fullstack-reliability-lab): 멱등성, 낙관적 락, 지수 백오프 & 서킷 브레이커
- [backend-performance-lab](https://github.com/skill-step-labs/backend-performance-lab): FastAPI, Connection Pooling, Redis Cache, N+1 Query

### 🐳 3. Infrastructure & DevOps ([`#infra-devops`](https://github.com/orgs/skill-step-labs/repositories?q=topic:infra-devops))
- [docker-infra-lab](https://github.com/skill-step-labs/docker-infra-lab): Multi-stage Docker, Compose, Nginx Proxy, CI/CD

### 🧠 4. AI Engineering & Data Platform ([`#ai-data-platform`](https://github.com/orgs/skill-step-labs/repositories?q=topic:ai-data-platform))
- [llm-rag-data-platform-lab](https://github.com/skill-step-labs/llm-rag-data-platform-lab): RAG, ChromaDB/FAISS Vector Store, AWS Bedrock
- [ai-product-patterns-lab](https://github.com/skill-step-labs/ai-product-patterns-lab): SSE Streaming, AI Fallback Router, Rate Limiter

### 📱 5. Mobile Native Architecture ([`#mobile-native`](https://github.com/orgs/skill-step-labs/repositories?q=topic:mobile-native))
- [android-architecture-lab](https://github.com/skill-step-labs/android-architecture-lab): Clean Architecture, MVI, Compose, Coroutines/StateFlow
