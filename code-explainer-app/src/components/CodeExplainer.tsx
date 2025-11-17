// src/components/CodeExplainer.tsx
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { explainCode, type LogEntry } from "../services/codeService";

// Composant pour les blocs de code avec numérotation de ligne et copie
const CodeBlock = ({ language, value, className = "" }: { language: string; value: string; className?: string }) => {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLDivElement>(null);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Erreur lors de la copie:', err);
    }
  };

  return (
    <div className={`relative group ${className}`} ref={codeRef}>
      <button
        onClick={copyToClipboard}
        className={`absolute top-3 right-3 z-10 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
          copied 
            ? "bg-green-500 text-white" 
            : "bg-gray-700 text-gray-200 hover:bg-gray-600 opacity-0 group-hover:opacity-100"
        }`}
      >
        {copied ? "✓ Copié" : "📋 Copier"}
      </button>
      
      <SyntaxHighlighter
        language={language.toLowerCase()}
        style={oneDark}
        PreTag="div"
        showLineNumbers
        wrapLines
        customStyle={{
          borderRadius: "0.75rem",
          padding: "1.5rem",
          fontSize: "0.875rem",
          backgroundColor: "#1a1b26",
          margin: 0,
        }}
        lineNumberStyle={{
          color: "#6b7280",
          minWidth: "3em",
        }}
        codeTagProps={{
          style: {
            fontFamily: '"Fira Code", "Cascadia Code", "Monaco", "Consolas", monospace',
            fontWeight: 400,
          }
        }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  );
};

export default function CodeExplainer() {
  const [code, setCode] = useState("def add(a, b):\n    return a + b");
  const [responseLanguage, setResponseLanguage] = useState("français");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"explanation" | "suggestions">("explanation");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize du textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [code]);

  const handleExplain = async () => {
    if (!code.trim()) return;
    
    setLogs([]);
    setLoading(true);
    try {
      await explainCode(code, responseLanguage, (log) =>
        setLogs((prev) => [...prev, log])
      );
    } catch (error) {
      console.error("Erreur lors de l'explication:", error);
    } finally {
      setLoading(false);
    }
  };

  const clearCode = () => {
    setCode("");
    setLogs([]);
  };

  // Regrouper les résultats par chunk
  const chunkResults = logs.reduce((acc, log) => {
    if (log.chunk_index !== undefined) {
      const chunkIndex = log.chunk_index;
      if (!acc[chunkIndex]) {
        acc[chunkIndex] = { chunkIndex, explanation: "", suggestion: "" };
      }
      if (log.stage === "explanation_done" && log.content) {
        acc[chunkIndex].explanation = log.content;
      }
      if (log.stage === "suggestion_done" && log.content) {
        acc[chunkIndex].suggestion = log.content;
      }
    }
    return acc;
  }, {} as Record<number, { chunkIndex: number; explanation: string; suggestion: string }>);

  const language = logs.find((log) => log.stage === "language_detected")?.language;
  const totalChunks = logs.find((log) => log.stage === "chunking")?.total_chunks;
  const hasResults = Object.keys(chunkResults).length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-sm px-6 py-4 rounded-2xl shadow-sm border border-gray-200 mb-4">
            <div className="text-3xl">🧠</div>
            <div className="text-left">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Smart Code Explainer
              </h1>
              <p className="text-gray-600 text-sm mt-1">
                Analyse intelligente • Explications détaillées • Suggestions pratiques
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Colonne de gauche - Éditeur et contrôles */}
          <div className="space-y-6">
            {/* Éditeur de code */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-gray-900 to-gray-800 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <span className="text-blue-400">📝</span>
                    Éditeur de code
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={clearCode}
                      disabled={loading || !code.trim()}
                      className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition disabled:opacity-50"
                    >
                      🗑️ Effacer
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="p-1 bg-gray-900">
                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  rows={12}
                  className="w-full p-4 font-mono text-sm bg-gray-900 text-gray-100 resize-none focus:outline-none caret-blue-400"
                  placeholder="Collez votre code ici ou commencez à taper..."
                  spellCheck={false}
                />
              </div>

              {/* Barre d'info */}
              <div className="bg-gray-800 px-4 py-3 border-t border-gray-700">
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>💡 Astuce: Supporte tous les langages de programmation</span>
                  <span>{code.length} caractères</span>
                </div>
              </div>
            </div>

            {/* Contrôles */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex items-center gap-3">
                  <label className="font-medium text-gray-700 text-sm">🌐 Langue:</label>
                  <select
                    value={responseLanguage}
                    onChange={(e) => setResponseLanguage(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="français">Français</option>
                    <option value="english">English</option>
                    <option value="spanish">Español</option>
                    <option value="german">Deutsch</option>
                  </select>
                </div>
                
                <button
                  onClick={handleExplain}
                  disabled={loading || !code.trim()}
                  className={`flex items-center gap-3 px-6 py-3 rounded-xl font-semibold text-white transition-all ${
                    loading || !code.trim()
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transform hover:scale-105"
                  }`}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Analyse en cours...</span>
                    </>
                  ) : (
                    <>
                      <span>Expliquer le code</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Informations de détection */}
            {language && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <span className="text-blue-600 text-lg">🔍</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800">Langage détecté</h3>
                    <p className="text-gray-600">{language}</p>
                
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Colonne de droite - Résultats */}
          <div className="space-y-6">
            {/* Navigation par onglets */}
            {hasResults && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                <div className="flex border-b border-gray-200">
                  <button
                    onClick={() => setActiveTab("explanation")}
                    className={`flex-1 py-4 px-6 text-center font-medium transition-all ${
                      activeTab === "explanation"
                        ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600"
                        : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    🧩 Explications
                  </button>
                  <button
                    onClick={() => setActiveTab("suggestions")}
                    className={`flex-1 py-4 px-6 text-center font-medium transition-all ${
                      activeTab === "suggestions"
                        ? "bg-green-50 text-green-600 border-b-2 border-green-600"
                        : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    💡 Suggestions
                  </button>
                </div>
              </div>
            )}

            {/* Contenu des onglets */}
            <div className="space-y-6">
              {activeTab === "explanation" && Object.values(chunkResults).map((result) => (
                <div key={result.chunkIndex} className="space-y-4">
                  {Object.keys(chunkResults).length > 1 && (
                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl p-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider">
                         Segment {result.chunkIndex}
                        {totalChunks && ` sur ${totalChunks}`}
                      </h3>
                    </div>
                  )}

                  {result.explanation && (
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200 px-6 py-4">
                        <h4 className="font-semibold text-blue-800 flex items-center gap-2">
                          <span className="text-blue-600">📖</span>
                          Explication détaillée
                        </h4>
                      </div>
                      <div className="p-6">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            code({ className, children, ...props }) {
                              const match = /language-(\w+)/.exec(className || "");
                              const inline = !className;
                              
                              if (inline) {
                                return (
                                  <code className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-mono text-sm border border-blue-200" {...props}>
                                    {children}
                                  </code>
                                );
                              }
                              
                              const language = match ? match[1] : 'text';
                              return (
                                <CodeBlock 
                                  language={language} 
                                  value={String(children).replace(/\n$/, '')}
                                  className="my-4"
                                />
                              );
                            },
                            h1: ({ children }) => <h1 className="text-2xl font-bold text-gray-900 mt-6 mb-4">{children}</h1>,
                            h2: ({ children }) => <h2 className="text-xl font-bold text-gray-800 mt-5 mb-3">{children}</h2>,
                            h3: ({ children }) => <h3 className="text-lg font-semibold text-gray-700 mt-4 mb-2">{children}</h3>,
                            p: ({ children }) => <p className="text-gray-700 leading-relaxed mb-4">{children}</p>,
                            ul: ({ children }) => <ul className="list-disc list-inside text-gray-700 space-y-2 mb-4">{children}</ul>,
                            ol: ({ children }) => <ol className="list-decimal list-inside text-gray-700 space-y-2 mb-4">{children}</ol>,
                            li: ({ children }) => <li className="ml-4">{children}</li>,
                            blockquote: ({ children }) => (
                              <blockquote className="border-l-4 border-blue-300 pl-4 italic text-gray-600 bg-blue-50 py-2 rounded-r">
                                {children}
                              </blockquote>
                            ),
                          }}
                        >
                          {result.explanation}
                        </ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {activeTab === "suggestions" && Object.values(chunkResults).map((result) => (
                <div key={result.chunkIndex} className="space-y-4">
                  {Object.keys(chunkResults).length > 1 && (
                    <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl p-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider">
                        💡 Segment {result.chunkIndex}
                        {totalChunks && ` sur ${totalChunks}`}
                      </h3>
                    </div>
                  )}

                  {result.suggestion && (
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                      <div className="bg-gradient-to-r from-green-50 to-green-100 border-b border-green-200 px-6 py-4">
                        <h4 className="font-semibold text-green-800 flex items-center gap-2">
                          Suggestions d'amélioration
                        </h4>
                      </div>
                      <div className="p-6">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            code({ className, children, ...props }) {
                              const match = /language-(\w+)/.exec(className || "");
                              const inline = !className;
                              
                              if (inline) {
                                return (
                                  <code className="bg-green-50 text-green-700 px-1.5 py-0.5 rounded font-mono text-sm border border-green-200" {...props}>
                                    {children}
                                  </code>
                                );
                              }
                              
                              const language = match ? match[1] : 'text';
                              return (
                                <CodeBlock 
                                  language={language} 
                                  value={String(children).replace(/\n$/, '')}
                                  className="my-4"
                                />
                              );
                            },
                            h1: ({ children }) => <h1 className="text-2xl font-bold text-gray-900 mt-6 mb-4">{children}</h1>,
                            h2: ({ children }) => <h2 className="text-xl font-bold text-gray-800 mt-5 mb-3">{children}</h2>,
                            h3: ({ children }) => <h3 className="text-lg font-semibold text-gray-700 mt-4 mb-2">{children}</h3>,
                            p: ({ children }) => <p className="text-gray-700 leading-relaxed mb-4">{children}</p>,
                            ul: ({ children }) => <ul className="list-disc list-inside text-gray-700 space-y-2 mb-4">{children}</ul>,
                            ol: ({ children }) => <ol className="list-decimal list-inside text-gray-700 space-y-2 mb-4">{children}</ol>,
                            li: ({ children }) => <li className="ml-4">{children}</li>,
                            blockquote: ({ children }) => (
                              <blockquote className="border-l-4 border-green-300 pl-4 italic text-gray-600 bg-green-50 py-2 rounded-r">
                                {children}
                              </blockquote>
                            ),
                          }}
                        >
                          {result.suggestion}
                        </ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* État vide */}
              {!hasResults && !loading && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
                  <div className="text-6xl mb-4 text-gray-300">👨‍💻</div>
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">
                    Prêt à analyser votre code
                  </h3>
                  <p className="text-gray-500 max-w-md mx-auto">
                    Collez votre code dans l'éditeur et cliquez sur "Expliquer le code" pour obtenir des explications détaillées et des suggestions d'amélioration.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}