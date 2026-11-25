import {type ChangeEvent, type Dispatch, type ReactNode, type SetStateAction, useId, useState} from "react";
import styles from "./NewUserComponent.module.css";

interface NewUserComponentProps {
    onLogin: (username: string, password: string) => Promise<boolean | void>;
    onRegister: (username: string, password: string) => Promise<boolean | void>;
    error: string | null;
    onClearError: () => void;
}

interface CredentialsFormProps {
    title: string;
    submitLabel: string;
    username: string;
    setUsername: Dispatch<SetStateAction<string>>;
    password: string;
    setPassword: Dispatch<SetStateAction<string>>;
    onSubmit: (username: string, password: string) => Promise<boolean | void>;
    error: string | null;
    onClearError: () => void;
    children?: ReactNode;
    footer?: ReactNode;
}

export function NewUserComponent({onLogin, onRegister, error, onClearError}: NewUserComponentProps) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [localError, setLocalError] = useState<string | null>("");
    const [mode, setMode] = useState<"login" | "register">("login");

    const confirmPasswordInputId = useId();
    const displayedError = localError || error;

    const clearAllErrors = () => {
        setLocalError(null);
        onClearError();
    }

    const switchMode = (newMode: "login" | "register") => {
        clearAllErrors();
        setConfirmPassword("");
        setMode(newMode);
    }

    const handleRegisterSubmit = async (user: string, password: string) => {
        if (password === confirmPassword) {
            await onRegister(user, password);
            return
        }
        setLocalError("Passwords do not match");
    }

    if (mode === "register") {
        return (
            <CredentialsForm
                title="Register"
                submitLabel="Create Account"
                onSubmit={handleRegisterSubmit}
                username={username} setUsername={setUsername}
                password={password} setPassword={setPassword}
                error={displayedError} onClearError={clearAllErrors}
                footer={
                    <p className={styles.modeSwitch}>
                        Already have a profile?{" "}
                        <button
                            type="button"
                            className={styles.linkButton}
                            onClick={() => switchMode("login")}
                        >
                            Log in
                        </button>
                    </p>
                }
            >
                <div className={styles.inputGroup}>
                    <label htmlFor={confirmPasswordInputId}>Confirm Password:</label>
                    <input
                        id={confirmPasswordInputId}
                        type="password"
                        value={confirmPassword}
                        placeholder="Confirm Password"
                        onChange={(e) => {
                            if (displayedError) clearAllErrors();
                            setConfirmPassword(e.target.value);
                        }}
                    />
                </div>
            </CredentialsForm>
        )
    }

    return (
        <CredentialsForm
            title="Login"
            submitLabel="Login"
            onSubmit={onLogin}
            username={username} setUsername={setUsername}
            password={password} setPassword={setPassword}
            error={error} onClearError={onClearError}
            footer={
                <p className={styles.modeSwitch}>
                    New Here?{" "}
                    <button
                        type="button"
                        className="linkButton"
                        onClick={() => switchMode("register")}
                    >
                        Create an Account
                    </button>
                </p>
            }
        />
    )
}

function CredentialsForm(
    {
        title,
        submitLabel,
        onSubmit,
        username, setUsername,
        password, setPassword,
        error, onClearError,
        children,
        footer
    }: CredentialsFormProps) {

    const usernameInputId = useId();
    const passwordInputId = useId();

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        onSubmit(username, password);
    }

    const onChangeUsername = (e: ChangeEvent<HTMLInputElement>) => {
        if (error) onClearError();
        setUsername(e.target.value);
    }

    const onChangePassword = (e: ChangeEvent<HTMLInputElement>) => {
        if (error) onClearError();
        setPassword(e.target.value);
    }

    return (
        <>
            <form onSubmit={handleSubmit} className={styles.userForm}>
                <h2>{title}</h2>

                <div className={styles.inputGroup}>
                    <label htmlFor={usernameInputId}>Username:</label>
                    <input
                        id={usernameInputId}
                        value={username}
                        placeholder="Username"
                        onChange={onChangeUsername}
                    />
                </div>

                <hr/>

                <div className={styles.inputGroup}>
                    <label htmlFor={passwordInputId}>Password: </label>
                    <input
                        id={passwordInputId}
                        type="password"
                        value={password}
                        placeholder="Password"
                        onChange={onChangePassword}
                    />
                </div>

                {children}

                <hr/>

                {error && (
                    <p className={styles.formError} role="alert">
                        {error}
                    </p>
                )}

                <button type="submit" className={styles.submitButton}>
                    {submitLabel}
                </button>

                {footer}
            </form>
        </>
    )
}