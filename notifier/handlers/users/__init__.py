import logging

from telebot.types import BotCommand, Message, InlineKeyboardMarkup, CallbackQuery, InaccessibleMessage
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient, MeResponse, UnlinkedIdentityError
from markdown_utils import escape_markdown_v2

from . import display_name, profile_picture
from .menu import CANCEL_CALLBACK, MenuState, build_menu_markup

CMD_ME = BotCommand("me", "See who you are!")
COMMANDS = [CMD_ME]

MENU_ITEMS = [
    *display_name.MENU_ITEMS,
    *profile_picture.MENU_ITEMS,
]


def _format_profile(me: MeResponse) -> str:
    return "\n".join([
        f"*Id*: {escape_markdown_v2(str(me.id))}",
        f"*Username*: {escape_markdown_v2(str(me.username))}",
        f"*Display Name*: {escape_markdown_v2(str(me.displayName))}",
    ])

def register(bot: AutoDismissAsyncTeleBot, backend: BackendClient) -> None:
    state = MenuState()

    async def build_me_view(chat_id: int) -> tuple[str, InlineKeyboardMarkup | None]:
        try:
            res = await backend.me(chat_id)
        except UnlinkedIdentityError:
            return (
                escape_markdown_v2("Your Telegram Account is not linked to any profile!"),
                None
            )

        if res is None:
            return "_Failed to get me\\!_", None

        return _format_profile(res), build_menu_markup(MENU_ITEMS)

    async def refresh_menu(chat_id: int, message_id: int) -> None:
        text, markup = await build_me_view(chat_id)
        try:
            await bot.edit_message_text(
                text=text,
                chat_id=chat_id,
                message_id=message_id,
                parse_mode="MarkdownV2",
                reply_markup=markup
            )
        except Exception as e:
            logging.debug(f"Could not refresh /me message {message_id}: {e}")

    @bot.message_handler(commands=[CMD_ME.command])
    async def get_me(message: Message):
        chat_id = message.chat.id
        state.clear(chat_id)

        await bot.send_chat_action(chat_id, "typing")

        text, markup = await build_me_view(chat_id)
        await bot.send_message(
            chat_id,
            text=text,
            parse_mode="MarkdownV2",
            reply_markup=markup
        )

    @bot.callback_query_handler(func=lambda call: call.data == CANCEL_CALLBACK)
    async def cancel_action(call: CallbackQuery):
        message = call.message
        if not message or isinstance(message, InaccessibleMessage):
            logging.error(f"Callback query message is inaccessible!")
            return

        chat_id = message.chat.id
        state.clear(chat_id)
        await bot.answer_callback_query(call.id)
        await refresh_menu(chat_id, message.message_id)

    display_name.register(bot, backend, state, refresh_menu)
    profile_picture.register(bot, backend, state, refresh_menu)
