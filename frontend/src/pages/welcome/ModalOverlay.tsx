import {type ReactNode, useEffect, useRef} from "react";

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
            className="modal-dialog"
            onClose={onClose}
            onClick={(e) => {
                if (e.target === dialogRef.current) onClose();
            }}
        >
            <div className="modal-content">
                {isOpen && children}
            </div>
        </dialog>
    )
}