> **⚠️ 개발 중 — 사용 금지**  
> 이 확장 기능은 현재 개발 중이며 안정성이 보장되지 않습니다. 중요한 작업이나 프로덕션 환경에서 사용하지 마십시오. 테스트는 항상 백업된 환경에서만 진행하고, 발견된 문제는 로그(Chrome DevTools 콘솔 포함)와 함께 보고해 주세요.
>
> **⚠️ Work in Progress — Do Not Use**  
> This extension is under active development and is not guaranteed to be stable. Do not use it for critical or production work. Run tests only in backed-up environments and report any issues with logs (including Chrome DevTools console).

After Effects CEP 확장 기능 — 자동화 및 워크플로우 향상을 위한 패널입니다.  
After Effects CEP extension for automation and workflow enhancement.

## 설치 / Installation

1. AETOMATE 폴더 전체를 다음 위치에 복사합니다:  
    - **Windows**: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\`  
    - **Mac**: `/Library/Application Support/Adobe/CEP/extensions/`

2. 디버깅 모드 활성화:  
    - **Windows**(레지스트리 편집):
    ```
    HKEY_CURRENT_USER\Software\Adobe\CSXS.11
    PlayerDebugMode = "1" (String)
    ```
    - **Mac**(터미널 실행):
    ```bash
    defaults write com.adobe.CSXS.11 PlayerDebugMode 1
    ```

3. After Effects 재시작  
4. After Effects에서: Window > Extensions > AETOMATE

1. Copy the entire AETOMATE folder to:  
    - **Windows**: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\`  
    - **Mac**: `/Library/Application Support/Adobe/CEP/extensions/`

2. Enable debugging mode:  
    - **Windows** (registry):
    ```
    HKEY_CURRENT_USER\Software\Adobe\CSXS.11
    PlayerDebugMode = "1" (String)
    ```
    - **Mac** (Terminal):
    ```bash
    defaults write com.adobe.CSXS.11 PlayerDebugMode 1
    ```

3. Restart After Effects  
4. Access: Window > Extensions > AETOMATE

## 개발 / Development

이 확장은 CEP(Common Extensibility Platform)를 사용합니다: 패널 UI는 HTML/CSS/JavaScript, After Effects 연동은 ExtendScript(JSX)로 구성됩니다.  
This extension uses CEP (Common Extensibility Platform): the panel UI is built with HTML/CSS/JavaScript and AE integration uses ExtendScript (JSX).

### 디버깅 / Debugging

1. Chrome을 열고: `http://localhost:9222`에 접속  
2. AETOMATE 항목을 클릭하여 Chrome DevTools 열기  
3. Console 탭에서 에러 및 로그 확인

1. Open Chrome and go to: `http://localhost:9222`  
2. Click the AETOMATE entry to open Chrome DevTools  
3. Check the Console tab for errors and logs

### 파일 구조 / File Structure

AETOMATE/
├── .debug                 # 디버그 구성  
├── CSXS/
│   └── manifest.xml       # 확장 매니페스트  
├── index.html             # 메인 패널 HTML  
├── css/
│   └── styles.css         # 패널 스타일  
├── js/
│   ├── cep-bridge.js      # CEP ↔ ExtendScript 브리지  
│   └── main.js            # 패널 로직  
├── jsx/
│   └── hostscript.jsx     # After Effects 스크립트  
└── lib/
     └── CSInterface.js     # Adobe CEP 라이브러리

AETOMATE/
├── .debug                 # Debug configuration  
├── CSXS/
│   └── manifest.xml       # Extension manifest  
├── index.html             # Main panel HTML  
├── css/
│   └── styles.css         # Panel styles  
├── js/
│   ├── cep-bridge.js      # CEP–ExtendScript bridge  
│   └── main.js            # Main panel logic  
├── jsx/
│   └── hostscript.jsx     # After Effects scripts  
└── lib/
     └── CSInterface.js     # Adobe CEP library

## 기능 / Features

- 빠른 액션 패널  
- ExtendScript 통합  
- 현대적인 CEP 패널 UI

- Quick Actions panel  
- ExtendScript integration  
- Modern CEP panel interface

## 요구사항 / Requirements

- After Effects CC 2020 이상  
- CEP 11.0 이상

- After Effects CC 2020 or later  
- CEP 11.0+

## 라이선스 / License

MIT
