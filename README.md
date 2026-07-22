# Docker Infra Lab

프론트·백엔드·DB·캐시·리버스 프록시·모니터링까지 **Docker Compose로 한 번에 올려** 인프라 경험을 쌓는 랩입니다.

면접에서 자주 나오는 “Docker 써보셨나요?”에 대해, 단순 실행이 아니라 **이미지 빌드 / 멀티 스테이지 / healthcheck / 네트워크 / 볼륨 / CI 스모크 테스트**까지 말할 수 있게 구성했습니다.

## 스택

| 서비스 | 역할 |
| --- | --- |
| `gateway` (Nginx) | 단일 진입점. `/` → web, `/api` → api |
| `web` | 정적 프론트 (Nginx) |
| `api` | Node.js + Express, Postgres/Redis 연동, Prometheus metrics |
| `db` | Postgres 16 |
| `redis` | Redis 7 (짧은 TTL 캐시) |
| `prometheus` | API `/metrics` 스크레이프 |
| `grafana` | 대시보드 자동 프로비저닝 |

```text
브라우저 → :8080 gateway
              ├─ /        → web
              ├─ /api/*   → api → postgres / redis
              └─ /metrics → api ← prometheus ← grafana
```

## 빠른 시작

사전 요구: Docker Desktop (또는 Docker Engine + Compose v2)

```bash
cd docker-infra-lab
cp .env.example .env
docker compose up --build
```

| URL | 설명 |
| --- | --- |
| http://localhost:8080 | 웹 UI |
| http://localhost:8080/api/info | API + Redis 캐시 |
| http://localhost:8080/readyz | DB/Redis readiness |
| http://localhost:9090 | Prometheus |
| http://localhost:3001 | Grafana (`admin` / `admin`) |

중지:

```bash
docker compose down
```

볼륨(DB 데이터)까지 초기화:

```bash
docker compose down -v
```

## 이 랩에서 익히는 것

1. **Dockerfile (멀티 스테이지)** — `apps/api/Dockerfile`
2. **Compose 오케스트레이션** — 의존성, healthcheck, network, volume
3. **리버스 프록시** — Nginx upstream 라우팅
4. **관측성** — Prometheus metrics + Grafana 대시보드
5. **CI/CD** — 이미지 빌드 + compose smoke test (`.github/workflows/ci.yml`)

실습 체크리스트는 [docs/exercises.md](docs/exercises.md),  
쉬운 전체 설명 + 면접 Q&A 8개는 [docs/interview-notes.md](docs/interview-notes.md)를 참고하세요.

## 로컬 개발 (DB/Redis만 컨테이너)

앱은 호스트에서, 인프라만 Docker로:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up db redis
cd apps/api && npm install && npm run dev
```

## 자주 쓰는 명령

```bash
# 상태 / 로그
docker compose ps
docker compose logs -f api

# 이미지 크기 확인 (멀티 스테이지 효과)
docker images | grep docker-infra

# 컨테이너 안에서 네트워크 확인
docker compose exec api wget -qO- http://db:5432 || true
docker compose exec api wget -qO- http://redis:6379 || true

# 캐시 hit 확인
curl -s http://localhost:8080/api/info
curl -s http://localhost:8080/api/info   # 두 번째에 cache: "hit"
```

## 디렉터리 구조

```text
docker-infra-lab/
├── apps/
│   ├── api/          # Express API + multi-stage Dockerfile
│   └── web/          # 정적 프론트 + Nginx Dockerfile
├── docker/
│   ├── nginx/        # gateway 설정
│   ├── prometheus/
│   └── grafana/
├── docs/
├── .github/workflows/ci.yml
├── docker-compose.yml
└── docker-compose.dev.yml
```
