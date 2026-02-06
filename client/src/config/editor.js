export const editorLanguages = [
  {
    id: "javascript",
    label: "JavaScript",
    extension: "js",
    starterCode: `function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet("world"));
`,
  },
  {
    id: "python",
    label: "Python",
    extension: "py",
    starterCode: `def greet(name):
    return f"Hello, {name}!"


print(greet("world"))
`,
  },
  {
    id: "cpp",
    label: "C++",
    extension: "cpp",
    starterCode: `#include <iostream>
#include <string>

std::string greet(const std::string& name) {
    return "Hello, " + name + "!";
}

int main() {
    std::cout << greet("world") << '\\n';
    return 0;
}
`,
  },
];

export const editorThemes = [
  { id: "vs-dark", label: "Dark" },
  { id: "light", label: "Light" },
];

export const defaultEditorLanguage = editorLanguages[0];

export const getEditorLanguage = (languageId) =>
  editorLanguages.find((language) => language.id === languageId) ||
  defaultEditorLanguage;
