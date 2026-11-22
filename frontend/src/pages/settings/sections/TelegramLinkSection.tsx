import {useEffect, useState} from "react";
import * as api from "@/api/api.ts";
import {PulseLoader} from "react-spinners";
import './TelegramLinkSection.css';

export default function TelegramLinkSection() {
    const [code, setCode] = useState<string | null>(null);
    const [expiresAt, setExpiresAt] = useState<number | null>(null);
    const [secondsLeft, setSecondsLeft] = useState<number>(0);
    const [telegramLinked, setTelegramLinked] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const requestAllowed = (secondsLeft === 0 || error !== null) && !loading;
    const isCodeActive = Boolean(code && secondsLeft > 0);

    const fetchCode = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await api.requestLinkCode();
            if (!data) {
                return
            }
            setCode(data.code);
            setExpiresAt(data.expiresAt);
            setSecondsLeft(Math.max(0, Math.ceil((data.expiresAt - Date.now()) / 1000)));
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
        api.getTelegramLinkStatus().then((status) => {
            if (!cancelled && status?.telegramLinked) {
                setTelegramLinked(true);
            }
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
        <div className="telegram-link-section">
            <h2>Link Telegram</h2>
            {telegramLinked ? (
                <p className="link-success">Telegram account linked!</p>
            ) : (
                <>
                    <button onClick={fetchCode} disabled={!requestAllowed}>
                        Request Code
                    </button>
                    <PulseLoader
                        color="#000000"
                        loading={loading}
                        size={15}
                        aria-label="Loading Spinner"
                    />

                    { error && <p className="link-error">{error}</p> }

                    {!loading && !error && code && (
                        <>
                            <p>Send this to the Telegram bot:</p>
                            <div className="link-code-box">/link {code}</div>

                            {secondsLeft > 0 ? (
                                <p className="link-timer">Expires in {formatTime(secondsLeft)}</p>
                            ) : (
                                <p className="link-expired">Code expired :(</p>
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    )
}