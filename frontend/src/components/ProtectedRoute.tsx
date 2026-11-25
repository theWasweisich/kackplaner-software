import {useUser} from "@/context/UserContext.tsx";
import {PulseLoader} from "react-spinners";
import {Navigate, Outlet} from "react-router-dom";
import {useRef} from "react";
import * as api from '@/api/api.ts';

type SetBeforeSwitchProfileFun = () => Promise<void>;

export interface ProtectedLayoutContext {
    setBeforeSwitchProfile: (fn: SetBeforeSwitchProfileFun | null) => void;
    switchProfile: () => Promise<void>;
}

export function ProtectedRoute() {
    const {user, loading} = useUser();
    const beforeSwitchRef = useRef<SetBeforeSwitchProfileFun | null>(null);

    if (loading) {
        return (
            <PulseLoader
                loading={loading}
            />
        );
    }

    if (!user) {
        return <Navigate to="/" replace/>;
    }

    const handleSwitchProfile = async () => {
        if (beforeSwitchRef.current) {
            await beforeSwitchRef.current();
        }
        await api.endSession();
    }

    const setBeforeSwitchProfile = (fn: SetBeforeSwitchProfileFun | null) => {
        beforeSwitchRef.current = fn;
    }

    return (
        <>
            <Outlet
                context={{
                    setBeforeSwitchProfile: setBeforeSwitchProfile,
                    switchProfile: handleSwitchProfile,
                } satisfies ProtectedLayoutContext}
            />
        </>
    )
}