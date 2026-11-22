import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export async function parseResponseSafe(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem("jwt_token") || "",
  );
  const [userEmail, setUserEmail] = useState(
    () => localStorage.getItem("user_email") || "",
  );
  const [latestAnalysis, setLatestAnalysis] = useState(null);
  const [latestJd, setLatestJd] = useState("");
  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [uploadedFile, setUploadedFile] = useState(null);

  const saveSession = (newToken, email) => {
    localStorage.setItem("jwt_token", newToken);
    localStorage.setItem("user_email", email);
    setToken(newToken);
    setUserEmail(email);
  };

  const logout = () => {
    localStorage.removeItem("jwt_token");
    localStorage.removeItem("user_email");
    setToken("");
    setUserEmail("");
    setLatestAnalysis(null);
    setUploadedFile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        userEmail,
        saveSession,
        logout,
        latestAnalysis,
        setLatestAnalysis,
        latestJd,
        setLatestJd,
        targetRole,
        setTargetRole,
        uploadedFile,
        setUploadedFile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
