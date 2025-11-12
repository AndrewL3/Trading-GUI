import React, { createContext, useContext, useMemo, useState } from "react";

type AuthState = {
  apiKey: string;
  apiSecret: string;
  baseUrl: string; 
  setKeys: (k: { apiKey: string; apiSecret: string; baseUrl?: string }) => void;
  resetKeys: () => void;
  isConfigured: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [baseUrl, setBaseUrl] = useState("https://testnet.binance.vision");

  const value = useMemo<AuthState>(() => ({
      apiKey,
      apiSecret,
      baseUrl,
      isConfigured: !!apiKey && !!apiSecret,
      setKeys: ({ apiKey, apiSecret, baseUrl }) => {
        setApiKey(apiKey || "");
        setApiSecret(apiSecret || "");
        if (baseUrl) setBaseUrl(baseUrl);
      },
      resetKeys: () => { setApiKey(""); setApiSecret(""); },
    }), [apiKey, apiSecret, baseUrl]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
