# NICE 본인인증 중계 서버

NICE 본인인증 API의 콜백을 처리하기 위한 중계 서버입니다. 고정 IP가 필요하므로 별도 백엔드 서버로 구축합니다.

## 프로젝트 구조

```
algoboni-nice-backend/
├── server.js          # Express 서버 (NICE 콜백 처리)
├── package.json       # 의존성 관리
├── Dockerfile         # Cloud Run 배포용
├── README.md          # 이 파일
├── .gitignore
└── .dockerignore
```

## 배포 옵션

### 1. Cloud Run (권장) ⭐

**장점:**
- 서버리스 (사용한 만큼만 과금)
- 고정 IP 할당 가능
- 자동 스케일링
- 간단한 배포

**배포 방법:**

```bash
# 1. Google Cloud 프로젝트 설정
gcloud config set project algoboni-3a66a

# 2. Docker 이미지 빌드 및 배포
gcloud run deploy algoboni-nice-backend \
  --source . \
  --region asia-northeast3 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars FIREBASE_SERVICE_ACCOUNT_JSON="$(cat path/to/serviceAccountKey.json)"

# 3. 고정 IP 할당 (Cloud NAT 사용)
# Cloud Console에서 VPC 네트워크 > Cloud NAT 설정 필요
```

**고정 IP 설정:**
1. Cloud Console > VPC 네트워크 > Cloud NAT 생성
2. Cloud Run 서비스에 VPC 커넥터 연결
3. Cloud NAT에 고정 IP 할당
4. NICE 관리자 페이지에 고정 IP 등록

### 2. Compute Engine (VM 인스턴스)

**장점:**
- 완전한 제어 가능
- 고정 IP 직접 할당

**배포 방법:**

```bash
# 1. VM 인스턴스 생성 (고정 IP 포함)
gcloud compute instances create algoboni-nice-backend \
  --zone=asia-northeast3-a \
  --machine-type=e2-micro \
  --image-family=cos-stable \
  --image-project=cos-cloud \
  --address=YOUR_STATIC_IP

# 2. 서버 코드 배포 및 실행
# (Docker 또는 직접 Node.js 실행)
```

### 3. App Engine

**장점:**
- 완전 관리형 서비스
- 고정 IP 할당 가능

**배포 방법:**

```bash
# app.yaml 파일 생성 후
gcloud app deploy
```

## 로컬 개발

```bash
# 1. 의존성 설치
npm install

# 2. 환경 변수 설정
cp .env.example .env
# .env 파일 편집

# 3. 서버 실행
npm run dev
```

## 환경 변수

`.env` 파일을 생성하여 다음 변수들을 설정하세요:

- `FIREBASE_SERVICE_ACCOUNT_KEY`: Firebase 서비스 계정 키 파일 경로
- `FIREBASE_SERVICE_ACCOUNT_JSON`: Firebase 서비스 계정 JSON (문자열)
- `NICE_API_KEY`: NICE API 키
- `NICE_API_URL`: NICE API URL
- `PORT`: 서버 포트 (기본값: 8080)

## API 엔드포인트

### POST /api/nice/callback

NICE 서버에서 호출하는 콜백 엔드포인트입니다.

**요청 본문:**
```json
{
  "token": "인증토큰",
  "name": "이름",
  "birthDate": "생년월일 (YYYYMMDD)",
  "gender": "성별 (M/F)",
  "mobileNo": "휴대폰번호",
  "userId": "사용자 ID (선택)",
  "ci": "연계정보 (선택)",
  "di": "중복가입 확인정보 (선택)"
}
```

**응답:**
```json
{
  "success": true,
  "message": "Identity verification processed successfully",
  "data": {
    "verified": true,
    "userId": "user-id"
  }
}
```

### GET /health

서버 상태 확인 엔드포인트입니다.

## NICE 관리자 페이지 설정

1. 콜백 URL 등록: `https://your-server.com/api/nice/callback`
2. 고정 IP 등록: 서버의 고정 IP 주소
3. CI/DI 연계제공신청서 제출 (필요한 경우)

## 비용

- **Cloud Run**: 트래픽이 적으면 거의 무료 (월 무료 할당량 있음)
- **Compute Engine**: e2-micro 기준 약 $7/월 + 네트워크 비용
- **App Engine**: 사용량 기반 과금

## 관련 프로젝트

- **앱 프로젝트**: `/Users/hangyeolryu/Documents/projects/algoboni_app`
- **Firebase 프로젝트**: `algoboni-3a66a`

