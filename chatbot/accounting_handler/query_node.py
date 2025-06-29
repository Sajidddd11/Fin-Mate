from langgraph.prebuilt.chat_agent_executor import create_react_agent
from langchain_core.tools import tool
from langchain_openai import ChatOpenAI
from datetime import datetime
import json
import requests


class QueryNode:
    """
    Handles Query of transactions.
    """

    def __init__(self, model: ChatOpenAI):
        self.model = model
        self.msg_obj = None
        self.bearer_token = None
        self.query_agent = create_react_agent(
            model=self.model,
            tools=[
                self.build_balance_extract_tool(),
                self.build_transaction_history_tool(),
            ],
            prompt="""
You are a financial assistant. When the user asks about balance, call the `balance_extract_tool` tool with the user's refined query to extract the balance.
When the user asks about transaction history, call the `transaction_history_tool` tool with the user's refined query to extract the transaction history.

For example: "What's my current balance?", "Show me my last 10 transactions", "How much did I spend last month?", etc.
""",
        )

    def build_transaction_history_tool(self):
        @tool
        def _transaction_history_tool(text: str) -> str:
            """
            Tool to extract transaction history from the server and generate a natural language response.            
            input: A text: "<user's refined query>"
            """

            # get request
            try:
                response = requests.get(
                    "http://localhost:5000/api/transactions",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"{self.bearer_token}",
                    },
                    timeout=5,
                )
                # response.raise_for_status()
                print(f"Server response: {response.text}")
            except requests.RequestException as e:
                print(f"Error posting to server: {e}")

            today = datetime.today().strftime("%d/%m/%Y")
            json_data = response.json()
            recent_10_transactions = json_data[:10] if len(json_data) >= 10 else json_data

            prompt = f"""
        Today is {today}. Generate a natural language response (no markdown, no triple backticks, no quotes around, only natural plain text) based on the following JSON data.
        The JSON data contains the transaction history of the user. The currency is Bangladeshi Taka (BDT).
        User query: "{text}"
        Input: "{recent_10_transactions}"                
        """
            print(f"Prompt for transaction history extraction: {prompt}")
            result = self.model.invoke([{"role": "user", "content": prompt}])
            print(f"Extracted QUERY: {result.content}")

            return result.content

        return _transaction_history_tool

    def build_balance_extract_tool(self):
        @tool
        def _balance_extract_tool(text: str) -> str:
            """
            Tool to extract balance from the server and generate a natural language response.

            input: A text: "<user's refined query>"
            """

            # get request
            try:
                response = requests.get(
                    "http://localhost:5000/api/accounts",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"{self.bearer_token}",
                    },
                    timeout=5,
                )
                # response.raise_for_status()
                print(f"Server response: {response.text}")
            except requests.RequestException as e:
                print(f"Error posting to server: {e}")

            today = datetime.today().strftime("%d/%m/%Y")

            prompt = f"""
        Today is {today}. Generate a natural language response (no markdown, no triple backticks, no quotes around, only natural plain text) based on the following JSON data.
        The JSON data contains the user's account balance.
        The amount is in Bangladeshi Taka (BDT).
        User query: "{text}"
        Input: "{response.text.strip()}"                
        """
            print(f"Prompt for balance extraction: {prompt}")
            result = self.model.invoke([{"role": "user", "content": prompt}])
            print(f"Extracted QUERY: {result.content}")

            return result.content

        return _balance_extract_tool
