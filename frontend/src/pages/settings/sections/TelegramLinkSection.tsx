import {useEffect, useState} from "react";
import * as api from "@/api/api.ts";
import {PulseLoader} from "react-spinners";
import styles from './TelegramLinkSection.module.css';
import text from "@/styles/typography.module.css";

const TelegramIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="1000px" height="1000px" viewBox="0 0 1000 1000" version="1.1">
        <title>Artboard</title>
        <desc>Created with Sketch.</desc>
        <defs>
            <linearGradient x1="50%" y1="0%" x2="50%" y2="99.2583404%" id="linearGradient-1">
                <stop stop-color="#2AABEE" offset="0%"/>
                <stop stop-color="#229ED9" offset="100%"/>
            </linearGradient>
        </defs>
        <g id="Artboard" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
            <circle id="Oval" fill="url(#linearGradient-1)" cx="500" cy="500" r="500"/>
            <path d="M226.328419,494.722069 C372.088573,431.216685 469.284839,389.350049 517.917216,369.122161 C656.772535,311.36743 685.625481,301.334815 704.431427,301.003532 C708.567621,300.93067 717.815839,301.955743 723.806446,306.816707 C728.864797,310.92121 730.256552,316.46581 730.922551,320.357329 C731.588551,324.248848 732.417879,333.113828 731.758626,340.040666 C724.234007,419.102486 691.675104,610.964674 675.110982,699.515267 C668.10208,736.984342 654.301336,749.547532 640.940618,750.777006 C611.904684,753.448938 589.856115,731.588035 561.733393,713.153237 C517.726886,684.306416 492.866009,666.349181 450.150074,638.200013 C400.78442,605.66878 432.786119,587.789048 460.919462,558.568563 C468.282091,550.921423 596.21508,434.556479 598.691227,424.000355 C599.00091,422.680135 599.288312,417.758981 596.36474,415.160431 C593.441168,412.561881 589.126229,413.450484 586.012448,414.157198 C581.598758,415.158943 511.297793,461.625274 375.109553,553.556189 C355.154858,567.258623 337.080515,573.934908 320.886524,573.585046 C303.033948,573.199351 268.692754,563.490928 243.163606,555.192408 C211.851067,545.013936 186.964484,539.632504 189.131547,522.346309 C190.260287,513.342589 202.659244,504.134509 226.328419,494.722069 Z" id="Path-3" fill="#FFFFFF"/>
        </g>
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
                                <span className={styles.commandCode}>
                                    {code.split("").map((char, index) => (
                                        <span key={index} data-digit={char}>
                                            {char}
                                        </span>
                                    ))}
                                </span>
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