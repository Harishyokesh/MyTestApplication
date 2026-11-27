# Locust Load Testing Strategy (500 Concurrent Students)

> **Note:** Capacity for 500 concurrent users is **not** claimed until you run this load test against your target hardware and MySQL configuration and observe acceptable latency and zero errors.

## 1. Test Scenario

`locustfile.py` simulates 500 students executing the real exam lifecycle:
1. `POST /api/auth/login`
2. `POST /api/student/exams/{id}/start` (fetches shuffled questions/options once)
3. `PUT /api/student/attempts/{id}/answer` (saves 1 question every 2–6 seconds)
4. `POST /api/student/attempts/{id}/submit` (finalizes and grades atomically)

## 2. Running Headless (500 Users, Ramp-up 25/sec)

```bash
cd C:\Resume\ExamPortal\backend
.venv\Scripts\locust.exe -f ..\load_tests\locustfile.py --host=http://127.0.0.1:8000 --headless -u 500 -r 25 -t 5m
```

## 3. Target Acceptance Criteria

- **Error rate:** < 0.5% (0% on `/answer` and `/submit`)
- **p95 response time (`/answer`):** < 300 ms
- **p95 response time (`/start`, `/submit`):** < 1000 ms
- **MySQL `Threads_connected`:** Below `max_connections` (recommend `max_connections = 300+` when running 4 uvicorn workers with `DB_POOL_SIZE=20`, `DB_MAX_OVERFLOW=30`).
