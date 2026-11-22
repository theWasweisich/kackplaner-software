import {type ReactNode, useEffect} from "react";
import TelegramLinkSection from "@/pages/settings/sections/TelegramLinkSection.tsx";
import {UserDetailsSection} from "@/pages/settings/sections/UserDetailsSection.tsx";
import {useNavigate} from "react-router-dom";
import {useUser} from "@/context/UserContext.tsx";

export function SettingsPage() {
    const {user, setUser} = useUser();
    const navigate = useNavigate();

    useEffect(() => {
        if (user === null) {
            navigate("/");
            return;
        }
    }, [user])

    const sections: ReactNode[] = [
        TelegramLinkSection(),
        UserDetailsSection(),
    ]

    const sectionsItems = sections.map(section => <section>{section}</section>)

    return (
        <div className="settings-page">
            <h1>Settings</h1>
            <main>
                {sectionsItems}
            </main>
        </div>
    )
}