// #target aftereffects

/*
  AETOMATE host helpers
  - aetomate_hello(): basic handshake
  - aetomate_collectContext(): returns a JSON string with non-destructive project context
  - aetomate_makeBackup(): creates a timestamped copy of the project file (if saved)
  - aetomate_saveProject(): saves the current project (non-destructive)

  All functions are defensive and use try/catch. They return primitives or JSON-serializable strings
  so the CEP panel can parse and display results. Mutating operations are intentionally simple.
*/

function aetomate_hello() {
    try {
        if (app && app.name) {
            return "Hello from AETOMATE on " + app.name + " " + app.version;
        }
    } catch (e) {}
    return "Hello from AETOMATE ExtendScript.";
}

function aetomate_collectContext() {
    try {
        var info = {
            activeComposition: null,
            selectedLayers: 0,
            frameRate: null,
            projectPath: null,
            projectSaved: false
        };

        if (app.project) {
            info.projectPath = app.project.file ? app.project.file.fsName : null;
            info.projectSaved = !!app.project.file;

            var comp = app.project.activeItem;
            if (comp && comp instanceof CompItem) {
                info.activeComposition = comp.name;
                info.frameRate = comp.frameRate;
                info.selectedLayers = comp.selectedLayers ? comp.selectedLayers.length : 0;
            }
        }

        return JSON.stringify(info);
    } catch (e) {
        return JSON.stringify({
            error: String(e)
        });
    }
}

function aetomate_makeBackup() {
    try {
        if (!app.project || !app.project.file) {
            return "Project not saved. Please save project before creating a backup.";
        }

        var src = File(app.project.file.fsName);
        if (!src.exists) {
            return "Source project file not found.";
        }

        var folder = src.parent;
        var timestamp = (new Date()).toISOString().replace(/[:]/g, '-');
        var base = src.name.replace(/\.aep$/i, '');
        var backupName = base + "_backup_" + timestamp + ".aep";
        var dest = File(folder.fsName + "/" + backupName);

        try {
            src.copy(dest.fsName);
            return "Backup created: " + dest.fsName;
        } catch (err) {
            return "Backup failed: " + String(err);
        }
    } catch (e) {
        return "Backup error: " + String(e);
    }
}

function aetomate_saveProject() {
    try {
        if (!app.project) {
            return "No open project.";
        }

        app.project.save();
        return "Project saved successfully.";
    } catch (e) {
        return "Save error: " + String(e);
    }
}

function aetomate_agentExecute(script) {
    try {
        // Execute script in the current scope (local to this function).
        // This allows implicit return of the last expression (e.g. "var x=1; x")
        // and prevents global scope pollution (vars stay local to this function).
        var result = eval(script);

        // If result is undefined, return a success message
        if (typeof result === "undefined") {
            return "Executed successfully (no return value).";
        }

        // Try to stringify if it's an object
        if (typeof result === "object") {
            try {
                return JSON.stringify(result);
            } catch (e) {
                return String(result);
            }
        }

        return String(result);
    } catch (e) {
        return "Error: " + String(e);
    }
}