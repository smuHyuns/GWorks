<p align="center">
  <img src="assets/GWorks.png" width="96" alt="GWorks">
</p>

# GWorks

macOS와 Windows에서 사용하는 개인 프로젝트 관리 앱입니다. 계정이나 별도 서버 없이 업무와 첨부파일을 선택한 폴더에 저장합니다.

- 대시보드에서 오늘 할 일, 기한이 지난 업무, 진행률, 달력을 확인합니다.
- 보드와 목록에서 프로젝트, 하위 업무, 문서와 첨부파일을 관리합니다.
- 설명 편집기에서 블록을 드래그하거나 `⌘A` / `Ctrl+A`로 선택하고 복사, 잘라내기, 복제, 이동, 삭제할 수 있습니다.
- 상단 아이콘으로 라이트·다크 모드를 전환하고 로고를 누르면 대시보드로 돌아갑니다.

## 데이터 보관

처음 열면 빈 작업 공간이 생깁니다. **설정 및 백업 → 로컬 저장 폴더**에서 실제 경로를 확인하세요.
기본 위치는 운영체제의 앱 데이터 폴더 아래 `GWorks/data/gworks.sqlite`입니다.

| 환경 | 기본 파일 경로 |
| --- | --- |
| macOS | `~/Library/Application Support/GWorks/data/gworks.sqlite` |
| Windows | `%APPDATA%\GWorks\data\gworks.sqlite` |

업무, 문서, 이미지, 첨부파일은 하나의 SQLite 파일에 들어갑니다. 화면 모드와 마지막으로 열었던 화면 등 기기별 설정은 앱 프로필에 따로 저장합니다. `storage.json`은 선택한 폴더를 기억합니다. 파일과 ZIP 백업에는 별도 암호화가 적용되지 않으므로 개인 폴더에서 관리하세요.

### 저장 폴더 선택

1. **설정 및 백업 → 저장 폴더 변경**을 누르고 로컬 폴더를 고릅니다.
2. 비어 있는 폴더라면 **현재 데이터 복사** 또는 **빈 작업 공간 만들기**를 선택합니다.
3. 기존 `gworks.sqlite`가 있다면 **기존 데이터 열기**로 전환합니다. 원본은 남으며 두 데이터가 자동으로 합쳐지지 않습니다.

앱을 닫기 전에 상단의 **자동저장됨** 표시를 확인하세요. 기존 폴더를 찾을 수 없으면 앱에서 다시 선택할 수 있습니다.

### 기존 HTML에서 이전하기

기존 HTML 화면에서 **설정 및 백업 → ZIP으로 내보내기**를 선택합니다. 데스크톱 앱 첫 화면에서 **ZIP 백업 불러오기**를 누르거나 설정에서 ZIP 파일을 선택합니다. 항목 수를 확인한 뒤 진행하세요. 기존 형식의 `moa.json`과 첨부파일을 함께 읽습니다. 불러오기 직전의 데이터는 한 단계 되돌릴 수 있습니다.

### 다른 컴퓨터로 옮기기

앱을 완전히 종료한 후 `gworks.sqlite`를 다른 기기의 새 로컬 폴더에 복사하고, 새 기기의 **저장 폴더 변경**에서 해당 폴더를 엽니다. ZIP 백업을 사용해도 됩니다. 실시간 동기화 기능은 없으며, 두 컴퓨터에서 같은 파일을 동시에 편집하지 마세요. 파일 크기가 큰 경우에는 앱 종료 후 SQLite 파일 복사를 권장합니다.

## 개발 환경

Node.js 24 이상과 npm이 필요합니다. 처음 설치할 때만 Electron 및 개발 도구를 내려받습니다.

```sh
npm ci
npm test
npm run smoke
npm start
```

`npm test`는 임시 폴더를 사용해 SQLite 트랜잭션, 폴더 복사, ZIP 호환성, 첨부파일 복원 등을 검증합니다. `npm run smoke`는 별도 프로필에서 실제 Electron 앱의 첫 화면 로드와 종료 시 저장 절차를 확인합니다.

| 설치 프로그램 | 빌드 명령 |
| --- | --- |
| macOS Apple Silicon 및 Intel | `npm run dist:mac -- --arm64 --x64` |
| Windows x64 | `npm run dist:win` |

Mac용 DMG는 macOS에서 빌드하세요. 결과물은 `release/`에 생성됩니다. 기본 빌드는 Mac 로컬 서명을 사용합니다. Apple 공증과 Windows 배포용 서명 인증서는 포함하지 않습니다.

## 구성

- `src/main.cjs`에서 창, 파일 선택, 데이터 경로를 관리합니다.
- `src/preload.cjs`에서 화면이 사용할 수 있는 기능만 노출합니다.
- `src/store.cjs`에서 SQLite에 업무·파일을 저장하고 백업으로 전환합니다.
- `src/ui/`에 대시보드, 편집기, ZIP 처리와 화면 스타일이 있습니다.
- 저장소에 개인 DB, 백업, 첨부파일 폴더, 빌드 결과를 커밋하지 마세요.

[Pretendard](https://github.com/orioncactus/pretendard) 글꼴은 [SIL Open Font License 1.1](assets/Pretendard-LICENSE.txt)에 따라 포함했습니다.
