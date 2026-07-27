import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { 
  loadUsers, 
  saveUsers, 
  loadMessages, 
  saveMessages, 
  hashPassword, 
  User, 
  ChatMessage 
} from "./server_db.js";

declare global {
  namespace Express {
    interface Request {
      user?: { username: string; role: string };
    }
  }
}

dotenv.config();

const PORT = 3000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Central Cloud Data Store Constants
const CENTRAL_SPREADSHEET_ID = "1CI5EfThpJVbbDHRYPsgEE2FP6XSt6sg_DIE5hdbrVfY";
const CENTRAL_SPREADSHEET_URL = "https://docs.google.com/spreadsheets/d/1CI5EfThpJVbbDHRYPsgEE2FP6XSt6sg_DIE5hdbrVfY/edit?usp=sharing";
const CENTRAL_DRIVE_FOLDER_ID = "1N2Gku2Qulgfnq1IaDMsr9rYn9ZgOjkTQ";
const CENTRAL_DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1N2Gku2Qulgfnq1IaDMsr9rYn9ZgOjkTQ?usp=drive_link";

async function startServer() {
  const app = express();
  
  // Parse JSON bodies (up to 50MB for handling large PDF base64 payloads)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // In-memory sessions map
  const sessions = new Map<string, { username: string; role: string }>();

  // Ensure local uploads directory exists
  const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Auth Middleware
  const requireAuth = (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized. Please log in." });
    }
    const token = authHeader.split(" ")[1];
    const session = sessions.get(token);
    if (!session) {
      return res.status(401).json({ error: "Session expired or invalid. Please log in again." });
    }

    // Verify user is still active in DB
    const users = loadUsers();
    const user = users.find(u => u.username === session.username);
    if (!user || user.status === "suspended") {
      return res.status(403).json({ error: "Your account is suspended or no longer exists." });
    }

    req.user = { username: user.username, role: user.role };
    next();
  };

  // Role Checker helper
  const requireRole = (allowedRoles: string[]) => {
    return (req: any, res: any, next: any) => {
      if (!req.user || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ error: "Forbidden. You do not have permission to perform this action." });
      }
      next();
    };
  };

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // 1. Auth: Login
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required." });
    }

    const users = loadUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ error: "This user account is suspended." });
    }

    const pwdHash = hashPassword(password);
    if (user.passwordHash !== pwdHash) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const token = crypto.randomUUID();
    sessions.set(token, { username: user.username, role: user.role });

    res.json({
      token,
      user: {
        username: user.username,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt
      }
    });
  });

  // 2. Auth: Check Session (Verify and return fresh user details)
  app.get("/api/auth/me", (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No token" });
    }
    const token = authHeader.split(" ")[1];
    const session = sessions.get(token);
    if (!session) {
      return res.status(401).json({ error: "Session expired" });
    }

    const users = loadUsers();
    const user = users.find(u => u.username === session.username);
    if (!user || user.status === "suspended") {
      return res.status(401).json({ error: "Account inactive" });
    }

    res.json({
      username: user.username,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt
    });
  });

  // 3. Admin: List Users
  app.get("/api/users", requireAuth, requireRole(["super_admin"]), (req, res) => {
    const users = loadUsers();
    // Return users without password hashes
    const sanitized = users.map(u => ({
      username: u.username,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt
    }));
    res.json(sanitized);
  });

  // 4. Admin: Create / Generate User
  app.post("/api/users", requireAuth, requireRole(["super_admin"]), (req, res) => {
    const { username, password, role } = req.body;
    if (!username || !password || !role) {
      return res.status(400).json({ error: "All fields (username, password, role) are required." });
    }

    const validRoles = ["super_admin", "admin", "operator", "viewer"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: "Invalid role specified." });
    }

    const users = loadUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(409).json({ error: "Username already exists." });
    }

    const newUser: User = {
      username,
      passwordHash: hashPassword(password),
      role: role as any,
      status: "active",
      createdAt: Date.now()
    };

    users.push(newUser);
    saveUsers(users);

    res.json({
      username: newUser.username,
      role: newUser.role,
      status: newUser.status,
      createdAt: newUser.createdAt
    });
  });

  // 5. Admin: Update User (Role, status, password)
  app.put("/api/users/:username", requireAuth, requireRole(["super_admin"]), (req, res) => {
    const targetUsername = req.params.username;
    const { password, role, status } = req.body;

    const users = loadUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === targetUsername.toLowerCase());
    if (userIndex === -1) {
      return res.status(404).json({ error: "User not found." });
    }

    const user = users[userIndex];

    // Prevent modifying oneself in hazardous ways (like suspending oneself or changing role)
    const isSelf = req.user?.username.toLowerCase() === targetUsername.toLowerCase();
    if (isSelf && status === "suspended") {
      return res.status(400).json({ error: "You cannot suspend your own super admin account." });
    }
    if (isSelf && role && role !== "super_admin") {
      return res.status(400).json({ error: "You cannot demote yourself from super admin." });
    }

    if (role) {
      const validRoles = ["super_admin", "admin", "operator", "viewer"];
      if (validRoles.includes(role)) {
        user.role = role as any;
      }
    }

    if (status) {
      const validStatuses = ["active", "suspended"];
      if (validStatuses.includes(status)) {
        user.status = status as any;
        // Kill session if user is suspended
        if (status === "suspended") {
          for (const [token, s] of sessions.entries()) {
            if (s.username.toLowerCase() === targetUsername.toLowerCase()) {
              sessions.delete(token);
            }
          }
        }
      }
    }

    if (password) {
      user.passwordHash = hashPassword(password);
    }

    users[userIndex] = user;
    saveUsers(users);

    res.json({
      username: user.username,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt
    });
  });

  // 6. Admin: Delete User
  app.delete("/api/users/:username", requireAuth, requireRole(["super_admin"]), (req, res) => {
    const targetUsername = req.params.username;
    
    // Check if user is self
    if (req.user?.username.toLowerCase() === targetUsername.toLowerCase()) {
      return res.status(400).json({ error: "You cannot delete your own super admin account." });
    }

    const users = loadUsers();
    const filtered = users.filter(u => u.username.toLowerCase() !== targetUsername.toLowerCase());
    
    if (users.length === filtered.length) {
      return res.status(404).json({ error: "User not found." });
    }

    saveUsers(filtered);

    // Evict all sessions for this user
    for (const [token, s] of sessions.entries()) {
      if (s.username.toLowerCase() === targetUsername.toLowerCase()) {
        sessions.delete(token);
      }
    }

    res.json({ success: true, message: "User deleted successfully." });
  });

  // 7. Chat: List Messages
  app.get("/api/chat/messages", requireAuth, (req, res) => {
    const messages = loadMessages();
    res.json(messages);
  });

  // 8. Chat: Post Message
  app.post("/api/chat/messages", requireAuth, (req, res) => {
    const { content, file, channel, recipient } = req.body;
    
    if (!content && !file) {
      return res.status(400).json({ error: "Message must contain text or a file." });
    }

    const messages = loadMessages();
    const newMessage: ChatMessage = {
      id: crypto.randomUUID(),
      sender: req.user?.username || "Anonymous",
      senderRole: req.user?.role || "viewer",
      content: content || "",
      file,
      timestamp: Date.now(),
      channel: channel || "general",
      recipient: recipient || undefined,
      reactions: {}
    };

    messages.push(newMessage);
    saveMessages(messages);

    res.json(newMessage);
  });

  // Chat: Toggle Reaction
  app.post("/api/chat/messages/:id/react", requireAuth, (req, res) => {
    const messageId = req.params.id;
    const { emoji } = req.body;
    const username = req.user?.username;

    if (!emoji || !username) {
      return res.status(400).json({ error: "Emoji and username are required." });
    }

    const messages = loadMessages();
    const msg = messages.find(m => m.id === messageId);
    if (!msg) {
      return res.status(404).json({ error: "Message not found." });
    }

    if (!msg.reactions) {
      msg.reactions = {};
    }

    if (!msg.reactions[emoji]) {
      msg.reactions[emoji] = [];
    }

    const userList = msg.reactions[emoji];
    const userIndex = userList.indexOf(username);
    if (userIndex > -1) {
      userList.splice(userIndex, 1);
    } else {
      userList.push(username);
    }

    if (userList.length === 0) {
      delete msg.reactions[emoji];
    }

    saveMessages(messages);
    res.json(msg);
  });

  // Chat: Delete Message
  app.delete("/api/chat/messages/:id", requireAuth, (req, res) => {
    const messageId = req.params.id;
    const username = req.user?.username;
    const userRole = req.user?.role;

    const messages = loadMessages();
    const msgIndex = messages.findIndex(m => m.id === messageId);
    if (msgIndex === -1) {
      return res.status(404).json({ error: "Message not found." });
    }

    const msg = messages[msgIndex];
    const isSender = msg.sender.toLowerCase() === username?.toLowerCase();
    const isPowerUser = ["super_admin", "admin"].includes(userRole || "");

    if (!isSender && !isPowerUser) {
      return res.status(403).json({ error: "You are not authorized to delete this message." });
    }

    messages.splice(msgIndex, 1);
    saveMessages(messages);
    res.json({ success: true, messageId });
  });

  // Helper to find or create a user-specific folder in Google Drive
  async function getOrCreateDriveFolder(folderName: string, accessToken: string): Promise<string | null> {
    try {
      const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(folderName)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
      const searchRes = await fetch(searchUrl, {
        method: "GET",
        headers: { "Authorization": `Bearer ${accessToken}` }
      });
      
      if (searchRes.ok) {
        const searchData: any = await searchRes.json();
        if (searchData.files && searchData.files.length > 0) {
          return searchData.files[0].id;
        }
      }
      
      // Create the folder if it doesn't exist
      const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: "application/vnd.google-apps.folder"
        })
      });
      
      if (createRes.ok) {
        const createData: any = await createRes.json();
        return createData.id;
      }
    } catch (err) {
      console.error("[getOrCreateDriveFolder Error]:", err);
    }
    return null;
  }

  // 9. Chat: Upload to Google Drive (Server-side proxy) or local folder
  app.post("/api/chat/upload-drive", requireAuth, async (req: any, res) => {
    const { fileName, fileType, fileBase64, driveAccessToken } = req.body;
    
    if (!fileName || !fileBase64) {
      return res.status(400).json({ error: "File name and file base64 content are required." });
    }

    // Try Google Drive if token is active
    if (driveAccessToken) {
      try {
        const folderId = CENTRAL_DRIVE_FOLDER_ID;

        const base64Data = fileBase64.split(",")[1] || fileBase64;
        const metadata: any = {
          name: fileName,
          mimeType: fileType || "application/octet-stream",
          parents: [folderId]
        };
        
        const boundary = "xxxxxxxxxx";
        const delimiter = `\r\n--${boundary}\r\n`;
        const close_delim = `\r\n--${boundary}--`;

        const multipartRequestBody =
          delimiter +
          "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
          JSON.stringify(metadata) +
          delimiter +
          `Content-Type: ${metadata.mimeType}\r\n` +
          "Content-Transfer-Encoding: base64\r\n\r\n" +
          base64Data +
          close_delim;

        const driveRes = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${driveAccessToken}`,
            "Content-Type": `multipart/related; boundary=${boundary}`,
          },
          body: multipartRequestBody
        });

        if (driveRes.ok) {
          const driveData = await driveRes.json();
          return res.json({
            success: true,
            driveId: driveData.id,
            driveUrl: driveData.webViewLink || `https://drive.google.com/file/d/${driveData.id}/view`,
            isOnline: true
          });
        } else {
          const errText = await driveRes.text();
          console.warn("[Google Drive Upload Error] API returned error, falling back locally:", errText);
        }
      } catch (err: any) {
        console.error("[Google Drive Upload Error] Catch-block triggered, falling back locally:", err.message || err);
      }
    }

    // Fallback: Save to Local Storage (offline or unauthorized)
    try {
      const base64Data = fileBase64.split(",")[1] || fileBase64;
      const buffer = Buffer.from(base64Data, "base64");
      const safeName = `${Date.now()}_${fileName.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
      const localFilePath = path.join(UPLOADS_DIR, safeName);
      
      fs.writeFileSync(localFilePath, buffer);
      
      const localUrl = `/api/chat/download/${safeName}`;
      res.json({
        success: true,
        localPath: localUrl,
        driveUrl: localUrl,
        isOnline: false
      });
    } catch (err: any) {
      console.error("[Local Upload Fallback Failed]:", err);
      res.status(500).json({ error: "Failed to store file either in Google Drive or local storage." });
    }
  });

  // 10. Local Upload serving/downloading
  app.get("/api/chat/download/:filename", (req, res) => {
    const safeName = req.params.filename.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    const localFilePath = path.join(UPLOADS_DIR, safeName);
    if (fs.existsSync(localFilePath)) {
      res.download(localFilePath);
    } else {
      res.status(404).send("File not found");
    }
  });


  // Analyze PDF using Gemini API
  app.post("/api/analyze-pdf", async (req, res) => {
    try {
      const { files, identities, assistant } = req.body;
      
      if (!files || !Array.isArray(files) || files.length === 0) {
        return res.status(400).json({ error: "No PDF files provided." });
      }

      if (!identities || !Array.isArray(identities)) {
        return res.status(400).json({ error: "No registered identities provided." });
      }

      let apiKey = process.env.GEMINI_API_KEY;
      
      // Check if the API key is missing, a placeholder, or invalid, and fall back to the custom project API key
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        apiKey = "AQ.Ab8RN6LTe0tw2Nr93hsaSzsJeDXAhW576bI8XVcg62yOnuAvqQ";
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          }
        }
      });

      // Parse custom AI Assistant configurations
      let modelToUse = "gemini-3.5-flash";
      let customInstructions = "";
      if (assistant) {
        if (assistant.model) {
          modelToUse = assistant.model;
        }
        if (assistant.instructions) {
          customInstructions = assistant.instructions;
        }
      }

      // Prepare list of registered identities for the AI prompt
      const registeredList = identities.map(id => ({
        idName: id.idName,
        idType: id.idType,
        idNo: id.idNo,
        rate: id.rate
      }));

      const results = [];

      for (const file of files) {
        // file: { name: string, base64: string }
        const base64Data = file.base64.replace(/^data:application\/pdf;base64,/, "");

        const prompt = `
          You are an expert financial and accounting AI assistant.
          Your task is to analyze the attached Account Statement PDF file named "${file.name}".
          
          You are given a list of valid registered Identity serials/numbers:
          ${JSON.stringify(registeredList, null, 2)}
          
          Instructions:
          1. Scan the transaction rows inside the PDF table.
          2. Locate the column indicating the account identifier or recipient (often named "from//To", "Remark", or details containing "Upline").
          3. Check if the value or text in that column contains, matches, or presents any of the "idNo" values from the registered list of identities. Matching must be substring-aware, e.g., "Upline -> bajuka444shv" matches "bajuka444shv".
          4. For each matching row:
             - Extract the "Date/Time" and convert/parse it into a standard "YYYY-MM-DD" date string (e.g. 13/7/2026 becomes 2026-07-13).
             - Extract "Deposit" and "Withdraw" numeric values.
             - IMPORTANT RULE FOR PROFIT/LOSS SIGN:
               * If "Deposit" value is present (valid positive number) and "Withdraw" is empty, "-", or "0", set "profitLoss" to "Loss", and "profitLossAmount" to the NEGATIVE of that Deposit amount (e.g., if deposit is 1000.00, profitLossAmount must be -1000.00).
               * If "Withdraw" value is present (valid positive number), set "profitLoss" to "Profit", and "profitLossAmount" to the POSITIVE of that Withdraw amount (e.g., if withdraw is 500.00, profitLossAmount must be 500.00).
             - Match this row to the corresponding registered Identity "idNo".
             - Retrieve the matching identity's "idName", "idType", and "rate".
             - Extract "Remark" or other transaction text from the table and save it as "extra" (which represents Notes).
             - Calculate "amount" as: Math.round((Math.abs(profitLossAmount) * rate / 100) * 100) / 100
             - Set "extraAmount" as 0.
             - Calculate "netAmount" as: amount + extraAmount.
          5. Ensure the final response conforms EXACTLY to the specified JSON schema. Do not include markdown wraps or anything except the JSON object.

          ${customInstructions ? `Additional Custom Parsing Instructions from User:\n${customInstructions}` : ""}
        `;

        let response;
        let retries = 4;
        let backoffMs = 1500;

        for (let attempt = 1; attempt <= retries; attempt++) {
          try {
            response = await ai.models.generateContent({
              model: modelToUse,
              contents: [
                {
                  inlineData: {
                    mimeType: "application/pdf",
                    data: base64Data
                  }
                },
                { text: prompt }
              ],
              config: {
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    transactions: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          idName: { type: Type.STRING },
                          idType: { type: Type.STRING },
                          idNo: { type: Type.STRING },
                          date: { type: Type.STRING, description: "YYYY-MM-DD format" },
                          profitLoss: { type: Type.STRING, enum: ["Profit", "Loss"] },
                          profitLossAmount: { type: Type.NUMBER },
                          rate: { type: Type.NUMBER },
                          amount: { type: Type.NUMBER },
                          extra: { type: Type.STRING, description: "Remark/Notes mapped from the Remark column" },
                          extraAmount: { type: Type.NUMBER },
                          netAmount: { type: Type.NUMBER }
                        },
                        required: ["idName", "idType", "idNo", "date", "profitLoss", "profitLossAmount", "rate", "amount", "extra", "extraAmount", "netAmount"]
                      }
                    }
                  },
                  required: ["transactions"]
                }
              }
            });
            break; // Success! Break out of the retry loop.
          } catch (apiErr: any) {
            console.warn(`[Gemini API] Attempt ${attempt}/${retries} failed for file ${file.name}:`, apiErr.message || apiErr);
            const errStr = String(apiErr.message || apiErr).toUpperCase();
            const isTransient = apiErr.status === 503 || 
                                apiErr.status === 429 || 
                                errStr.includes("503") || 
                                errStr.includes("429") || 
                                errStr.includes("HIGH DEMAND") || 
                                errStr.includes("TEMPORARY") || 
                                errStr.includes("UNAVAILABLE") ||
                                errStr.includes("RESOURCE_EXHAUSTED");

            if (isTransient && attempt < retries) {
              const sleepTime = backoffMs * Math.pow(2, attempt - 1);
              console.log(`[Gemini API] Transient error detected. Retrying attempt ${attempt + 1} in ${sleepTime}ms...`);
              await delay(sleepTime);
            } else {
              throw apiErr; // Rethrow if not transient or maximum retries reached
            }
          }
        }

        const textOutput = response?.text || "{}";
        try {
          const parsed = JSON.parse(textOutput);
          if (parsed.transactions && Array.isArray(parsed.transactions)) {
            results.push(...parsed.transactions);
          }
        } catch (parseErr) {
          console.error("Failed to parse response for file:", file.name, textOutput, parseErr);
        }
      }

      res.json({ transactions: results });
    } catch (err: any) {
      console.error("PDF analysis error:", err);
      res.status(500).json({ error: err.message || "Failed to analyze PDF files with Gemini." });
    }
  });

  // 11. Database Sheet Synchronizer (Push to Google Sheets)
  app.post("/api/sync/all", requireAuth, async (req: any, res: any) => {
    const { driveAccessToken, identities, transactions, appsScriptUrl } = req.body;

    if (appsScriptUrl && typeof appsScriptUrl === "string" && appsScriptUrl.trim().length > 0) {
      try {
        const payload = {
          action: "sync",
          identities,
          transactions,
          operators: loadUsers().map(u => ({
            username: u.username,
            passwordHash: u.passwordHash || "",
            role: u.role,
            status: u.status,
            createdAt: u.createdAt
          })),
          messages: loadMessages().map(m => ({
            id: m.id,
            sender: m.sender,
            senderRole: m.senderRole,
            content: m.content || "",
            fileName: m.file ? m.file.name : "",
            fileSize: m.file ? (m.file.size / 1024).toFixed(1) : "",
            driveUrl: m.file ? m.file.driveUrl : "",
            channel: m.channel || "general",
            recipient: m.recipient || "Public",
            timestamp: m.timestamp
          }))
        };

        const response = await fetch(appsScriptUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const resData: any = await response.json();
          if (resData.success) {
            return res.json({
              success: true,
              spreadsheetId: resData.spreadsheetId || CENTRAL_SPREADSHEET_ID,
              spreadsheetUrl: resData.spreadsheetUrl || CENTRAL_SPREADSHEET_URL,
              message: resData.message || "All database tables successfully cloud-synced via Google Apps Script Web App!"
            });
          } else {
            throw new Error(resData.error || "Apps Script sync failed.");
          }
        } else {
          const text = await response.text();
          throw new Error("Google Apps Script Web App returned an error: " + text);
        }
      } catch (scriptErr: any) {
        console.error("[Apps Script Sync Proxy Error]:", scriptErr);
        return res.status(500).json({ error: "Failed to sync using Google Apps Script Web App: " + scriptErr.message });
      }
    }

    if (!driveAccessToken) {
      return res.status(400).json({ error: "Google Drive access token is required to sync." });
    }

    try {
      let spreadsheetId = CENTRAL_SPREADSHEET_ID;

      // Verify spreadsheet access
      const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`, {
        headers: { "Authorization": `Bearer ${driveAccessToken}` }
      });

      let existingSheets: string[] = [];
      if (metaRes.ok) {
        const metaData: any = await metaRes.json();
        if (metaData.sheets) {
          existingSheets = metaData.sheets.map((s: any) => s.properties.title);
        }
      } else {
        // If central spreadsheet access failed, search Drive for spreadsheet name fallback
        const docName = "Financial Ledger & Chat Database";
        const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(docName)}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`;
        const searchRes = await fetch(searchUrl, {
          headers: { "Authorization": `Bearer ${driveAccessToken}` }
        });

        if (searchRes.ok) {
          const searchData: any = await searchRes.json();
          if (searchData.files && searchData.files.length > 0) {
            spreadsheetId = searchData.files[0].id;
          }
        }
      }

      const requiredSheets = ["Operators", "Chat Messages", "Registered Identities", "Ledger Transactions"];
      const sheetsToAdd = requiredSheets.filter(title => !existingSheets.includes(title));

      if (sheetsToAdd.length > 0) {
        const requests = sheetsToAdd.map(title => ({
          addSheet: { properties: { title } }
        }));

        await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${driveAccessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ requests })
        });
      }

      // Sync Operators with Login Passwords Data
      const users = loadUsers();
      const operatorsRows = [
        ["Username", "Password Hash / Auth", "Role", "Status", "Created At"],
        ...users.map(u => [
          u.username,
          u.passwordHash || "",
          u.role,
          u.status,
          typeof u.createdAt === 'number' ? new Date(u.createdAt).toISOString() : u.createdAt
        ])
      ];

      // Sync Chat Messages
      const messages = loadMessages();
      const messagesRows = [
        ["ID", "Sender", "Sender Role", "Content", "File Name", "File Size (KB)", "Drive URL", "Channel", "Recipient", "Timestamp"],
        ...messages.map(m => [
          m.id,
          m.sender,
          m.senderRole,
          m.content || "",
          m.file ? m.file.name : "",
          m.file ? (m.file.size / 1024).toFixed(1) : "",
          m.file ? m.file.driveUrl : "",
          m.channel || "general",
          m.recipient || "Public",
          new Date(m.timestamp).toISOString()
        ])
      ];

      // Sync Registered Identities
      const identitiesRows = [
        ["ID", "Identity Name", "Identity Type", "Serial / ID Number", "Commission Rate (%)", "Extra Rate (x)", "Created At", "Updated At"],
        ...(identities || []).map((id: any) => [
          id.id || "",
          id.idName,
          id.idType,
          id.idNo,
          id.rate,
          id.extraRate || 1.0,
          new Date(id.createdAt).toISOString(),
          new Date(id.updatedAt).toISOString()
        ])
      ];

      // Sync Ledger Transactions
      const transactionsRows = [
        ["ID", "Identity Name", "Identity Type", "Serial / ID Number", "Date", "Profit / Loss", "Profit / Loss Amount (₹)", "Commission Rate (%)", "Extra Rate (x)", "Operator Commission (₹)", "Notes / Remarks", "Extra Amount (₹)", "Net Performance Amount (₹)", "Created At", "Updated At"],
        ...(transactions || []).map((tx: any) => [
          tx.id || "",
          tx.idName,
          tx.idType,
          tx.idNo,
          tx.date,
          tx.profitLoss,
          tx.profitLossAmount,
          tx.rate,
          tx.extraRate || 1.0,
          tx.amount,
          tx.extra || "",
          tx.extraAmount || 0,
          tx.netAmount,
          new Date(tx.createdAt).toISOString(),
          new Date(tx.updatedAt).toISOString()
        ])
      ];

      // Clear ranges first to prevent trailing garbage rows
      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${driveAccessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ ranges: ["Operators!A1:Z1000", "'Chat Messages'!A1:Z5000", "'Registered Identities'!A1:Z1000", "'Ledger Transactions'!A1:Z10000"] })
      });

      // Batch write spreadsheet values
      const valueInputOption = "USER_ENTERED";
      const data = [
        { range: "Operators!A1", values: operatorsRows },
        { range: "'Chat Messages'!A1", values: messagesRows },
        { range: "'Registered Identities'!A1", values: identitiesRows },
        { range: "'Ledger Transactions'!A1", values: transactionsRows }
      ];

      const updateRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${driveAccessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ valueInputOption, data })
      });

      if (updateRes.ok) {
        res.json({
          success: true,
          spreadsheetId,
          spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
          message: "All database tables and operator login accounts successfully cloud-synced to Central Google Spreadsheet!"
        });
      } else {
        const errText = await updateRes.text();
        throw new Error("Failed to write sheets: " + errText);
      }

    } catch (err: any) {
      console.error("[Spreadsheet Sync Error]:", err);
      let activationUrl = null;
      if (err.message && (err.message.includes("sheets.googleapis.com") || err.message.includes("Sheets API"))) {
        const match = err.message.match(/https:\/\/console\.developers\.google\.com\/apis\/api\/sheets\.googleapis\.com\/overview\?project=\d+/);
        if (match) {
          activationUrl = match[0];
        } else {
          const pMatch = err.message.match(/project (\d+)/) || err.message.match(/project=(\d+)/);
          const projId = pMatch ? pMatch[1] : "982020775466";
          activationUrl = `https://console.developers.google.com/apis/api/sheets.googleapis.com/overview?project=${projId}`;
        }
      }
      res.status(500).json({ 
        error: err.message || "Failed to synchronize ledger database to Google Spreadsheet.",
        activationUrl 
      });
    }
  });

  // 12. Database Sheet Synchronizer (Pull/Restore from Google Sheets)
  app.post("/api/sync/pull", requireAuth, async (req: any, res: any) => {
    const { driveAccessToken, appsScriptUrl } = req.body;

    if (appsScriptUrl && typeof appsScriptUrl === "string" && appsScriptUrl.trim().length > 0) {
      try {
        const payload = { action: "pull" };
        const response = await fetch(appsScriptUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const resData: any = await response.json();
          if (resData.success) {
            return res.json({
              success: true,
              identities: resData.identities || [],
              transactions: resData.transactions || [],
              message: resData.message || `Successfully pulled ${resData.identities?.length || 0} Identities and ${resData.transactions?.length || 0} Transactions from Google Apps Script Cloud Database!`
            });
          } else {
            throw new Error(resData.error || "Apps Script pull failed.");
          }
        } else {
          const text = await response.text();
          throw new Error("Google Apps Script Web App returned an error during pull: " + text);
        }
      } catch (scriptErr: any) {
        console.error("[Apps Script Pull Proxy Error]:", scriptErr);
        return res.status(500).json({ error: "Failed to pull database using Google Apps Script Web App: " + scriptErr.message });
      }
    }

    if (!driveAccessToken) {
      return res.status(400).json({ error: "Google Drive access token is required." });
    }

    try {
      let spreadsheetId = CENTRAL_SPREADSHEET_ID;

      // Fetch values for Operators, Identities, and Transactions
      const ranges = ["Operators!A1:Z1000", "'Registered Identities'!A1:Z1000", "'Ledger Transactions'!A1:Z10000"];
      const fetchRangesUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?ranges=${ranges.map(r => encodeURIComponent(r)).join('&ranges=')}`;
      
      const valuesRes = await fetch(fetchRangesUrl, {
        headers: { "Authorization": `Bearer ${driveAccessToken}` }
      });

      if (!valuesRes.ok) {
        const errText = await valuesRes.text();
        throw new Error("Failed to fetch spreadsheet ranges: " + errText);
      }

      const valuesData: any = await valuesRes.json();
      const valueRanges = valuesData.valueRanges || [];

      // Parse Operators / Login Data
      const operatorsRange = valueRanges[0]?.values || [];
      if (operatorsRange.length > 1) {
        const existingUsers = loadUsers();
        const userMap = new Map<string, any>();
        existingUsers.forEach(u => userMap.set(u.username.toLowerCase(), u));

        for (let i = 1; i < operatorsRange.length; i++) {
          const row = operatorsRange[i];
          if (!row[0]) continue;
          const uname = String(row[0]).trim();
          if (!uname) continue;

          let pwdHash = "";
          let role = "operator";
          let status = "active";
          let createdAt = Date.now();

          if (row.length >= 5) {
            pwdHash = row[1];
            role = row[2] || "operator";
            status = row[3] || "active";
            createdAt = row[4] ? Date.parse(row[4]) || Date.now() : Date.now();
          } else if (row.length >= 4) {
            role = row[1] || "operator";
            status = row[2] || "active";
            createdAt = row[3] ? Date.parse(row[3]) || Date.now() : Date.now();
          }

          const existing = userMap.get(uname.toLowerCase());
          userMap.set(uname.toLowerCase(), {
            username: uname,
            passwordHash: pwdHash || existing?.passwordHash || hashPassword("admin123"),
            role: role || "operator",
            status: status || "active",
            createdAt: createdAt || Date.now()
          });
        }
        saveUsers(Array.from(userMap.values()));
      }

      // Parse Registered Identities
      const identitiesRange = valueRanges[1]?.values || [];
      const syncedIdentities: any[] = [];
      if (identitiesRange.length > 1) {
        for (let i = 1; i < identitiesRange.length; i++) {
          const row = identitiesRange[i];
          if (!row[1]) continue;
          syncedIdentities.push({
            id: row[0] ? Number(row[0]) : undefined,
            idName: row[1],
            idType: row[2],
            idNo: row[3],
            rate: Number(row[4] || 0),
            extraRate: row[5] ? Number(row[5]) : 1.0,
            createdAt: row[6] ? Date.parse(row[6]) : Date.now(),
            updatedAt: row[7] ? Date.parse(row[7]) : Date.now()
          });
        }
      }

      // Parse Ledger Transactions
      const transactionsRange = valueRanges[2]?.values || [];
      const syncedTransactions: any[] = [];
      if (transactionsRange.length > 1) {
        for (let i = 1; i < transactionsRange.length; i++) {
          const row = transactionsRange[i];
          if (!row[1]) continue;
          syncedTransactions.push({
            id: row[0] ? Number(row[0]) : undefined,
            idName: row[1],
            idType: row[2],
            idNo: row[3],
            date: row[4],
            profitLoss: row[5],
            profitLossAmount: Number(row[6] || 0),
            rate: Number(row[7] || 0),
            extraRate: row[8] ? Number(row[8]) : 1.0,
            amount: Number(row[9] || 0),
            extra: row[10] || "",
            extraAmount: row[11] ? Number(row[11]) : 0,
            netAmount: Number(row[12] || 0),
            createdAt: row[13] ? Date.parse(row[13]) : Date.now(),
            updatedAt: row[14] ? Date.parse(row[14]) : Date.now()
          });
        }
      }

      res.json({
        success: true,
        identities: syncedIdentities,
        transactions: syncedTransactions,
        message: `Successfully pulled ${syncedIdentities.length} Identities, ${syncedTransactions.length} Transactions, and updated Operator Logins from Central Google Spreadsheet!`
      });

    } catch (err: any) {
      console.error("[Spreadsheet Pull Sync Error]:", err);
      res.status(500).json({ error: err.message || "Failed to retrieve cloud-synced database." });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
