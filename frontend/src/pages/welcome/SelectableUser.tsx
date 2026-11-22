import {useEffect, useState} from "react";
import type {UserData} from "@/types/types.ts";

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

    return (
        <button
            className="profile-tile"
            key={user.username}
            onClick={onSelect}
        >
            <div className="profile-avatar-box">
                {imageError ? (
                    <span className="profile-initial">
                    {user.username.charAt(0).toUpperCase()}
                </span>
                ) : (
                    <img
                        className="profile-avatar-img"
                        src={`/api/frontend/users/${user.username}/avatar`}
                        alt={user.username}
                        onError={() => setImageError(true)}
                    />
                )}
            </div>
            <span className="profile-name">{user.username}</span>
        </button>
    )
}

export function UserSelectionComponent({onLogin, users, onAddProfile}: UserSelectionComponentProps) {
    return (
        <div className="profile-picker">
            <h1>Who's shitting?</h1>
            <div className="profile-grid">
                {users.map(user => (
                    <SelectableUser user={user} onSelect={() => onLogin(user.username)}/>
                ))}

                <button className="profile-tile add-tile" onClick={onAddProfile}>
                    <div className="profile-avatar-box">
                        <span className="add-icon">+</span>
                    </div>
                    <span className="profile-name">Add Profile</span>
                </button>
            </div>
        </div>
    )
}