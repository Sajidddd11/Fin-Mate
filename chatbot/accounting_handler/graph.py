import os
import json
from typing import TypedDict, Literal
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, END, START

# from langgraph.graph.graph import


# agent nodes
from accounting_handler.inflow_node import InflowNode
from accounting_handler.outflow_node import OutflowNode
from accounting_handler.query_node import QueryNode
from accounting_handler.transfer_node import TransferNode
from accounting_handler.routes_handler import RouteHandler


class AgentState(TypedDict):
    messages: list


class Graph:
    """
    This class builds a state graph for handling financial transactions.
    It routes transactions based on their type (inflow, outflow, or transfer) and processes them accordingly.
    """

    def __init__(self):
        self.graph = StateGraph(AgentState)
        # Set API key
        os.environ["OPENAI_API_KEY"] = (
            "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"
        )
        # Initialize LLM
        model = ChatOpenAI(model="gpt-4o", temperature=0, verbose=False)
        self.inflow_node = InflowNode(model=model)
        self.outflow_node = OutflowNode(model=model)
        self.transfer_node = TransferNode(model=model)
        self.query_node = QueryNode(model=model)
        self.router_node = RouteHandler(model=model)
        self.msg_obj = None
        self.bearer_token = None

        self.inflow_handler_agent = self.inflow_node.inflow_agent
        self.outflow_handler_agent = self.outflow_node.outflow_agent
        self.transfer_handler_agent = self.transfer_node.transfer_agent
        self.query_handler_agent = self.query_node.query_agent

    def set_message_object(self, msg_obj):
        """
        Set the message object to be used in the graph.
        This is useful for accessing the message object in the nodes.
        """
        self.msg_obj = msg_obj
        self.router_node.msg_obj = msg_obj
        self.inflow_node.msg_obj = msg_obj
        self.outflow_node.msg_obj = msg_obj
        self.transfer_node.msg_obj = msg_obj
        self.query_node.msg_obj = msg_obj

    def set_bearer_token(self, token: str):
        """
        Set the bearer token to be used in the graph.
        This is useful for accessing the token in the nodes.
        """
        self.bearer_token = token
        self.router_node.bearer_token = token
        self.inflow_node.bearer_token = token
        self.outflow_node.bearer_token = token
        self.transfer_node.bearer_token = token
        self.query_node.bearer_token = token

    def build_graph(self):
        # Add nodes
        self.graph.add_node("inflow", self.inflow_handler_agent)
        self.graph.add_node("outflow", self.outflow_handler_agent)
        self.graph.add_node("transfer", self.transfer_handler_agent)
        self.graph.add_node("router", self.router_node.router_node)
        self.graph.add_node("query", self.query_handler_agent)

        # Add conditional edges
        self.graph.add_conditional_edges(
            "router",
            self.router_node.router_edge_selector,
            {
                "inflow": "inflow",
                "outflow": "outflow",
                "transfer": "transfer",
                "query": "query",
                END: END,
            },
        )

        # Add edges
        self.graph.add_edge(START, "router")
        self.graph.add_edge("inflow", END)
        self.graph.add_edge("outflow", END)
        self.graph.add_edge("transfer", END)
        self.graph.add_edge("query", END)
        app = self.graph.compile(debug=True)

        # Print the graph structure for debugging
        app.get_graph().print_ascii()

        return app
