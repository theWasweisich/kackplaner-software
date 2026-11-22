from telebot.types import BotCommand, Message
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient, UnlinkedIdentityError
from markdown_utils import escape_markdown_v2
from service_status import ServiceStatus, check_service_status
import asyncio
import logging
import subprocess

CMD_STATUS = BotCommand("status", "Check the system status")
CMD_SERVICES = BotCommand("services", "Check the status of systemd units")
COMMANDS = [CMD_STATUS, CMD_SERVICES]

def millidegrees_to_degrees(milli_degrees: float) -> float:
    return milli_degrees / 1_000

def get_temp():
    try:
        output = subprocess.check_output(["cat", "/sys/class/thermal/thermal_zone0/temp"], encoding="utf-8")
        milli_degrees = float(output)
        return millidegrees_to_degrees(milli_degrees)
    except subprocess.CalledProcessError as e:
        logging.error(e)
        return -1
    except Exception as e:
        logging.error(e)
        return -1

def get_uptime() -> str:
    try:
        output = subprocess.check_output(["uptime", "--pretty"], encoding="utf-8")
        return output.strip()
    except subprocess.CalledProcessError as e:
        logging.error(e)
        return ""
    except Exception as e:
        logging.error(e)
        return ""

def build_status_message() -> str:
    message = "*Status\\!*"
    message += f"\nTemperature: *{escape_markdown_v2(str(get_temp()))}°C*"
    message += f"\nUptime: *{escape_markdown_v2(get_uptime())}*"
    return message

def build_service_report_line(service_name: str) -> str:
    status = check_service_status(service_name)
    marker = "⚪"
    status_msg = "unknown"

    if service_name.startswith("kackplaner-"):
        service_name = service_name.removeprefix("kackplaner-")

    service_name = service_name.removesuffix(".service")

    match status:
        case ServiceStatus.ACTIVE:
            marker = "🟢"
            status_msg = "active"
        case ServiceStatus.INACTIVE:
            marker = "🟠"
            status_msg = "inactive"
        case ServiceStatus.FAILED:
            marker = "🔴"
            status_msg = "failed"
        case ServiceStatus.REFRESHING | ServiceStatus.RELOADING | ServiceStatus.ACTIVATING | ServiceStatus.DEACTIVATING:
            marker = "🟢🟠🔴"
            status_msg = "Schrödinger's cat"
        case ServiceStatus.UNKNOWN:
            marker = "🟣"
            status_msg = "unknown"

    return f"{marker} {escape_markdown_v2(service_name)} is: *{status_msg}*"

def register(bot: AutoDismissAsyncTeleBot) -> None:
    @bot.message_handler(commands=[CMD_STATUS.command])
    async def send_status(message: Message):
        message_to_send = await asyncio.to_thread(build_status_message)
        await bot.send_message(message.chat.id, message_to_send, parse_mode="MarkdownV2")

    @bot.message_handler(commands=[CMD_SERVICES.command])
    async def send_service_status(message: Message):
        def get_report():
            services_to_check = ["kackplaner-kiosk-supervisor.service", "kackplaner-frontend.service",
                                 "kackplaner-external.service", "kackplaner-backend.service", ]
            report_lines = [build_service_report_line(service) for service in services_to_check]
            return "\n".join(report_lines)

        final_report = await asyncio.to_thread(get_report)

        await bot.send_message(
            message.chat.id,
            f"*Systemd Service Status Report*\n\n{final_report}",
            parse_mode="MarkdownV2"
        )
