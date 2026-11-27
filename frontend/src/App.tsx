import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/forma/theme.css'
import '@fullcalendar/react/themes/forma/palettes/blue.css'
import {ConfirmProvider} from "@/context/MicrolaxConfirmProvider.tsx";
import Kackkalender from "@/pages/calendar/Kackkalender.tsx";
import {type ReactNode, useEffect} from "react";
import {BrowserRouter, Navigate, Route, Routes, useNavigate} from "react-router-dom";
import {sessionResetEventType} from '@/api/api.ts';
import WelcomeScreen from "@/pages/welcome/WelcomeScreen.tsx";
import {SettingsPage} from "@/pages/settings/SettingsPage.tsx";
import {UserProvider} from "@/context/UserContext.tsx";
import {ProtectedRoute} from "@/components/ProtectedRoute.tsx";
import "@/styles/global.css"
import "@/styles/theme.css";
import {ErrorBoundary} from "@/components/ErrorBoundary.tsx";
import styles from './App.module.css';

function GlobalAuthHandler({ children }: { children: ReactNode }) {
    const navigate = useNavigate();

    useEffect(() => {
        const handleSessionResetEvent = () => {
            navigate('/', { replace: true });
        }

        window.addEventListener(sessionResetEventType, handleSessionResetEvent);
        return () => window.removeEventListener(sessionResetEventType, handleSessionResetEvent);
    }, [navigate])

    return <>{ children }</>
}

export default function App() {
    return (
        <div className={styles.mainBody}>
            <BrowserRouter>
                <GlobalAuthHandler>
                    <ConfirmProvider>
                        <UserProvider>
                            <ErrorBoundary>
                                <Routes>
                                    <Route
                                        path="/"
                                        element={<WelcomeScreen />}
                                    />
                                    <Route element={<ProtectedRoute />}>
                                        <Route
                                            path="/calendar"
                                            element={<Kackkalender />}
                                        />
                                        <Route
                                            path="/settings"
                                            element={(
                                                <SettingsPage />
                                            )} />
                                    </Route>
                                    <Route path="*" element={<Navigate to="/" replace />} />
                                </Routes>
                            </ErrorBoundary>
                        </UserProvider>
                    </ConfirmProvider>
                </GlobalAuthHandler>
            </BrowserRouter>
        </div>
)
}
