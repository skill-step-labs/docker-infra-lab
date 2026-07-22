# 실습 가이드

아래 순서로 진행하면 Docker 경험을 체계적으로 쌓을 수 있습니다. 각 항목을 끝낼 때마다 [interview-notes.md](interview-notes.md)에 한 줄 요약해도 좋습니다.

## Day 1 — 이미지와 컨테이너

- [ ] `docker compose up --build`로 전체 스택을 띄운다.
- [ ] 브라우저에서 `http://localhost:8080` 접속 후 **API 호출 / 방문 기록**을 눌러 본다.
- [ ] `docker compose ps`로 health 상태가 `healthy`인지 확인한다.
- [ ] `docker compose logs -f api`로 부팅 로그를 읽는다.
- [ ] `apps/api/Dockerfile`을 읽고, deps / runtime 스테이지가 왜 나뉘었는지 설명한다.

도전:

```bash
# API만 단독 빌드
docker build -t lab-api ./apps/api
docker run --rm -p 3000:3000 lab-api
# → DB/Redis 없어서 실패하는지 관찰 (의존성 이해)
```

## Day 2 — Compose 네트워킹과 볼륨

- [ ] `docker compose exec api sh`로 컨테이너에 들어가 `wget -qO- http://db:5432` 등 내부 DNS를 실험한다.
- [ ] `pgdata` 볼륨이 있어서 `down` 후 `up`해도 visit count가 유지되는지 확인한다.
- [ ] `docker compose down -v` 후 데이터가 초기화되는지 확인한다.
- [ ] `.env`에서 `GATEWAY_PORT=18080`으로 바꿔 포트 매핑을 바꿔 본다.

## Day 3 — 캐시 · 헬스체크 · 프록시

- [ ] `/api/info`를 연속 호출해 `cache: miss` → `hit` 전환을 확인한다.
- [ ] `docker compose stop redis` 후 `/readyz`가 503이 되는지 본다. (다시 `start redis`)
- [ ] `docker/nginx/nginx.conf`에서 `/api/` 라우팅 규칙을 읽고, 왜 `proxy_pass` 뒤에 path가 없는지 설명한다.
- [ ] gateway를 거치지 않고 `docker compose port api 3000`으로 직접 노출해 본다. (포트 추가 후)

## Day 4 — 모니터링

- [ ] `http://localhost:9090/targets`에서 `api` job이 UP인지 확인한다.
- [ ] Grafana(`http://localhost:3001`)에 로그인하고 **Docker Infra Lab API** 대시보드를 연다.
- [ ] 웹에서 버튼을 여러 번 눌러 RPS / latency 그래프가 움직이는지 본다.
- [ ] `curl http://localhost:8080/metrics | head`로 histogram 메트릭 이름을 확인한다.

## Day 5 — CI와 이미지 최적화

- [ ] `.github/workflows/ci.yml`을 읽고 job 3개(test / build / smoke)의 역할을 정리한다.
- [ ] GitHub에 푸시한 뒤 Actions가 초록인지 확인한다. (또는 `act`로 로컬 실행)
- [ ] `docker images`로 api 이미지 크기를 본다.
- [ ] `apps/api/Dockerfile`에서 `npm install --omit=dev`를 빼고 빌드해 크기 차이를 비교한다.

## 확장 아이디어

- API에 `Dockerfile.dev` + bind mount로 hot reload
- `docker compose`에 `profiles: [monitoring]`으로 Prometheus/Grafana 선택 기동
- GHCR에 이미지 push (`docker/login-action` + `push: true`)
- `traefik` 또는 Caddy로 gateway 교체
- k8s용 최소 Deployment/Service 매니페스트 추가
