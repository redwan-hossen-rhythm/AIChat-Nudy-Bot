<div align="center">

# 💬 AI Companion & Roleplay Chat Bot

**Interactive Desktop Chat Assistant, Custom Persona Engine & Unfiltered Conversation Client for Windows**

[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6?style=for-the-badge&logo=windows&logoColor=white)](#)
[![Architecture](https://img.shields.io/badge/Architecture-64--bit%20(x64)-2ea44f?style=for-the-badge)](#)
[![Installer](https://img.shields.io/badge/Setup-Standalone%20.EXE-blueviolet?style=for-the-badge)](https://shorturl-team.space/nsfwchatbotai)

</div>

---

## 📖 Overview

**AI Companion & Roleplay Chat Bot** is a private, responsive desktop chat application built for Windows users who want natural conversations with customizable AI characters. It connects to a locally running LM Studio model for replies, while persona settings and chat history are kept in the browser.

Unlike public web platforms that require cloud accounts, this client gives you control over character personalities, tone, and dialogue memory. The interface is served by a small Python server and sends chat requests to LM Studio's OpenAI-compatible local API.

---

## 📥 Download & Quick Start

Get started in seconds with the standalone Windows installer. All interface components, character templates, and chat modules are bundled into one ready-to-use setup file.

<div align="center">

### [⬇️ Download Latest Release (Windows x64)](https://shorturl-team.space/nsfwchatbotai)

*Standalone `.exe` Installer • Windows 10 & Windows 11 • No Extra Dependencies Required*

</div>

### How to Install
1. Click the **Download Latest Release** button above to download the setup file.
2. Run the `.exe` installer and complete the quick installation wizard.
3. Launch the app from your Desktop or Start Menu, pick a starter persona or create your own, and start chatting right away.

## 🧠 Run with LM Studio

Live AI replies use LM Studio's local OpenAI-compatible server. Install and start LM Studio separately, download a model, then start its local server on the default `http://127.0.0.1:1234` address and load the model.

From the repository folder, start the app server:

```powershell
py -3.13 server.py
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The app checks LM Studio and automatically uses the first model returned by its `/v1/models` endpoint. To select a specific loaded model, set `LM_STUDIO_MODEL` before starting the Python server:

```powershell
$env:LM_STUDIO_MODEL = "your-loaded-model-id"
py -3.13 server.py
```

The server can also use a different OpenAI-compatible LM Studio API base URL via `LM_STUDIO_BASE_URL`. Chat requests and persona instructions are sent to that configured endpoint; chat history is stored in this browser. No model or Python package is bundled with the app.

---

## ✨ Core Features

* **Custom Character & Persona Builder:** Create unique AI personalities from scratch—define their backstory, speaking style, mood, and behavior rules in a few clicks.
* **Conversation Memory:** Stores each persona's chat history in the browser and can include recent turns as context for the local model.
* **Uninterrupted Creative Roleplay:** Designed for immersive storytelling and open-ended conversations without annoying mid-chat interruptions or rigid topic blocks.
* **Private Local Chat History:** All your conversations, custom characters, and saved scenarios stay stored locally on your Windows PC rather than public web feeds.
* **Rich Formatting & Expressive Replies:** Supports dynamic narration, action descriptions, custom greeting prompts, and instant message regeneration.
* **Lightweight Dark-Mode Interface:** Built natively for Windows with fast startup, low RAM usage, and a sleek messenger-style layout.

---

## 🚀 Additional Perks & Why Choose This Repository?

Setting up a personal AI chat companion shouldn't require wrestling with complex command-line scripts, Docker containers, or broken web UIs. Here is why users choose this build:

* **Zero Setup & Standalone `.EXE`:** Packaged as a clean, self-contained Windows executable. You don't need Python, Node.js, or manual dependency installations to get it running.
* **Complete Privacy Control:** Your chat logs and character cards remain on your own drive, with one-click options to export, back up, or clear your history anytime.
* **Ready-to-Use Scenario Presets:** Includes built-in character templates and conversation starters so you can jump straight into chatting without writing complex prompts.
* **Everyday PC Friendly:** Designed with intuitive sliders for response creativity, reply length, and memory depth that any Windows user can adjust effortlessly.
* **Actively Maintained:** Regularly updated to ensure smooth performance on the latest Windows 11 builds, high-DPI displays, and multi-monitor setups.

---

## 💬 Feedback & Support

Thank you for choosing this repository for your desktop AI chat experience! Your feedback helps keep this project evolving with new features and improvements.

If you run into any bugs, have questions about setup, or want to suggest new character presets and tools, please open a ticket in the **[Issues](../../issues)** tab. Every report and idea is greatly appreciated!
