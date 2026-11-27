from telebot.types import CallbackQuery, Message, BotCommand, User
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient
from markdown_utils import escape_markdown_v2

CMD_START = BotCommand("start", "Start the bot")
COMMANDS = [CMD_START]

def register(bot: AutoDismissAsyncTeleBot, backend: BackendClient):
    @bot.message_handler(commands=[CMD_START.command])
    async def handle_start(message: Message):
        user: User | None = message.from_user
        if not user:
            return

        me = await backend.me(chat_id=message.chat.id)

        if not me:
            await bot.send_message(
                chat_id=message.chat.id,
                text="Profiling unsuccessful. You seem to be new. Welcome!"
            )
            return

        await bot.send_message(
            chat_id=message.chat.id,
            text=f"I have seen you before 👀. And you're already linked! Welcome, {me.username}!"
        )

        pass