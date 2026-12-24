<p align="center">
  <img src="assets/GWorks.png" width="76" height="76" alt="">
</p>
<h1 align="center">GWorks</h1>

<p align="center">
  오늘 할 일은 대시보드에 적고, 며칠에 걸친 업무는 프로젝트 보드에서 관리하세요.<br>
  macOS와 Windows에서 계정 없이 사용할 수 있습니다. 문서와 첨부파일은 선택한 로컬 폴더에 저장됩니다.
</p>

## 다운로드

**v0.1.2** · 설치 파일에는 앱 실행에 필요한 구성 요소가 포함되어 있습니다.

| 운영체제 | 설치 파일 | 설치 방법 |
| --- | --- | --- |
| macOS 13 이상 · Apple Silicon | **[Mac용 DMG 받기](https://github.com/smuHyuns/GWorks/releases/download/v0.1.2/GWorks-0.1.2-mac-arm64.dmg)** | DMG를 열고 GWorks를 응용 프로그램 폴더로 옮기세요. |
| macOS 13 이상 · Intel | **[Intel Mac용 DMG 받기](https://github.com/smuHyuns/GWorks/releases/download/v0.1.2/GWorks-0.1.2-mac-x64.dmg)** | DMG를 열고 GWorks를 응용 프로그램 폴더로 옮기세요. |
| Windows · x64 | **[Windows용 EXE 받기](https://github.com/smuHyuns/GWorks/releases/download/v0.1.2/GWorks-0.1.2-windows-x64.exe)** | EXE를 실행하고 설치할 폴더를 고르세요. |

[릴리스 노트](https://github.com/smuHyuns/GWorks/releases/tag/v0.1.2) · [SHA-256 체크섬](https://github.com/smuHyuns/GWorks/releases/download/v0.1.2/SHA256SUMS.txt) · [소스에서 실행하기](#소스에서-실행하기)

> [!NOTE]
> Mac 버전은 로컬 서명만 적용했고 Apple 공증을 받지 않았습니다. Windows 설치 파일은 서명되지 않았습니다. 운영체제가 실행을 제한하거나 경고를 표시할 수 있습니다.

## 오늘 할 일 추가하기

대시보드의 **오늘 할 일**에 짧은 메모를 적고 `Enter`를 누르세요. 끝낸 항목을 체크하면 완료 개수가 바로 바뀝니다. 달력에서 날짜를 먼저 고르면 그날의 할 일을 추가할 수 있습니다.

![대시보드에서 지도 초안 인쇄하기를 추가하고 완료해 오늘 할 일이 3개 중 2개 완료로 바뀌는 과정](docs/images/today.gif)

## 프로젝트 진행률 확인하기

왼쪽에서 프로젝트를 선택하고 업무 카드를 열어 보세요. **상태**를 **진행 중**에서 **완료**로 바꾸면 카드가 완료 열로 이동합니다. 아래 예시에서는 서울 산책 지도 프로젝트의 업무 다섯 개 중 세 개가 끝나 진행률이 40%에서 60%로 올라갑니다.

![서울 산책 지도 보드에서 북촌 산책 코스 정리를 완료하고 진행률을 확인하는 과정](docs/images/board.gif)

상세 화면에서 **하위 업무**로 작업을 나누고 **첨부**에서 관련 파일을 함께 보관하세요. 왼쪽 위 GWorks 로고를 누르면 대시보드로 돌아갑니다.

## 설명 블록을 한 번에 편집하기

상단의 달 아이콘으로 다크 모드를 켠 뒤 업무를 전체 페이지로 열었습니다. 아래에서는 오전 산책 코스를 적은 세 블록을 한꺼번에 복제합니다.

![다크 모드로 전환한 뒤 업무 설명의 소제목과 두 문단을 모두 선택해 복제하는 과정](docs/images/blocks.gif)

- 설명 안에서 `⌘ A` 또는 `Ctrl + A`를 누르면 모든 블록이 선택됩니다. 일부만 선택하려면 원하는 문단에 걸쳐 드래그하세요.
- 선택 메뉴에서 **복사**, **복제**, **삭제**를 누르거나 화살표로 순서를 바꿀 수 있습니다. `Esc`를 누르면 선택을 해제합니다.

_세 GIF는 예시 프로젝트로 GWorks를 직접 실행한 화면입니다. 파란 원은 클릭 위치를 보여줍니다. 처음 실행하면 빈 작업 공간이 열립니다._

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

## 소스에서 실행하기

Node.js 24 이상과 npm이 필요합니다. 프로젝트 폴더에서 아래 순서로 실행하세요.

```sh
git clone https://github.com/smuHyuns/GWorks.git
cd GWorks
npm ci
npm start
```

## 테스트 및 패키징

`npm test`는 임시 폴더를 사용해 SQLite 트랜잭션, 폴더 복사, ZIP 호환성, 첨부파일 복원 등을 검증합니다. `npm run smoke`는 별도 프로필에서 실제 앱을 실행해 달력, 프로젝트 진행률, 검색 결과, 첨부 미리보기, 백업 복원과 종료 시 저장을 확인합니다.

`npm run benchmark`는 별도의 임시 작업 공간에 프로젝트 100개, 업무와 할 일 5,000개, 문서 1,000개, 복원 지점을 만듭니다. 두 번 예열하고 9회 측정한 중앙값을 표시합니다. 저장소를 열고 읽는 시간, 대시보드 갱신, 프로젝트 목록 HTML 생성, 연속 검색을 각각 측정합니다. 화면 측정값에는 브라우저가 픽셀을 그리는 시간은 포함되지 않습니다.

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
