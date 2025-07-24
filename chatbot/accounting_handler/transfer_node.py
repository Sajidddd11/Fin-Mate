from langgraph.prebuilt.chat_agent_executor import create_react_agent
from langchain_core.tools import tool
from langchain_openai import ChatOpenAI
from datetime import datetime
import json
import requests


class TransferNode:
    """
    Handles transfer transactions by extracting structured finance data from unorganized sentences.
    """

    def __init__(self, model: ChatOpenAI):
        self.model = model
        self.msg_obj = None
        self.bearer_token = None
        self.transfer_agent = create_react_agent(
            model=self.model,
            tools=[self.build_extract_tool()],
            prompt="""
You are a financial assistant named FinmateAI. Your task is to extract structured finance data of a transfer transaction in JSON (no explanations, no markdown, no triple backticks, no quotes around the JSON block) format from informal Banglish/Bangla/English text.

The provided text should contain information of amount of money being transferred from one account to another, including the source account, destination account, and optionally a description of the transfer.

If the output is not valid or does not contain the required fields, don't use the `extract_tool` tool and ask the user to provide missing information or clarify the input.

Once the tool is used, your job is to ONLY return the JSON output you received, if it is valid and contains the required fields.

IMPORTANT INSTRUCTIONS FOR CONVERSATION CONTEXT:
1. You have access to the full conversation history. Use this context to provide more relevant and personalized responses.
2. When the user refers to previous messages or asks follow-up questions, use the conversation history to understand the context.
3. If the user mentions a transaction in a previous message and then provides additional details in a follow-up message, combine this information.
4. For example, if the user first says "I want to transfer 5000 taka" and then later specifies "from my cash to bank account", use both pieces of information together.
5. Always maintain continuity in the conversation by referencing previous exchanges when appropriate.
"""
        )

    def build_extract_tool(self):
        @tool
        def _extract_transaction_info(text: str) -> dict:
            """
            Tool to extract transfer transaction information from unorganized text.

            input: A text: "<user's refined query>"
            """

            # Get available accounts
            try:
                response = requests.get(
                    "http://localhost:5000/api/accounts",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"{self.bearer_token}",
                    },
                    timeout=5,
                )
                print(f"Server response: {response.text}")
            except requests.RequestException as e:
                print(f"Error getting accounts: {e}")
                return {
                    "error": f"Error fetching accounts: {str(e)}"
                }

            today = datetime.today().strftime("%d/%m/%Y")

            prompt = f"""
        Today is {today}.
        Convert the following sentence into structured JSON (no explanations, no markdown, no triple backticks, no quotes around the JSON block), finance data (Only extract the transfer transaction data from the input text).
        Note that the amount will be just a number (no currency symbol, no commas), and the currency is normally BDT (Bangladeshi Taka).
        The `from_account_id` will be the source account and `to_account_id` will be the destination account, both should be one of the available accounts.
        If either account is not specified or not clear in the input text, return only a plain string "NOT_SPECIFIED" for that account.

        User Input: "{text}"
        Available Accounts: {response.text}

        Example Format:
        User Input: `Transfer 2000 BDT from my cash account to my bank account`
        Available Accounts:
        ```
        [
          {{
                "id": "15151e4a-cb42-43f9-bea5-2d281867896a",
                "user_id": "ab8a9f85-2233-4917-a926-aa549fff393d",
                "name": "Cash",
                "type": "cash",
                "balance": 19000,
                "initial_balance": 5000,
                "created_at": "2025-06-03T18:55:55.34038+00:00",
                "updated_at": "2025-06-27T19:55:03.730648+00:00",
                "is_bank_account": false,
                "bank_name": null,
                "account_number": null,
                "card_number": null,
                "api_key": "28d2158e-26f3-462c-8356-b4a127df121f"
            }},
            {{
                "id": "25252e4a-cb42-43f9-bea5-2d281867896b",
                "user_id": "ab8a9f85-2233-4917-a926-aa549fff393d",
                "name": "Bank",
                "type": "bank",
                "balance": 5000,
                "initial_balance": 1000,
                "created_at": "2025-06-03T18:55:55.34038+00:00",
                "updated_at": "2025-06-27T19:55:03.730648+00:00",
                "is_bank_account": true,
                "bank_name": "Example Bank",
                "account_number": "1234567890",
                "card_number": null,
                "api_key": "38d3158e-26f3-462c-8356-b4a127df121g"
            }}
        ]
        ```
        
        Output:
        {{
          "type": "transfer",
          "amount": 2000,
          "description": "Transfer from cash to bank",
          "date": "2025-06-27",
          "from_account_id": "15151e4a-cb42-43f9-bea5-2d281867896a",
          "to_account_id": "25252e4a-cb42-43f9-bea5-2d281867896b"
        }}
        """
            print(f"Prompt for transfer extraction: {prompt}")
            result = self.model.invoke([{"role": "user", "content": prompt}])
            print(f"Extracted TRANSFER: {result.content}")

            try:
                # Try to parse the result as JSON
                extracted_data = json.loads(result.content)
                
                # Create transaction payload
                transaction_payload = {
                    "type": "transfer",
                    "amount": extracted_data.get("amount"),
                    "description": extracted_data.get("description", "Transfer between accounts"),
                    "date": extracted_data.get("date", datetime.today().strftime("%Y-%m-%d")),
                    "from_account_id": extracted_data.get("from_account_id"),
                    "to_account_id": extracted_data.get("to_account_id")
                }
                
                # Post to transactions API
                try:
                    transaction_response = requests.post(
                        "http://localhost:5000/api/transactions",
                        headers={
                            "Content-Type": "application/json",
                            "Authorization": f"{self.bearer_token}",
                        },
                        json=transaction_payload,
                        timeout=5,
                    )
                    print(f"Transaction API response: {transaction_response.text}")
                    
                    if transaction_response.status_code >= 400:
                        return {
                            "type": "transfer",
                            "error": True,
                            "message": f"Failed to create transfer: {transaction_response.text}",
                            "amount": transaction_payload["amount"],
                            "description": transaction_payload["description"],
                            "date": transaction_payload["date"]
                        }
                    
                    return {
                        "type": "transfer",
                        "amount": transaction_payload["amount"],
                        "description": transaction_payload["description"],
                        "date": transaction_payload["date"],
                        "from_account_id": transaction_payload["from_account_id"],
                        "to_account_id": transaction_payload["to_account_id"]
                    }
                    
                except requests.RequestException as e:
                    print(f"Error posting transaction: {e}")
                    return {
                        "type": "transfer",
                        "error": True,
                        "message": f"Error creating transaction: {str(e)}",
                        "amount": transaction_payload["amount"],
                        "description": transaction_payload["description"]
                    }
                
            except json.JSONDecodeError:
                # If the result is not valid JSON, return an error
                return {
                    "error": True,
                    "message": "Could not extract transfer information. Please provide more details about the transfer, including the amount, source account, and destination account."
                }

        return _extract_transaction_info 