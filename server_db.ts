import fs from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const USERS_FILE = path.join(DATA_DIR, "users.json");
const MESSAGES_FILE = path.join(DATA_DIR, "messages.json");

export interface User {
  username: string;
  passwordHash: string;
  role: "super_admin" | "admin" | "operator" | "viewer";
  status: "active" | "suspended";
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  sender: string;
  senderRole: string;
  content: string;
  file?: {
    name: string;
    size: number;
    mimeType: string;
    driveId?: string;
    driveUrl?: string;
    localPath?: string;
  };
  timestamp: number;
  channel?: string;
  recipient?: string;
  reactions?: { [emoji: string]: string[] };
}

// Simple helper to hash passwords
export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Load users from file
export function loadUsers(): User[] {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      // Create default super admin
      const defaultAdmin: User = {
        username: "admin",
        passwordHash: hashPassword("admin123"),
        role: "super_admin",
        status: "active",
        createdAt: Date.now(),
      };
      fs.writeFileSync(USERS_FILE, JSON.stringify([defaultAdmin], null, 2), "utf-8");
      return [defaultAdmin];
    }
    const data = fs.readFileSync(USERS_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error loading users:", err);
    return [];
  }
}

// Save users to file
export function saveUsers(users: User[]): void {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving users:", err);
  }
}

// Load messages from file
export function loadMessages(): ChatMessage[] {
  try {
    if (!fs.existsSync(MESSAGES_FILE)) {
      fs.writeFileSync(MESSAGES_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const data = fs.readFileSync(MESSAGES_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error loading messages:", err);
    return [];
  }
}

// Save messages to file
export function saveMessages(messages: ChatMessage[]): void {
  try {
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving messages:", err);
  }
}
