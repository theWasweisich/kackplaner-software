import {useState} from "react";
import {useUser} from "@/context/UserContext.tsx";
import {useLocation, useNavigate, useOutletContext} from "react-router-dom";
import type {ProtectedLayoutContext} from "@/components/ProtectedRoute.tsx";
import styles from "./ProfileMenu.module.css";
import {ProfileAvatarButton} from "@/components/ProfileAvatarButton.tsx";
import type {UserData} from "@/types/types.ts";
import {createPortal} from "react-dom";
import {AvatarImage} from "@/components/AvatarImage.tsx";

interface DrawerBackdropProps {
    user: UserData;
    setOpen: (open: boolean) => void;
}

interface DrawerNavButtonProps {
    label: string;
    path: string;
}

function DrawerNavButton({ label, path }: DrawerNavButtonProps) {
    const { pathname } = useLocation();
    const navigate = useNavigate();

    return (
        <button
            className={pathname === path ? styles.active : ""}
            onClick={() => navigate(path)}
            >
            { label }
        </button>
    )
}

function DrawerBackdrop({ user, setOpen }: DrawerBackdropProps) {
    const { switchProfile } = useOutletContext<ProtectedLayoutContext>();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const goTo = (path: string) => {
        setOpen(false);
        if (pathname !== path) navigate(path);
    }

    const handleSwitch = async () => {
        setOpen(false);
        await switchProfile();
    };

    return createPortal(
        <div className={styles.drawerBackdrop} onClick={() => setOpen(false)}>
            <aside
                className={styles.drawerPanel}
                onClick={(e) => e.stopPropagation()}
            >
                <div className={styles.drawerHeader}>
                    <AvatarImage />
                    <span>{user.username}</span>
                </div>

                <nav className={styles.drawerNav}>
                    <DrawerNavButton label="Calendar" path="/calendar" />
                    <DrawerNavButton label="Settings" path="/settings" />
                </nav>

                <button className={styles.drawerSwitchBtn} onClick={handleSwitch}>
                    Switch Profile
                </button>
            </aside>
        </div>,
        document.body
    );
}

export function ProfileMenu() {
    const [open, setOpen] = useState(false);
    const { user } = useUser();

    if (!user) return null;

    return (
        <>
            <ProfileAvatarButton className={styles.profileAvatarBtn} onClick={() => setOpen(true)} />
            { open && <DrawerBackdrop user={user} setOpen={setOpen} /> }
        </>
    )
}