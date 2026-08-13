# 브랜딩 기획 캘린더

채용 브랜딩 채널(사람인/잡코리아, 잡플래닛, 링크드인, 인스타그램, 그리팅 등) 콘텐츠 일정을
달력 형식으로 관리하는 정적 웹앱입니다. 빌드 과정 없이 HTML/CSS/JS만으로 동작하므로
GitHub Pages에 바로 올릴 수 있습니다.

## 주요 기능

- 월별 캘린더 보기 (이전/다음 달 이동, 오늘로 이동)
- 날짜 클릭 시 해당 날짜에 여러 개의 콘텐츠 항목 등록 가능
  - 채널 선택 (사람인/잡코리아, 잡플래닛, 링크드인, 인스타그램, 그리팅, 기타)
  - 제목, 텍스트 메모
  - 이미지 (파일 업로드 또는 이미지 URL)
  - 영상 URL (유튜브 등)
  - 참고 링크 URL
- 사이드바 아이디어 메모장 (자유 메모 추가/삭제)
- 데이터 내보내기(JSON) / 불러오기 — 백업 및 다른 브라우저·기기로 이전 시 사용
- 반응형 레이아웃 (모바일에서도 사용 가능)

## 데이터는 어디에 저장되나요?

이 사이트는 서버가 필요 없는 **정적 사이트**입니다. 저장 방식은 두 가지 모드로 동작합니다.

### 기본값: 이 브라우저에만 저장 (Firebase 설정 전)

`firebase-config.js`를 아직 설정하지 않았다면, 입력한 모든 내용(캘린더 항목, 메모)은
**현재 사용 중인 브라우저의 localStorage**에만 저장됩니다. 상단의 배지가
**"💾 이 브라우저에만 저장됨"** 으로 표시됩니다.

- 같은 브라우저·같은 기기에서는 새로고침해도 데이터가 유지됩니다.
- 다른 브라우저, 다른 기기(휴대폰 등), 시크릿 모드에서는 **데이터가 보이지 않습니다.**
- 브라우저 저장공간(캐시/사이트 데이터)을 지우면 데이터도 함께 삭제됩니다.
- 여러 기기에서 보고 싶다면 상단 **"내보내기"** 버튼으로 JSON 파일을 저장해두고,
  다른 기기에서 **"불러오기"**로 불러오는 방식으로 수동 이전할 수 있습니다.

### 여러 기기에서 실시간으로 같은 내용 보기 (Firebase 연동)

무료로 제공되는 Google Firebase(Firestore)를 연결하면, 노트북에서 입력한 내용이
휴대폰이나 다른 컴퓨터에도 실시간으로 그대로 보입니다. 상단 배지가
**"🔗 실시간 동기화 중"** 으로 바뀌면 정상적으로 연결된 것입니다.

**1) Firebase 프로젝트 만들기**
1. https://console.firebase.google.com 접속 후 구글 계정으로 로그인
2. **프로젝트 추가** 클릭 → 프로젝트 이름 입력 (예: `branding-calendar`) → 계속
3. Google Analytics 사용 여부는 꺼도 무방 → **프로젝트 만들기**

**2) Firestore 데이터베이스 켜기**
1. 왼쪽 메뉴에서 **빌드 → Firestore Database** 클릭
2. **데이터베이스 만들기** 클릭 → 위치는 한국과 가까운 `asia-northeast3 (서울)` 추천 → **테스트 모드에서 시작** 선택 → 사용 설정
3. 상단 **규칙(Rules)** 탭으로 이동해서 아래 내용으로 전체 교체 후 **게시**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /brandingCalendar/{document=**} {
         allow read, write: if true;
       }
     }
   }
   ```
   > ⚠️ 이 규칙은 로그인 없이 **누구나 이 사이트 주소만 알면 읽고 쓸 수 있게** 허용합니다.
   > 별도 로그인 기능이 없는 간단한 내부용 도구이기 때문에 채택한 방식이니,
   > 민감한 개인정보나 대외비 자료는 캘린더에 직접 넣지 않는 것을 권장합니다.

**3) 웹 앱 등록하고 설정값 복사하기**
1. 프로젝트 개요 옆 톱니바퀴 아이콘 → **프로젝트 설정** 클릭
2. **내 앱** 섹션에서 웹 아이콘(`</>`) 클릭 → 앱 닉네임 입력(아무거나 가능) → **앱 등록**
3. 화면에 나오는 `firebaseConfig = { apiKey: "...", ... }` 값을 그대로 복사

**4) 사이트에 설정값 붙여넣기**
저장소의 `firebase-config.js` 파일을 열고, 복사한 값으로 아래 부분을 교체한 뒤 커밋합니다.

```js
window.FIREBASE_CONFIG = {
  apiKey: "복사한 값",
  authDomain: "복사한 값",
  projectId: "복사한 값",
  storageBucket: "복사한 값",
  messagingSenderId: "복사한 값",
  appId: "복사한 값",
};
```

저장 후 1~2분 기다렸다가 사이트를 새로고침하면 상단 배지가 **"🔗 실시간 동기화 중"** 으로
바뀌고, 이후로는 어느 기기에서 입력하든 실시간으로 서로 반영됩니다.
(기존에 브라우저에만 저장돼 있던 내용은 자동으로 옮겨지지 않으니, 필요하면 연동 전에
**"내보내기"** 로 백업해두고 연동 후 **"불러오기"** 로 다시 넣어주세요.)

이미지는 Firestore 문서 용량 제한(약 1MB) 때문에 업로드 시 500KB 이하로 제한되어
있습니다. 더 큰 이미지는 이미지 URL(예: 구글 드라이브 공유링크, 이미지 호스팅 링크 등)을
사용해주세요.

## GitHub Pages로 배포하는 방법

1. GitHub에서 새 저장소(Repository)를 만듭니다. (예: `branding-calendar`)
2. 이 폴더 안의 모든 파일(`index.html`, `style.css`, `app.js`, `.nojekyll`, `README.md`)을
   저장소에 업로드합니다.
   - GitHub 웹사이트에서 "Add file → Upload files"로 드래그 앤 드롭해도 되고,
   - git을 사용한다면 아래처럼 진행합니다.

   ```bash
   cd branding-calendar
   git init
   git add .
   git commit -m "Initial commit: 브랜딩 기획 캘린더"
   git branch -M main
   git remote add origin https://github.com/[내계정]/branding-calendar.git
   git push -u origin main
   ```

3. 저장소 페이지에서 **Settings → Pages**로 이동합니다.
4. **Build and deployment** 항목에서 Source를 **"Deploy from a branch"**로 선택합니다.
5. Branch를 **main**, 폴더를 **/(root)**로 선택하고 **Save**를 누릅니다.
6. 1~2분 후 `https://[내계정].github.io/branding-calendar/` 주소로 접속하면 사이트가 열립니다.

## 로컬에서 미리보기

인터넷에 올리기 전에 내 컴퓨터에서 먼저 확인하고 싶다면:

```bash
cd branding-calendar
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000` 접속.
(단순히 `index.html` 파일을 더블클릭해서 열어도 대부분 동작하지만,
일부 브라우저의 보안 정책 때문에 로컬 서버로 여는 것을 권장합니다.)

## 폴더 구조

```
branding-calendar/
├── index.html          # 페이지 구조
├── style.css           # 디자인 (아로마티카 톤에 맞춘 세이지그린 · 크림 팔레트)
├── app.js              # 캘린더 로직, 데이터 저장/불러오기, Firebase 동기화
├── firebase-config.js  # 실시간 동기화용 Firebase 설정값 (선택 사항)
├── .nojekyll            # GitHub Pages에서 Jekyll 처리를 건너뛰기 위한 파일
└── README.md
```

## 커스터마이징 팁

- 채널 목록이나 색상은 `app.js` 상단의 `CHANNEL_COLORS` 객체와
  `index.html`의 `<select id="entryChannel">` 옵션을 함께 수정하면 됩니다.
- 색상 톤은 `style.css` 상단의 `:root` 변수(`--sage`, `--cream`, `--accent` 등)에서
  한 번에 바꿀 수 있습니다.
