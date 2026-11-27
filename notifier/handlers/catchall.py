import logging

from telebot.types import Message, CallbackQuery, ReactionTypeEmoji

from auto_dismiss_async_bot import AutoDismissAsyncTeleBot


def register(bot: AutoDismissAsyncTeleBot):
    @bot.message_handler(func=lambda message: True)
    async def catchall(message: Message):
        chat = message.chat
        chat_id = chat.id
        message_id = message.id
        logging.info(f"Could not find a use for message id {message.id} from {message.chat.id} ({message.chat.username})")
        reaction_emoji = "🤔"
        ReactionTypeEmoji(reaction_emoji)
        await bot.set_message_reaction(
            chat_id=chat_id,
            message_id=message_id,
            reaction=[ReactionTypeEmoji(
                emoji=reaction_emoji
            )],
            is_big=True,
        )

    @bot.callback_query_handler(func=lambda call: True)
    async def catchall_query_callbacks(call: CallbackQuery):
        logging.info(f"Could not find a use for callbackQuery {call.id} ({call.data})")