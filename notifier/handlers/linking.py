from typing import Callable, Awaitable

from telebot.types import BotCommand, Message
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient, InvalidLinkCodeError, MeResponse
from markdown_utils import escape_markdown_v2

CMD_LINK = BotCommand("link", "Link your Telegram Account to your profile")
CMD_UNLINK = BotCommand("unlink", "Unlink your telegram account from your profile")
COMMANDS_LINKED = [CMD_UNLINK]
COMMANDS_UNLINKED = [CMD_LINK]

def register(
        bot: AutoDismissAsyncTeleBot,
        backend: BackendClient,
        on_linked: Callable[[int], Awaitable[None]] | None = None,
        on_unlinked: Callable[[int], Awaitable[None]] | None = None
) -> None:
    @bot.message_handler(commands=[CMD_LINK.command])
    async def link_account(message: Message):
        chat_id = message.chat.id
        parts = (message.text or "").split(maxsplit=1)
        if len(parts) < 2 or not parts[1].strip():
            await bot.send_message(
                chat_id,
                "Usage: `/link 123456`",
                parse_mode="MarkdownV2",
            )
            return

        code = parts[1].strip()
        await bot.send_chat_action(chat_id, "typing")

        try:
            username = await backend.link_account(chat_id, code)
        except InvalidLinkCodeError:
            await bot.send_message(
                chat_id,
                escape_markdown_v2("Code invalid or expired."),
                parse_mode="MarkdownV2",
            )
            return

        if username is None:
            await bot.send_message(
                chat_id,
                "_Failed to link account\\._",
                parse_mode="MarkdownV2",
            )
            return

        if on_linked:
            await on_linked(chat_id)

        await bot.send_message(
            chat_id,
            f"Linked to profile *{escape_markdown_v2(username)}*\\!",
            parse_mode="MarkdownV2"
        )

    @bot.message_handler(commands=[CMD_UNLINK.command])
    async def unlink_account(message: Message):
        chat_id = message.chat.id
        try:
            res = await backend.unlink_account(chat_id)
            if res:
                await bot.send_message(
                    chat_id,
                    "Successfully unlinked\\!",
                    parse_mode="MarkdownV2"
                )

                if on_unlinked:
                    await on_unlinked(chat_id)
                return
        except Exception as e:
            pass
        await bot.send_message(
            chat_id,
            "_Something went wrong_",
            parse_mode="MarkdownV2"
        )