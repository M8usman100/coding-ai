import React, { useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import { marked } from "marked";
import "./styles.css";

function App() {
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEnd = useRef(null);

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
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, code, language }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed");
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
      requestAnimationFrame(() =>
        messagesEnd.current?.scrollIntoView({ behavior: "smooth" })
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <header>
        <div className="brand"><span className="brand-mark">&lt;/&gt;</span> Coding AI</div>
        <div className="status"><span /> GitHub Models</div>
      </header>

      <section className="workspace">
        <aside className="code-panel">
          <div className="panel-heading">
            <label htmlFor="language">Language</label>
            <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="csharp">C#</option>
              <option value="cpp">C++</option>
              <option value="go">Go</option>
              <option value="rust">Rust</option>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
              <option value="sql">SQL</option>
              <option value="bash">Shell</option>
            </select>
          </div>
          <textarea
            className="code-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck="false"
            placeholder="Paste code here..."
            aria-label="Code context"
          />
        </aside>

        <section className="chat-panel">
          <div className="chat-header">
            <div>
              <h1>Code Assistant</h1>
              <p>Write, debug, explain, and improve code</p>
            </div>
            {messages.length > 0 && (
              <button className="clear-button" onClick={() => setMessages([])}>
                Clear chat
              </button>
            )}
          </div>

          <div className="messages">
            {messages.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">&lt;/&gt;</div>
                <h2>What are we building?</h2>
                <p>Ask for a function, review code, find a bug, or explain a concept.</p>
              </div>
            )}
            {messages.map((message, index) => (
              <article className={`message ${message.role}`} key={index}>
                <div className="avatar">{message.role === "user" ? "U" : "&lt;/&gt;"}</div>
                {message.role === "assistant" ? (
                  <div
                    className="message-content"
                    dangerouslySetInnerHTML={{ __html: marked.parse(message.content) }}
                  />
                ) : (
                  <div className="message-content">{message.content}</div>
                )}
              </article>
            ))}
            {loading && (
              <article className="message assistant">
                <div className="avatar">&lt;/&gt;</div>
                <div className="typing"><span /><span /><span /></div>
              </article>
            )}
            <div ref={messagesEnd} />
          </div>

          {error && <div className="error-banner">{error}</div>}

          <form className="composer" onSubmit={sendMessage}>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) sendMessage(e);
              }}
              placeholder="Ask about your code..."
              rows="3"
              aria-label="Message"
            />
            <button type="submit" disabled={loading || !prompt.trim()} aria-label="Send message">
              <span>Send</span>
              <b>↑</b>
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><App /></React.StrictMode>
);
