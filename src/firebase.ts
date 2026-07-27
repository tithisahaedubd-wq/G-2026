import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser 
} from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";

// Initialize Firebase App
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Configure Google OAuth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("https://www.googleapis.com/auth/drive");
googleProvider.addScope("https://www.googleapis.com/auth/spreadsheets");

// In-memory token cache
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Initialize Auth listener
export function initAuthListener(
  onSuccess: (user: FirebaseUser, token: string) => void,
  onFailure: () => void
) {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedAccessToken) {
        onSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // Try getting token if signed in but no cache
        try {
          // Firebase provides the raw user token, but Google credentials
          // are only returned from signInWithPopup.
          onFailure();
        } catch {
          onFailure();
        }
      }
    } else {
      cachedAccessToken = null;
      onFailure();
    }
  });
}

// Google Sign In trigger
export async function googleSignIn(): Promise<{ user: FirebaseUser; accessToken: string } | null> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential || !credential.accessToken) {
      throw new Error("Failed to retrieve Google Drive access token.");
    }
    cachedAccessToken = credential.accessToken;
    return {
      user: result.user,
      accessToken: credential.accessToken
    };
  } catch (error) {
    console.error("Google Sign-In Error:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
}

// Google Sign Out
export async function googleSignOut() {
  await signOut(auth);
  cachedAccessToken = null;
}

export function getCachedToken(): string | null {
  return cachedAccessToken;
}
