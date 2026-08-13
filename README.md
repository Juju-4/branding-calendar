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

이 사이트는 별도 서버나 데이터베이스가 없는 **완전 정적 사이트**입니다.
입력한 모든 내용(캘린더 항목, 메모)은 **현재 사용 중인 브라우저의 localStorage**에만 저장됩니다.

- 같은 브라우저·같은 기기에서는 새로고침해도 데이터가 유지됩니다.
- 다른 브라우저, 다른 기기, 시크릿 모드에서는 데이터가 보이지 않습니다.
- 브라우저 저장공간(캐시/사이트 데이터)을 지우면 데이터도 함께 삭제됩니다.
- 여러 사람이 함께 보거나 기기를 옮길 때는 상단의 **"내보내기"** 버튼으로 JSON
  파일을 저장해두고, 다른 기기에서 **"불러오기"**로 불러오는 방식으로 공유하세요.
- 이미지는 업로드 시 브라우저에 직접 저장되므로(약 1.2MB 이하 권장), 큰 이미지는
  이미지 URL(예: 구글 드라이브 공유링크, 이미지 호스팅 링크 등)을 사용하는 것을 권장합니다.

여러 팀원이 실시간으로 같은 데이터를 보고 싶다면, 추후 Firebase/Supabase 같은
간단한 백엔드를 붙이는 방식으로 확장할 수 있습니다.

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
├── index.html      # 페이지 구조
├── style.css        # 디자인 (아로마티카 톤에 맞춘 세이지그린 · 크림 팔레트)
├── app.js           # 캘린더 로직, 데이터 저장/불러오기
├── .nojekyll         # GitHub Pages에서 Jekyll 처리를 건너뛰기 위한 파일
└── README.md
```

## 커스터마이징 팁

- 채널 목록이나 색상은 `app.js` 상단의 `CHANNEL_COLORS` 객체와
  `index.html`의 `<select id="entryChannel">` 옵션을 함께 수정하면 됩니다.
- 색상 톤은 `style.css` 상단의 `:root` 변수(`--sage`, `--cream`, `--accent` 등)에서
  한 번에 바꿀 수 있습니다.
