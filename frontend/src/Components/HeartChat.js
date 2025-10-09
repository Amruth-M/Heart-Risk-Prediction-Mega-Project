import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function HeartChat() {
  const navigate = useNavigate();

  const [messages, setMessages] = useState([
    { from: "bot", text: "Hello! I'm your Heart Health Assistant 🤖❤️. How can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [appointmentData, setAppointmentData] = useState({
    name: "",
    contact: "",
    hospital: "",
    date: "",
    time: "",
    reason: "Heart checkup",
  });

  const chatEndRef = useRef(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showAppointmentForm]);

  // ✅ Helper to format hospital list
  const formatHospitals = (hospitals) => {
    if (!hospitals || hospitals.length === 0) return "No hospitals found nearby.";
    return hospitals
      .map((h, idx) => `${idx + 1}. ${h.name}\n   Address: ${h.address}`)
      .join("\n\n");
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = { from: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const lowerInput = input.toLowerCase().trim();
      let lat = null, lng = null;

      // ✅ Appointment detection (fuzzy)
      const appointmentPatterns = [
        "book appointment", "schedule appointment", "book me an appointment",
        "i want to book", "need appointment", "book an appoint" // catches typos
      ];
      if (appointmentPatterns.some((p) => lowerInput.includes(p))) {
        setMessages((prev) => [
          ...prev,
          { from: "bot", text: "✅ Sure! Please fill in the appointment details below:" }
        ]);
        setShowAppointmentForm(true);
        setLoading(false);
        return;
      }

      // ✅ Hospital detection with geolocation
      const hospitalPatterns = [
        "nearby hospital", "heart hospital", "cardiac hospital",
        "hospital near me", "hospital nearby"
      ];
      if (hospitalPatterns.some((p) => lowerInput.includes(p)) && navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject,
              { enableHighAccuracy: true, timeout: 10000 })
          );
          lat = position.coords.latitude;
          lng = position.coords.longitude;
        } catch {
          // Ignore location errors
        }
      }

      // ✅ Fallback → send to backend
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input, lat, lng }),
      });

      if (!response.ok) throw new Error(`Server Error: ${response.status}`);
      const data = await response.json();

      let botText = data.reply;
      if (data.hospitals && data.hospitals.length > 0) {
        botText = `Here are some nearby heart hospitals:\n\n${formatHospitals(data.hospitals)}`;
      }

      setMessages((prev) => [...prev, { from: "bot", text: botText }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { from: "bot", text: "⚠️ Sorry, something went wrong. Please try again." }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const submitAppointment = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:8000/book-appointment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(appointmentData),
      });
      const data = await response.json();
      if (response.ok) {
        setMessages((prev) => [
          ...prev,
          { from: "bot", text: `✅ Appointment booked successfully!\nID: ${data.appointment_id}` }
        ]);
        setShowAppointmentForm(false);
        setAppointmentData({
          name: "", contact: "", hospital: "", date: "", time: "", reason: "Heart checkup"
        });
      } else {
        setMessages((prev) => [...prev, { from: "bot", text: `⚠️ Error: ${data.error}` }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { from: "bot", text: "⚠️ Failed to book appointment. Please try again." }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const goHome = () => navigate("/");

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        padding: "100px 20px 40px",
        background: "linear-gradient(to bottom, #ff6b6b, #ff4d4d)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      }}
    >
      {/* Home Button */}
      <button
        onClick={goHome}
        style={{
          marginBottom: 16,
          padding: "10px 22px",
          background: "#fff",
          border: "2px solid #ff1a1a",
          borderRadius: 8,
          cursor: "pointer",
          fontWeight: 600,
          color: "#ff1a1a",
        }}
      >
        🏠 Home
      </button>

      <h2 style={{ marginBottom: 20, color: "#fff" }}>Heart Health AI Chat 🤖❤️</h2>

      {/* Chat Window */}
      <div
        style={{
          borderRadius: 20,
          padding: 20,
          width: "100%",
          maxWidth: 600,
          height: 500,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          background: "#ffe5e5",
          boxShadow: "0 8px 18px rgba(0,0,0,0.08)",
        }}
      >
        {messages.map((msg, idx) => (
          <div key={idx} style={{ alignSelf: msg.from === "user" ? "flex-end" : "flex-start", maxWidth: "80%" }}>
            <div
              style={{
                padding: "12px 18px",
                borderRadius: 20,
                background: msg.from === "user" ? "#ffb3b3" : "#ff4d4d",
                color: msg.from === "user" ? "#141416" : "#fff",
                whiteSpace: "pre-line",
              }}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {loading && <div style={{ color: "#ff4d4d" }}>HeartCare AI is typing...</div>}
        <div ref={chatEndRef} />
      </div>

      {/* Input Section */}
      {!showAppointmentForm && (
        <div style={{ display: "flex", marginTop: 16, gap: 10, width: "100%", maxWidth: 600 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type your question about heart health..."
            style={{ flex: 1, padding: 14, borderRadius: 14, border: "1px solid #ff9999" }}
          />
          <button
            onClick={sendMessage}
            style={{
              padding: "12px 22px",
              borderRadius: 14,
              border: "none",
              background: "#ff1a1a",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Send
          </button>
        </div>
      )}

      {/* Appointment Form */}
      {showAppointmentForm && (
        <div
          style={{
            marginTop: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
            width: "100%",
            maxWidth: 600,
            background: "#fff0f0",
            padding: 16,
            borderRadius: 14,
          }}
        >
          {["name", "contact", "hospital", "date", "time"].map((field) => (
            <input
              key={field}
              type={field === "date" ? "date" : field === "time" ? "time" : "text"}
              placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
              value={appointmentData[field]}
              onChange={(e) => setAppointmentData({ ...appointmentData, [field]: e.target.value })}
              style={{ padding: 12, borderRadius: 8, border: "1px solid #ff9999" }}
            />
          ))}
          <button
            onClick={submitAppointment}
            style={{
              padding: "12px 22px",
              borderRadius: 12,
              border: "none",
              background: "#ff1a1a",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Book Appointment
          </button>
        </div>
      )}
    </div>
  );
}
