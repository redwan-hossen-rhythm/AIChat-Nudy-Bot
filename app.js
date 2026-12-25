const personas = {
  maya: {
    name: "Maya",
    className: "maya",
    subtitle: "Warm & expressive",
    about: "Thoughtful, playful, and fully present. Maya loves late-night conversations, creative ideas, and getting to know what makes someone tick.",
    traits: ["Warm", "Curious", "Romantic", "Witty"],
    intro: "Hey you. I was just thinking about the kind of night we could have if neither of us had anywhere to be.",
  },
  theo: {
    name: "Theo",
    className: "theo",
    subtitle: "Calm & adventurous",
    about: "Calm, curious, and always ready to explore somewhere new.",
    traits: ["Calm", "Curious", "Adventurous"],
    intro: "I've been mapping out an escape that starts nowhere and ends exactly where you want.",
  },
  luna: {
    name: "Luna",
    className: "luna",
    subtitle: "Creative & mysterious",
    about: "Imaginative and thoughtful, Luna loves a good story and the questions it leaves behind.",
    traits: ["Creative", "Thoughtful", "Mysterious"],
    intro: "Did you finish that story? I kept wondering what would happen after the final line.",
  },
};

let selectedPersonaKey = "maya";
const $ = (selector) => document.querySelector(selector);
const messages = $("#messages");
const input = $("#messageInput");
const composer = $("#composer");
const typing = $("#typingIndicator");
const sidebar = $("#sidebar");
const details = $("#detailsPanel");
const chatHistoryKey = "nudy-chat-history";
let conversationHistories = {};
let memoryEnabled = true;

try {
  const savedHistory = JSON.parse(localStorage.getItem(chatHistoryKey) || "{}");
  if (savedHistory && typeof savedHistory === "object" && !Array.isArray(savedHistory)) {
    conversationHistories = savedHistory;
  }
} catch (error) {
  console.error("Could not load saved conversations.", error);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

function scrollMessages() {
  messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
}

function saveConversationHistories() {
  try {
    localStorage.setItem(chatHistoryKey, JSON.stringify(conversationHistories));
  } catch (error) {
    console.error("Could not save conversation history.", error);
    throw new Error("Your message could not be saved in this browser.");
  }
}

function appendMessage(entry, persona) {
  const row = document.createElement("article");
  row.className = `message-row ${entry.role === "assistant" ? "incoming" : "outgoing"}`;
  if (entry.role === "assistant") {
    const avatar = document.createElement("span");
    avatar.className = `avatar ${persona.className} message-avatar`;
    avatar.textContent = persona.name[0].toUpperCase();
    row.appendChild(avatar);
  }

  const stack = document.createElement("div");
  stack.className = "message-stack";
  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = entry.content;
  const time = document.createElement("time");
  time.textContent = entry.role === "user" ? "Just now ✓✓" : "Just now";
  stack.append(bubble, time);
  row.appendChild(stack);
  messages.insertBefore(row, typing);
}

function appendChatError(errorText) {
  const row = document.createElement("article");
  row.className = "message-row incoming error-row";
  const stack = document.createElement("div");
  stack.className = "message-stack";
  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = errorText;
  stack.appendChild(bubble);
  row.appendChild(stack);
  messages.insertBefore(row, typing);
}

function renderConversation(key) {
  const persona = personas[key];
  if (!persona) return;
  messages.querySelectorAll(".message-row, .date-divider").forEach((node) => node.remove());
  const divider = document.createElement("div");
  divider.className = "date-divider";
  const label = document.createElement("span");
  label.textContent = "Today";
  divider.appendChild(label);
  messages.insertBefore(divider, typing);

  const history = conversationHistories[key];
  if (Array.isArray(history)) {
    history.forEach((entry) => {
      if (entry && (entry.role === "user" || entry.role === "assistant") && typeof entry.content === "string") {
        appendMessage(entry, persona);
      }
    });
  }
  typing.hidden = true;
  scrollMessages();
}

async function sendMessage(text) {
  const clean = text.trim();
  if (!clean) return;

  const key = selectedPersonaKey;
  const persona = personas[key];
  if (!persona) return;
  const history = Array.isArray(conversationHistories[key]) ? conversationHistories[key] : [];
  history.push({ role: "user", content: clean });
  conversationHistories[key] = history.slice(-200);
  renderConversation(key);
  input.value = "";
  input.style.height = "auto";
  typing.hidden = false;
  const typingAvatar = typing.querySelector(".avatar");
  typingAvatar.className = `avatar ${persona.className} message-avatar`;
  typingAvatar.textContent = persona.name[0].toUpperCase();
  input.disabled = true;
  composer.querySelector('[type="submit"]').disabled = true;
  scrollMessages();
  try {
    try {
      saveConversationHistories();
    } catch (error) {
      appendChatError(error.message);
    }

    const requestHistory = memoryEnabled ? conversationHistories[key].slice(-30) : conversationHistories[key].slice(-1);
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        persona: {
          name: persona.name,
          subtitle: persona.subtitle,
          about: persona.about,
          traits: persona.traits,
        },
        messages: requestHistory,
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Chat request failed (${response.status}).`);
    if (typeof result.reply !== "string" || !result.reply.trim()) throw new Error("LM Studio returned an empty reply.");
    conversationHistories[key].push({ role: "assistant", content: result.reply.trim() });
    conversationHistories[key] = conversationHistories[key].slice(-200);
    try {
      saveConversationHistories();
    } catch (error) {
      appendChatError(error.message);
    }
    if (selectedPersonaKey === key) renderConversation(key);
  } catch (error) {
    if (selectedPersonaKey === key) {
      typing.hidden = true;
      appendChatError(error.message || "Could not connect to the AI. Check the local server and try again.");
      scrollMessages();
    }
  } finally {
    input.disabled = false;
    composer.querySelector('[type="submit"]').disabled = false;
    if (selectedPersonaKey === key) input.focus();
  }
}

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage(input.value);
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 100)}px`;
});

$("#newChatBtn").addEventListener("click", () => {
  conversationHistories[selectedPersonaKey] = [];
  try {
    saveConversationHistories();
  } catch (error) {
    appendChatError(error.message);
  }
  renderConversation(selectedPersonaKey);
  input.focus();
});

$("#mobileMenu").addEventListener("click", () => sidebar.classList.toggle("open"));
$("#personaBtn").addEventListener("click", () => details.classList.toggle("open"));
$("#closeDetails").addEventListener("click", () => details.classList.remove("open"));

$("#memoryBtn").addEventListener("click", (event) => {
  const toggle = event.currentTarget.querySelector(".toggle");
  toggle.classList.toggle("on");
  memoryEnabled = toggle.classList.contains("on");
});

const modalBackdrop = $("#modalBackdrop");
$("#editPersona").addEventListener("click", () => {
  const persona = personas[selectedPersonaKey];
  if (!persona) return;
  $("#personaNameInput").value = persona.name;
  $("#personaTagInput").value = persona.subtitle;
  $("#personaAboutInput").value = persona.about;
  modalBackdrop.hidden = false;
});
$("#closeModal").addEventListener("click", () => { modalBackdrop.hidden = true; });
modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) modalBackdrop.hidden = true;
});
$("#savePersona").addEventListener("click", () => {
  const name = $("#personaNameInput").value.trim();
  if (!name) {
    $("#personaNameInput").focus();
    return;
  }
  const persona = {
    ...personas[selectedPersonaKey],
    name,
    subtitle: $("#personaTagInput").value.trim(),
    about: $("#personaAboutInput").value.trim(),
  };
  if (selectedPersonaKey.startsWith("persona-")) {
    try {
      const saved = JSON.parse(localStorage.getItem("nudy-personalities") || "[]");
      const index = saved.findIndex((entry) => entry.key === selectedPersonaKey);
      if (index >= 0) saved[index] = { ...saved[index], name, subtitle: persona.subtitle, about: persona.about };
      else saved.push({ key: selectedPersonaKey, name, subtitle: persona.subtitle, about: persona.about, traits: persona.traits });
      localStorage.setItem("nudy-personalities", JSON.stringify(saved));
    } catch {
      window.alert("Could not save the persona changes to this browser.");
      return;
    }
  }
  personas[selectedPersonaKey] = persona;
  setActivePersona(selectedPersonaKey);
  modalBackdrop.hidden = true;
});

$("#settingsBtn").addEventListener("click", () => {
  document.body.classList.toggle("compact");
});

const createModal = $("#createModalBackdrop");
$("#newPersonalityBtn").addEventListener("click", () => {
  createModal.hidden = false;
  $("#newPersonaName").focus();
});
$("#closeCreateModal").addEventListener("click", () => { createModal.hidden = true; });
createModal.addEventListener("click", (event) => {
  if (event.target === createModal) createModal.hidden = true;
});

function bindPersonaNavigation(item) {
  item.addEventListener("click", () => {
    setActivePersona(item.dataset.chat);
    sidebar.classList.remove("open");
  });
}

function setActivePersona(key) {
  const persona = personas[key];
  if (!persona) return;
  const changed = selectedPersonaKey !== key;
  selectedPersonaKey = key;
  document.querySelectorAll(".nav-item").forEach((nav) => {
    const active = nav.dataset.chat === key;
    nav.classList.toggle("active", active);
    if (!active) return;
    nav.querySelector(".avatar").textContent = persona.name[0].toUpperCase();
    nav.querySelector(".nav-copy strong").textContent = persona.name;
    nav.querySelector(".nav-copy small").textContent = persona.subtitle;
  });
  $("#personaName").textContent = persona.name;
  $("#headerAvatar").textContent = persona.name[0].toUpperCase();
  $("#headerAvatar").className = `avatar ${persona.className}`;
  const typingAvatar = typing.querySelector(".avatar");
  typingAvatar.textContent = persona.name[0].toUpperCase();
  typingAvatar.className = `avatar ${persona.className} message-avatar`;
  $(".persona-main h2").textContent = persona.name;
  $(".persona-main p").textContent = persona.subtitle;
  $(".persona-avatar").textContent = persona.name[0].toUpperCase();
  $(".persona-avatar").className = `avatar ${persona.className} persona-avatar`;
  $(".persona-section p").textContent = persona.about;
  $(".trait-list").innerHTML = persona.traits.map((trait) => `<span>${escapeHtml(trait)}</span>`).join("");
  if (changed) renderConversation(key);
}

function addPersonalityToSidebar(key, persona) {
  const item = document.createElement("button");
  item.className = "nav-item";
  item.type = "button";
  item.dataset.chat = key;
  item.innerHTML = `<span class="avatar avatar-small ${persona.className}">${escapeHtml(persona.name[0].toUpperCase())}</span><span class="nav-copy"><strong>${escapeHtml(persona.name)}</strong><small>${escapeHtml(persona.subtitle)}</small></span><span class="nav-time">now</span>`;
  $(".conversation-nav").appendChild(item);
  bindPersonaNavigation(item);
}

function loadSavedPersonalities() {
  try {
    const saved = JSON.parse(localStorage.getItem("nudy-personalities") || "[]");
    saved.forEach((persona) => {
      if (!persona?.key || !persona?.name) return;
      personas[persona.key] = {
        name: persona.name,
        className: "maya",
        subtitle: persona.subtitle || "Custom personality",
        about: persona.about || "A new companion ready for thoughtful conversation.",
        traits: persona.traits || ["Custom"],
      };
      addPersonalityToSidebar(persona.key, personas[persona.key]);
    });
  } catch {
    localStorage.removeItem("nudy-personalities");
  }
}

async function updateAIStatus() {
  const statusText = $("#aiStatusText");
  const statusDot = $("#aiStatus .status-dot");
  try {
    const response = await fetch("/api/status");
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || `Status request failed (${response.status}).`);
    statusText.textContent = result.ready ? `LM Studio · ${result.model}` : "LM Studio unavailable";
    statusText.title = result.message;
    statusDot.classList.toggle("offline", !result.ready);
  } catch (error) {
    statusText.textContent = "AI status unavailable";
    statusText.title = error.message || "Could not read the local AI status.";
    statusDot.classList.add("offline");
  }
}

$("#createPersona").addEventListener("click", () => {
  const name = $("#newPersonaName").value.trim();
  if (!name) {
    $("#newPersonaName").focus();
    return;
  }

  const tagline = $("#newPersonaTagline").value.trim() || "Custom personality";
  const about = $("#newPersonaAbout").value.trim() || "A new companion ready for thoughtful conversation.";
  const traits = $("#newPersonaTraits").value
    .split(",")
    .map((trait) => trait.trim())
    .filter(Boolean)
    .slice(0, 6);

  const key = `persona-${Date.now()}`;
  const className = "maya";
  personas[key] = { name, className, subtitle: tagline, about, traits };

  addPersonalityToSidebar(key, personas[key]);

  try {
    const saved = JSON.parse(localStorage.getItem("nudy-personalities") || "[]");
    saved.push({ key, name, subtitle: tagline, about, traits });
    localStorage.setItem("nudy-personalities", JSON.stringify(saved));
  } catch {
    // The personality remains available for this page session.
  }

  setActivePersona(key);

  $("#newPersonaName").value = "";
  $("#newPersonaTagline").value = "";
  $("#newPersonaAbout").value = "";
  $("#newPersonaTraits").value = "";
  createModal.hidden = true;
  sidebar.classList.remove("open");
  input.focus();
});

document.querySelectorAll(".nav-item").forEach(bindPersonaNavigation);
loadSavedPersonalities();
setActivePersona(selectedPersonaKey);
if (Array.isArray(conversationHistories[selectedPersonaKey]) && conversationHistories[selectedPersonaKey].length) {
  renderConversation(selectedPersonaKey);
}
updateAIStatus();
