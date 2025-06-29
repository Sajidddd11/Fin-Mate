# # tg_bot
# import os
# import json
# import logging
# import tempfile
# from dotenv import load_dotenv
# import base64

# from openai import OpenAI
# import openai

# from telegram import Update
# from telegram.ext import (
#     Application,
#     CommandHandler,
#     CallbackQueryHandler,
#     MessageHandler,
#     filters,
#     CallbackContext,
#     ContextTypes,
# )

# from graph import Graph

# load_dotenv()

# # Setup
# TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")

# # Initialize OpenAI client
# openai_client = OpenAI(api_key=os.getenv("OPENAI_KEY"))


# graph = Graph()
# app = graph.build_graph()
# conversation_history = []  # Initialize conversation history

# # --------------- TEXT HANDLER --------------------


# async def chat(update: Update, context: CallbackContext):
#     """Handle user text messages and get AI responses."""
#     processing_message = await update.message.reply_text("Processing your message...")
#     graph.set_message_object(processing_message)

#     user_message = update.message.text
#     conversation_history.append({"role": "user", "content": user_message})

#     # Get AI response from LangGraph
#     response = await app.ainvoke({"messages": conversation_history})
#     ai_reply = response["messages"][-1]
#     conversation_history.append(ai_reply)

#     reply = ai_reply.content if hasattr(ai_reply, "content") else str(ai_reply)

#     # Try to extract 'description' if reply is JSON
#     if "{" in reply and "}" in reply:
#         try:
#             print("Reply is JSON")
#             reply = json.loads(reply)["description"]
#         except json.JSONDecodeError:
#             pass

#     print("Reply: \n\n", reply)
#     await processing_message.edit_text(reply)

#     if len(conversation_history) > 15:
#         conversation_history.pop(0)


# # --------------- VOICE HANDLER --------------------


# async def voice_to_text(update: Update, context: CallbackContext):
#     """Handle voice messages and convert them to text using OpenAI Whisper."""
#     voice = update.message.voice
#     if not voice:
#         return

#     file = await context.bot.get_file(voice.file_id)

#     processing_message = await update.message.reply_text("Processing your voice...")

#     with tempfile.NamedTemporaryFile(suffix=".ogg", delete=False) as f:
#         await file.download_to_drive(f.name)
#         ogg_path = f.name

#     try:
#         with open(ogg_path, "rb") as audio_file:
#             transcript = openai_client.audio.transcriptions.create(
#                 prompt="Transcribe the audio to text. If the audio will be in Bangla or English",
#                 model="gpt-4o-transcribe",
#                 file=audio_file,
#                 response_format="text",
#             )

#         # Now simulate a text message and reuse chat()
#         # update.message.text = transcript
#         await processing_message.edit_text(f"Processing text {transcript}...")
#         graph.set_message_object(processing_message)
#         conversation_history.append({"role": "user", "content": transcript})
#         response = await app.ainvoke({"messages": conversation_history})
#         ai_reply = response["messages"][-1]
#         conversation_history.append(ai_reply)
#         reply = ai_reply.content if hasattr(ai_reply, "content") else str(ai_reply)
#         # Try to extract 'description' if reply is JSON
#         if "{" in reply and "}" in reply:
#             try:
#                 print("Reply is JSON")
#                 reply = json.loads(reply)["description"]
#             except json.JSONDecodeError:
#                 pass
#         print("Reply: \n\n", reply)

#         await processing_message.edit_text(reply)
#         if len(conversation_history) > 15:
#             conversation_history.pop(0)

#     except Exception as e:
#         await update.message.reply_text("❌ Failed to transcribe the audio.")
#         print("Transcription error:", e)
#     finally:
#         os.remove(ogg_path)


# # Image handler to extract date
# async def handle_image(update: Update, context: ContextTypes.DEFAULT_TYPE):
#     photo = update.message.photo[-1]  # Get the highest resolution photo
#     file = await context.bot.get_file(photo.file_id)
#     file_path = f"/tmp/{photo.file_id}.jpg"
#     await file.download_to_drive(file_path)
#     processing_message = await update.message.reply_text("Processing your image...")
#     # Read the image and send to OpenAI
#     with open(file_path, "rb") as image_file:
#         base64_image = base64.b64encode(image_file.read()).decode("utf-8")
#         response = openai_client.chat.completions.create(
#             model="gpt-4o",
#             messages=[
#                 {
#                     "role": "system",
#                     "content": "You're a helpful assistant that extracts financial transcation from the given image.",
#                 },
#                 {
#                     "role": "user",
#                     "content": [
#                         {
#                             "type": "text",
#                             "text": "Please analyze the following image and extract any financial transaction information, including date, amount, medium of transaction, and description.",
#                         },
#                         {
#                             "type": "image_url",
#                             "image_url": {                                
#                                 "url": f"data:image/jpeg;base64,{base64_image}"  # Needs base64 encoding
#                             },
#                         },
#                     ],
#                 },
#             ],
#         )
#     await processing_message.edit_text("Processing completed. Analyzing the image...")

#     transcript = response.choices[0].message.content.strip()
#     # Now simulate a text message and reuse chat()
#     # update.message.text = transcript
#     await processing_message.edit_text(f"Processing text {transcript}...")
#     graph.set_message_object(processing_message)
#     conversation_history.append({"role": "user", "content": transcript})
#     response = await app.ainvoke({"messages": conversation_history})
#     ai_reply = response["messages"][-1]
#     conversation_history.append(ai_reply)
#     reply = ai_reply.content if hasattr(ai_reply, "content") else str(ai_reply)
#     # Try to extract 'description' if reply is JSON
#     if "{" in reply and "}" in reply:
#         try:
#             print("Reply is JSON")
#             reply = json.loads(reply)["description"]
#         except json.JSONDecodeError:
#             pass
#     print("Reply: \n\n", reply)

#     await processing_message.edit_text(reply)
#     if len(conversation_history) > 15:
#         conversation_history.pop(0)

#     os.remove(file_path)


# # ----------------- MAIN -------------------------


# def main():
#     """Run the bot."""
#     app = Application.builder().token(TELEGRAM_BOT_TOKEN).build()

#     # Add text and voice handlers
#     app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, chat))
#     app.add_handler(MessageHandler(filters.VOICE, voice_to_text))
#     app.add_handler(MessageHandler(filters.PHOTO, handle_image))

#     logging.info("Bot started...")
#     app.run_polling()


# if __name__ == "__main__":
#     main()
