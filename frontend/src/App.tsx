import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/forma/theme.css'
import '@fullcalendar/react/themes/forma/palettes/blue.css'
import {ConfirmProvider} from "@/context/MicrolaxConfirmProvider.tsx";
import Kackkalender from "@/pages/calendar/Kackkalender.tsx";
import {type ReactNode, useEffect} from "react";
import {BrowserRouter, Route, Routes, useNavigate} from "react-router-dom";
import {sessionResetEventType} from '@/api/api.ts';
import WelcomeScreen from "@/pages/welcome/WelcomeScreen.tsx";
import {SettingsPage} from "@/pages/settings/SettingsPage.tsx";
import {UserProvider} from "@/context/UserContext.tsx";
import {ProtectedRoute} from "@/components/ProtectedRoute.tsx";
import "@/styles/global.css"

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
        <BrowserRouter>
            <GlobalAuthHandler>
                <ConfirmProvider>
                    <UserProvider>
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
                        </Routes>
                    </UserProvider>
                </ConfirmProvider>
            </GlobalAuthHandler>
        </BrowserRouter>
)
}
