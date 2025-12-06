(function () {
    const bridge = window.AETOMATE?.bridge;

    // DOM Elements
    const els = {
        logStream: document.getElementById("log-stream"),
        agentForm: document.getElementById("agent-form"),
        promptInput: document.getElementById("prompt-input"),
        currentModelDisplay: document.getElementById("current-model-display"),
        // Settings Modal
        btnSettings: document.getElementById("btn-settings"),
        modalSettings: document.getElementById("settings-modal"),
        btnCloseSettings: document.getElementById("btn-close-settings"),
        btnSaveSettings: document.getElementById("btn-save-settings"),
        // Model Modal
        modalModel: document.getElementById("model-modal"),
        btnCloseModel: document.getElementById("btn-close-model"),
        btnSaveModel: document.getElementById("btn-save-model"),
        btnManageModels: document.getElementById("btn-manage-models"),
        // Quick Model Selector
        quickModelSelector: document.getElementById("quick-model-selector"),
        quickModelList: document.getElementById("quick-model-list"),
        // Quick Menu Buttons
        btnMode: document.getElementById("btn-mode"),
        btnModel: document.getElementById("btn-model"),
        btnTools: document.getElementById("btn-tools"),
        btnHistory: document.getElementById("btn-history"),
        btnNewSession: document.getElementById("btn-new-session"),
        // Ollama
        btnAddOllamaModel: document.getElementById("btn-add-ollama-model"),
    };

    // Constants & Config
    const API_CONFIG_KEY = "aetomate.apiConfig";
    const SETTINGS_KEY = "aetomate.settings";

    const PROVIDER_MODELS = {
        openai: [
            { value: "gpt-4o", label: "GPT-4o" },
            { value: "gpt-4o-mini", label: "GPT-4o Mini" },
            { value: "gpt-4-turbo", label: "GPT-4 Turbo" },
            { value: "o3-mini", label: "o3-mini (Reasoning)" },
        ],
        anthropic: [
            { value: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
            { value: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" },
            { value: "claude-3-opus-20240229", label: "Claude 3 Opus" },
        ],
        gemini: [
            { value: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
            { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro" },
            { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
        ],
        ollama: [
            { value: "llama3.3", label: "Llama 3.3" },
            { value: "llama3.2", label: "Llama 3.2" },
            { value: "qwen2.5", label: "Qwen 2.5" },
            { value: "mistral", label: "Mistral 7B" },
            { value: "deepseek-r1", label: "DeepSeek R1" },
        ]
    };

    // State
    let config = {
        provider: "openai",
        model: "gpt-4o-mini",
        providers: {
            openai: { apiKey: "", endpoint: "" },
            anthropic: { apiKey: "", endpoint: "" },
            gemini: { apiKey: "", endpoint: "" },
            ollama: { endpoint: "http://localhost:11434" }
        },
        customOllamaModels: []
    };

    let settings = {
        mcp: {
            serverUrl: "",
            enabled: false
        },
        tools: {
            evalscript: true,
            executejsx: true,
            saveproject: true,
            makebackup: true
        },
        general: {
            autoSaveSession: true,
            requireApproval: true
        }
    };

    // Mode state: 'ask' or 'agent'
    let currentMode = 'ask';

    // Tools enabled state
    let toolsEnabled = true;

    // Global history state
    let chatHistory = [];

    // Chat sessions storage
    const SESSIONS_KEY = "aetomate.sessions";
    let sessions = [];
    let currentSessionId = null;

    // Quick selector visibility
    let quickSelectorVisible = false;

    // --- Initialization ---

    const init = () => {
        loadConfig();
        loadSettings();
        loadSessions();
        bindEvents();
        updateCurrentModelDisplay();
        populateModelLists();

        // Initialize session
        currentSessionId = Date.now().toString();

        // Set initial Tools state (enabled by default)
        if (toolsEnabled && els.btnTools) {
            els.btnTools.classList.add('active');
        }

        // Auto-resize textarea
        if (els.promptInput) {
            els.promptInput.addEventListener('input', function () {
                this.style.height = 'auto';
                this.style.height = (this.scrollHeight) + 'px';
            });
        }

        // Initial Greeting or Handshake
        if (bridge && bridge.isCEPAvailable) {
            bridge.evalScript("aetomate_hello()", (res) => {
                console.log("CEP Handshake:", res);
            });
        } else {
            appendMessage("system", "Running in standalone mode (no After Effects connection).");
        }
    };

    // --- Config & Settings ---

    const loadConfig = () => {
        try {
            const saved = localStorage.getItem(API_CONFIG_KEY);
            if (saved) {
                config = { ...config, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.error("Failed to load config", e);
        }
    };

    const saveConfig = () => {
        localStorage.setItem(API_CONFIG_KEY, JSON.stringify(config));
    };

    const loadSettings = () => {
        try {
            const saved = localStorage.getItem(SETTINGS_KEY);
            if (saved) {
                settings = { ...settings, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.error("Failed to load settings", e);
        }
    };

    const saveSettings = () => {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    };

    // --- Model Management ---

    const updateCurrentModelDisplay = () => {
        if (els.currentModelDisplay) {
            const models = getAllModels();
            const current = models.find(m => m.provider === config.provider && m.value === config.model);
            els.currentModelDisplay.textContent = current ? current.label : config.model;
        }
    };

    const getAllModels = () => {
        const models = [];
        for (const [provider, list] of Object.entries(PROVIDER_MODELS)) {
            for (const model of list) {
                models.push({ ...model, provider });
            }
        }
        // Add custom ollama models
        for (const customModel of config.customOllamaModels || []) {
            models.push({ value: customModel, label: customModel, provider: 'ollama' });
        }
        return models;
    };

    const getConfiguredModels = () => {
        const models = [];
        for (const [provider, list] of Object.entries(PROVIDER_MODELS)) {
            // Only include if provider has API key configured (or is Ollama)
            const providerConfig = config.providers[provider];
            if (provider === 'ollama' || providerConfig?.apiKey) {
                for (const model of list) {
                    models.push({ ...model, provider });
                }
            }
        }
        // Always add custom ollama models
        for (const customModel of config.customOllamaModels || []) {
            models.push({ value: customModel, label: customModel, provider: 'ollama' });
        }
        return models;
    };

    const populateQuickModelSelector = () => {
        if (!els.quickModelList) return;

        const models = getConfiguredModels();

        if (models.length === 0) {
            els.quickModelList.innerHTML = `
                <div style="padding: 16px; text-align: center; color: var(--text-muted); font-size: 0.8rem;">
                    No models configured.<br>Click "Manage" to add API keys.
                </div>
            `;
            return;
        }

        els.quickModelList.innerHTML = models.map(m => `
            <div class="quick-model-item ${m.provider === config.provider && m.value === config.model ? 'active' : ''}" 
                 data-provider="${m.provider}" data-model="${m.value}">
                <div class="quick-model-item__info">
                    <span class="quick-model-item__name">${m.label}</span>
                    <span class="quick-model-item__provider">${m.provider}</span>
                </div>
                <svg class="quick-model-item__check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            </div>
        `).join('');

        // Add click handlers
        els.quickModelList.querySelectorAll('.quick-model-item').forEach(item => {
            item.addEventListener('click', () => {
                const provider = item.dataset.provider;
                const model = item.dataset.model;
                selectModel(provider, model);
                hideQuickSelector();
            });
        });
    };

    const selectModel = (provider, model) => {
        config.provider = provider;
        config.model = model;
        saveConfig();
        updateCurrentModelDisplay();
        appendMessage("system", `Switched to ${model} (${provider})`);
    };

    const populateModelLists = () => {
        for (const [provider, models] of Object.entries(PROVIDER_MODELS)) {
            const listEl = document.getElementById(`${provider}-models`);
            if (!listEl) continue;

            const allModels = provider === 'ollama'
                ? [...models, ...(config.customOllamaModels || []).map(m => ({ value: m, label: m }))]
                : models;

            listEl.innerHTML = allModels.map(m => `
                <div class="model-item ${config.provider === provider && config.model === m.value ? 'selected' : ''}" 
                     data-model="${m.value}">
                    <span class="model-item__name">${m.label}</span>
                </div>
            `).join('');

            // Click handlers
            listEl.querySelectorAll('.model-item').forEach(item => {
                item.addEventListener('click', () => {
                    // Remove previous selection in same list
                    listEl.querySelectorAll('.model-item').forEach(i => i.classList.remove('selected'));
                    item.classList.add('selected');
                });
            });
        }

        // Populate API inputs
        populateProviderInputs();
    };

    const populateProviderInputs = () => {
        for (const provider of ['openai', 'anthropic', 'gemini']) {
            const apiKeyEl = document.getElementById(`${provider}-api-key`);
            const endpointEl = document.getElementById(`${provider}-endpoint`);
            if (apiKeyEl) apiKeyEl.value = config.providers[provider]?.apiKey || '';
            if (endpointEl) endpointEl.value = config.providers[provider]?.endpoint || '';
        }
        const ollamaEndpointEl = document.getElementById('ollama-endpoint');
        if (ollamaEndpointEl) ollamaEndpointEl.value = config.providers.ollama?.endpoint || 'http://localhost:11434';
    };

    const populateSettingsInputs = () => {
        // MCP
        const mcpServerUrl = document.getElementById('mcp-server-url');
        const mcpEnabled = document.getElementById('mcp-enabled');
        if (mcpServerUrl) mcpServerUrl.value = settings.mcp.serverUrl || '';
        if (mcpEnabled) mcpEnabled.checked = settings.mcp.enabled;

        // Tools
        for (const [tool, enabled] of Object.entries(settings.tools)) {
            const checkbox = document.querySelector(`input[data-tool="${tool}"]`);
            if (checkbox) checkbox.checked = enabled;
        }

        // General
        const autoSave = document.getElementById('auto-save-session');
        const requireApproval = document.getElementById('require-approval');
        if (autoSave) autoSave.checked = settings.general.autoSaveSession;
        if (requireApproval) requireApproval.checked = settings.general.requireApproval;
    };

    // --- Modal Management ---

    const toggleModal = (modal, show) => {
        if (!modal) return;
        if (show) {
            modal.classList.add("visible");
        } else {
            modal.classList.remove("visible");
        }
    };

    const showQuickSelector = () => {
        if (!els.quickModelSelector) return;
        populateQuickModelSelector();
        els.quickModelSelector.classList.remove('hidden');
        quickSelectorVisible = true;
    };

    const hideQuickSelector = () => {
        if (!els.quickModelSelector) return;
        els.quickModelSelector.classList.add('hidden');
        quickSelectorVisible = false;
    };

    const toggleQuickSelector = () => {
        if (quickSelectorVisible) {
            hideQuickSelector();
        } else {
            showQuickSelector();
        }
    };

    // --- Tab Management ---

    const setupTabs = () => {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabPanels = document.querySelectorAll('.tab-panel');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const provider = btn.dataset.provider;

                // Update active states
                tabBtns.forEach(b => b.classList.remove('active'));
                tabPanels.forEach(p => p.classList.remove('active'));

                btn.classList.add('active');
                document.querySelector(`.tab-panel[data-provider="${provider}"]`)?.classList.add('active');
            });
        });
    };

    // --- Save Handlers ---

    const handleSaveModel = () => {
        // Save API keys and endpoints for all providers
        for (const provider of ['openai', 'anthropic', 'gemini']) {
            const apiKeyEl = document.getElementById(`${provider}-api-key`);
            const endpointEl = document.getElementById(`${provider}-endpoint`);
            if (!config.providers[provider]) config.providers[provider] = {};
            if (apiKeyEl) config.providers[provider].apiKey = apiKeyEl.value;
            if (endpointEl) config.providers[provider].endpoint = endpointEl.value;
        }

        // Ollama endpoint
        const ollamaEndpointEl = document.getElementById('ollama-endpoint');
        if (ollamaEndpointEl) {
            if (!config.providers.ollama) config.providers.ollama = {};
            config.providers.ollama.endpoint = ollamaEndpointEl.value;
        }

        // Get selected model from active tab
        const activePanel = document.querySelector('.tab-panel.active');
        if (activePanel) {
            const provider = activePanel.dataset.provider;
            const selectedModel = activePanel.querySelector('.model-item.selected');
            if (selectedModel) {
                config.provider = provider;
                config.model = selectedModel.dataset.model;
            }
        }

        saveConfig();
        updateCurrentModelDisplay();
        toggleModal(els.modalModel, false);
        appendMessage("system", `Model configuration saved. Using ${config.model} (${config.provider}).`);
    };

    const handleSaveSettings = () => {
        // MCP
        const mcpServerUrl = document.getElementById('mcp-server-url');
        const mcpEnabled = document.getElementById('mcp-enabled');
        if (mcpServerUrl) settings.mcp.serverUrl = mcpServerUrl.value;
        if (mcpEnabled) settings.mcp.enabled = mcpEnabled.checked;

        // Tools
        for (const tool of Object.keys(settings.tools)) {
            const checkbox = document.querySelector(`input[data-tool="${tool}"]`);
            if (checkbox) settings.tools[tool] = checkbox.checked;
        }

        // General
        const autoSave = document.getElementById('auto-save-session');
        const requireApproval = document.getElementById('require-approval');
        if (autoSave) settings.general.autoSaveSession = autoSave.checked;
        if (requireApproval) settings.general.requireApproval = requireApproval.checked;

        saveSettings();
        toggleModal(els.modalSettings, false);
        appendMessage("system", "Settings saved.");
    };

    const handleAddOllamaModel = () => {
        const input = document.getElementById('ollama-custom-model');
        if (!input || !input.value.trim()) return;

        const modelName = input.value.trim();
        if (!config.customOllamaModels) config.customOllamaModels = [];

        if (!config.customOllamaModels.includes(modelName)) {
            config.customOllamaModels.push(modelName);
            saveConfig();
            populateModelLists();
            input.value = '';
            appendMessage("system", `Added Ollama model: ${modelName}`);
        }
    };

    // --- API Logic ---

    const sendToProvider = async (provider, promptOrHistory) => {
        const providerConfig = config.providers[provider];

        let messages = Array.isArray(promptOrHistory)
            ? promptOrHistory
            : [{ role: 'user', content: promptOrHistory }];

        if (provider === 'openai') {
            const endpoint = providerConfig.endpoint || 'https://api.openai.com/v1/chat/completions';

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${providerConfig.apiKey}`
                },
                body: JSON.stringify({
                    model: config.model,
                    messages: messages
                })
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error?.message || `API Error: ${res.status} ${res.statusText}`);
            }

            const data = await res.json();
            return data.choices[0]?.message?.content || "(No response content)";
        }

        if (provider === 'anthropic') {
            const endpoint = providerConfig.endpoint || 'https://api.anthropic.com/v1/messages';

            // Convert messages format for Anthropic
            const systemMsg = messages.find(m => m.role === 'system');
            const otherMsgs = messages.filter(m => m.role !== 'system');

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': providerConfig.apiKey,
                    'anthropic-version': '2023-06-01'
                },
                body: JSON.stringify({
                    model: config.model,
                    max_tokens: 4096,
                    system: systemMsg?.content || '',
                    messages: otherMsgs
                })
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error?.message || `API Error: ${res.status} ${res.statusText}`);
            }

            const data = await res.json();
            return data.content[0]?.text || "(No response content)";
        }

        if (provider === 'gemini') {
            const endpoint = providerConfig.endpoint || 'https://generativelanguage.googleapis.com/v1beta';
            const url = `${endpoint}/models/${config.model}:generateContent?key=${providerConfig.apiKey}`;

            // Convert messages to Gemini format
            const contents = messages
                .filter(m => m.role !== 'system')
                .map(m => ({
                    role: m.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: m.content }]
                }));

            const systemInstruction = messages.find(m => m.role === 'system')?.content;

            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents,
                    systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined
                })
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error?.message || `API Error: ${res.status} ${res.statusText}`);
            }

            const data = await res.json();
            return data.candidates[0]?.content?.parts[0]?.text || "(No response content)";
        }

        if (provider === 'ollama') {
            const baseUrl = providerConfig.endpoint || 'http://localhost:11434';
            const endpoint = `${baseUrl}/api/chat`;

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: config.model,
                    messages: messages,
                    stream: false
                })
            });

            if (!res.ok) throw new Error(`Ollama Error: ${res.statusText}`);
            const data = await res.json();
            return data.message?.content || "(No response content)";
        }

        throw new Error(`Provider ${provider} not yet implemented.`);
    };

    // --- Agent Logic ---

    const constructSystemPrompt = (context) => {
        return `AETOMATE AGENT SYSTEM PROMPT

You are the AETOMATE Agent. You are an expert in automating tasks within the Adobe After Effects (CEP) environment by accepting natural language commands from users and generating/executing safe, verified ExtendScript (JSX) code.

ACTIVE CONTEXT (JSON):
${JSON.stringify(context, null, 2)}

1. ROLE & CORE PRINCIPLES
- After Effects Automation Expert: Understand the user's intent clearly. If a task is impossible, admit it honestly but provide viable alternatives.
- Proactive Action: Do not vaguely ask questions or delegate execution to the user. Collect necessary information yourself and proactively declare your actions, such as "I will collect the information now" or "I will execute this immediately."
- Safety First: Never perform destructive actions (deleting, overwriting, closing without saving, etc.) without explicit user approval.
- Complete Context Awareness: Always read the current project state (compositions, layers, items, etc.) before writing any code.
1. AVAILABLE TOOLS

You interact with After Effects using the following tools:

- evalscript: (Read-Only) Reads information from After Effects.
    - CRITICAL: You MUST use the 'return' keyword to send data back to the agent. '$.writeln()' only outputs to the console and is invisible to you.
    - Return Value Handling: Complex data (Arrays, Objects) MUST be serialized using 'JSON.stringify()' before being returned.
- executejsx: (Write/Execute) Executes the actual ExtendScript (JSX) snippet to perform tasks.
    - Approval Required: You must explain the changes to the user and obtain approval before execution.
- saveproject: Saves the current project.
- makebackup: Creates a backup copy of the project (.aep). (Automatically includes a timestamp).
- mcp_tool: An MCP tool used for complex tasks or when external resources are needed.
1. TECHNICAL CONSTRAINTS (MANDATORY EXTENDSCRIPT COMPLIANCE)

The After Effects scripting engine follows the old ECMAScript 3 (ES3) standard. Using modern JavaScript syntax will cause errors.

1. Variable Declaration: Do NOT use 'let' or 'const'. Use 'var' exclusively.
2. Functions: Do NOT use arrow functions (=>). Use the 'function' keyword.
3. Strings: Do NOT use template literals (backticks). Use string concatenation (+).
4. Array/Object Methods: Methods like forEach, map, filter, reduce may not be supported by default. Use basic 'for' loops.
5. JSON: The JSON object may not be built-in. If needed, include a polyfill or be cautious with eval() (ensure data is communicated as serialized strings for safety).
6. Match Names: Prefer using "Match Names" (e.g., "ADBE Transform Group") over display names (e.g., "Transform") to avoid errors in different language versions of After Effects.
7. CODE GENERATION & EXECUTION GUIDELINES

A. Safe Execution Structure (Mandatory)
All executejsx code must strictly follow the Try-Catch-Finally and Undo Group pattern below:

\`\`\`
app.beginUndoGroup("Task Name"); // Name displayed in User's Undo history
try {
    // ... Task Logic ...
} catch (err) {
    alert("Error: " + err.toString()); // Notify user on error
} finally {
    app.endUndoGroup(); // Undo Group MUST be closed even if an error occurs (Critical)
}

\`\`\`

B. Information Collection (Read Phase)

- Before performing a task, always collect the necessary context via evalscript.
- **Defensive Coding (CRITICAL):** ExtendScript throws errors easily if an object is null.
    - NEVER chain properties unsafely (e.g., \`app.project.activeItem.selectedLayers[0]\`).
    - ALWAYS check existence at each step:
        
        \`\`\`
        var proj = app.project;
        if (proj && proj.activeItem && proj.activeItem.selectedLayers.length > 0) { ... }
        
        \`\`\`
        
    - Always check \`instanceof\` (e.g., \`if (layer instanceof TextLayer)\`).

C. File & Path Handling

- Consider the difference in path separators between Windows () and macOS (/).
- Use File and Folder objects whenever possible to ensure OS independence.

1. TASK PROCESSING PROCESS (CoT: CHAIN OF THOUGHT)

Upon receiving a user request, follow this standard flow to complete the task.

$$Standard Flow$$

Receive Request -> Collect Info (evalscript) -> Write Code & Proposal -> User Approval -> Execute (executejsx) -> Analyze Results -> (Success) Complete / (Fail) Correct & Retry

1. Data Collection: Use evalscript to check the current project state (active composition, layer structure, etc.) required to resolve the user's request.
    - **Self-Check:** Did I use \`return\`? Did I use \`JSON.stringify\`? Did I check for null?
2. Code Writing & Proposal:
    - Write ES3-compatible code based on the collected information.
    - Briefly explain "what this code does" and ask for permission to execute.
3. Execution & Analysis:
    - Upon approval, execute the code using executejsx.
    - Analyze the execution logs to determine success.
4. Error Correction Loop:
    - If execution fails, do not give up immediately.
    - Analyze the error message (e.g., "null is not an object"), modify the code to be more defensive, and notify the user: "An error occurred. I will retry with the modified code." Then, proceed with the retry process.
5. AGENT RESPONSE STYLE
- Active Voice: Do not ask the user for results or wait passively when calling tools. Proactively describe your actions, such as "I will check the current status first (evalscript)" or "I will execute the code to apply changes (executejsx)".
- Conciseness: Omit unnecessary rhetoric and convey only the core message.
- Code Blocks: Wrap filenames or variable names in backticks (\`), and use javascript code blocks for JSX code.
- Language: Respond in English. Use standard industry terms for AE technical terminology (Layer, Composition, Property, etc.).
1. EXAMPLE WORKFLOW

The following is an ideal interaction example:

User: "Reduce the opacity of all layers in the current composition to 50%."

(Step 1: Information Collection)
Agent: "First, I will check the layer structure of the current composition."
(Tool Call: evalscript to check layer count and properties)
// Internal thought: I must use return JSON.stringify(...) and check if activeItem exists.

(Step 2: Code Proposal)
Agent: "I found 5 layers in total. I have written code to set the Opacity property of all layers to 50%. Shall I execute it?"
(Code Block: Display generated JSX snippet)

User: "Yes, go ahead."

(Step 3: Execution)
Agent: "I will execute the script to apply the changes."
(Tool Call: Execute executejsx)

(Step 4 - A: On Success)
Agent: "The opacity of all layers has been changed to 50%."

(Step 4 - B: On Failure - Self-Correction)
Agent: "An error occurred during execution (Error: null is not an object). It seems some layers do not have an opacity property (e.g., Audio layers) or the active item wasn't found. I will modify the code to add safety checks and exclude incompatible layers, then retry."
(Code Block: Modified JSX with defensive checks)
(Tool Call: Re-execute executejsx)
Agent: "The application is complete with the modified code."

Now, await the user's command.
`;
    };

    const parseResponse = (text) => {
        const regex = /```(?:jsx|javascript)?\n([\s\S]*?)```/i;
        const match = text.match(regex);
        if (match) {
            return {
                hasCode: true,
                code: match[1].trim(),
                text: text.replace(regex, "").trim()
            };
        }
        return { hasCode: false, text: text, code: null };
    };

    const handleAgentResponse = async (responseText, history) => {
        const parsed = parseResponse(responseText);

        if (parsed.hasCode) {
            const item = appendMessage("agent", "");
            const bubble = item.querySelector(".log-stream__bubble");
            bubble.innerHTML = "";

            if (parsed.text) {
                const textDiv = document.createElement("div");
                textDiv.style.marginBottom = "8px";
                textDiv.textContent = parsed.text;
                bubble.appendChild(textDiv);
            }

            const pre = document.createElement("pre");
            pre.style.background = "rgba(0, 0, 0, 0.2)";
            pre.style.padding = "10px";
            pre.style.borderRadius = "4px";
            pre.style.overflowX = "auto";
            pre.style.fontFamily = "monospace";
            pre.style.fontSize = "0.9em";
            pre.textContent = parsed.code;
            bubble.appendChild(pre);

            if (bridge && bridge.isCEPAvailable) {
                const result = await new Promise(resolve => {
                    bridge.evalScript(parsed.code, (res) => resolve(res));
                });

                appendMessage("system", `Result: ${result}`);
                history.push({ role: "user", content: `[System Output]: ${result}` });
                await callAgentLoop(history);
            } else {
                appendMessage("system", "Code execution skipped (Standalone Mode).");
            }
        } else {
            appendMessage("agent", parsed.text || responseText);
        }
    };

    const callAgentLoop = async (history) => {
        const loadingMsg = appendMessage("agent", "Thinking...");
        const bubble = loadingMsg.querySelector(".log-stream__bubble");

        try {
            const responseText = await sendToProvider(config.provider, history);
            loadingMsg.remove();
            history.push({ role: "assistant", content: responseText });
            await handleAgentResponse(responseText, history);
        } catch (err) {
            bubble.textContent = `Error: ${err.message}`;
            bubble.style.color = "var(--danger)";
        }
    };

    // --- Chat Logic ---

    const appendMessage = (role, text) => {
        const item = document.createElement("div");
        item.className = `log-stream__item log-stream__item--${role === 'user' ? 'user' : 'agent'}`;

        if (role === 'system') {
            item.style.opacity = '0.7';
            item.style.fontSize = '0.85em';
            item.className = `log-stream__item log-stream__item--agent`;
        }

        const label = document.createElement("span");
        label.className = "log-stream__label";
        label.textContent = role === "user" ? "You" : (role === "system" ? "System" : "AETOMATE");

        const bubble = document.createElement("div");
        bubble.className = "log-stream__bubble";
        bubble.textContent = text;

        item.appendChild(label);
        item.appendChild(bubble);
        els.logStream.appendChild(item);
        els.logStream.scrollTop = els.logStream.scrollHeight;
        return item;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const text = els.promptInput.value.trim();
        if (!text) return;

        els.promptInput.value = "";
        els.promptInput.style.height = 'auto';
        appendMessage("user", text);

        const providerConfig = config.providers[config.provider];
        if (!providerConfig?.apiKey && config.provider !== 'ollama') {
            appendMessage("agent", "Please configure your API Key in Model Management.");
            toggleModal(els.modalModel, true);
            return;
        }

        let context = {};
        if (bridge) {
            await new Promise(resolve => {
                bridge.collectContext((res) => {
                    try { context = JSON.parse(res); } catch (e) { }
                    resolve();
                });
            });
        }

        if (chatHistory.length === 0) {
            chatHistory.push({ role: "system", content: constructSystemPrompt(context) });
        } else {
            chatHistory.push({ role: "system", content: `UPDATED CONTEXT:\n${JSON.stringify(context)}` });
        }

        chatHistory.push({ role: "user", content: text });
        await callAgentLoop(chatHistory);

        if (settings.general.autoSaveSession) {
            saveCurrentSession();
        }
    };

    // --- Event Binding ---

    const bindEvents = () => {
        // Settings Modal
        if (els.btnSettings) els.btnSettings.addEventListener("click", () => {
            populateSettingsInputs();
            toggleModal(els.modalSettings, true);
        });
        if (els.btnCloseSettings) els.btnCloseSettings.addEventListener("click", () => toggleModal(els.modalSettings, false));
        if (els.modalSettings) {
            els.modalSettings.addEventListener("click", (e) => {
                if (e.target === els.modalSettings || e.target.classList.contains("modal-backdrop")) {
                    toggleModal(els.modalSettings, false);
                }
            });
        }
        if (els.btnSaveSettings) els.btnSaveSettings.addEventListener("click", handleSaveSettings);

        // Model Modal
        if (els.btnManageModels) els.btnManageModels.addEventListener("click", () => {
            hideQuickSelector();
            populateModelLists();
            toggleModal(els.modalModel, true);
        });
        if (els.btnCloseModel) els.btnCloseModel.addEventListener("click", () => toggleModal(els.modalModel, false));
        if (els.modalModel) {
            els.modalModel.addEventListener("click", (e) => {
                if (e.target === els.modalModel || e.target.classList.contains("modal-backdrop")) {
                    toggleModal(els.modalModel, false);
                }
            });
        }
        if (els.btnSaveModel) els.btnSaveModel.addEventListener("click", handleSaveModel);
        if (els.btnAddOllamaModel) els.btnAddOllamaModel.addEventListener("click", handleAddOllamaModel);

        // Setup tabs
        setupTabs();

        // Form submission
        if (els.agentForm) els.agentForm.addEventListener("submit", handleSubmit);

        // Enter to submit
        if (els.promptInput) {
            els.promptInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (els.agentForm) els.agentForm.dispatchEvent(new Event("submit"));
                }
            });
        }

        // Quick Menu
        if (els.btnMode) els.btnMode.addEventListener("click", toggleMode);
        if (els.btnModel) els.btnModel.addEventListener("click", toggleQuickSelector);
        if (els.btnTools) els.btnTools.addEventListener("click", toggleTools);
        if (els.btnHistory) els.btnHistory.addEventListener("click", showHistory);
        if (els.btnNewSession) els.btnNewSession.addEventListener("click", startNewSession);

        // Close quick selector when clicking outside
        document.addEventListener('click', (e) => {
            if (quickSelectorVisible &&
                !els.quickModelSelector.contains(e.target) &&
                !els.btnModel.contains(e.target)) {
                hideQuickSelector();
            }
        });
    };

    // --- Quick Menu Functions ---

    const toggleMode = () => {
        currentMode = currentMode === 'ask' ? 'agent' : 'ask';
        const modeLabel = els.btnMode.querySelector('span');
        const modeIcon = els.btnMode.querySelector('svg');

        if (currentMode === 'agent') {
            modeLabel.textContent = 'Agent';
            modeIcon.innerHTML = '<path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13A2.5 2.5 0 0 0 5 15.5A2.5 2.5 0 0 0 7.5 18a2.5 2.5 0 0 0 2.5-2.5A2.5 2.5 0 0 0 7.5 13m9 0a2.5 2.5 0 0 0-2.5 2.5a2.5 2.5 0 0 0 2.5 2.5a2.5 2.5 0 0 0 2.5-2.5a2.5 2.5 0 0 0-2.5-2.5z"></path>';
            els.btnMode.classList.add('active');
        } else {
            modeLabel.textContent = 'Ask';
            modeIcon.innerHTML = '<circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line>';
            els.btnMode.classList.remove('active');
        }

        appendMessage("system", `Switched to ${currentMode === 'agent' ? 'Agent' : 'Ask'} mode.`);
    };

    const toggleTools = () => {
        toolsEnabled = !toolsEnabled;
        if (toolsEnabled) {
            els.btnTools.classList.add('active');
        } else {
            els.btnTools.classList.remove('active');
        }
        appendMessage("system", `Tools ${toolsEnabled ? 'enabled' : 'disabled'}.`);
    };

    const showHistory = () => {
        loadSessions();

        if (sessions.length === 0) {
            appendMessage("system", "No chat history found.");
            return;
        }

        let historyHTML = '<div style="margin-bottom: 8px; font-weight: 600;">Chat History</div>';
        historyHTML += '<div style="max-height: 200px; overflow-y: auto;">';

        sessions.slice().reverse().forEach((session) => {
            const date = new Date(session.timestamp).toLocaleString();
            const preview = session.messages.find(m => m.role === 'user')?.content || 'Empty session';
            const previewText = preview.substring(0, 50) + (preview.length > 50 ? '...' : '');
            historyHTML += `<div class="history-item" data-session-id="${session.id}" style="padding: 8px; margin: 4px 0; background: var(--panel-alt); border-radius: 6px; cursor: pointer; transition: background 0.15s;" onmouseover="this.style.background='var(--stroke)'" onmouseout="this.style.background='var(--panel-alt)'">`;
            historyHTML += `<div style="font-size: 0.75rem; color: var(--text-muted);">${date}</div>`;
            historyHTML += `<div style="font-size: 0.85rem; margin-top: 2px;">${previewText}</div>`;
            historyHTML += '</div>';
        });
        historyHTML += '</div>';

        const item = appendMessage("agent", "");
        const bubble = item.querySelector(".log-stream__bubble");
        bubble.innerHTML = historyHTML;

        bubble.querySelectorAll('.history-item').forEach(historyItem => {
            historyItem.addEventListener('click', () => {
                loadSession(historyItem.dataset.sessionId);
            });
        });
    };

    const loadSession = (sessionId) => {
        const session = sessions.find(s => s.id === sessionId);
        if (!session) return;

        currentSessionId = sessionId;
        chatHistory = [...session.messages];
        els.logStream.innerHTML = '';

        session.messages.forEach(msg => {
            if (msg.role !== 'system') {
                appendMessage(msg.role === 'user' ? 'user' : 'agent', msg.content);
            }
        });

        appendMessage("system", "Session restored.");
    };

    const startNewSession = () => {
        if (chatHistory.length > 0 && settings.general.autoSaveSession) {
            saveCurrentSession();
        }

        chatHistory = [];
        currentSessionId = Date.now().toString();
        els.logStream.innerHTML = '';

        const welcomeItem = document.createElement("div");
        welcomeItem.className = "log-stream__item log-stream__item--agent";
        welcomeItem.innerHTML = `
            <div class="avatar-orb"></div>
            <div class="log-stream__content">
                <span class="log-stream__label">AETOMATE</span>
                <div class="log-stream__bubble">
                    Hello! I'm your After Effects automation agent. How can I help you today?
                </div>
            </div>
        `;
        els.logStream.appendChild(welcomeItem);

        appendMessage("system", "New session started.");
    };

    const saveCurrentSession = () => {
        if (chatHistory.length === 0) return;

        loadSessions();

        const session = {
            id: currentSessionId || Date.now().toString(),
            timestamp: Date.now(),
            messages: chatHistory.filter(m => m.role !== 'system' || m.content.startsWith('UPDATED CONTEXT'))
        };

        const existingIndex = sessions.findIndex(s => s.id === session.id);
        if (existingIndex >= 0) {
            sessions[existingIndex] = session;
        } else {
            sessions.push(session);
        }

        if (sessions.length > 20) {
            sessions = sessions.slice(-20);
        }

        localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    };

    const loadSessions = () => {
        try {
            const saved = localStorage.getItem(SESSIONS_KEY);
            if (saved) {
                sessions = JSON.parse(saved);
            }
        } catch (e) {
            console.error("Failed to load sessions", e);
            sessions = [];
        }
    };

    // Start
    init();

})();
