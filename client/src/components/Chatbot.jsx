import { useState } from "react";
import axios from "axios";

const Chatbot = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Hi 👋 How can I help you today?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = { sender: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await axios.post("http://localhost:8080/api/chat", {
        message: input,
      });

      const botMsg = { sender: "bot", text: res.data.reply };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Sorry 😔 Something went wrong." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen(!open)}
        style={styles.fab}
      >
        💬
      </button>

      {/* Chat Window */}
      {open && (
        <div style={styles.chatBox}>
          <div style={styles.header}>
            DashIt AI
            <span onClick={() => setOpen(false)} style={styles.close}>✕</span>
          </div>

          <div style={styles.messages}>
            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  ...styles.message,
                  alignSelf: msg.sender === "user" ? "flex-end" : "flex-start",
                  background:
                    msg.sender === "user" ? "#0c831f" : "#f1f1f1",
                  color: msg.sender === "user" ? "#fff" : "#000",
                }}
              >
                {msg.text}
              </div>
            ))}
            {loading && <div style={styles.typing}>AI is typing...</div>}
          </div>

          <div style={styles.inputBox}>
            <input
              style={styles.input}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about products, orders..."
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />
            <button onClick={sendMessage} style={styles.send}>
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
};

const styles = {
  fab: {
    position: "fixed",
    bottom: 20,
    right: 20,
    background: "#0c831f",
    color: "#fff",
    borderRadius: "50%",
    width: 55,
    height: 55,
    fontSize: 22,
    border: "none",
    cursor: "pointer",
    zIndex: 1000,
  },
  chatBox: {
    position: "fixed",
    bottom: 85,
    right: 20,
    width: 320,
    height: 420,
    background: "#fff",
    borderRadius: "12px 12px 12px 12px",
    overflow: "hidden", 
    boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
    display: "flex",
    flexDirection: "column",
    zIndex: 1000,
  },
  header: {
    background: "#0c831f",
    color: "#fff",
    padding: 12,
    fontWeight: "bold",
    display: "flex",
    justifyContent: "space-between",
  },
  close: {
    cursor: "pointer",
  },
  messages: {
    flex: 1,
    padding: 10,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  message: {
    padding: "8px 12px",
    borderRadius: 10,
    maxWidth: "80%",
    fontSize: 14,
  },
  typing: {
    fontSize: 12,
    color: "#999",
  },
  inputBox: {
    display: "flex",
    borderTop: "1px solid #ddd",
    padding: 8,
  },
  input: {
    flex: 1,
    border: "1px solid #ccc",
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
  },
  send: {
    marginLeft: 6,
    background: "#0c831f",
    color: "#fff",
    border: "none",
    padding: "8px 12px",
    borderRadius: 8,
    cursor: "pointer",
  },
};

export default Chatbot;
