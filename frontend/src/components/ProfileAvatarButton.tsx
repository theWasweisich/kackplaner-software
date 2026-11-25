import {useUser} from "@/context/UserContext.tsx";
import styles from "./ProfileAvatarButton.module.css";
import {AvatarImage} from "@/components/AvatarImage.tsx";

interface ProfileAvatarButtonProps {
    className?: string;
    onClick: () => void;
}

export function ProfileAvatarButton({ className, onClick }: ProfileAvatarButtonProps) {
    const { user } = useUser();

    if (user === null) return null;

    return (
        <button
            className={className}
            onClick={onClick}
        >
            <AvatarImage />
        </button>
    )
}