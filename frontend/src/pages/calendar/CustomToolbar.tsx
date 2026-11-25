import {CalendarController, type NavButtonState} from "@fullcalendar/react";
import styles from "./CustomToolbar.module.css";
import type {ReactNode} from "react";

interface CustomToolbarProps {
    controller: CalendarController;
    toolbarItem?: ReactNode;
}

interface CustomToolbarNavigationButtonProps {
    onClick: () => void;
    state: NavButtonState;
    className?: string;
    children?: ReactNode;
}

const ChevronLeft = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="15 18 9 12 15 6" />
    </svg>
);

const ChevronRight = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

function CustomToolbarNavigationButton({ onClick, state, className, children }: CustomToolbarNavigationButtonProps) {
    return (
        <button
            className={`${styles.calendarNavButton} ${className ?? ""}`}
            onClick={onClick}
            disabled={state.isDisabled}
            aria-label={state.hint}
        >
            { children ?? state.text}
        </button>
    )
}

export function CustomToolbar({controller, toolbarItem}: CustomToolbarProps) {
    const buttons = controller.getButtonState();

    return (
        <div className={styles.toolbar}>
            <div
                className={`${styles.toolbar} ${styles.gap}`}
            >
                <div className={styles.toolbarButtonGroup}>
                    <CustomToolbarNavigationButton
                        onClick={() => controller.prev()}
                        state={buttons.prev}
                    >
                        <ChevronLeft />
                    </CustomToolbarNavigationButton>

                    <CustomToolbarNavigationButton
                        onClick={() => controller.next()}
                        state={buttons.next}
                    >
                        <ChevronRight />
                    </CustomToolbarNavigationButton>
                </div>

                <CustomToolbarNavigationButton
                    onClick={() => controller.today()}
                    state={buttons.today}
                    className={styles.todayButton}
                />
            </div>
            <div
                role="heading"
                aria-level={2}
                className={styles.toolbarHeading}
            >
                {controller.view?.title}
            </div>
            <div>
                { toolbarItem }
            </div>
        </div>
    )
}