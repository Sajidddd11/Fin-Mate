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
    Handles routing of transactions based on their type (inflow or outflow).
    It processes the user input and determines the transaction type.
    """

    def __init__(self, model: ChatOpenAI):
        self.model = model
        self.msg_obj = None
        self.bearer_token = None

    # Node function — just updates the state
    def router_node(self, state: AgentState) -> AgentState:
        user_input = state["messages"][-1]["content"]
        prompt = f"""
    You are a financial assistant. Convert this unorganized Banglish/Bangla/English sentence into structured financial natural language and detect if it is an inflow transaction, outflow transaction, or query of transaction.

    For inflow or outflow transactions:
    `The provided text should contain information of amount of money, medium of transaction (such as cash, bank, cheque, mobile banking (bKash, Rocket, Nagad, etc.), card, etc.), and a description of the transaction. If the input is not clear and if you cannot guess the type of transaction, ask the user to clarify.`
    For queries:
    `The provided text should contain queries about transactions, balance, total inflow, total outflow, etc. If the input is not clear and if you cannot guess the type of query, ask the user to clarify.`

    If the input has both inflow and outflow transactions, the type should be "BOTH".
    Keep the description descriptive and convient for LLM processing.
    Return in JSON (no explanations, no markdown, no triple backticks, no quotes around the JSON block) with:
    {{"type": "INFLOW"/"OUTFLOW"/"BOTH"/"QUERY", "description": "refined natural description"}}


    Input: "{user_input}"
    """
        print(f"[Router] Input: {user_input}")
        result = self.model.invoke([{"role": "user", "content": prompt}])
        print(f"[Router] Result: {result.content}")

        try:
            parsed = json.loads(result.content)
            refined = parsed["description"]
            state["messages"].append(
                {"role": "user", "content": refined, "tx_type": parsed["type"].upper()}
            )
        except Exception as e:
            print(f"[Router Error] {e}")
            state["tx_type"] = "UNKNOWN"

        return state

    # Router function — selects next edge
    async def router_edge_selector(self, state: AgentState) -> str:
        tx_type = state["messages"][-1].get("tx_type", "UNKNOWN")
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
        elif tx_type == "QUERY":
            if self.msg_obj:
                await self.msg_obj.edit_text(
                    "I will now process your query. Please wait..."
                )

            return "query"
        else:
            return END
