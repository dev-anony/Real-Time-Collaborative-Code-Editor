import Editor from "@monaco-editor/react";

import LoadingScreen from "../components/LoadingScreen.jsx";
import { editorLanguages, editorThemes } from "../config/editor.js";
import { useEditorWorkspace } from "../hooks/useEditorWorkspace.js";

function EditorPage() {
  const {
    code,
    language,
    languageId,
    theme,
    changeLanguage,
    resetCode,
    setTheme,
    updateCode,
  } = useEditorWorkspace();

  return (
    <main className="editor-page">
      <header className="editor-toolbar">
        <div className="editor-toolbar__identity">
          <span className="eyebrow">Workspace</span>
          <strong>
            Untitled.{language.extension}
          </strong>
        </div>

        <div className="editor-toolbar__controls">
          <label className="toolbar-field">
            <span>Language</span>
            <select
              value={languageId}
              onChange={(event) => changeLanguage(event.target.value)}
            >
              {editorLanguages.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="toolbar-field">
            <span>Theme</span>
            <select
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
            >
              {editorThemes.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <button
            className="toolbar-button"
            type="button"
            onClick={resetCode}
          >
            Reset code
          </button>
        </div>
      </header>

      <section className="editor-surface" aria-label="Code editor">
        <Editor
          height="100%"
          language={languageId}
          loading={<LoadingScreen label="Loading code editor" />}
          options={{
            automaticLayout: true,
            fontFamily:
              "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            fontSize: 14,
            minimap: { enabled: false },
            padding: { top: 16 },
            scrollBeyondLastLine: false,
            tabSize: 2,
          }}
          path={`untitled.${language.extension}`}
          theme={theme}
          value={code}
          onChange={updateCode}
        />
      </section>

      <footer className="editor-status">
        <span>{language.label}</span>
        <span>{code.length.toLocaleString()} characters</span>
        <span>Changes are local until snippets are enabled</span>
      </footer>
    </main>
  );
}

export default EditorPage;
