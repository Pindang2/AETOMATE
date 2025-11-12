(function () {
  const bridge = window.AETOMATE?.bridge;
  const statusLog = document.getElementById("status");
  const statusIndicator = document.getElementById("status-indicator");
  const agentForm = document.getElementById("agent-form");
  const promptInput = document.getElementById("prompt-input");
  const logStream = document.getElementById("log-stream");
  const btnReload = document.getElementById("btn-reload");
  const btnCollectContext = document.getElementById("btn-collect-context");
  const btnMakeBackup = document.getElementById("btn-make-backup");
  const btnSaveProject = document.getElementById("btn-save-project");
  const btnOpenFolder = document.getElementById("btn-open-folder");
  const btnRunHandshake = document.getElementById("btn-run-handshake");
  const contextSnapshot = document.getElementById("context-snapshot");
  const apiCards = Array.from(document.querySelectorAll(".api-card"));
  const API_CONFIG_KEY = "aetomate.apiConfig";

  const loadApiConfig = () => {
    try {
      const raw = localStorage.getItem(API_CONFIG_KEY) || "{}";
      return JSON.parse(raw);
    } catch (e) {
      return {};
    }
  };

  const saveApiConfig = (cfg) => {
    try {
      localStorage.setItem(API_CONFIG_KEY, JSON.stringify(cfg));
    } catch (e) {
      console.warn("Failed to save API config", e);
    }
  };

  const apiConfig = loadApiConfig();

  const now = () => new Date().toLocaleTimeString();

  const updateStatusLog = (message) => {
    const nextLine = `[${now()}] ${message}`;
    statusLog.textContent = `${nextLine}\n${statusLog.textContent}`.trim();
  };

  const setIndicator = (state, label) => {
    if (!statusIndicator) {
      return;
    }
    statusIndicator.dataset.state = state;
    statusIndicator.textContent = label;
  };

  const appendLogMessage = (role, content) => {
    const item = document.createElement("div");
    item.className = `log-stream__item log-stream__item--${role}`;

    const label = document.createElement("span");
    label.className = "log-stream__label";
    label.textContent = role === "user" ? "User" : "Agent";

    const bubble = document.createElement("div");
    bubble.className = "log-stream__bubble";
    bubble.textContent = content;

    item.appendChild(label);
    item.appendChild(bubble);
    logStream.appendChild(item);
    logStream.scrollTop = logStream.scrollHeight;
  };

  const initializeIndicator = () => {
    if (!bridge || !bridge.isCEPAvailable) {
      setIndicator("standalone", "Standalone preview");
      updateStatusLog("CEP runtime unavailable. Panel running in standalone preview mode.");
      return;
    }

    setIndicator("connected", "MCP connected");
    updateStatusLog("Connected to After Effects CEP runtime.");
  };

  const toggleApiCard = (card) => {
    const active = card.dataset.active === "true";
    const nextState = !active;
    card.dataset.active = String(nextState);
    const stateLabel = card.querySelector(".api-state");
    if (stateLabel) {
      stateLabel.textContent = nextState ? "Enabled" : "Disabled";
    }
    const apiName = card.dataset.api ?? "custom";
    updateStatusLog(`${nextState ? "Enabled" : "Disabled"} ${apiName} connector.`);
    // persist active state
    apiConfig[apiName] = apiConfig[apiName] || {};
    apiConfig[apiName].enabled = nextState;
    saveApiConfig(apiConfig);
  };

  const hydrateApiCards = () => {
    apiCards.forEach((card) => {
      const name = card.dataset.api;
      const cfg = apiConfig[name] || {};
      card.dataset.active = cfg.enabled ? "true" : "false";
      const endpoint = card.querySelector('.api-endpoint');
      const model = card.querySelector('.api-model');
      const key = card.querySelector('.api-key');
      if (endpoint && cfg.endpoint) endpoint.value = cfg.endpoint;
      if (model && cfg.model) model.value = cfg.model;
      if (key && cfg.key) key.value = cfg.key;
      const stateLabel = card.querySelector('.api-state');
      if (stateLabel) stateLabel.textContent = cfg.enabled ? 'Enabled' : 'Disabled';
    });
  };

  // Send prompt to provider (minimal payloads). Responses are appended to the log.
  const sendToProvider = (providerName, cfg, promptText) => {
    appendLogMessage('agent', `Sending to ${providerName}...`);
    if (providerName === 'openai') {
      const body = {
        model: cfg.model || 'gpt-4o-mini',
        messages: [{ role: 'user', content: promptText }],
        max_tokens: 1500,
      };
      fetch(cfg.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.key}`,
        },
        body: JSON.stringify(body),
      }).then(r => r.json()).then(json => {
        appendLogMessage('agent', `OpenAI response:\n${JSON.stringify(json, null, 2)}`);
      }).catch(err => appendLogMessage('agent', `OpenAI request failed: ${err}`));
    } else if (providerName === 'ollama') {
      const body = { model: cfg.model, prompt: promptText };
      fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).then(r => r.json()).then(json => {
        appendLogMessage('agent', `Ollama response:\n${JSON.stringify(json, null, 2)}`);
      }).catch(err => appendLogMessage('agent', `Ollama request failed: ${err}`));
    } else if (providerName === 'claude') {
      const body = { model: cfg.model, messages: [{ role: 'user', content: promptText }] };
      fetch(cfg.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.key}`,
        },
        body: JSON.stringify(body),
      }).then(r => r.json()).then(json => {
        appendLogMessage('agent', `Claude response:\n${JSON.stringify(json, null, 2)}`);
      }).catch(err => appendLogMessage('agent', `Claude request failed: ${err}`));
    } else if (providerName === 'google') {
      fetch(cfg.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.key}`,
        },
        body: JSON.stringify({ prompt: promptText }),
      }).then(r => r.json()).then(json => {
        appendLogMessage('agent', `Google response:\n${JSON.stringify(json, null, 2)}`);
      }).catch(err => appendLogMessage('agent', `Google request failed: ${err}`));
    } else if (providerName === 'grok') {
      fetch(cfg.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.key}`,
        },
        body: JSON.stringify({ prompt: promptText, model: cfg.model }),
      }).then(r => r.json()).then(json => {
        appendLogMessage('agent', `Grok response:\n${JSON.stringify(json, null, 2)}`);
      }).catch(err => appendLogMessage('agent', `Grok request failed: ${err}`));
    } else {
      appendLogMessage('agent', `Unknown provider: ${providerName}`);
    }
  };

  const hydrateSnapshot = (entries) => {
    if (!contextSnapshot) {
      return;
    }

    const fields = Array.from(contextSnapshot.querySelectorAll("dd"));
    fields.forEach((field) => {
      const key = field.previousElementSibling?.textContent;
      if (!key) {
        return;
      }
      const normalized = key.toLowerCase();
      const nextValue = entries[normalized];
      if (typeof nextValue !== "undefined") {
        field.textContent = nextValue;
      }
    });
  };

  const requestHandshake = () => {
    if (!bridge || typeof bridge.evalScript !== "function") {
      updateStatusLog("Bridge unavailable. Unable to reach ExtendScript runtime.");
      appendLogMessage("agent", "ExtendScript bridge offline. Please confirm After Effects is running.");
      return;
    }

    updateStatusLog("Verifying ExtendScript bridge...");
    bridge.evalScript("aetomate_hello()", (result) => {
      if (!result || result === "undefined") {
        updateStatusLog("Handshake succeeded but no message was returned.");
        appendLogMessage("agent", "Connected to After Effects. Ready for safe automation.");
        return;
      }

      updateStatusLog("ExtendScript handshake complete.");
      appendLogMessage("agent", result);
    });
  };

  const handlePromptSubmit = (event) => {
    event.preventDefault();
    const prompt = promptInput.value.trim();
    if (!prompt) {
      return;
    }

    appendLogMessage("user", prompt);
    promptInput.value = "";
    updateStatusLog("Captured user intent. Preparing MCP planning pass.");

    if (!bridge || typeof bridge.evalScript !== "function") {
      appendLogMessage("agent", "Awaiting CEP connection. Once connected, the agent will plan the JSX execution path.");
      return;
    }

    bridge.evalScript("aetomate_hello()", (result) => {
      const reply = result && result !== "undefined"
        ? `${result}\nNext step: gather comp + layer context via evalscript.`
        : "Handshake received. Ready to collect project context.";
      appendLogMessage("agent", reply);
      hydrateSnapshot({
        "active composition": "Pending context sync",
        "selected layers": "Fetching...",
        "frame rate": "Fetching...",
        "project path": "Fetching...",
      });
      // After handshake, dispatch prompt to first enabled provider
      const enabledProviders = Object.keys(apiConfig).filter(k => apiConfig[k] && apiConfig[k].enabled);
      if (enabledProviders.length === 0) {
        appendLogMessage('agent', 'No provider enabled. Enable and configure a model in the API Connectors panel.');
        return;
      }

      const provider = enabledProviders[0];
      const cfg = apiConfig[provider];
      if (!cfg || !cfg.endpoint) {
        appendLogMessage('agent', `Provider ${provider} is enabled but missing endpoint or credentials.`);
        return;
      }

      sendToProvider(provider, cfg, prompt);
    });
  };

  const bindUi = () => {
    apiCards.forEach((card) => {
      card.addEventListener("click", (e) => {
        // avoid toggling when interacting with inputs/buttons inside the card
        if (e.target.closest('.api-settings')) return;
        toggleApiCard(card);
      });

      // Save config button
      const saveBtn = card.querySelector('.save-api-config');
      if (saveBtn) {
        saveBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const name = card.dataset.api;
          apiConfig[name] = apiConfig[name] || {};
          const endpoint = card.querySelector('.api-endpoint')?.value || '';
          const model = card.querySelector('.api-model')?.value || '';
          const key = card.querySelector('.api-key')?.value || '';
          apiConfig[name].endpoint = endpoint;
          apiConfig[name].model = model;
          apiConfig[name].key = key;
          // Auto-enable connector when user saves a valid endpoint
          apiConfig[name].enabled = true;
          card.dataset.active = 'true';
          const stateLabel = card.querySelector('.api-state');
          if (stateLabel) stateLabel.textContent = 'Enabled';
          saveApiConfig(apiConfig);
          updateStatusLog(`Saved config for ${name}`);
        });
      }
      const testBtn = card.querySelector('.test-api-config');
      if (testBtn) {
        testBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const name = card.dataset.api;
          const cfg = apiConfig[name] || {};
          if (!cfg.endpoint) {
            appendLogMessage('agent', `No endpoint configured for ${name}`);
            return;
          }
          appendLogMessage('agent', `Testing ${name} connector...`);
          // send a short connectivity probe
          const probePrompt = 'Hello from AETOMATE connectivity probe.';
          sendToProvider(name, cfg, probePrompt);
        });
      }
    });

    hydrateApiCards();

    agentForm?.addEventListener("submit", handlePromptSubmit);

    btnReload?.addEventListener("click", () => {
      window.location.reload();
    });

    btnCollectContext?.addEventListener("click", () => {
      updateStatusLog("Requested context snapshot via evalscript.");
      appendLogMessage("agent", "Collecting project context...");
      bridge?.collectContext((raw) => {
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          appendLogMessage("agent", `Context collected:\n${JSON.stringify(parsed, null, 2)}`);
          hydrateSnapshot({
            "active composition": parsed.activeComposition || "None",
            "selected layers": parsed.selectedLayers || "0 layers",
            "frame rate": parsed.frameRate || "-",
            "project path": parsed.projectPath || "-",
          });
        } catch (e) {
          appendLogMessage("agent", `Failed to parse context: ${String(e)}`);
        }
      });
    });

  };

  // Additional UI handlers (outside bindUi)
  btnMakeBackup?.addEventListener("click", () => {
    updateStatusLog("Backup requested. Creating project backup...");
    appendLogMessage("agent", "Creating backup (this calls `aetomate_makeBackup` in ExtendScript).");
    bridge?.makeBackup((res) => {
      appendLogMessage("agent", `Backup result: ${res}`);
    });
  });

  btnSaveProject?.addEventListener("click", () => {
    updateStatusLog("Saving project via ExtendScript...");
    appendLogMessage("agent", "Invoking `aetomate_saveProject()` to persist the active project.");
    bridge?.saveProject((res) => {
      appendLogMessage("agent", `Save result: ${res}`);
    });
  });

  btnOpenFolder?.addEventListener("click", () => {
    const success = bridge?.revealExtensionFolder ? bridge.revealExtensionFolder() : false;
    updateStatusLog(success ? "Extension folder opened in file explorer." : "Unable to open extension folder. Verify CSInterface bridge.");
  });

  btnRunHandshake?.addEventListener("click", requestHandshake);

  // Start the panel
  initializeIndicator();
  bindUi();

})();
