import {useConfirm} from "../../context/MicrolaxConfirmProvider.tsx";
import {rebootKiosk, setScreenBrightness, shutdownKiosk} from "../../api/api.ts";
import styles from './ControlButtons.module.css';
import {useState} from "react";

interface ControlButtonsProps {
    onBeforeShutdown: () => Promise<void>;
}

export default function ControlButtons({ onBeforeShutdown }: ControlButtonsProps) {
    const [isAsleep, setIsAsleep] = useState<boolean>(false);
    const confirm = useConfirm();

    const triggerRestart = async () => {
        if (!(await confirm({
            title: "Reboot",
            message: "Wirklich neustarten?",
            confirmText: "Ja, neustarten!",
            cancelText: "Nein, bitte nicht!",
        }))) {
            return;
        }

        await onBeforeShutdown();

        if (await rebootKiosk()) {
            alert("Rebooting...");
        }
    }

    const triggerShutdown = async () => {
        if (!(await confirm({
            title: "Shutdown",
            message: "Wirklich runterfahren?",
            confirmText: "Ja, runterfahren",
            cancelText: "Nein, bitte nicht!"
        }))) {
            return;
        }

        await onBeforeShutdown();

        if (await shutdownKiosk()) {
            alert("Shutdown in progress.");
        }
    }

    const reloadPage = () => {
        window.location.reload();
    }

    const triggerSetBrightness = async (brightness: number) => {
        brightness = parseInt(brightness.toString());
        await setScreenBrightness(brightness);
    }

    const sleepScreen = async () => {
        setIsAsleep(true);
        await triggerSetBrightness(0);
    }

    const wakeScreen = async () => {
        setIsAsleep(false);
        await triggerSetBrightness(255);
    }

    return (
        <>
            <div className={styles.controlButtons}>
                <button className="shutdown-button" onClick={triggerShutdown}>Shutdown</button>
                <button className="restart-button" onClick={triggerRestart}>Restart</button>
                <button className="sleep-screen-button" onClick={sleepScreen}>Sleep</button>
                <button className="reload-button" onClick={reloadPage}>Reload Page</button>

                <button className={"brightness-dim-button " + styles.right} onClick={() => triggerSetBrightness(25)} >Dim</button>
                <button className="brightness-bright-button" onClick={() => triggerSetBrightness(255)} >Bright</button>
            </div>

            {isAsleep && (
                <div
                    onClick={wakeScreen}
                    className={styles.wakeupShield}
                    />
            )}
        </>
    )
}