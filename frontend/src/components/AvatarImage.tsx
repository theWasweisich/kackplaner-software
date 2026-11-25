import {useUser} from "@/context/UserContext.tsx";
import {useEffect, useState} from "react";
import styles from "./AvatarImage.module.css";
import {getAvatarUrl} from "@/api/api.ts";

export function AvatarImage() {
    const { user } = useUser();
    const [imgFailedToLoad, setImgFailedToLoad] = useState(false);

    useEffect(() => {
        console.log("Rendering AvatarImg", user);
    })

    useEffect(() => {
        setImgFailedToLoad(false);
    }, [user?.username]);

    const onImgLoadError = () => {
        console.log("Image failed to load!");
        setImgFailedToLoad(true);
    }

    return (
        <>
            {imgFailedToLoad ? (
                <span>{user!.username}</span>
            ) : (
                <img
                    className={styles.profileAvatarImg}
                    src={getAvatarUrl(user?.username)}
                    alt={user!.username}
                    onError={onImgLoadError}
                />
            )}
        </>
    )
}