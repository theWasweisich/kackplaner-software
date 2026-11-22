import './TopNavBar.css'
import {useEffect, useState} from "react";
import {useUser} from "@/context/UserContext.tsx";
import {useNavigate} from "react-router-dom";


export interface TopNavBarProps {
    onSwitchProfile: () => void;
}

export default function TopNavBar({ onSwitchProfile }: TopNavBarProps ) {
    const { user, setUser } = useUser();
    const [imgFailedToLoad, setImgFailedToLoad] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        setImgFailedToLoad(false);
    }, [user]);

    const onSettingsNavigation = () => {
        navigate("/settings");
    }

    return (
        <div className="top-bar">
            <div>
                {imgFailedToLoad ? (
                    <span>{user!.username}</span>
                ) : (
                    <img
                        className="avatar-img"
                        src={`/api/frontend/users/${user!.username}/avatar`}
                        alt={user!.username}
                        onError={() => setImgFailedToLoad(true)}
                    />
                )}
            </div>
            <button onClick={onSettingsNavigation}>
                Settings
            </button>
            <button onClick={onSwitchProfile}>
                Switch Profile
            </button>
        </div>
    )
}