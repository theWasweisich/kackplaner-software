import {type ReactNode, useEffect, useRef} from "react";
import styles from "./ModalOverlay.module.css";

interface ModalOverlayProps {
    isOpen: boolean,
    onClose: () => void;
    children: ReactNode;
}

export function ModalOverlay({isOpen, onClose, children}: ModalOverlayProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (isOpen && !dialog.open) {
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    return (
        <dialog
            ref={dialogRef}
            className={styles.modalDialog}
            onClose={onClose}
            onClick={(e) => {
                if (e.target === dialogRef.current) onClose();
            }}
        >
            <div className={styles.modalContent}>
                {isOpen && children}
            </div>
        </dialog>
    )
}