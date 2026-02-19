# 🚀 No-code SQL — 구동 및 운영 준비 가이드

---

## 1️⃣ 필수 준비 항목

### ✅ Node.js 설치
- **Node.js v18 이상** 필요 (ES Module 사용)
- 다운로드: https://nodejs.org/
- 설치 확인: `node -v`, `npm -v`

### ✅ OpenAI API Key (필수 🔑)
- **용도**: 자연어 → SQL 변환 (GPT-4o-mini 모델 사용)
- **발급 방법**:
  1. https://platform.openai.com/ 접속
  2. 회원가입 / 로그인
  3. API Keys 메뉴에서 키 생성
  4. 결제 수단 등록 필요 (사용량 기반 과금)
- **예상 비용**: GPT-4o-mini 기준 질문 1건당 약 $0.001~$0.005 (매우 저렴)
- **설정 방법**: `server/.env` 파일 생성 후 아래 내용 입력:
  ```
  OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx
  PORT=3001
  ```

---

## 2️⃣ 환경 설정 파일

### `server/.env` 파일 생성 (필수)
`.env.example`을 복사하여 `.env` 파일을 만듭니다:

```bash
# server 폴더에서 실행
cp .env.example .env
```

| 환경변수 | 필수 | 설명 | 예시 |
|---|---|---|---|
| `OPENAI_API_KEY` | ✅ 필수 | OpenAI API 키 | `sk-proj-xxxx...` |
| `PORT` | 선택 | 서버 포트 (기본값: 3001) | `3001` |

---

## 3️⃣ 의존성 설치 및 실행

### 서버 (Backend)
```bash
cd server
npm install
npm run dev     # 개발 모드 (nodemon, 자동 재시작)
# 또는
npm start       # 프로덕션 모드
```
- 실행 후 확인: http://localhost:3001/api/health

### 클라이언트 (Frontend)
```bash
cd client
npm install
npm run dev     # 개발 모드 (Vite, http://localhost:5173)
# 또는
npm run build   # 프로덕션 빌드 (dist/ 폴더 생성)
```

### 실행 순서
1. **서버 먼저** 실행 (`server/` → `npm run dev`)
2. **클라이언트** 실행 (`client/` → `npm run dev`)
3. 브라우저에서 http://localhost:5173 접속

---

## 4️⃣ 데이터베이스 관련

### 데모 모드 (기본 제공 — 추가 준비 불필요)
- 서버 시작 시 **SQLite 데모 DB**가 자동 생성됩니다 (`server/demo.db`)
- 데모 테이블: `factories`, `products`, `sales`, `defects`
- 제조업 샘플 데이터가 미리 입력되어 있어 즉시 테스트 가능

### 외부 DB 연결 시 (선택)
실제 회사 DB를 연결하려면 아래 정보가 필요합니다:

| DB 종류 | 필요한 정보 |
|---|---|
| **MySQL** | host, port (기본 3306), database, user, password |
| **PostgreSQL** | host, port (기본 5432), database, user, password |
| **SQLite** | 파일 경로 |

> ⚠️ **보안 권장**: 외부 DB 연결 시 **읽기 전용(SELECT만 가능한) 계정**을 생성하여 사용하세요.

---

## 5️⃣ 기술 스택 요약

| 구분 | 기술 | 버전 |
|---|---|---|
| Frontend | Vue 3 + Vite | 3.5.x / 7.3.x |
| UI | Tailwind CSS | 4.x |
| 차트 | Chart.js + vue-chartjs | 4.5.x |
| HTTP 클라이언트 | Axios | 1.13.x |
| Backend | Node.js + Express | 4.21.x |
| AI | OpenAI API (gpt-4o-mini) | 4.77.x |
| DB 드라이버 | better-sqlite3, mysql2, pg | — |
| 환경변수 | dotenv | 16.x |

---

## 6️⃣ 포트 정리

| 서비스 | 포트 | 비고 |
|---|---|---|
| Backend (Express) | `3001` | `.env`의 PORT로 변경 가능 |
| Frontend (Vite dev) | `5173` | 개발 서버, `/api` 요청은 3001로 프록시 |

---

## 7️⃣ 프로덕션 배포 시 추가 고려 사항

- [ ] **도메인 & SSL 인증서** — HTTPS 적용
- [ ] **리버스 프록시** — Nginx 또는 Caddy로 프론트/백엔드 통합
- [ ] **프론트엔드 빌드** — `npm run build` 후 `dist/` 폴더를 정적 서빙
- [ ] **환경변수 관리** — `.env` 파일 대신 서버 환경변수 또는 시크릿 매니저 사용
- [ ] **PM2 또는 Docker** — 서버 프로세스 관리 및 자동 재시작
- [ ] **OpenAI API 사용량 모니터링** — https://platform.openai.com/usage 에서 확인

---

## 📋 체크리스트 (최소 구동)

- [ ] Node.js v18+ 설치됨
- [ ] OpenAI API Key 발급 완료
- [ ] `server/.env` 파일 생성 및 API Key 입력
- [ ] `server/` 폴더에서 `npm install` 완료
- [ ] `client/` 폴더에서 `npm install` 완료
- [ ] 서버 실행 → 클라이언트 실행 → 브라우저 접속

> 💡 **최소한으로 필요한 것**: **Node.js**와 **OpenAI API Key** 단 2가지만 준비하면 바로 구동할 수 있습니다!
