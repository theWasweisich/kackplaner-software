import {useEffect, useState} from "react";
import * as api from "@/api/api.ts";
import {PulseLoader} from "react-spinners";
import styles from './TelegramLinkSection.module.css';
import text from "@/styles/typography.module.css";

const TelegramIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
);

const CheckIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

export default function TelegramLinkSection() {
    const [code, setCode] = useState<string | null>(null);
    const [expiresAt, setExpiresAt] = useState<number | null>(null);
    const [totalSeconds, setTotalSeconds] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState<number>(0);
    const [telegramLinked, setTelegramLinked] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const requestAllowed = (secondsLeft === 0 || error !== null) && !loading;
    const isCodeActive = Boolean(code && secondsLeft > 0);
    const isCodeExpired = Boolean(code && secondsLeft === 0);
    const progressPercent = totalSeconds > 0 ? Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100)) : 0;

    const fetchCode = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await api.requestLinkCode();
            if (!data) {
                setError("Could not generate linking code. Please try again.");
                return
            }
            const remaining = Math.max(1, Math.ceil((data.expiresAt - Date.now()) / 1000));
            setCode(data.code);
            setExpiresAt(data.expiresAt);
            setTotalSeconds(remaining);
            setSecondsLeft(remaining);
        } catch (e) {
            setError("Could not generate linking code.");
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    const formatTime = (seconds: number): string => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, "0")}`;
    }

    useEffect(() => {
        let cancelled = false;
        api.getTelegramLinkStatus()
            .then((status) => {
                if (!cancelled && status?.telegramLinked) {
                    setTelegramLinked(true);
                }
            })
            .finally(() => {
                if (!cancelled) setInitialLoading(false);
            });
        return () => { cancelled = true; }
    }, []);

    useEffect(() => {
        if (!expiresAt) return;
        const interval = setInterval(() => {
            const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
            setSecondsLeft(remaining);
            if (remaining === 0) clearInterval(interval);
        }, 1000);

        return () => clearInterval(interval);
    }, [expiresAt]);

    useEffect(() => {
        if (!isCodeActive || telegramLinked) return;
        const interval = setInterval(async () => {
            const status = await api.getTelegramLinkStatus();
            if (status?.telegramLinked) {
                setTelegramLinked(true);
                setCode(null);
                setExpiresAt(null);
            }
        }, 2500);

        return () => clearInterval(interval);
    }, [isCodeActive, telegramLinked]);

    return (
        <div className={styles.card}>
            <div className={styles.header}>
                <span className={styles.iconBadge}>
                    <TelegramIcon />
                </span>
                <div>
                    <h2 className={styles.title}>Telegram Connection</h2>
                    <p className={styles.subtitle}>Connect your profile to a telegram account</p>
                </div>
            </div>

            {initialLoading ? (
                <div className={styles.loadingState}>
                    <PulseLoader color="#229ED9" size={8} aria-label="Checking Telegram status" />
                </div>
            ) : telegramLinked ? (
                <div className={`${styles.statusBanner} ${text.successText}`}>
                    <CheckIcon />
                    <span>Telegram account connected</span>
                </div>
            ) : (
                <div className={styles.body}>
                    {isCodeActive && code && (
                        <div className={styles.pairingBox}>
                            <span className={styles.stepLabel}>Send this message to the bot on your phone:</span>
                            <div className={styles.linkCodeBox}>
                                <span className={styles.commandPrefix}>/link</span>
                                <span className={styles.commandCode}>{code}</span>
                            </div>

                            <div className={styles.timerRow}>
                                <div className={styles.progressTrack}>
                                    <div
                                        className={styles.progressFill}
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>
                                <span className={styles.linkTimer}>{formatTime(secondsLeft)}</span>
                            </div>
                        </div>
                    )}

                    {isCodeExpired && (
                        <p className={styles.linkExpired}>Code expired. Generate a new one to continue.</p>
                    )}

                    {error && <p className={styles.linkError}>{error}</p>}

                    {!isCodeActive && (
                        <button
                            className={styles.primaryBtn}
                            onClick={fetchCode}
                            disabled={loading}
                        >
                            {loading ? (
                                <PulseLoader color="#ffffff" size={8} aria-label="Generating code" />
                            ) : isCodeExpired ? (
                                "Generate New Code"
                            ) : (
                                "Generate Linking Code"
                            )}
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}