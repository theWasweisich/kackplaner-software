from telebot.types import CallbackQuery, Message
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient
from markdown_utils import escape_markdown_v2

from .menu import MenuItem, MenuState, RefreshMenu, build_cancel_markup

ITEM_DISPLAY_NAME = MenuItem("display_name", "Edit Display Name")
MENU_ITEMS = [ITEM_DISPLAY_NAME]


def register(
        bot: AutoDismissAsyncTeleBot,
        backend: BackendClient,
        state: MenuState,
        refresh_menu: RefreshMenu
) -> None:
    @bot.callback_query_handler(func=ITEM_DISPLAY_NAME.matches)
    async def prompt_display_name(call: CallbackQuery):
        chat_id = call.message.chat.id
        message_id = call.message.message_id

        state.set(chat_id, ITEM_DISPLAY_NAME.key, message_id)
        await bot.edit_message_text(
            text="Send your new *display name*\\.",
            chat_id=chat_id,
            message_id=message_id,
            parse_mode="MarkdownV2",
            reply_markup=build_cancel_markup(),
        )

    @bot.message_handler(
        content_types=["text"],
        func=state.is_pending(ITEM_DISPLAY_NAME.key),
    )
    async def save_display_name(message: Message):
        chat_id = message.chat.id
        new_name = (message.text or "").strip()
        if not new_name:
            return

        pending = state.clear(chat_id)
        await bot.send_chat_action(chat_id, "typing")
        ok = await backend.set_display_name(chat_id, new_name)

        if not ok:
            await bot.send_message(
                chat_id,
                "_Failed to update display name\\._",
                parse_mode="MarkdownV2",
            )
            return

        if pending:
            await refresh_menu(chat_id, pending.menu_message_id)

        await bot.send_message(
            chat_id,
            f"Display name updated to *{escape_markdown_v2(new_name)}*\\!",
            parse_mode="MarkdownV2"
        )
