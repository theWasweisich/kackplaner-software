import type {UserData} from "@/types/types.ts";
import {useState} from "react";
import {useUser} from "@/context/UserContext.tsx";
import {ProfileAvatarButton} from "@/components/ProfileAvatarButton.tsx";
import {AvatarImage} from "@/components/AvatarImage.tsx";
import styles from "./UserDetailsSection.module.css";
import text from "@/styles/typography.module.css";

export function UserDetailsSection() {
    return (
        <section>
            <h2>User Settings</h2>
            <div className={styles.avatarDetails}>
                <AvatarImage />
                <span className={text.infoText}>The avatar image can be changed through a linked telegram account</span>
            </div>
            <div />
        </section>
    )
}