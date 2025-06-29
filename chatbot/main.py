from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import json
import uvicorn
from contextlib import asynccontextmanager

# langgraph
from accounting_handler.graph import Graph

load_dotenv()

graph = Graph()  # Instantiate early so it's available inside lifespan
graph_app = None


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

    graph.set_bearer_token(header)
    response = await graph_app.ainvoke(
        {"messages": [{"role": "user", "content": message.message}]}
    )

    ai_reply = response["messages"][-1]
    reply = ai_reply.content if hasattr(ai_reply, "content") else str(ai_reply)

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
