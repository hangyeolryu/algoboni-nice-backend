/**
 * NICE 본인인증 콜백 처리 중계 서버
 * 
 * 이 서버는 고정 IP를 가지고 있어야 하며, NICE 서버의 콜백을 받아
 * 토큰을 검증하고 Firebase에 결과를 저장합니다.
 * 
 * 배포 옵션:
 * 1. Cloud Run (권장) - 고정 IP 할당 가능, 서버리스
 * 2. Compute Engine - VM 인스턴스에 고정 IP 할당
 * 3. App Engine - 고정 IP 할당 가능
 */

const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
require('dotenv').config();

const app = express();

// 미들웨어 설정
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Firebase Admin 초기화
if (!admin.apps.length) {
  // 환경 변수에서 Firebase 서비스 계정 키 경로 또는 JSON 사용
  // 방법 1: 서비스 계정 키 파일 경로
  if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    const serviceAccount = require(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } 
  // 방법 2: 환경 변수로 직접 JSON 설정
  else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }
  // 방법 3: 기본 자격 증명 사용 (Cloud Run/Compute Engine에서)
  else {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
    });
  }
}

const db = admin.firestore();

/**
 * NICE 본인인증 콜백 엔드포인트
 * 
 * NICE 서버에서 POST 요청으로 호출됩니다.
 * 콜백 URL: https://your-server.com/api/nice/callback
 */
app.post('/api/nice/callback', async (req, res) => {
  console.log('🔐 NICE 본인인증 콜백 수신:', req.body);

  const { token, name, birthDate, gender, mobileNo, userId, ci, di } = req.body;

  // 필수 파라미터 검증
  if (!token) {
    console.error('❌ Missing required parameter: token');
    return res.status(400).json({
      success: false,
      message: 'Missing required parameter: token',
    });
  }

  try {
    // TODO: NICE API로 토큰 검증 요청
    // 실제 구현 시 NICE API의 토큰 검증 엔드포인트를 호출해야 합니다.
    // 예시:
    /*
    const axios = require('axios');
    const verificationResponse = await axios.post('https://niceapi.com/verify', {
      token: token,
      // 기타 필요한 파라미터
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.NICE_API_KEY}`
      }
    });
    
    if (!verificationResponse.data.success) {
      throw new Error('Token verification failed');
    }
    */

    const now = admin.firestore.Timestamp.now();

    // 인증 결과 데이터 구성
    const verificationData = {
      token,
      name: name || null,
      birthDate: birthDate || null,
      gender: gender || null,
      mobileNo: mobileNo || null,
      ci: ci || null, // 연계정보
      di: di || null, // 중복가입 확인정보
      verifiedAt: now,
      status: 'verified',
    };

    // userId가 제공된 경우 해당 사용자 문서에 저장
    if (userId) {
      const userRef = db.collection('users').doc(userId);
      const userDoc = await userRef.get();

      if (userDoc.exists) {
        await userRef.update({
          identityVerified: true,
          identityVerifiedAt: now,
          identityData: verificationData,
          updatedAt: now,
        });
        console.log(`✅ Identity verification saved for user: ${userId}`);
      } else {
        console.warn(`⚠️ User not found: ${userId}`);
      }
    }

    // 인증 결과를 별도 컬렉션에도 저장 (히스토리 관리용)
    await db.collection('identityVerifications').add({
      ...verificationData,
      userId: userId || null,
      createdAt: now,
    });

    console.log('✅ NICE 본인인증 처리 완료');

    // 성공 응답
    res.status(200).json({
      success: true,
      message: 'Identity verification processed successfully',
      data: {
        verified: true,
        userId: userId || null,
      },
    });
  } catch (error) {
    console.error('❌ NICE 본인인증 처리 중 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process identity verification',
      error: error.message,
    });
  }
});

/**
 * Health check 엔드포인트
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'NICE Identity Verification Backend',
    timestamp: new Date().toISOString(),
  });
});

/**
 * 서버 시작
 */
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🚀 NICE 본인인증 서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`📍 콜백 URL: http://localhost:${PORT}/api/nice/callback`);
});

module.exports = app;

