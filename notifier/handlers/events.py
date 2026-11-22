from telebot.types import BotCommand, Message
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient, UnlinkedIdentityError
from markdown_utils import escape_markdown_v2

CMD_LAST_EVENT = BotCommand("lastevent", "See how many days passed since the last event")
COMMANDS = [CMD_LAST_EVENT]

def register(bot: AutoDismissAsyncTeleBot, backend: BackendClient) -> None:
    @bot.message_handler(commands=[CMD_LAST_EVENT.command])
    async def send_last_schiss(message: Message):
        await bot.send_chat_action(message.chat.id, "typing")

        try:
            days = await backend.get_days_since_last_event(message.chat.id)
        except UnlinkedIdentityError:
            await bot.send_message(
                chat_id=message.chat.id,
                text=escape_markdown_v2("Your Telegram Account is not linked to any profile yet."),
                parse_mode="MarkdownV2",
            )
            return

        if days is None:
            text = "_Failed to get last date_"
        else:
            text = f"Last event was *{days}* days ago"

        await bot.send_message(message.chat.id, text, parse_mode="MarkdownV2")