from telebot.types import BotCommand, Message
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient, InvalidLinkCodeError, MeResponse
from markdown_utils import escape_markdown_v2

CMD_ME = BotCommand("me", "See who you are!")
COMMANDS = [CMD_ME]

def register(bot: AutoDismissAsyncTeleBot, backend: BackendClient) -> None:
    @bot.message_handler(commands=[CMD_ME.command])
    async def get_me(message: Message):
        chat_id = message.chat.id
        res: MeResponse | None = await backend.me(chat_id)
        if res == None:
            await bot.send_message(
                chat_id,
                f"_Failed to get me\\!_",
                parse_mode="MarkdownV2"
            )
            return

        me = f"""
*Id*: {escape_markdown_v2(str(res.id))}
*Username*: {escape_markdown_v2(str(res.username))}
*Display Name*: {escape_markdown_v2(str(res.displayName))}
"""
        me = me.strip(" \n")

        await bot.send_message(
            chat_id,
            text=me,
            parse_mode="MarkdownV2"
        )