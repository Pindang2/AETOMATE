(function (global) {
  const hasCEP = typeof window.__adobe_cep__ !== "undefined";
  const hasCSInterface = typeof global.CSInterface !== "undefined";

  console.log("CEP Bridge initializing...");
  console.log("hasCEP:", hasCEP);
  console.log("hasCSInterface:", hasCSInterface);

  const csInterface = hasCSInterface ? new global.CSInterface() : null;

  if (csInterface) {
    console.log("CSInterface created successfully");
    console.log("Extension ID:", csInterface.getExtensionID());

    // Load JSX file on startup
    const extensionPath = csInterface.getSystemPath("extension");
    const jsxPath = extensionPath + "/jsx/hostscript.jsx";
    console.log("Loading JSX file from:", jsxPath);

    try {
      csInterface.evalScript(`$.evalFile("${jsxPath}")`, function (result) {
        console.log("JSX file loaded:", result);
      });
    } catch (e) {
      console.warn("Failed to load JSX via CSInterface.evalScript:", e);
    }
  }

  const bridge = {
    isCEPAvailable: hasCEP,
    evalScript(script, callback) {
      if (!hasCEP) {
        console.warn("CEP runtime is not available; running in browser preview.");
        if (callback) {
          callback("CEP runtime unavailable.");
        }
        return;
      }

      try {
        global.__adobe_cep__.evalScript(script, callback);
      } catch (error) {
        console.error("Failed to execute ExtendScript", error);
        if (callback) {
          callback(String(error));
        }
      }
    },
    executeJSX(script, callback) {
      // Executes a potentially mutating JSX snippet. The caller should obtain user confirmation.
      if (!hasCEP) {
        console.warn("CEP runtime is not available; running in browser preview.");
        if (callback) callback("CEP runtime unavailable.");
        return;
      }

      try {
        global.__adobe_cep__.evalScript(script, (result) => {
          if (callback) callback(result);
        });
      } catch (error) {
        console.error("Failed to execute JSX snippet", error);
        if (callback) callback(String(error));
      }
    },
    collectContext(callback) {
      if (!hasCEP) {
        if (callback) callback(JSON.stringify({ error: "CEP unavailable" }));
        return;
      }
      try {
        // Ensure the host script has been loaded, then call the helper
        global.__adobe_cep__.evalScript("typeof aetomate_collectContext === 'function' ? aetomate_collectContext() : JSON.stringify({ error: 'missing_helper' })", (result) => {
          if (callback) callback(result);
        });
      } catch (error) {
        console.error("collectContext error", error);
        if (callback) callback(JSON.stringify({ error: String(error) }));
      }
    },
    makeBackup(callback) {
      if (!hasCEP) {
        if (callback) callback("CEP unavailable");
        return;
      }
      try {
        global.__adobe_cep__.evalScript("typeof aetomate_makeBackup === 'function' ? aetomate_makeBackup() : 'missing_helper'", (result) => {
          if (callback) callback(result);
        });
      } catch (error) {
        console.error("makeBackup error", error);
        if (callback) callback(String(error));
      }
    },
    saveProject(callback) {
      if (!hasCEP) {
        if (callback) callback("CEP unavailable");
        return;
      }
      try {
        global.__adobe_cep__.evalScript("typeof aetomate_saveProject === 'function' ? aetomate_saveProject() : 'missing_helper'", (result) => {
          if (callback) callback(result);
        });
      } catch (error) {
        console.error("saveProject error", error);
        if (callback) callback(String(error));
      }
    },
    // Convenience wrapper for arbitrary evaluated snippets that are intended to be executed
    // after confirmation. This simply forwards to the CEP evalScript API.
    runSnippet(snippet, callback) {
      if (!hasCEP) {
        if (callback) callback("CEP unavailable");
        return;
      }
      try {
        global.__adobe_cep__.evalScript(snippet, (result) => {
          if (callback) callback(result);
        });
      } catch (err) {
        console.error("runSnippet error", err);
        if (callback) callback(String(err));
      }
    },
    agentExecute(script, callback) {
      if (!hasCEP) {
        if (callback) callback("CEP unavailable (Browser Mode)");
        return;
      }
      // Escape double quotes and backslashes for the eval string
      const escaped = script.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
      const call = `aetomate_agentExecute("${escaped}")`;

      try {
        global.__adobe_cep__.evalScript(call, (result) => {
          if (callback) callback(result);
        });
      } catch (err) {
        console.error("agentExecute error", err);
        if (callback) callback("Bridge Error: " + String(err));
      }
    },
    revealExtensionFolder() {
      if (!csInterface) {
        console.error("CSInterface not available");
        return false;
      }

      try {
        // Get extension path using CSInterface
        const systemPath = csInterface.getSystemPath("extension");
        console.log("Extension path:", systemPath);

        // Try to open in file explorer
        if (systemPath) {
          csInterface.openURLInDefaultBrowser("file:///" + systemPath);
          return true;
        }
      } catch (error) {
        console.error("Error opening folder:", error);
      }

      return false;
    },
    addEventListener(name, handler) {
      if (!csInterface) {
        return () => undefined;
      }

      csInterface.addEventListener(name, handler);
      return () => csInterface.removeEventListener(name, handler);
    },
    dispatchEvent(name, data = {}) {
      if (!csInterface) {
        return false;
      }

      const event = new CSEvent(name, "APPLICATION");
      event.data = data;
      csInterface.dispatchEvent(event);
      return true;
    },
    // Simple logger helper that also dispatches an event to the host app.
    notify(message) {
      try {
        console.log("AETOMATE.notify:", message);
        this.dispatchEvent("aetomate.notify", { message });
      } catch (e) {
        console.warn("notify failed", e);
      }
    },
  };

  global.AETOMATE = Object.assign({}, global.AETOMATE, { bridge });

  if (hasCEP) {
    document.documentElement.classList.add("cep-enabled");
  }
})(window);

