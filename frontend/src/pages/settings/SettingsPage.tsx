import TelegramLinkSection from "@/pages/settings/sections/TelegramLinkSection.tsx";
import {UserDetailsSection} from "@/pages/settings/sections/UserDetailsSection.tsx";
import {ProfileMenu} from "@/components/ProfileMenu.tsx";
import styles from "./SettingsPage.module.css";

export function SettingsPage() {
    return (
        <div>
            <div className={styles.header}>
                <h1>Settings</h1>
                <ProfileMenu />
            </div>
            <main>
                <TelegramLinkSection />
                <UserDetailsSection />
            </main>
        </div>
    )
}