import {type ReactNode, useEffect} from "react";
import TelegramLinkSection from "@/pages/settings/sections/TelegramLinkSection.tsx";
import {UserDetailsSection} from "@/pages/settings/sections/UserDetailsSection.tsx";
import {useNavigate} from "react-router-dom";
import {useUser} from "@/context/UserContext.tsx";

export function SettingsPage() {
    return (
        <div>
            <h1>Settings</h1>
            <main>
                <TelegramLinkSection />
                <UserDetailsSection />
            </main>
        </div>
    )
}