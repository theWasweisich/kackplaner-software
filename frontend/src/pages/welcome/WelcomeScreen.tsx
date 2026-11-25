import {type Dispatch, type ReactNode, type SetStateAction, useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import '@/pages/welcome/WelcomeScreen.module.css';
import {ModalOverlay} from "@/pages/welcome/ModalOverlay.tsx";
import {UserSelectionComponent} from "@/pages/welcome/SelectableUser.tsx";
import {NewUserComponent} from "@/pages/welcome/NewUserComponent.tsx";
import type {UserData} from "@/types/types.ts";
import {useUser} from "@/context/UserContext.tsx";
import styles from "./WelcomeScreen.module.css";

export default function WelcomeScreen() {
    const [users, setUsers] = useState<UserData[]>([]);
    const [isAddingProfile, setIsAddingProfile] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { user, setUser } = useUser();
    const navigate = useNavigate();

    const buildUsersState = async () => {
        const res = await fetch('/api/frontend/list-users');
        const json = await res.json() as { users: string[] };

        const userObjects: UserData[] = json.users.filter(Boolean).map(username => {
            return {username}
        });

        return userObjects;
    }

    useEffect(() => {
        let ignore = false;
        buildUsersState().then(userObjects => {
            if (!ignore) {
                setUsers(userObjects);
            }
        });
        return () => {
            ignore = true;
        }
    }, []);

    const handleLogin = async (username: string, typedPassword?: string): Promise<boolean | void> => {
        setError(null);
        const response = await fetch('/api/frontend/login', {
            method: "POST",
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password: typedPassword }),
        });
        if (response.ok) {
            setUser({
                username: username
            });
            navigate("/calendar");
        } else {
            setError("Invalid username or password");
        }
    };
    const handleRegister = async (username: string, password: string): Promise<boolean | void> => {
        setError(null);
        const response = await fetch('/api/frontend/register', {
            method: "POST",
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            setUser({
                username: username,
            })
            navigate("/calendar");
        } else {
            if (response.status === 409) {
                setError("Username already taken");
            } else {
                setError("Could not register account");
            }
        }
    }

    const closeModal = () => {
        setIsAddingProfile(false);
        setError(null);
    }

    return (
        <div className={styles.welcomeRoot}>
            <div className={styles.welcomeScreen}>
                <UserSelectionComponent
                    users={users}
                    onLogin={handleLogin}
                    onAddProfile={() => setIsAddingProfile(true)}
                />
                <ModalOverlay isOpen={isAddingProfile} onClose={closeModal}>
                    <NewUserComponent
                        onLogin={handleLogin}
                        onRegister={handleRegister}
                        error={error}
                        onClearError={() => setError(null)}
                    />
                </ModalOverlay>
            </div>
        </div>
    )
}