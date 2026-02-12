import { useMemo, useState } from "react";

import {
  defaultEditorLanguage,
  getEditorLanguage,
} from "../config/editor.js";

const createInitialDocuments = () =>
  Object.fromEntries(
    [defaultEditorLanguage].map((language) => [
      language.id,
      language.starterCode,
    ]),
  );

export const useEditorWorkspace = () => {
  const [languageId, setLanguageId] = useState(defaultEditorLanguage.id);
  const [documents, setDocuments] = useState(createInitialDocuments);
  const [theme, setTheme] = useState("vs-dark");

  const language = useMemo(
    () => getEditorLanguage(languageId),
    [languageId],
  );
  const code = documents[languageId] ?? language.starterCode;

  const updateCode = (nextCode = "") => {
    setDocuments((current) => ({
      ...current,
      [languageId]: nextCode,
    }));
  };

  const changeLanguage = (nextLanguageId) => {
    const nextLanguage = getEditorLanguage(nextLanguageId);

    setDocuments((current) =>
      Object.hasOwn(current, nextLanguage.id)
        ? current
        : {
            ...current,
            [nextLanguage.id]: nextLanguage.starterCode,
          },
    );
    setLanguageId(nextLanguage.id);
  };

  const resetCode = () => {
    updateCode(language.starterCode);
  };

  const loadDocument = ({ language: nextLanguageId, code: nextCode }) => {
    const nextLanguage = getEditorLanguage(nextLanguageId);

    setDocuments((current) => ({
      ...current,
      [nextLanguage.id]: nextCode,
    }));
    setLanguageId(nextLanguage.id);
  };

  return {
    code,
    language,
    languageId,
    theme,
    changeLanguage,
    loadDocument,
    resetCode,
    setTheme,
    updateCode,
  };
};
