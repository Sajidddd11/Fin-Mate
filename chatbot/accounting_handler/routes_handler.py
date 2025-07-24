import os
import json
from typing import TypedDict, Literal
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, END, START


# Build state graph
class AgentState(TypedDict):
    messages: list


class RouteHandler:
    """
    Handles routing of transactions based on their type (inflow, outflow, or transfer).
    It processes the user input and determines the transaction type.
    """

    def __init__(self, model: ChatOpenAI):
        self.model = model
        self.msg_obj = None
        self.bearer_token = None

    # Node function — just updates the state
    def router_node(self, state: AgentState) -> AgentState:
        # Find the last user message in the conversation history
        user_messages = [msg for msg in state["messages"] if msg["role"] == "user"]
        if not user_messages:
            # No user messages found, handle error
            state["messages"].append(
                {"role": "assistant", "content": "I couldn't find any user messages to process."}
            )
            return state
        
        # Get the last user message
        user_input = user_messages[-1]["content"]
        
        # Extract previous conversation context (last 3 exchanges)
        conversation_context = ""
        relevant_messages = state["messages"][-6:] if len(state["messages"]) > 6 else state["messages"]
        for i, msg in enumerate(relevant_messages):
            if i > 0 and msg["role"] == relevant_messages[i-1]["role"]:
                continue  # Skip consecutive messages from the same role
            if msg["role"] == "user":
                conversation_context += f"User: {msg['content']}\n"
            elif msg["role"] == "assistant":
                conversation_context += f"Assistant: {msg['content']}\n"
        
        prompt = f"""
    You are a financial assistant. Convert this unorganized Banglish/Bangla/English sentence into structured financial natural language and detect if it is an inflow transaction, outflow transaction, transfer transaction, or query of transaction.

    For inflow or outflow transactions:
    `The provided text should contain information of amount of money, medium of transaction (such as cash, bank, cheque, mobile banking (bKash, Rocket, Nagad, etc.), card, etc.), and a description of the transaction. If the input is not clear and if you cannot guess the type of transaction, ask the user to clarify.`
    
    For transfer transactions:
    `The provided text should contain information about transferring money from one account to another, including the amount, source account, destination account, and optionally a description. If the input is not clear about being a transfer between accounts, ask the user to clarify.`
    
    For queries:
    `The provided text should contain queries about transactions, balance, total inflow, total outflow, etc. If the input is not clear and if you cannot guess the type of query, ask the user to clarify.`

    If the input has both inflow and outflow transactions, the type should be "BOTH".
    Keep the description descriptive and convient for LLM processing.
    
    IMPORTANT: Consider the conversation context below when determining the type and refining the description. The user may be referring to previous messages or continuing an ongoing conversation.
    
    Previous conversation context:
    {conversation_context}
    
    Current user input: "{user_input}"
    
    Return in JSON (no explanations, no markdown, no triple backticks, no quotes around the JSON block) with:
<<<<<<< HEAD
    {{"type": "INFLOW"/"OUTFLOW"/"BOTH"/"QUERY", "description": "refined natural description that incorporates context from the conversation"}}
=======
    {{"type": "INFLOW"/"OUTFLOW"/"TRANSFER"/"BOTH"/"QUERY", "description": "refined natural description that incorporates context from the conversation"}}
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
    """
        print(f"[Router] Input: {user_input}")
        print(f"[Router] Context: {conversation_context}")
        result = self.model.invoke([{"role": "user", "content": prompt}])
        print(f"[Router] Result: {result.content}")

        try:
            parsed = json.loads(result.content)
            refined = parsed["description"]
            
            # Create a new message with transaction type
            new_message = {
                "role": "user", 
                "content": refined, 
                "tx_type": parsed["type"].upper()
            }
            
            # Replace the last user message with the enriched one
            # First, remove the last user message
            for i in range(len(state["messages"]) - 1, -1, -1):
                if state["messages"][i]["role"] == "user":
                    state["messages"][i] = new_message
                    break
            
        except Exception as e:
            print(f"[Router Error] {e}")
            state["tx_type"] = "UNKNOWN"

        return state

    # Router function — selects next edge
    async def router_edge_selector(self, state: AgentState) -> str:
        # Find the last user message with tx_type
        tx_type = "UNKNOWN"
        for msg in reversed(state["messages"]):
            if msg.get("role") == "user" and msg.get("tx_type"):
                tx_type = msg.get("tx_type")
                break
                
        print(f"[Router Edge Selector] Transaction type: {tx_type}")
        if tx_type == "BOTH":
            if self.msg_obj:
                await self.msg_obj.edit_text(
                    "I will now process both inflow and outflow transactions. Please wait..."
                )

            return ["inflow", "outflow"]

        elif tx_type == "INFLOW":
            if self.msg_obj:
                await self.msg_obj.edit_text(
                    "I will now process your inflow transaction. Please wait..."
                )

            return "inflow"
        elif tx_type == "OUTFLOW":
            if self.msg_obj:
                await self.msg_obj.edit_text(
                    "I will now process your outflow transaction. Please wait..."
                )

            return "outflow"
        elif tx_type == "TRANSFER":
            if self.msg_obj:
                await self.msg_obj.edit_text(
                    "I will now process your transfer transaction. Please wait..."
                )

            return "transfer"
        elif tx_type == "QUERY":
            if self.msg_obj:
                await self.msg_obj.edit_text(
                    "I will now process your query. Please wait..."
                )

            return "query"
        else:
            return END
