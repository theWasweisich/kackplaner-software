import {useEffect, useRef, useState} from "react";
import * as api from "@/api/api.ts";
import {type CalendarEvent, type NetworkEvent} from "@/api/api.ts";
import {useConfirm} from "@/context/MicrolaxConfirmProvider.tsx";
import FullCalendar, {type DateClickInfo, type DatesSetInfo, useCalendarController} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import formaThemePlugin from "@fullcalendar/react/themes/forma";
import ControlButtons from "@/pages/calendar/ControlButtons.tsx";
import {useUser} from "@/context/UserContext.tsx";
import {useOutletContext} from "react-router-dom";
import type {ProtectedLayoutContext} from "@/components/ProtectedRoute.tsx";
import {CustomToolbar} from "@/pages/calendar/CustomToolbar.tsx";
import {ProfileMenu} from "@/components/ProfileMenu.tsx";
import styles from "./Kackkalendar.module.css";

const BATCH_DELAY_MS = 1000;
const EVENT_COLOR = "#a52a2a";
const EVENT_MICROLAX_COLOR = "#0000b1";
const EVENT_ICON = "💩";

function formatNetworkEvent(networkEvent: NetworkEvent): CalendarEvent {
    return {
        id: networkEvent.id,
        start: networkEvent.start,
        display: "background",
        microlax: networkEvent.microlax,
        color: networkEvent.microlax ? EVENT_MICROLAX_COLOR : EVENT_COLOR,
        allDay: true,
        title: networkEvent.title
    }
}

function formatCalendarEvent(calendarEvent: CalendarEvent): NetworkEvent {
    return {
        id: calendarEvent.id,
        title: calendarEvent.title,
        microlax: calendarEvent.microlax,
        start: calendarEvent.start,
    }
}

function Kackkalender() {
    const [events, setEvents] = useState<CalendarEvent[]>([])
    const { user, setUser } = useUser();
    const confirm = useConfirm();
    const { setBeforeSwitchProfile } = useOutletContext<ProtectedLayoutContext>();
    const controller = useCalendarController();

    const pendingCreates = useRef<CalendarEvent[]>([])
    const createTimeout = useRef<number | null>(null)

    useEffect(() => {
        (window as unknown as { calendar: typeof controller }).calendar = controller;
        console.log("Calendar exposed");
    }, [controller]);

    useEffect(() => {
        setBeforeSwitchProfile(flushPendingEvents);

        return () => {
            setBeforeSwitchProfile(null);
        }
    }, [setBeforeSwitchProfile]);

    useEffect(() => {
        api.getMe().then(user => {
            if (user) setUser(user);
        })
    }, []);

    const handleDatesSet = async (dateInfo: DatesSetInfo) => {
        const fetchedEvents = await api.fetchEvents(dateInfo.start, dateInfo.end)
        if (fetchedEvents && fetchedEvents.length > 0) {
            const calendarEvents: CalendarEvent[] = fetchedEvents.map(formatNetworkEvent)
            setEvents(calendarEvents)
        }
    }

    const removeEventAtIndex = async (index: number) => {
        const eventToRemove = events[index];

        const pendingIndex = pendingCreates.current.findIndex(
            (pendingEvent) => pendingEvent.start == eventToRemove.start
        );

        if (pendingIndex !== -1) {
            pendingCreates.current.splice(pendingIndex, 1);

            setEvents(prevEvents => prevEvents.filter((_, i) => i !== index));
            return;
        }

        const newEvents = [...events];
        const deletedEvent = newEvents.splice(index, 1)[0];
        const success = await api.deleteEvent(deletedEvent);
        if (success) {
            setEvents(newEvents);
        }
    }

    const handleDateClick = async (arg: DateClickInfo) => {
        const clickedDate = arg.date;

        const eventIndex: number = events.findIndex((event: CalendarEvent) => {
            const eventDate = new Date(event.start);
            return eventDate.toDateString() === clickedDate.toDateString();
        });

        if (eventIndex !== -1) {
            await removeEventAtIndex(eventIndex);
            return;
        }

        const microlax: boolean = await confirm({
            title: 'Microlaxabfrage',
            message: 'Wurde mit Microlax gehauft?',
            confirmText: 'Ja',
            cancelText: 'Nein'
        });

        addEvent(arg.date, microlax);
    }

    const addEvent = (startDate: Date, microlax: boolean) => {
        const newEvent: CalendarEvent = {
            title: EVENT_ICON,
            start: startDate.toISOString(),
            allDay: true,
            microlax: microlax,
            color: microlax ? EVENT_MICROLAX_COLOR : EVENT_COLOR,
            display: "background"
        }

        setEvents(prevState => [...prevState, newEvent]);

        pendingCreates.current.push(newEvent);

        if (createTimeout.current) {
            clearTimeout(createTimeout.current);

        }
        createTimeout.current = window.setTimeout(async () => {
            await createPendingEvents();
        }, BATCH_DELAY_MS)

    }
    const createPendingEvents = async () => {
        const eventsToSend = [...pendingCreates.current];

        pendingCreates.current = [];

        const networkEvents: NetworkEvent[] = eventsToSend.map(formatCalendarEvent);
        await api.createEvents(networkEvents);

    }
    const flushPendingEvents = async () => {
        if (createTimeout.current === null || pendingCreates.current.length <= 0) return;
        console.log(`${pendingCreates.current.length} events need to be created before shutdown`);
        clearTimeout(createTimeout.current);
        createTimeout.current = null;
        await createPendingEvents();
    }
    return (
        <div className={`${styles.rootGrid}`}>
            <CustomToolbar controller={controller} toolbarItem={ <ProfileMenu /> } />
            <FullCalendar
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, formaThemePlugin]}
                initialView="dayGridMonth"
                headerToolbar={false}
                events={events}
                dateClick={handleDateClick}
                datesSet={handleDatesSet}
                height="100%"
                backgroundEventColor={EVENT_COLOR}
                firstDay={1}
                views={{
                    timeGridSingleDay: {
                        type: 'timeGrid',
                        dayCount: 1,
                    }
                }}
                controller={controller}
            />
            <ControlButtons onBeforeShutdown={flushPendingEvents} />
        </div>
    )
}

export default Kackkalender;