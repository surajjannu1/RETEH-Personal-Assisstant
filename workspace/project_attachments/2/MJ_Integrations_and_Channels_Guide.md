# MJ — Integrations & Channels: Implementation Guide

## Purpose

This guide explains how to turn the current **Integrations & Channels** screen into a real working system.

The goal is for MJ to actually:

- Connect external services
- Manage MCP servers
- Discover MCP tools/resources/prompts
- Authenticate users safely
- Give agents only approved capabilities
- Execute tools
- Track activity
- Monitor connection health
- Receive messages/events from Telegram, Discord, Slack, WhatsApp, etc.
- Show real status in the UI
- Disconnect/revoke access
- Keep an audit trail

> **Core idea:** The Integration Center is the management layer. MCP is the standardized tool/connection layer. Channels are communication gateways. Agents are the decision-makers.

---

# 1. Understand the Current Screenshot

The current screen contains:

- Connected Integrations
- Active Connections
- Data Syncs
- Success Rate
- Average Response Time
- All / Connected / Disconnected tabs
- Search / Filter / Sort
- Integration list
- Integration Health
- Recent Activity
- Quick Actions
- Add Integration
- Broadcast Alert

These are currently UI concepts. The backend should eventually become the source of truth.

### Important

Do **not** hard-code values such as `12 connected`, `99.6% success`, or `210ms` once the page is functional. They should come from real backend data and have clear definitions.

---

# 2. Integration ≠ MCP ≠ Agent ≠ Channel

Keep these concepts separate.

### Agent

Decides **what should be done**.

Example:

```text
Research Agent
    ↓
"I need GitHub issue information."
```

### MCP

Provides a standardized way for MJ to discover and call capabilities exposed by an MCP server.

```text
Research Agent
    ↓
MCP Client
    ↓
GitHub MCP
    ↓
GitHub API
```

### Integration

The user-facing connection/configuration inside MJ.

```text
GitHub
Connected
Account: user@example.com
Tools: discovered dynamically
Permissions: scoped
```

### Channel

An external place where the user communicates with MJ.

Examples:

- Web UI
- Desktop Overlay
- Telegram
- Discord
- WhatsApp
- Slack
- CLI

A channel is **not automatically an MCP server**.

---

# 3. Target Architecture

```text
                         MJ
                          │
                   Master Coordinator
                          │
                  ┌───────┴────────┐
                  │                │
               Agents          Project/Memory
                  │
                  ▼
             Tool Resolver
                  │
            Permission Manager
                  │
               MCP Manager
                  │
       ┌──────────┼───────────┐
       ▼          ▼           ▼
    GitHub      Google      Browser
      MCP         MCP         MCP
       │          │           │
       ▼          ▼           ▼
    GitHub      Gmail      Browser
               Calendar
               Drive
```

Separately:

```text
Telegram ─┐
Discord ──┤
WhatsApp ─┤
Slack ────┤
Web UI ───┤
CLI ──────┘
     │
     ▼
Channel Gateway
     │
     ▼
MJ Gateway / Event Bus
     │
     ▼
Master Coordinator
```

The two systems can interact, but they should remain conceptually separate.

---

# 4. What MCP Does

MCP (Model Context Protocol) is an open standard for connecting AI applications to systems that expose capabilities such as **tools, resources and prompts**.

A typical lifecycle is:

```text
MJ MCP Client
      │
      │ initialize
      ▼
MCP Server
      │
      ├── discover tools
      ├── discover resources
      └── discover prompts
```

Then MJ can call a tool:

```text
tools/call
      ↓
github.create_pull_request
      ↓
MCP Server
      ↓
GitHub API
```

The current MCP TypeScript SDK documents this client/server model and dynamic tool discovery/calling. MCP servers can expose tools, resources and prompts, while clients connect and invoke them.

---

# 5. MJ as an MCP Host/Client

MJ will primarily act as an **MCP host/client**.

```text
MJ
 └── MCP Client
       ├── GitHub MCP Server
       ├── Google MCP Server
       ├── Playwright MCP Server
       └── PostgreSQL MCP Server
```

MJ therefore does not need custom code for every external service.

---

# 6. MCP Manager

Create a backend component called:

```text
MCPManager
```

Responsibilities:

1. Register MCP servers
2. Install MCP servers
3. Start local MCP servers
4. Connect to remote MCP servers
5. Authenticate
6. Initialize sessions/connections
7. Discover tools
8. Discover resources
9. Discover prompts
10. Track connection state
11. Reconnect when appropriate
12. Close connections
13. Expose tools to agents
14. Enforce permission policies
15. Record activity
16. Handle errors
17. Monitor health

Agents should **not** manage MCP connections themselves.

---

# 7. Add Integration Lifecycle

When the user clicks **Add Integration**:

```text
Select integration / MCP
        ↓
Read metadata/configuration
        ↓
Validate
        ↓
Authenticate if needed
        ↓
Start/connect
        ↓
Initialize MCP
        ↓
Discover capabilities
        ↓
Apply permission policy
        ↓
Store connection metadata
        ↓
Health check
        ↓
Mark connected
```

---

# 8. GitHub as the First Real MCP

GitHub is a strong first integration because MJ is heavily focused on coding.

The official GitHub MCP Server can expose repository/code access, issues, pull requests, workflow intelligence and other GitHub capabilities.

Start with read operations:

- List repositories
- Read repository
- Search code
- Read issues
- Read pull requests
- Inspect workflow runs

Then add write operations:

- Create issue
- Create branch
- Create PR
- Comment
- Manage workflows

Production/write actions should go through MJ's permission system.

---

# 9. Google Workspace

Next, add Google Workspace capabilities such as:

- Gmail
- Calendar
- Drive
- Docs
- Sheets
- Slides
- Tasks
- Chat

There are MCP implementations that expose multiple Workspace APIs through one server. Treat this as one connection with service/tool-level permissions where practical.

Example UI:

```text
Google Workspace
Connected

Services
├── Gmail       ✓
├── Calendar    ✓
├── Drive       ✓
├── Docs        ✓
├── Sheets      ○
└── Slides      ○
```

---

# 10. Local vs Remote MCP

## Local MCP

MJ starts a process on the user's machine:

```text
MJ
 ↓
spawn process
 ↓
MCP server
 ↓
stdio
```

Useful for local/private tools.

## Remote MCP

MJ connects to a network endpoint:

```text
MJ
 ↓
HTTPS / supported transport
 ↓
Remote MCP server
```

Useful for hosted services.

Do not assume every MCP server supports every transport.

---

# 11. Authentication

Keep authentication separate from tool execution.

Possible mechanisms include:

- OAuth
- API keys
- Personal access tokens
- Environment credentials
- Local credentials
- Service accounts where appropriate

Typical OAuth flow:

```text
MJ
 ↓
Connect
 ↓
External authorization
 ↓
User grants access
 ↓
Callback
 ↓
Secure credential storage
 ↓
MCP connection
```

Never put secrets directly in React/frontend code.

Current MCP authorization guidance supports OAuth-based authorization for protected HTTP MCP servers; exact authentication requirements depend on the server.

---

# 12. Credential Manager

Create:

```text
CredentialManager
```

Store/retrieve secrets through a secure mechanism appropriate to the desktop OS/deployment.

The UI should see:

```text
Connected
```

not:

```text
access_token=xxxxxxxx
```

Do not store plaintext credentials in SQLite.

---

# 13. Permission Architecture

A connected integration does **not** mean unrestricted access.

```text
Integration
    ↓
Available tools
    ↓
Permission policy
    ↓
Agent requests tool
    ↓
Allow / Ask / Deny
    ↓
MCP execution
```

Example:

```text
GitHub

Read repository        ALLOWED
Read issues            ALLOWED
Create issue           ASK
Merge PR               ASK
Delete repository      DENY
```

Use MJ's existing model:

- Allow Once
- Allow Session
- Deny

---

# 14. Tool-Level Permissions

Where practical, permissions should apply to individual tools/actions.

```text
github.read_repository
    → allow

github.create_issue
    → allow_once

github.merge_pull_request
    → require_confirmation

github.delete_repository
    → deny
```

The LLM can request an action, but it should **not be the authority that decides whether the action is allowed**.

---

# 15. Agent-to-Tool Access

Do not give every agent every tool.

Example:

```text
Coding Agent
 ├── GitHub
 ├── Filesystem
 ├── Git
 ├── Docker
 └── Deployment

Research Agent
 ├── Web Search
 ├── Browser
 └── Knowledge tools

Notification Agent
 ├── Telegram
 ├── Discord
 └── Slack

Memory Agent
 ├── Memory database
 └── Project knowledge
```

This is a security boundary as well as an architecture choice.

---

# 16. Tool Registry

Create:

```text
ToolRegistry
```

It should know:

```text
Tool name
Description
Provider
MCP server
Allowed agents
Permission level
Risk level
Input schema
Output schema
Availability
```

Example:

```text
github.create_issue

Provider:
GitHub MCP

Allowed agents:
CodingAgent

Risk:
Medium

Permission:
Confirmation required
```

The important benefit is that agents do not need to hard-code every integration.

---

# 17. Integration Database

Conceptual tables:

```text
integrations
------------
id
name
type
provider
status
transport
server_url
created_at
updated_at
last_health_check
last_error
```

```text
mcp_servers
-----------
id
name
version
source
transport
endpoint
command
status
capabilities
created_at
updated_at
```

```text
tools
-----
id
server_id
name
description
schema
risk_level
status
```

```text
permissions
-----------
id
user_id
integration_id
tool_id
mode
scope
created_at
updated_at
```

```text
activity
--------
id
timestamp
source
event_type
integration_id
tool_id
status
duration_ms
summary
error
```

You can start with fewer tables and split them as the implementation grows.

---

# 18. Dynamic Tool Discovery

Do not manually hard-code every MCP tool into the frontend.

After connecting:

```text
MCP Server
   ↓
List/discover tools
   ↓
MJ Tool Registry
   ↓
Permission policy
   ↓
Integration UI
```

This means an MCP server can expose new capabilities without requiring a new React component for every tool.

---

# 19. Integration API

Suggested FastAPI endpoints:

```text
GET    /integrations
GET    /integrations/:id
POST   /integrations
POST   /integrations/:id/connect
POST   /integrations/:id/disconnect
DELETE /integrations/:id
POST   /integrations/:id/test
GET    /integrations/:id/health
GET    /integrations/:id/tools
GET    /integrations/:id/activity
GET    /integrations/metrics
```

MCP-specific:

```text
GET    /mcp/servers
POST   /mcp/servers
POST   /mcp/servers/:id/start
POST   /mcp/servers/:id/stop
POST   /mcp/servers/:id/reconnect
GET    /mcp/servers/:id/tools
GET    /mcp/servers/:id/resources
GET    /mcp/servers/:id/prompts
```

These are proposed MJ API shapes, not MCP specification endpoints.

---

# 20. Add Integration UI

When the user clicks:

```text
+ Add Integration
```

show:

```text
Add Integration

Search integrations...

Messaging
Developer Tools
Google Workspace
Productivity
Browser
Databases
Cloud
DevOps
AI
Files
Other
```

Each integration card should show:

- Name
- Category
- Provider/source
- MCP/local/remote type
- Authentication method
- Requested permissions
- Available tools after connection
- Security/trust information
- Connect button

---

# 21. MCP Registry / Marketplace

Eventually the Add Integration experience can include:

```text
Featured
Installed
Official
Community
Local
Remote
```

The official MCP Registry provides discovery and metadata for MCP servers.

**Important:** Do not automatically install arbitrary community MCP servers just because they are listed. Treat third-party MCP servers as executable/integrated software and apply trust, validation and permission policies.

---

# 22. MCP Installation Pipeline

For a local MCP:

```text
Registry
 ↓
Select server
 ↓
Inspect metadata
 ↓
Validate source/package
 ↓
Security checks
 ↓
Install
 ↓
Register
 ↓
Start
 ↓
Initialize
 ↓
Discover tools
```

For remote MCP:

```text
Registry
 ↓
Inspect endpoint
 ↓
Validate metadata
 ↓
Connect
 ↓
Authenticate
 ↓
Initialize
 ↓
Discover tools
```

---

# 23. Security Scanner

Because MJ may install third-party MCP servers, consider an MCP security review/scanner.

Check where practical:

- Publisher/source
- Package metadata
- Requested permissions
- Network access
- File access
- Shell execution
- Environment variables
- Credential requirements
- Known vulnerabilities where available

Do not claim that scanning makes arbitrary MCP servers safe. It only reduces risk.

---

# 24. Channels

Treat channels separately from ordinary integrations.

```text
Channel Gateway

├── Web
├── Desktop Overlay
├── Telegram
├── Discord
├── WhatsApp
├── Slack
└── CLI
```

Every channel should convert an incoming message into a common MJ event.

Example:

```json
{
  "type": "USER_MESSAGE",
  "channel": "telegram",
  "conversation_id": "abc",
  "text": "Check my GitHub issues"
}
```

The orchestrator should not care whether the request came from Telegram or the Web UI.

---

# 25. Unified Conversation Model

The backend should own:

- User
- Conversation
- Project
- Task
- Memory
- Execution state

The channel is only an interface.

Example:

```text
Web UI
 ↓
"Analyze my GitHub issues"
 ↓
MJ task
 ↓
Telegram
 ↓
"Any update?"
 ↓
Same task/context
```

This is the foundation for MJ's multi-channel concept.

---

# 26. Event Bus

Use the Event Bus to connect integrations, channels and MJ components.

Example:

```text
GitHub
  ↓
GITHUB_PUSH
  ↓
Event Bus
  ├── Notification Agent
  ├── Project State
  ├── Activity Log
  └── Web UI
```

Another example:

```text
Telegram
  ↓
USER_MESSAGE
  ↓
Event Bus
  ↓
MJ Gateway
  ↓
Orchestrator
```

Suggested event types:

```text
USER_MESSAGE
MCP_CONNECTED
MCP_DISCONNECTED
MCP_ERROR
TOOL_STARTED
TOOL_COMPLETED
TOOL_FAILED
PERMISSION_REQUIRED
GITHUB_EVENT
GMAIL_RECEIVED
CALENDAR_EVENT
TASK_COMPLETED
TASK_FAILED
```

---

# 27. Recent Activity

The screenshot's **Recent Activity** should come from real events.

Example:

```text
12:42  GitHub
       Read repository

12:44  MCP
       Tool executed: search_code

12:47  Telegram
       Message received

12:49  Gmail
       Email search completed
```

Store timestamp, source, event type, status, integration, tool, duration, summary and error information.

---

# 28. Integration Health

A health monitor should test actual connections.

Example:

```text
GitHub
Healthy
Last checked: 10 seconds ago
Latency: 180ms
```

States:

```text
Healthy
Warning
Error
Disconnected
Authenticating
Connecting
Unknown
```

Do not show `Healthy` simply because a user connected it once.

---

# 29. Metrics

Define the screenshot's metrics precisely.

### Connected Integrations

Number of integrations currently connected and usable.

### Active Connections

Decide whether this means MCP sessions, channel connections, or another clearly defined metric. Do not mix meanings.

### Data Syncs

Number of actual synchronization operations during a defined time period.

### Success Rate

For example:

```text
successful calls / total calls × 100
```

Specify the time window, such as last 24 hours.

### Average Response Time

Define exactly what is measured. For an integration this could be:

```text
Tool request start
        ↓
Tool response received
```

Do not label this MJ's total response time unless it measures the complete MJ request.

---

# 30. Quick Actions

Useful actions:

```text
Add Integration
Connect MCP
Manage Channels
Test Connections
Reconnect Failed
View Activity
Manage Permissions
Open MCP Registry
```

---

# 31. Broadcast Alert

Only keep `Broadcast Alert` if MJ actually supports multi-channel broadcasting.

Architecture:

```text
MJ
 ↓
Broadcast Manager
 ↓
Channel Router
 ├── Telegram
 ├── Discord
 ├── Slack
 └── Other channels
```

Before sending:

```text
Broadcast

Channels:
☑ Telegram
☑ Discord
☐ Slack

Message:
"Deployment completed."

[Preview] [Send]
```

External messaging actions should follow permission policy.

---

# 32. How Agents Use Integrations

Example:

> "Check GitHub and tell me if there are critical issues."

```text
User
 ↓
Orchestrator
 ↓
Research Agent
 ↓
Tool Resolver
 ↓
Find GitHub issue-search tool
 ↓
Permission Manager
 ↓
MCP Manager
 ↓
GitHub MCP
 ↓
GitHub API
 ↓
Result
 ↓
Research Agent
 ↓
MJ
```

The Research Agent does not need to know how the GitHub API works.

---

# 33. Coding + Deployment

This is especially relevant because coding is one of MJ's main capabilities.

Example:

> "Build this app and deploy it."

```text
User
 ↓
Master Coordinator
 ↓
Planner
 ↓
Coding Agent
 ↓
Filesystem / GitHub MCP
 ↓
Code created
 ↓
Verification Agent
 ↓
Tests
 ↓
Build
 ↓
Deployment MCP/tool
 ↓
Hosting provider
 ↓
Health check
 ↓
Verification
 ↓
Result
```

For production deployment:

```text
Deployment requested
       ↓
Tests pass?
       ↓
Build pass?
       ↓
Permission required
       ↓
User approves
       ↓
Deploy
       ↓
Health check
       ↓
Success / rollback
```

Never silently deploy to production.

---

# 34. Complete MJ Tool Flow

Memorize this:

```text
                    USER
                      │
                      ▼
                MASTER COORDINATOR
                      │
                      ▼
                    AGENT
                      │
                      ▼
                 TOOL RESOLVER
                      │
                      ▼
              PERMISSION MANAGER
                      │
                ┌─────┴─────┐
                │           │
             Allowed      Ask
                │           │
                ▼           ▼
           MCP MANAGER   USER APPROVAL
                │
                ▼
            MCP CLIENT
                │
                ▼
            MCP SERVER
                │
                ▼
          EXTERNAL SERVICE
                │
                ▼
              RESULT
                │
                ▼
            VERIFICATION
                │
                ▼
         PROJECT / MEMORY
                │
                ▼
              USER
```

This is the core architecture.

---

# 35. Backend Structure

A conceptual structure:

```text
backend/
│
├── gateway/
├── orchestrator/
├── agents/
│   ├── coding.py
│   ├── research.py
│   ├── browser.py
│   ├── vision.py
│   ├── memory.py
│   ├── notification.py
│   └── verification.py
│
├── mcp/
│   ├── manager.py
│   ├── client.py
│   ├── registry.py
│   ├── discovery.py
│   ├── installer.py
│   └── health.py
│
├── tools/
│   ├── registry.py
│   ├── resolver.py
│   └── schemas.py
│
├── permissions/
├── channels/
├── events/
├── integrations/
├── projects/
└── memory/
```

This is conceptual. Do not create every folder on day one.

---

# 36. Frontend Structure

```text
IntegrationsPage
│
├── IntegrationStats
├── IntegrationTabs
├── IntegrationSearch
├── IntegrationFilters
├── IntegrationTable
│   └── IntegrationRow
├── IntegrationHealth
├── RecentActivity
├── QuickActions
├── AddIntegrationModal
├── IntegrationDetailsModal
├── PermissionModal
└── MCPToolViewer
```

The frontend should primarily display backend state.

---

# 37. Implementation Roadmap

## Phase 0 — Learn the Fundamentals

Learn enough of:

- REST APIs
- JSON
- FastAPI
- Async Python
- OAuth
- JSON-RPC basics
- MCP concepts
- Event Bus
- Permissions
- Database basics

Do not try to master everything before writing code.

## Phase 1 — Integration Data Layer

Create the initial models for:

```text
Integration
MCPServer
Connection
Tool
Permission
Activity
HealthCheck
CredentialReference
```

Start small.

## Phase 2 — MCP Manager

Implement:

```text
register server
connect
initialize
list tools
call tool
disconnect
health check
```

Start with one MCP server.

## Phase 3 — GitHub

Use GitHub as the first serious integration because MJ is coding-focused.

Start read-only. Then add write operations with permissions.

## Phase 4 — Google Workspace

Add Gmail, Calendar and Drive. Test authentication and permissions separately.

## Phase 5 — Browser MCP

Add browser automation and permission-sensitive actions.

## Phase 6 — Channel Gateway

Start with one channel, preferably Telegram, then expand to Discord, Slack and WhatsApp.

Prove:

```text
Channel → MJ → response → same channel
```

## Phase 7 — Event Bus

Connect integrations, channels, agents, projects, memory, notifications and UI through events.

## Phase 8 — Health + Activity

Make the dashboard metrics real.

## Phase 9 — Permissions

Make every integration use the same permission engine.

## Phase 10 — Agent Integration

Only after the MCP layer is stable should agents consume it heavily.

## Phase 11 — Deployment

Add deployment providers later and enforce:

```text
Build → Test → Verify → Approve → Deploy → Health Check
```

---

# 38. First Working Prototype

Do **not** start by implementing the entire screenshot.

Build this tiny system first:

```text
MJ
 │
 ▼
MCP Manager
 │
 ▼
GitHub MCP
 │
 ▼
discover tools
 │
 ▼
Show tools in Integration UI
 │
 ▼
Coding Agent
 │
 ▼
Call one GitHub tool
 │
 ▼
Permission
 │
 ▼
Result
 │
 ▼
Activity log
```

If this works, the core architecture is proven.

---

# 39. Milestones

### Milestone 1

> MJ can connect to one MCP server, discover its tools, show the connection in the Integration Center, allow one agent to use one tool, enforce permission, record activity and display the real result.

### Milestone 2

> MJ can manage multiple MCP servers and dynamically expose their tools to the correct agents.

### Milestone 3

> MJ can receive events from channels and route them through the same runtime.

### Milestone 4

> MJ can execute multi-step workflows across multiple integrations.

Example:

```text
"Check my GitHub issues, find critical ones,
create a report and send it to Telegram."

Research Agent
 ↓
GitHub MCP
 ↓
Analyze
 ↓
Report
 ↓
Notification Agent
 ↓
Telegram
```

---

# 40. What the Integration Center Should Ultimately Answer

The page should answer five questions:

### 1. What is connected?

```text
GitHub
Gmail
Calendar
Telegram
...
```

### 2. What can MJ do through it?

```text
Tools
Resources
Capabilities
```

### 3. What is MJ allowed to do?

```text
Permissions
Policies
Scopes
```

### 4. Is it working?

```text
Health
Latency
Errors
Last successful operation
```

### 5. What has MJ done with it?

```text
Activity
Audit
Tool calls
Events
```

If the page answers those five questions, it becomes a real control plane instead of a decorative dashboard.

---

# 41. Final Mental Model

Remember this sentence:

> **The agent decides what to do, the Tool Registry finds the capability, the Permission Manager decides whether it may happen, the MCP Manager connects to the capability, the MCP server talks to the external service, and Verification checks the result.**

That is the foundation of MJ's integration architecture.

---

# 42. Official/Current References Used for This Guide

- Model Context Protocol official registry and documentation
- MCP TypeScript SDK v2 documentation
- MCP authorization documentation
- GitHub's official MCP Server documentation

The MCP ecosystem changes quickly, so verify the current server configuration, authentication requirements and supported transport before implementing a specific provider.
