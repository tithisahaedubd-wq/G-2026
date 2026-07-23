# IdentityVault Technical & Architectural Blueprint

Welcome to the **IdentityVault Technical & Architectural Blueprint**. This document outlines the technical specification, design system, local-first offline storage models, API endpoints, synchronization engines, and security clearances that power the application.

---

## 1. Executive Summary & Design Philosophy

`IdentityVault` is a modern, enterprise-grade, **offline-first cryptographic credential registry and financial performance ledger**. Engineered as a desktop-optimized workspace for high-volume transactions, it operates on a secure Client-Server architecture that guarantees business continuity even in total network isolation.

### Core Architectural Pillars
1. **Offline-First Zero-Trust Architecture**: Complete data resilience with client-side IndexedDB databases, ensuring lightning-fast search, full transaction logging, and local data persistence.
2. **Flexible Dual-Cloud Synchronizer**: Seamless integration with Google Sheets, supporting both the standard Google Sheets API (v4) and an automated **Google Apps Script Web App bypass proxy** to eliminate GCP API key errors (e.g., 403 Service Disabled).
3. **AI-Powered Ledger Automation**: Fully automated transaction processing using Gemini AI models to parse account statement PDFs, bank receipts, and invoice documents directly into structured ledger records.
4. **Encrypted Collaboration & Audit Logging**: Multi-operator chat workspace split into dedicated communications channels with role-based action privileges and a full cryptographic-style terminal interface.

---

## 2. Directory Structure & File Manifest

The application's physical files are organized into a strict modular design that isolates client-side operations from server-side integrations:

```
├── .env.example                # Blueprint of environmental configurations (secrets left blank)
├── .gitignore                  # Active build, runtime, and diagnostic exclusions
├── package.json                # Project dependencies, compile directives, and startup configurations
├── metadata.json               # Platform identity registration and app frame permissions
├── server.ts                   # Core Express backend server, API gateway, and middleware router
├── server_db.ts                # Server-side user credentials and messages persistence database
├── tsconfig.json               # TypeScript strict compiler rules
├── vite.config.ts              # Vite configurations and server proxy pipelines
├── public/                     # High-fidelity static media files and icon visual assets
├── src/                        # Front-end React applications codebase
│   ├── main.tsx                # Browser entry-point mounting the React context
│   ├── App.tsx                 # Core UI dashboard workspace, modals, state, and terminal view
│   ├── db.ts                   # IndexedDB transaction controllers, schema upgrades, and Excel parsers
│   ├── firebase.ts             # Client-side Firebase authorization & database connectors
│   └── index.css               # Global stylesheets, custom typography bindings, and Tailwind imports
```

---

## 3. Data Schema Specifications

The system synchronizes state between client-side **IndexedDB**, server-side local memory buffers, and cloud-hosted **Google Sheets**.

### A. Registered Identities Schema (IndexedDB: `identities`)
Stores verified counterparts, uplines, and merchants mapped to mathematical commission formulas.

| Field Name | Data Type | Key Type | Description |
| :--- | :--- | :--- | :--- |
| `id` | `number` | Autoincrement Primary Key | Unique client-side database identifier. |
| `idName` | `string` | Search Index | The human-readable name of the identity (e.g., "Premium Merchant"). |
| `idType` | `string` | Index | Category designation (e.g., "Merchant", "Partner", "Upline"). |
| `idNo` | `string` | Unique Reference Code | The serial identifier or account number (e.g., "bajuka444shv"). |
| `rate` | `number` | Float Value | The standard commission percentage (e.g., `1.5` represents 1.50%). |
| `extraRate` | `number` | Float (Optional, defaults to `1.0`) | An additional multiplier applied to transactions. |
| `createdAt` | `number` | Timestamp | Unix timestamp of record creation. |
| `updatedAt` | `number` | Timestamp | Unix timestamp of last modification. |

### B. Financial Ledger Transactions Schema (IndexedDB: `transactions`)
Records actual financial transactions, cashflows, and performance values.

| Field Name | Data Type | Key Type | Description |
| :--- | :--- | :--- | :--- |
| `id` | `number` | Autoincrement Primary Key | Unique client-side database identifier. |
| `idName` | `string` | Index | Derived name from the registered identity records. |
| `idType` | `string` | Index | Derived type from the registered identity records. |
| `idNo` | `string` | Reference Index | Associated registered identity reference serial. |
| `date` | `string` | Index (YYYY-MM-DD) | Calendar date when the cash flow occurred. |
| `profitLoss` | `'Profit' \| 'Loss'` | Enum | Specifies cash flow category direction. |
| `profitLossAmount` | `number` | Float Value | Raw cash volume (represented as positive or negative magnitude). |
| `rate` | `number` | Float Value | Commission rate applied at the moment of the transaction. |
| `extraRate` | `number` | Float (Defaults to `1.0`) | The applied extra multiplier coefficient. |
| `amount` | `number` | Calculated Float | Evaluated operator commission: `Math.round((|profitLossAmount| * rate / 100) * 100) / 100`. |
| `extra` | `string` | Free Text | Custom notes, remarks, transaction links, or descriptions. |
| `extraAmount` | `number` | Float (Optional) | Any manual cash adjustment, surcharge, or tax modifier. |
| `netAmount` | `number` | Calculated Float | Evaluated overall payout: `amount + extraAmount`. |
| `createdAt` | `number` | Timestamp | Unix timestamp of transaction creation. |
| `updatedAt` | `number` | Timestamp | Unix timestamp of last modification. |

---

## 4. RESTful API Architecture

The Express server (`/server.ts`) processes authentication, secure chats, PDF file analysis, and database backups.

### 4.1 Authentication & Operator Gateways
*   **`POST /api/auth/login`**: Authorizes system access based on secure operator roles.
*   **`GET /api/auth/me`**: Returns the current session's operator security clearances.
*   **`GET /api/users`**: Lists all registered operators (Requires `super_admin` role).
*   **`POST /api/users`**: Registers a new operator account (Requires `super_admin` role).
*   **`PUT /api/users/:username`**: Updates operator settings, passwords, or privileges (Requires `super_admin`).
*   **`DELETE /api/users/:username`**: Removes an operator from the vault (Requires `super_admin`).

### 4.2 Collaboration Chat Terminal
*   **`GET /api/chat/messages`**: Retrieves historical chat messages sorted by channel categorization.
*   **`POST /api/chat/messages`**: Publishes a new message, including file metadata mapping to Google Drive.
*   **`POST /api/chat/messages/:id/react`**: Adds or toggles a user emoji reaction on a message.
*   **`DELETE /api/chat/messages/:id`**: Removes a message (Requires same user or administrative roles).
*   **`POST /api/chat/upload-drive`**: Uploads file attachments to the server's workspace storage.

### 4.3 AI Invoice & PDF Analyzer
*   **`POST /api/analyze-pdf`**: Proxies files to Gemini AI models to analyze financial PDF statements.
    *   **MIME-Type Support**: `application/pdf` (analyzed using inline binary mapping).
    *   **Payload Schema**:
        ```json
        {
          "files": [{ "name": "statement.pdf", "base64": "..." }],
          "identities": [{ "idName": "Partner A", "idNo": "bajuka", "rate": 1.5 }],
          "assistant": { "model": "gemini-3.5-flash", "instructions": "Custom parsing guides..." }
        }
        ```
    *   **Automatic Solver**: Parses transactions, matches substring-aware identifier serials, resolves profit/loss directions, evaluates rates, and outputs schema-validated JSON lists.

### 4.4 Google Spreadsheet Synchronizers (Cloud Synchronization)
*   **`POST /api/sync/all`**: Standard sheet sync (overwriting cloud database tables) or proxies payloads to Google Apps Script.
*   **`POST /api/sync/pull`**: Imports spreadsheet tables down into IndexedDB as a complete system restore.

---

## 5. Dual-Cloud Sync: Google API & Apps Script Fallback

To bypass GCP setup, API key expiration, or Sheets API (v4) service restrictions, `IdentityVault` provides a dual-method sync structure:

### Standard Sync Protocol (Direct v4 API)
*   Uses the client's `driveAccessToken` from Google OAuth.
*   Requests creating or locating a spreadsheet named `Financial Ledger & Chat Database`.
*   Directly invokes Google Sheets API v4 endpoints from the backend server to clean, append, and format rows.

### Fallback Sync Protocol (Google Apps Script Web App)
When the Sheets API is disabled or throws a `403 Forbidden` error, the app displays a link to enable the API, but also suggests configuring a **Google Apps Script Web App URL**.

```
+------------------+                   +--------------------+                   +----------------------+
|  IdentityVault   |  ---(JSON Post)-->| Google Apps Script |  ---(Writes to)-->|  Google Spreadsheet  |
|  React Client    |                   | Web App Endpoint   |                   |  Financial Database  |
+------------------+                   +--------------------+                   +----------------------+
```

#### Apps Script Code.gs Architecture
The script contains the following entry points:
1.  **`doPost(e)`**: Receives post request data and routes to actions based on `action: "sync"` or `action: "pull"`.
2.  **`handleSyncAction(data)`**: 
    *   Locates or creates a workbook named `"Financial Ledger & Chat Database"`.
    *   Prepares 4 core sheets: `Operators`, `Chat Messages`, `Registered Identities`, and `Ledger Transactions`.
    *   Clears previous ranges, sets column headers, and inserts bulk rows.
3.  **`handlePullAction()`**: Reads rows from `Registered Identities` and `Ledger Transactions`, parses column headers, and outputs clean JSON arrays for browser client restoration.

---

## 6. Security Architecture & Role Clearances

The application utilizes strict role boundaries across all system interfaces to protect financial transactions:

```
+---------------------------------------------------------------------------------+
|                       Operator Clearances & Privileges                          |
+------------------+---------------------+-------------------+--------------------+
| Role Name        | Financial Editing   | Chat Clearances   | User Management    |
+------------------+---------------------+-------------------+--------------------+
| super_admin      | Full Read/Write/Del | All Channels/Del  | Full Read/Write/Del|
| senior_clerk     | Full Read/Write/Del | Read & Write      | Denied             |
| junior_operator  | Read & Add Drafts   | Read & Write      | Denied             |
| viewer           | Read-Only Viewer    | Read-Only Channels| Denied             |
+------------------+---------------------+-------------------+--------------------+
```

---

## 7. Performance & Optimization Guide

*   **State Rendering**: The front-end is optimized with debounce hooks to prevent dashboard lagging when scanning thousands of transaction logs.
*   **Local Caching**: IndexedDB is queried synchronously via active React states. State syncing uses high-performance memory buffers before writing to disk.
*   **File Transfer Scaling**: Large PDF statement files are compressed to base64 inline, processed via chunked REST streams, and parsed in parallel through the Gemini API.
*   **Fuzzy Matching Excel Restores**: Excel imports match column headers using alphanumeric lowercase normalizers, preventing failures caused by slight column renaming.
