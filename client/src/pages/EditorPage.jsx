import Editor from "@monaco-editor/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAuth } from "../auth/AuthContext.jsx";
import LoadingScreen from "../components/LoadingScreen.jsx";
import { editorLanguages, editorThemes } from "../config/editor.js";
import { useEditorWorkspace } from "../hooks/useEditorWorkspace.js";
import { getAnalyticsSummary } from "../lib/analyticsApi.js";
import { executeCode, listExecutionRuns } from "../lib/executionApi.js";
import {
  addSnippetCollaborator,
  createSnippet,
  deleteSnippet,
  getSnippet,
  getSnippetVersion,
  listSnippetCollaborators,
  listSnippetVersions,
  listSnippets,
  updateSnippet,
} from "../lib/snippetApi.js";
import { useCollaborationRoom } from "../realtime/useCollaborationRoom.js";

const getInitials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

const sidebarTabs = Object.freeze([
  { id: "snippets", label: "Snippets" },
  { id: "share", label: "Share" },
  { id: "history", label: "History" },
]);

const outputTabs = Object.freeze([
  { id: "result", label: "Result" },
  { id: "dashboard", label: "Dashboard" },
]);

const avatarColorClasses = Object.freeze([
  "collaborator-avatar--blue",
  "collaborator-avatar--violet",
  "collaborator-avatar--emerald",
  "collaborator-avatar--amber",
  "collaborator-avatar--rose",
  "collaborator-avatar--cyan",
]);

const getAvatarColorClassName = (userId = "") => {
  const value = String(userId);
  const colorIndex =
    Array.from(value).reduce(
      (total, character) => total + character.charCodeAt(0),
      0,
    ) % avatarColorClasses.length;

  return avatarColorClasses[colorIndex];
};

const getSidebarTabClassName = (activeTab, tabId) =>
  activeTab === tabId
    ? "snippet-sidebar__tab snippet-sidebar__tab--active"
    : "snippet-sidebar__tab";

const getOutputTabClassName = (activeTab, tabId) =>
  activeTab === tabId
    ? "output-tabs__button output-tabs__button--active"
    : "output-tabs__button";

const toCursorSelectionPayload = (selection) => ({
  startLineNumber:
    selection.startLineNumber ?? selection.selectionStartLineNumber,
  startColumn: selection.startColumn ?? selection.selectionStartColumn,
  endLineNumber: selection.endLineNumber ?? selection.positionLineNumber,
  endColumn: selection.endColumn ?? selection.positionColumn,
  positionLineNumber: selection.positionLineNumber,
  positionColumn: selection.positionColumn,
});

const toDocumentOperationChanges = (changes) =>
  changes.map((change) => ({
    range: {
      startLineNumber: change.range.startLineNumber,
      startColumn: change.range.startColumn,
      endLineNumber: change.range.endLineNumber,
      endColumn: change.range.endColumn,
    },
    rangeLength: change.rangeLength,
    rangeOffset: change.rangeOffset,
    text: change.text,
  }));

const toRemoteCursorDecorations = (monaco, cursor) => {
  const { selection, user } = cursor;
  const hoverMessage = {
    value: `**${user.name}**`,
  };

  return [
    {
      range: new monaco.Range(
        selection.startLineNumber,
        selection.startColumn,
        selection.endLineNumber,
        selection.endColumn,
      ),
      options: {
        className: "remote-cursor-selection",
        hoverMessage,
      },
    },
    {
      range: new monaco.Range(
        selection.positionLineNumber,
        selection.positionColumn,
        selection.positionLineNumber,
        selection.positionColumn,
      ),
      options: {
        afterContentClassName: "remote-cursor-caret",
        hoverMessage,
      },
    },
  ];
};

const formatExecutionValue = (value) =>
  value === null || value === undefined || value === "" ? "—" : value;

const formatPercent = (value) =>
  `${Math.round(Number(value || 0) * 100)}%`;

const toBreakdownEntries = (counts = {}) =>
  Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort(
      (left, right) =>
        right.count - left.count || left.label.localeCompare(right.label),
    );

const formatHistoryTimestamp = (value) => {
  if (!value) {
    return "Unknown time";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const getExecutionResultClassName = (execution) => {
  if (!execution) {
    return "execution-result";
  }

  return execution.resultStatus === "success"
    ? "execution-result execution-result--success"
    : "execution-result execution-result--error";
};

function AnalyticsBreakdown({ emptyLabel, entries, title }) {
  return (
    <section className="analytics-breakdown">
      <strong>{title}</strong>
      {entries.length === 0 ? (
        <span>{emptyLabel}</span>
      ) : (
        entries.map((entry) => (
          <div className="analytics-breakdown__row" key={entry.label}>
            <span>{entry.label}</span>
            <strong>{entry.count}</strong>
          </div>
        ))
      )}
    </section>
  );
}

function EditorPage() {
  const { token, user } = useAuth();
  const {
    code,
    language,
    languageId,
    theme,
    changeLanguage,
    loadDocument,
    resetCode,
    setTheme,
    updateCode,
  } = useEditorWorkspace();
  const [title, setTitle] = useState("Untitled");
  const [selectedSnippet, setSelectedSnippet] = useState(null);
  const [snippets, setSnippets] = useState([]);
  const [snippetVersions, setSnippetVersions] = useState([]);
  const [snippetCollaborators, setSnippetCollaborators] = useState([]);
  const [collaboratorEmail, setCollaboratorEmail] = useState("");
  const [activeSidebarTab, setActiveSidebarTab] = useState("snippets");
  const [activeOutputTab, setActiveOutputTab] = useState("result");
  const [isListLoading, setIsListLoading] = useState(true);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [isCollaboratorsLoading, setIsCollaboratorsLoading] = useState(false);
  const [isAddingCollaborator, setIsAddingCollaborator] = useState(false);
  const [loadingVersionId, setLoadingVersionId] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [stdin, setStdin] = useState("");
  const [execution, setExecution] = useState(null);
  const [executionRuns, setExecutionRuns] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [isExecutionHistoryLoading, setIsExecutionHistoryLoading] =
    useState(false);
  const {
    members,
    remoteCursors,
    remoteOperations,
    roomLabel,
    roomStatus,
    sendCursorSelection,
    sendDocumentOperation,
    version,
  } = useCollaborationRoom(selectedSnippet?.id || null);
  const collaboratorCount = members.length;
  const canManageCollaborators = selectedSnippet?.accessRole === "owner";
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const remoteCursorDecorationIdsRef = useRef([]);
  const contentChangeSubscriptionRef = useRef(null);
  const isApplyingRemoteOperationRef = useRef(false);
  const appliedRemoteOperationIdsRef = useRef(new Set());
  const selectionSubscriptionRef = useRef(null);
  const sendCursorSelectionRef = useRef(sendCursorSelection);
  const sendDocumentOperationRef = useRef(sendDocumentOperation);

  const isDirty = useMemo(() => {
    if (!selectedSnippet) {
      return title !== "Untitled" || code !== language.starterCode;
    }

    return (
      title !== selectedSnippet.title ||
      languageId !== selectedSnippet.language ||
      code !== selectedSnippet.code
    );
  }, [code, language.starterCode, languageId, selectedSnippet, title]);

  const refreshSnippets = useCallback(async () => {
    const data = await listSnippets({ token });
    setSnippets(data.snippets);
  }, [token]);

  const refreshSnippetVersions = useCallback(
    async (snippetId) => {
      if (!snippetId) {
        setSnippetVersions([]);
        setIsHistoryLoading(false);
        return;
      }

      setIsHistoryLoading(true);

      try {
        const data = await listSnippetVersions({ token, snippetId });
        setSnippetVersions(data.snippetVersions);
      } catch (error) {
        setMessage(error.message);
      } finally {
        setIsHistoryLoading(false);
      }
    },
    [token],
  );

  const refreshSnippetCollaborators = useCallback(
    async (snippetId) => {
      if (!snippetId) {
        setSnippetCollaborators([]);
        setIsCollaboratorsLoading(false);
        return;
      }

      setIsCollaboratorsLoading(true);

      try {
        const data = await listSnippetCollaborators({ token, snippetId });
        setSnippetCollaborators(data.collaborators);
      } catch (error) {
        setMessage(error.message);
      } finally {
        setIsCollaboratorsLoading(false);
      }
    },
    [token],
  );

  const refreshExecutionRuns = useCallback(async () => {
    setIsExecutionHistoryLoading(true);

    try {
      const data = await listExecutionRuns({ token });
      setExecutionRuns(data.executionRuns);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsExecutionHistoryLoading(false);
    }
  }, [token]);

  const refreshAnalyticsSummary = useCallback(async () => {
    setIsAnalyticsLoading(true);

    try {
      const data = await getAnalyticsSummary({ token });
      setAnalyticsSummary(data.summary);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsAnalyticsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const loadSnippetList = async () => {
      try {
        await refreshSnippets();
      } catch (error) {
        setMessage(error.message);
      } finally {
        setIsListLoading(false);
      }
    };

    loadSnippetList();
  }, [refreshSnippets]);

  useEffect(() => {
    refreshExecutionRuns();
  }, [refreshExecutionRuns]);

  useEffect(() => {
    refreshAnalyticsSummary();
  }, [refreshAnalyticsSummary]);

  useEffect(() => {
    refreshSnippetVersions(selectedSnippet?.id);
  }, [refreshSnippetVersions, selectedSnippet?.id]);

  useEffect(() => {
    refreshSnippetCollaborators(selectedSnippet?.id);
  }, [refreshSnippetCollaborators, selectedSnippet?.id]);

  useEffect(() => {
    sendCursorSelectionRef.current = sendCursorSelection;
  }, [sendCursorSelection]);

  useEffect(() => {
    sendDocumentOperationRef.current = sendDocumentOperation;
  }, [sendDocumentOperation]);

  useEffect(
    () => () => {
      editorRef.current?.deltaDecorations(
        remoteCursorDecorationIdsRef.current,
        [],
      );
      contentChangeSubscriptionRef.current?.dispose();
      selectionSubscriptionRef.current?.dispose();
    },
    [],
  );

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;

    if (!editor || !monaco) {
      return;
    }

    const decorations = remoteCursors.flatMap((cursor) =>
      toRemoteCursorDecorations(monaco, cursor),
    );

    remoteCursorDecorationIdsRef.current = editor.deltaDecorations(
      remoteCursorDecorationIdsRef.current,
      decorations,
    );
  }, [remoteCursors]);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;

    if (!editor || !monaco) {
      return;
    }

    for (const operation of remoteOperations) {
      if (appliedRemoteOperationIdsRef.current.has(operation.operationId)) {
        continue;
      }

      appliedRemoteOperationIdsRef.current.add(operation.operationId);
      isApplyingRemoteOperationRef.current = true;
      try {
        editor.executeEdits(
          `remote:${operation.socketId}`,
          operation.changes.map((change) => ({
            range: new monaco.Range(
              change.range.startLineNumber,
              change.range.startColumn,
              change.range.endLineNumber,
              change.range.endColumn,
            ),
            text: change.text,
            forceMoveMarkers: true,
          })),
        );
      } finally {
        isApplyingRemoteOperationRef.current = false;
      }
      updateCode(editor.getValue());
    }
  }, [remoteOperations, updateCode]);

  const handleEditorMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    contentChangeSubscriptionRef.current?.dispose();
    selectionSubscriptionRef.current?.dispose();
    contentChangeSubscriptionRef.current = editor.onDidChangeModelContent(
      (event) => {
        if (isApplyingRemoteOperationRef.current) {
          return;
        }

        sendDocumentOperationRef.current(
          toDocumentOperationChanges(event.changes),
        );
      },
    );
    selectionSubscriptionRef.current = editor.onDidChangeCursorSelection(
      (event) => {
        sendCursorSelectionRef.current(
          toCursorSelectionPayload(event.selection),
        );
      },
    );
  }, []);

  const startNewSnippet = () => {
    setSelectedSnippet(null);
    setSnippetVersions([]);
    setSnippetCollaborators([]);
    setCollaboratorEmail("");
    setTitle("Untitled");
    loadDocument({
      language: language.id,
      code: language.starterCode,
    });
    setMessage("");
  };

  const openSnippet = async (snippetId) => {
    try {
      setMessage("Loading snippet...");
      const data = await getSnippet({ token, snippetId });

      setSelectedSnippet(data.snippet);
      setTitle(data.snippet.title);
      loadDocument(data.snippet);
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const saveSnippet = async () => {
    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setMessage("Give this snippet a title before saving.");
      return;
    }

    setIsSaving(true);
    setMessage("");

    try {
      const snippetPayload = {
        token,
        title: normalizedTitle,
        language: languageId,
        code,
      };
      const data = selectedSnippet
        ? await updateSnippet({
            ...snippetPayload,
            snippetId: selectedSnippet.id,
          })
        : await createSnippet(snippetPayload);

      setSelectedSnippet(data.snippet);
      setTitle(data.snippet.title);
      await refreshSnippets();
      await refreshSnippetVersions(data.snippet.id);
      await refreshAnalyticsSummary();
      setMessage("Snippet saved.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const removeCurrentSnippet = async () => {
    if (!selectedSnippet) {
      return;
    }

    try {
      await deleteSnippet({
        token,
        snippetId: selectedSnippet.id,
      });
      startNewSnippet();
      await refreshSnippets();
      await refreshAnalyticsSummary();
      setMessage("Snippet deleted.");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const shareCurrentSnippet = async (event) => {
    event.preventDefault();

    if (!selectedSnippet) {
      setMessage("Save or open a snippet before adding collaborators.");
      return;
    }

    if (!canManageCollaborators) {
      setMessage("Only the snippet owner can add collaborators.");
      return;
    }

    const email = collaboratorEmail.trim();

    if (!email) {
      setMessage("Enter a collaborator email.");
      return;
    }

    setIsAddingCollaborator(true);
    setMessage("");

    try {
      const data = await addSnippetCollaborator({
        token,
        snippetId: selectedSnippet.id,
        email,
      });

      setSnippetCollaborators(data.collaborators);
      setCollaboratorEmail("");
      setMessage("Collaborator added.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsAddingCollaborator(false);
    }
  };

  const loadSnippetVersion = async (snippetVersion) => {
    if (!selectedSnippet || loadingVersionId) {
      return;
    }

    setLoadingVersionId(snippetVersion.id);
    setMessage(`Loading v${snippetVersion.versionNumber}...`);

    try {
      const data = await getSnippetVersion({
        token,
        snippetId: selectedSnippet.id,
        versionId: snippetVersion.id,
      });
      const { snippetVersion: versionSnapshot } = data;

      setTitle(versionSnapshot.title);
      loadDocument({
        language: versionSnapshot.language,
        code: versionSnapshot.code,
      });
      setMessage(
        `Loaded v${versionSnapshot.versionNumber} as an unsaved draft.`,
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingVersionId(null);
    }
  };

  const runCurrentCode = async () => {
    setIsRunning(true);
    setExecution(null);
    setActiveOutputTab("result");
    setMessage("Running code...");

    try {
      const data = await executeCode({
        token,
        language: languageId,
        code,
        stdin,
      });

      setExecution(data.execution);
      await refreshExecutionRuns();
      await refreshAnalyticsSummary();
      setMessage(`Run finished: ${data.execution.resultStatus}`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <main className="workspace">
      <aside className="snippet-sidebar" aria-label="Saved snippets">
        <div className="snippet-sidebar__header">
          <strong>My snippets</strong>
          <button
            className="toolbar-button"
            type="button"
            onClick={startNewSnippet}
          >
            New
          </button>
        </div>

        <div className="snippet-sidebar__tabs" role="tablist">
          {sidebarTabs.map((tab) => (
            <button
              className={getSidebarTabClassName(activeSidebarTab, tab.id)}
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeSidebarTab === tab.id}
              onClick={() => setActiveSidebarTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="snippet-list snippet-sidebar__panel"
          role="tabpanel"
          aria-label="Saved snippets"
          hidden={activeSidebarTab !== "snippets"}
        >
          {isListLoading ? (
            <span className="snippet-list__empty">Loading...</span>
          ) : null}
          {!isListLoading && snippets.length === 0 ? (
            <span className="snippet-list__empty">No saved snippets yet.</span>
          ) : null}
          {snippets.map((snippet) => (
            <button
              className={
                selectedSnippet?.id === snippet.id
                  ? "snippet-item snippet-item--active"
                  : "snippet-item"
              }
              key={snippet.id}
              type="button"
              onClick={() => openSnippet(snippet.id)}
            >
              <strong>{snippet.title}</strong>
              <span>
                {snippet.language}
                {snippet.accessRole === "collaborator" ? " · shared" : ""}
              </span>
            </button>
          ))}
        </div>

        <section
          className="snippet-share snippet-sidebar__panel"
          aria-label="Snippet collaborators"
          role="tabpanel"
          hidden={activeSidebarTab !== "share"}
        >
          <div className="snippet-history__header">
            <strong>Share editor</strong>
            <span>
              {selectedSnippet
                ? `${snippetCollaborators.length} invited`
                : "No file"}
            </span>
          </div>

          {!selectedSnippet ? (
            <p className="snippet-history__empty">
              Save or open a snippet before inviting collaborators.
            </p>
          ) : null}

          {selectedSnippet && !canManageCollaborators ? (
            <p className="snippet-history__empty">
              Shared with you by {selectedSnippet.ownerName}.
            </p>
          ) : null}

          {selectedSnippet && canManageCollaborators ? (
            <form className="snippet-share__form" onSubmit={shareCurrentSnippet}>
              <label className="snippet-share__field">
                <span>User email</span>
                <input
                  type="email"
                  value={collaboratorEmail}
                  onChange={(event) => setCollaboratorEmail(event.target.value)}
                  placeholder="teammate@example.com"
                  disabled={isAddingCollaborator}
                />
              </label>
              <button
                className="toolbar-button toolbar-button--primary"
                type="submit"
                disabled={isAddingCollaborator}
              >
                {isAddingCollaborator ? "Adding..." : "Add user"}
              </button>
            </form>
          ) : null}

          {selectedSnippet && isCollaboratorsLoading ? (
            <p className="snippet-history__empty">Loading collaborators...</p>
          ) : null}

          {selectedSnippet &&
          !isCollaboratorsLoading &&
          snippetCollaborators.length > 0 ? (
            <div className="snippet-share__list">
              {snippetCollaborators.map((collaborator) => (
                <span className="snippet-share__person" key={collaborator.id}>
                  <strong>{collaborator.name}</strong>
                  <small>{collaborator.email}</small>
                </span>
              ))}
            </div>
          ) : null}
        </section>

        <section
          className="snippet-history snippet-sidebar__panel"
          aria-label="Snippet history"
          role="tabpanel"
          hidden={activeSidebarTab !== "history"}
        >
          <div className="snippet-history__header">
            <strong>History</strong>
            <span>
              {selectedSnippet ? `${snippetVersions.length} saved` : "No file"}
            </span>
          </div>

          {!selectedSnippet ? (
            <p className="snippet-history__empty">
              Open or save a snippet to see version history.
            </p>
          ) : null}

          {selectedSnippet && isHistoryLoading ? (
            <p className="snippet-history__empty">Loading history...</p>
          ) : null}

          {selectedSnippet && !isHistoryLoading && snippetVersions.length === 0 ? (
            <p className="snippet-history__empty">
              No saved versions yet. Save once to create a snapshot.
            </p>
          ) : null}

          {selectedSnippet && !isHistoryLoading && snippetVersions.length > 0 ? (
            <div className="snippet-history__list">
              {snippetVersions.map((snippetVersion) => {
                const isLoadingVersion =
                  loadingVersionId === snippetVersion.id;

                return (
                  <button
                    className="snippet-history__item"
                    disabled={loadingVersionId !== null}
                    key={snippetVersion.id}
                    type="button"
                    onClick={() => loadSnippetVersion(snippetVersion)}
                  >
                    <strong>
                      {isLoadingVersion
                        ? "Loading..."
                        : `v${snippetVersion.versionNumber}`}
                    </strong>
                    <span>{snippetVersion.changeType}</span>
                    <small>
                      {formatHistoryTimestamp(snippetVersion.createdAt)}
                    </small>
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>
      </aside>

      <div className="editor-page">
        <header className="editor-toolbar">
          <div className="editor-toolbar__identity">
            <span className="eyebrow">Workspace</span>
            <input
              className="snippet-title"
              aria-label="Snippet title"
              maxLength={150}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="collaborator-strip" aria-label="Active collaborators">
            <span className="collaborator-strip__label">
              {collaboratorCount === 0
                ? "No active room"
                : `${collaboratorCount} active`}
            </span>
            <div className="collaborator-strip__avatars">
              {members.slice(0, 5).map((member) => {
                const isCurrentUser = member.user.id === user?.id;
                const label = `${member.user.name}${
                  isCurrentUser ? " (you)" : ""
                }`;

                return (
                  <span
                    className={`collaborator-avatar ${getAvatarColorClassName(
                      member.user.id,
                    )}`}
                    key={member.socketId}
                    title={label}
                  >
                    {getInitials(member.user.name)}
                  </span>
                );
              })}
              {members.length > 5 ? (
                <span
                  className="collaborator-avatar collaborator-avatar--more"
                  title={`${members.length - 5} more active collaborators`}
                >
                  +{members.length - 5}
                </span>
              ) : null}
            </div>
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
            <button
              className="toolbar-button toolbar-button--success"
              type="button"
              onClick={runCurrentCode}
              disabled={isRunning}
            >
              {isRunning ? "Running..." : "Run"}
            </button>
            <button
              className="toolbar-button toolbar-button--primary"
              type="button"
              onClick={saveSnippet}
              disabled={isSaving || !isDirty}
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
            <button
              className="toolbar-button toolbar-button--danger"
              type="button"
              onClick={removeCurrentSnippet}
              disabled={!selectedSnippet}
            >
              Delete
            </button>
          </div>
        </header>

        <section className="execution-controls" aria-label="Execution input">
          <label className="execution-controls__field">
            <span>Standard input</span>
            <textarea
              value={stdin}
              onChange={(event) => setStdin(event.target.value)}
              placeholder="Optional stdin for your program"
              rows={2}
            />
          </label>
          <div className="execution-controls__status" aria-live="polite">
            {isRunning
              ? "Running..."
              : execution
                ? `Last run: ${execution.resultStatus}`
                : "Ready to run"}
          </div>
        </section>

        <div className="output-tabs" role="tablist" aria-label="Output panels">
          {outputTabs.map((tab) => (
            <button
              className={getOutputTabClassName(activeOutputTab, tab.id)}
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeOutputTab === tab.id}
              onClick={() => setActiveOutputTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <section
          className="analytics-summary output-panel"
          aria-label="Usage analytics"
          role="tabpanel"
          hidden={activeOutputTab !== "dashboard"}
        >
          <div className="analytics-summary__header">
            <strong>Usage dashboard</strong>
            <span>
              {isAnalyticsLoading ? "Refreshing..." : "Current workspace"}
            </span>
          </div>

          {analyticsSummary ? (
            <>
              <div className="analytics-summary__cards">
                <article className="analytics-card">
                  <span>Snippets</span>
                  <strong>{analyticsSummary.snippets.total}</strong>
                </article>
                <article className="analytics-card">
                  <span>Versions</span>
                  <strong>{analyticsSummary.snippets.versions}</strong>
                </article>
                <article className="analytics-card">
                  <span>Runs</span>
                  <strong>{analyticsSummary.executions.total}</strong>
                </article>
                <article className="analytics-card">
                  <span>Success rate</span>
                  <strong>
                    {formatPercent(analyticsSummary.executions.successRate)}
                  </strong>
                </article>
                <article className="analytics-card">
                  <span>Avg duration</span>
                  <strong>
                    {Math.round(analyticsSummary.executions.averageDurationMs)}
                    ms
                  </strong>
                </article>
              </div>

              <div className="analytics-breakdowns">
                <AnalyticsBreakdown
                  emptyLabel="No snippets yet"
                  entries={toBreakdownEntries(
                    analyticsSummary.snippets.byLanguage,
                  )}
                  title="Snippet languages"
                />
                <AnalyticsBreakdown
                  emptyLabel="No runs yet"
                  entries={toBreakdownEntries(
                    analyticsSummary.executions.byLanguage,
                  )}
                  title="Execution languages"
                />
                <AnalyticsBreakdown
                  emptyLabel="No results yet"
                  entries={toBreakdownEntries(
                    analyticsSummary.executions.byResultStatus,
                  )}
                  title="Run results"
                />
              </div>
            </>
          ) : (
            <p className="analytics-summary__empty">
              Analytics appear after the summary endpoint responds.
            </p>
          )}
        </section>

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
            onMount={handleEditorMount}
            onChange={updateCode}
          />
        </section>

        <section
          className={`${getExecutionResultClassName(execution)} output-panel`}
          aria-label="Execution result"
          role="tabpanel"
          hidden={activeOutputTab !== "result"}
        >
          <div className="execution-result__header">
            <div>
              <strong>Execution result</strong>
              <span>
                {execution
                  ? `${execution.status} / ${execution.resultStatus}`
                  : "No run yet"}
              </span>
            </div>
            <span className="execution-result__badge" aria-live="polite">
              {isRunning
                ? "Running"
                : execution
                  ? `${execution.durationMs ?? 0}ms`
                  : "Idle"}
            </span>
          </div>

          {execution ? (
            <>
              <dl className="execution-result__meta">
                <div>
                  <dt>Status</dt>
                  <dd>{execution.resultStatus}</dd>
                </div>
                <div>
                  <dt>Exit code</dt>
                  <dd>{formatExecutionValue(execution.exitCode)}</dd>
                </div>
                <div>
                  <dt>Signal</dt>
                  <dd>{formatExecutionValue(execution.signal)}</dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>{execution.durationMs ?? 0}ms</dd>
                </div>
              </dl>

              {execution.errorMessage ? (
                <p className="execution-result__error">
                  {execution.errorMessage}
                </p>
              ) : null}

              <div className="execution-result__streams">
                <div className="execution-result__stream">
                  <span>stdout</span>
                  <pre>{execution.stdout || "No stdout"}</pre>
                </div>
                <div className="execution-result__stream">
                  <span>stderr</span>
                  <pre>{execution.stderr || "No stderr"}</pre>
                </div>
              </div>
            </>
          ) : (
            <p className="execution-result__empty">
              Run code to see stdout, stderr, exit details, and runtime errors.
            </p>
          )}

          <section
            className="execution-history"
            aria-label="Recent execution history"
          >
            <div className="execution-history__header">
              <strong>Recent runs</strong>
              <span>
                {isExecutionHistoryLoading
                  ? "Loading..."
                  : `${executionRuns.length} shown`}
              </span>
            </div>

            {!isExecutionHistoryLoading && executionRuns.length === 0 ? (
              <p className="execution-result__empty">
                Run code to build your execution history.
              </p>
            ) : null}

            {executionRuns.length > 0 ? (
              <div className="execution-history__list">
                {executionRuns.map((executionRun) => (
                  <article
                    className="execution-history__item"
                    key={executionRun.id}
                  >
                    <strong>{executionRun.language}</strong>
                    <span>{executionRun.resultStatus}</span>
                    <small>
                      {executionRun.durationMs ?? 0}ms ·{" "}
                      {formatHistoryTimestamp(executionRun.createdAt)}
                    </small>
                  </article>
                ))}
              </div>
            ) : null}
          </section>
        </section>

        <footer className="editor-status">
          <span>{language.label}</span>
          <span>{code.length.toLocaleString()} characters</span>
          <span
            className={`editor-status__realtime editor-status__realtime--${roomStatus}`}
          >
            {roomLabel}
          </span>
          <span>Doc v{version}</span>
          <span>
            {collaboratorCount > 0
              ? `${collaboratorCount} collaborator${
                  collaboratorCount === 1 ? "" : "s"
                } online`
              : "No collaborators online"}
          </span>
          <span aria-live="polite">
            {message || (isDirty ? "Unsaved changes" : "Saved")}
          </span>
        </footer>
      </div>
    </main>
  );
}

export default EditorPage;
