# AETOMATE

After Effects CEP Extension for automation and workflow enhancement.

## Installation

1. Copy the entire `AETOMATE` folder to:
   - **Windows**: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\`
   - **Mac**: `/Library/Application Support/Adobe/CEP/extensions/`

2. Enable debugging mode:
   - **Windows**: Create/edit registry key:
     ```
     HKEY_CURRENT_USER\Software\Adobe\CSXS.11
     PlayerDebugMode = "1" (String)
     ```
   - **Mac**: Run in Terminal:
     ```bash
     defaults write com.adobe.CSXS.11 PlayerDebugMode 1
     ```

3. Restart After Effects

4. Access the extension via: **Window > Extensions > AETOMATE**

## Development

The extension uses CEP (Common Extensibility Platform) with:
- HTML/CSS/JavaScript for the panel UI
- ExtendScript (JSX) for After Effects integration

### Debugging

1. Open Chrome and navigate to: `http://localhost:9222`
2. Click on the AETOMATE extension to open Chrome DevTools
3. Check the Console tab for any errors or logs

### File Structure

```
AETOMATE/
├── .debug                 # Debug configuration
├── CSXS/
│   └── manifest.xml       # Extension manifest
├── index.html             # Main panel HTML
├── css/
│   └── styles.css         # Panel styles
├── js/
│   ├── cep-bridge.js      # CEP-ExtendScript bridge
│   └── main.js            # Main panel logic
├── jsx/
│   └── hostscript.jsx     # After Effects scripts
└── lib/
    └── CSInterface.js     # Adobe CEP library
```

## Features

- Quick Actions panel
- ExtendScript integration
- Modern CEP Panel interface

## Requirements

- After Effects CC 2020 or later
- CEP 11.0+

## License

MIT
