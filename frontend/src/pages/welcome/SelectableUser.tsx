import {useEffect, useState} from "react";
import type {UserData} from "@/types/types.ts";
import styles from "./SelectableUser.module.css";
import {AvatarImage} from "@/components/AvatarImage.tsx";

interface UserSelectionComponentProps {
    users: UserData[];
    onLogin: (username: string, password?: string) => void;
    onAddProfile: () => void;
}

interface SelectableUserProps {
    user: UserData;
    onSelect: () => void;
}

function SelectableUser({user, onSelect}: SelectableUserProps) {
    const [imageError, setImageError] = useState(false);

    useEffect(() => {
        setImageError(false);
    }, [user]);

    const getInitial = (user: UserData)=> {
        const username = user.username;
        if (username === null) {
            return "UNKNOWN";
        }
        return username.charAt(0).toUpperCase();
    }

    return (
        <button
            className={styles.profileTile}
            key={user.username}
            onClick={onSelect}
        >
            <div className={styles.profileAvatarBox}>
                {imageError ? (
                    <span className={styles.profileInitial}>
                        {getInitial(user)}
                    </span>
                ) : (
                    <img
                        className={styles.profileAvatarImg}
                        src={`/api/frontend/users/${user.username}/avatar`}
                        alt={user.username}
                        onError={() => setImageError(true)}
                    />
                )}
            </div>
            <span className={styles.profileName}>{user.username}</span>
        </button>
    )
}

export function UserSelectionComponent({onLogin, users, onAddProfile}: UserSelectionComponentProps) {
    return (
        <div className={styles.profilePicker}>
            <h1>Who's shitting?</h1>
            <div className={styles.profileGrid}>
                {users.map(user => (
                    <SelectableUser key={user.username} user={user} onSelect={() => onLogin(user.username)}/>
                ))}

                <button className={`${styles.profileTile} ${styles.addTile}`} onClick={onAddProfile}>
                    <div className={styles.profileAvatarImg}>
                        <span className={styles.addIcon}>+</span>
                    </div>
                    <span className={styles.profileName}>Add Profile</span>
                </button>
            </div>
        </div>
    )
}