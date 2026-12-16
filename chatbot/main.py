from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv
import json
import os
import requests
import uvicorn
from contextlib import asynccontextmanager
import hashlib

# langgraph
from accounting_handler.graph import Graph

load_dotenv()

BACKEND_API_URL = os.getenv("BACKEND_API_URL", "http://localhost:5001/api").rstrip("/")

graph = Graph()  # Instantiate early so it's available inside lifespan
graph_app = None

# Dictionary to store conversation history for each user
user_conversations = {}

@asynccontextmanager
async def lifespan(app: FastAPI):
    global graph_app
    graph_app = graph.build_graph()
    print("Graph built successfully")
    yield  # Application is running
    # Optional: add shutdown logic here if needed


app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Message(BaseModel):
    message: str


@app.post("/chatbot/")
async def create_item(request: Request, message: Message):
    header = request.headers.get("Authorization")
    if not header:
        return {"error": "Authorization header is missing"}

    if not header.startswith("Bearer "):
        return {"error": "Authorization header must start with 'Bearer '"}

    # Verify active Fin-Mate Pro subscription via backend local mirror
    try:
        sub_resp = requests.get(
            f"{BACKEND_API_URL}/subscription/status",
            headers={"Authorization": header},
            timeout=5,
        )
        if sub_resp.status_code == 401:
            return JSONResponse(
                status_code=401,
                content={"error": "Unauthorized", "code": "UNAUTHORIZED"},
            )
        if not sub_resp.ok:
            return JSONResponse(
                status_code=503,
                content={
                    "error": "Unable to verify subscription status right now.",
                    "code": "SUBSCRIPTION_CHECK_FAILED",
                },
            )
        sub_data = sub_resp.json()
        if not sub_data.get("isSubscribed"):
            return JSONResponse(
                status_code=403,
                content={
                    "error": "An active Fin-Mate Pro subscription (BDT 1.39/day) is required to use FinmateAI.",
                    "code": "SUBSCRIPTION_REQUIRED",
                    "subscriptionStatus": sub_data.get("status", "UNREGISTERED"),
                },
            )
    except requests.RequestException as exc:
        print(f"Subscription check error: {exc}")
        return JSONResponse(
            status_code=503,
            content={
                "error": "Unable to verify subscription status right now.",
                "code": "SUBSCRIPTION_CHECK_FAILED",
            },
        )

    # Create a consistent user ID from the token
    user_id = hashlib.md5(header.encode()).hexdigest()[:16]
    print(f"Processing request for user: {user_id}")
    
    # Initialize conversation history for this user if it doesn't exist
    if user_id not in user_conversations:
        user_conversations[user_id] = []
    
    # Add the new message to the conversation history
    user_conversations[user_id].append({"role": "user", "content": message.message})
    
    # Limit conversation history to last 20 messages to prevent context window issues
    if len(user_conversations[user_id]) > 20:
        user_conversations[user_id] = user_conversations[user_id][-20:]
    
    graph.set_bearer_token(header)
    
    # Print the conversation history for debugging
    print(f"Conversation history for user {user_id}:")
    for i, msg in enumerate(user_conversations[user_id]):
        print(f"{i+1}. {msg['role']}: {msg['content'][:50]}{'...' if len(msg['content']) > 50 else ''}")
    
    # Pass the entire conversation history to the graph
    response = await graph_app.ainvoke(
        {"messages": user_conversations[user_id]}
    )

    ai_reply = response["messages"][-1]
    reply = ai_reply.content if hasattr(ai_reply, "content") else str(ai_reply)

    # Add AI response to conversation history
    user_conversations[user_id].append({"role": "assistant", "content": reply})

    # Try to extract 'description' if reply is JSON
    if "{" in reply and "}" in reply:
        try:
            print("Reply is JSON")
            reply = json.loads(reply)["description"]
        except json.JSONDecodeError:
            print("Reply is not valid JSON, returning as is")
            pass

    return {
        "response": reply,
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=3002, reload=True)
