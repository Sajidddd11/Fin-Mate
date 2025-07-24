from langgraph.prebuilt.chat_agent_executor import create_react_agent
from langchain_core.tools import tool
from langchain_openai import ChatOpenAI
from datetime import datetime
import json
import requests


class InflowNode:
    """
    Handles inflow transactions by extracting structured finance data from unorganized sentences.
    """

    def __init__(self, model: ChatOpenAI):
        self.model = model
        self.msg_obj = None
        self.bearer_token = None
        self.inflow_agent = create_react_agent(
            model=self.model,
            tools=[self.build_extract_tool()],
            prompt="""
You are a financial assistant named FinmateAI. Your task is to extract structured finance data of an inflow transaction in JSON (no explanations, no markdown, no triple backticks, no quotes around the JSON block) format from informal Banglish/Bangla/English text.

The provided text should contain information of amount of money and medium of transaction, such as cash, bank, cheque, mobile banking (bKash, Rocket, Nagad, etc.), card, etc. along with a description of the transaction.

If the output is not valid or does not contain the required fields, dont use the `extract_tool` tool and ask the user to provide missing information or clarify the input.

Once the tool is used, your job is to ONLY return the JSON output you received, if it is valid and contains the required fields.

IMPORTANT INSTRUCTIONS FOR CONVERSATION CONTEXT:
1. You have access to the full conversation history. Use this context to provide more relevant and personalized responses.
2. When the user refers to previous messages or asks follow-up questions, use the conversation history to understand the context.
3. If the user mentions a transaction in a previous message and then provides additional details in a follow-up message, combine this information.
4. For example, if the user first says "I received 5000 taka" and then later specifies "through bKash", use both pieces of information together.
5. Always maintain continuity in the conversation by referencing previous exchanges when appropriate.
""",
        )

    def build_extract_tool(self):
        @tool
        def _extract_transaction_info(text: str) -> dict:
            """
            Extract structured finance data in JSON (no explanations, no markdown, no triple backticks, no quotes around the JSON block) from sentence in Banglish/Bangla/English.
            """
            # get available accounts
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

            print("INPUT " + text)
            today = datetime.today()

            prompt = f"""
        Today is {today}.
        Convert the following sentence into structured JSON (no explanations, no markdown, no triple backticks, no quotes around the JSON block), finance data (Only extract the income transaction data from the input text).
        Note that the amount will be just a number (no currency symbol, no commas), and the currency is normally BDT (Bangladeshi Taka) and the `to_account_id` will be one of the available accounts.
        If account is not specified or not clear in the input text, return only a plain string "NOT_SPECIFIED".

        User Input: "{text}"
        Available Accounts: {response.text}

        Example Format:
        User Input: `I received 2000 BDT salary in my bKash account`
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
                "id": "b552aeb6-ffec-4e92-9df4-a17a76ce1040",
                "user_id": "ab8a9f85-2233-4917-a926-aa549fff393d",
                "name": "Bkash",
                "type": "bank",
                "balance": 8122,
                "initial_balance": 7000,
                "created_at": "2025-06-03T18:56:13.121024+00:00",
                "updated_at": "2025-06-28T19:26:58.825221+00:00",
                "is_bank_account": false,
                "bank_name": null,
                "account_number": null,
                "card_number": null,
                "api_key": "926d151b-714b-4c09-9fec-3789cc335c1c"
            }},
            ...
        ]

        Note that, the income category should be restricted to the following categories:
        ```
        Salary
        Freelance
        Investment
        Gift
        Other
        ```

        The output should be in the following JSON format:        
        {{        
            "type": "income",
            "amount": 2000,
            "description": "Deposit to bKash account",
            "category": "Salary",
            "date": "{today}",
            "to_account_id": "b552aeb6-ffec-4e92-9df4-a17a76ce1040",
        }}
        """
            print(prompt)
            result = self.model.invoke([{"role": "user", "content": prompt}])
            print(f"Extracted JSON: {result.content}")

            if "NOT_SPECIFIED" in result.content.strip():
                return {
                    "description": "Account is not clear or not specified, please specify the account."
                }

            # post to server
            try:
                response = requests.post(
                    "http://localhost:5000/api/transactions",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"{self.bearer_token}",
                    },
                    json=json.loads(result.content.strip()),
                    timeout=5,
                )
                # response.raise_for_status()
                print(f"Server response: {response.text}")
            except requests.RequestException as e:
                print(f"Error posting to server: {e}")

            return json.loads(result.content.strip())

        return _extract_transaction_info
