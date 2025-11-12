AETOMATE CEP Bridge
===================

This file documents the bridge helpers available on `window.AETOMATE.bridge`.

Methods:

- `isCEPAvailable` boolean
- `evalScript(script, callback)` - basic wrapper over CEP evalScript for read-only queries.
- `executeJSX(script, callback)` - executes a snippet; caller should confirm before running mutating actions.
- `runSnippet(snippet, callback)` - alias to execute arbitrary snippets.
- `collectContext(callback)` - calls ExtendScript `aetomate_collectContext()` and returns JSON string.
- `makeBackup(callback)` - calls `aetomate_makeBackup()` to create a timestamped backup of the project file.
- `saveProject(callback)` - calls `aetomate_saveProject()` to save the active project.
- `revealExtensionFolder()` - opens extension folder via CSInterface.
- `notify(message)` - logs and dispatches a `aetomate.notify` event.

Usage examples are in `js/main.js`.
