from telebot.types import CallbackQuery, Message
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from backend_client import BackendClient
from markdown_utils import escape_markdown_v2

from .menu import MenuItem, MenuState, RefreshMenu, build_cancel_markup

ITEM_PROFILE_PICTURE = MenuItem("profile_picture", "Set Profile Picture")
MENU_ITEMS = [ITEM_PROFILE_PICTURE]

def register(
    bot: AutoDismissAsyncTeleBot,
    backend: BackendClient,
    state: MenuState,
    refresh_menu: RefreshMenu,
) -> None:
    @bot.callback_query_handler(func=ITEM_PROFILE_PICTURE.matches)
    async def prompt_profile_picture(call: CallbackQuery):
        chat_id = call.message.chat.id
        message_id = call.message.message_id
        await bot.answer_callback_query(call.id)

        state.set(chat_id, ITEM_PROFILE_PICTURE.key, message_id)
        await bot.edit_message_text(
            text="Send a *photo* to use as your profile picture\\.",
            chat_id=chat_id,
            message_id=message_id,
            parse_mode="MarkdownV2",
            reply_markup=build_cancel_markup(),
        )

    @bot.message_handler(
        content_types=["photo"],
        func=state.is_pending(ITEM_PROFILE_PICTURE.key),
    )
    async def save_profile_picture(message: Message):
        chat_id = message.chat.id
        if not message.photo:
            return

        pending = state.clear(chat_id)
        await bot.send_chat_action(chat_id, "upload_photo")

        file_info = await bot.get_file(message.photo[-1].file_id)
        image_bytes = await bot.download_file(file_info.file_path)
        await bot.send_message_draft(chat_id=chat_id, draft_id=5, text="", parse_mode="MarkdownV2")

        ok = await backend.set_profile_picture(chat_id, image_bytes)

        if not ok:
            await bot.send_message(
                chat_id,
                "_Failed to update profile picture\\._",
                parse_mode="MarkdownV2",
            )
            return

        if pending:
            await refresh_menu(chat_id, pending.menu_message_id)

        await bot.send_message(
            chat_id,
            escape_markdown_v2("Profile picture updated!"),
            parse_mode="MarkdownV2",
        )
