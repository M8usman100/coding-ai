import React, { useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import DOMPurify from "dompurify";
import { marked } from "marked";
import "./styles.css";

const savedApi = () => localStorage.getItem("coding-ai-api") || "";
const sessionId = localStorage.getItem("coding-ai-session") || (() => {
  const id = "session-" + Math.random().toString(36).slice(2);
  localStorage.setItem("coding-ai-session", id);
  return id;
})();

function App() {
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [apiUrl, setApiUrl] = useState(savedApi);
  const [showSettings, setShowSettings] = useState(false);
  const [provider, setProvider] = useState("Not connected");
  const messagesEnd = useRef(null);

  function apiBase() { return apiUrl.trim().replace(/\/$/, ""); }

  async function sendMessage(event) {
    event.preventDefault();
    const text = prompt.trim();
    if (!text || loading) return;
    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setPrompt("");
    setLoading(true);
    setError("");
    try {
      const response = await fetch(apiBase() + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: text }], code, language, sessionId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed");
      setProvider(data.provider || "unknown");
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
      requestAnimationFrame(() => messagesEnd.current?.scrollIntoView({ behavior: "smooth" }));
    } catch (err) {
      setError(err.message + (apiBase() ? "" : " Set the backend URL in Settings if this is the Android app."));
    } finally {
      setLoading(false);
    }
  }

  async function clearChat() {
    try {
      const response = await fetch(apiBase() + "/api/chat/" + encodeURIComponent(sessionId), { method: "DELETE" });
      if (!response.ok) throw new Error("Server could not clear conversation history");
      setMessages([]);
      setError("");
    } catch (err) {
      setError(err.message + (apiBase() ? "" : " Check that the backend is running."));
    }
  }

  function saveSettings(event) {
    event.preventDefault();
    const value = apiUrl.trim().replace(/\/$/, "");
    if (value && !/^https?:\/\//i.test(value)) {
      setError("Backend URL must start with http:// or https://");
      return;
    }
    localStorage.setItem("coding-ai-api", value);
    setApiUrl(value);
    setShowSettings(false);
    setError("");
  }

  return (
    <main className="app-shell">
      <header>
        <div className="brand"><span className="brand-mark">&lt;/&gt;</span> Coding AI</div>
        <div className="header-actions">
          <div className="status"><span /> {provider}</div>
          <button className="clear-button" type="button" onClick={() => setShowSettings(!showSettings)}>Settings</button>
        </div>
      </header>
      {showSettings && (
        <form className="settings-panel" onSubmit={saveSettings}>
          <label htmlFor="api-url">Backend URL (leave empty for this device)</label>
          <input id="api-url" value={apiUrl} onChange={e => setApiUrl(e.target.value)} placeholder="http://192.168.1.20:3001" />
          <small>Android requires a reachable backend URL. On Windows and web, leave this empty.</small>
          <button type="submit">Save connection</button>
        </form>
      )}
      <section className="workspace">
        <aside className="code-panel">
          <div className="panel-heading">
            <label htmlFor="language">Language</label>
            <select id="language" value={language} onChange={e => setLanguage(e.target.value)}>
              {["javascript","typescript","python","java","csharp","cpp","go","rust","html","css","sql","bash"].map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <textarea className="code-editor" value={code} onChange={e => setCode(e.target.value)} spellCheck="false" placeholder="Paste code here..." aria-label="Code context" />
        </aside>
        <section className="chat-panel">
          <div className="chat-header">
            <div><h1>Code Assistant</h1><p>Local model, optional hosted fallback, and code analysis</p></div>
            {messages.length > 0 && <button className="clear-button" type="button" disabled={loading} onClick={clearChat}>Clear chat</button>}
          </div>
          <div className="messages">
            {messages.length === 0 && <div className="empty-state"><div className="empty-icon">&lt;/&gt;</div><h2>What are we building?</h2><p>Ask for a function, review code, find a bug, or explain a concept.</p></div>}
            {messages.map((message, index) => (
              <article className={`message ${message.role}`} key={index}>
                <div className="avatar">{message.role === "user" ? "U" : "&lt;/&gt;"}</div>
                {message.role === "assistant"
                  ? <div className="message-content" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(marked.parse(message.content)) }} />
                  : <div className="message-content">{message.content}</div>}
              </article>
            ))}
            {loading && <article className="message assistant"><div className="avatar">&lt;/&gt;</div><div className="typing"><span /><span /><span /></div></article>}
            <div ref={messagesEnd} />
          </div>
          {error && <div className="error-banner">{error}</div>}
          <form className="composer" onSubmit={sendMessage}>
            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) sendMessage(e); }} placeholder="Ask about your code..." rows="3" aria-label="Message" />
            <button type="submit" disabled={loading || !prompt.trim()} aria-label="Send message"><span>Send</span><b>↑</b></button>
          </form>
        </section>
      </section>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);
