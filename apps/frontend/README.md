# RETEH — Local-First Autonomous Desktop AI Operating System

> A personal AI operating system that lives on your desktop, runs only when you want it to, and keeps your data local by default.

## 🧠 What is RETEH?

RETEH is not another chatbot. It's a **personal desktop AI operating system** that can:

- Understand natural language and plan tasks autonomously
- Control your applications and tools
- Remember previous interactions and learn from experience
- Execute multi-step workflows with specialized agents
- Work local-first with optional cloud LLM support

## 🏗️ Architecture

```
USER → Input (Chat / Voice / CLI)
  → LLM Brain (GPT / Claude / Gemini / Ollama)
    → Planner (Goal → Task Graph)
      → Agent Runtime (Specialized Agents)
        → Tool Execution (Browser / Terminal / Files / APIs)
          → Memory (Vector DB + Conversation + Knowledge)
            → Output (Text / Voice / Desktop Overlay)
```
