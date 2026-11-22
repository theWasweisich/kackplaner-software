import type {UserData} from "@/types/types.ts";
import {useState} from "react";
import {useUser} from "@/context/UserContext.tsx";


export function UserDetailsSection() {
    const { user, setUser } = useUser();
    const [imgFailedToLoad, setImgFailedToLoad] = useState(false);

    return (
        <div className="user-details">
            { imgFailedToLoad ? (
                <span>{user!.username}</span>
            ) : (
                <img
                    src={`/api/frontend/users/${user!.username}/avatar`}
                    alt={user!.username}
                    onError={() => setImgFailedToLoad(true)}
                />
            ) }
        </div>
    )
}