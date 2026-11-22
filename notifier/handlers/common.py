import logging

from telebot.types import CallbackQuery
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot

def is_dismiss_call(call: CallbackQuery) -> bool:
    return call.data == "dismiss_msg"


def register(bot: AutoDismissAsyncTeleBot):
    @bot.callback_query_handler(func=is_dismiss_call)
    async def dismiss_handler(call: CallbackQuery):
        try:
            await bot.delete_message(
                chat_id=call.message.chat.id,
                message_id=call.message.message_id
            )
        except Exception as e:
            logging.error(f"Failed to dismiss message: {e}")
        finally:
            await bot.answer_callback_query(call.id)