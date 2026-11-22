import {createContext, type ReactNode, useContext, useEffect, useState} from "react";
import type { UserData } from "@/types/types.ts";
import {getMe, sessionResetEventType} from "@/api/api.ts";

interface UserContextValue {
    user: UserData | null;
    setUser: (user: UserData | null) => void;
    loading: boolean;
}

export const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        async function restoreSession() {
            try {
                const username = await getMe();
                if (!cancelled && username)
                    setUser({ username });
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        const handleSessionReset = () => setUser(null);
        window.addEventListener(sessionResetEventType, handleSessionReset);

        restoreSession().then();

        return () => {
            cancelled = true;
            window.removeEventListener(sessionResetEventType, handleSessionReset);
        }
    }, []);

    return (
        <UserContext.Provider value={{ user, setUser, loading }}>
            {children}
        </UserContext.Provider>
    )
}

export function useUser() {
    const ctx = useContext(UserContext);
    if (!ctx) throw new Error("useUser must be used within UserContext.Provider");
    return ctx;
}