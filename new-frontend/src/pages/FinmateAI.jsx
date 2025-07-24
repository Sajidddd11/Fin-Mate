import React, { useState, useRef, useEffect } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Loader2,
  Send,
  Bot,
  User,
  Sparkles,
  MessageSquare,
  Clock,
  Info,
  AlertCircle,
  Plus,
  Mic,
  Image as ImageIcon,
  Camera,
} from "lucide-react";
import { useAuthContext } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Capacitor } from "@capacitor/core";
import { Keyboard } from "@capacitor/keyboard";

// Platform detection
const isAndroidApp =
  Capacitor.isNativePlatform &&
  Capacitor.isNativePlatform() &&
  Capacitor.getPlatform &&
  Capacitor.getPlatform() === "android";

// Android-specific chatbox component
function AndroidChatBox() {
  const [messages, setMessages] = useState([
    {
      content:
        "Hello! I'm FinmateAI, your personal finance assistant. I can help you track expenses, check balances, and manage your finances. How can I help you today?",
      sender: "bot",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const { user, getToken } = useAuthContext();
  const chatbotServerUrl =
    import.meta.env.VITE_CHATBOT_SERVER_URL || "http://localhost:3002";
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [inputActive, setInputActive] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Enhanced keyboard detection with multiple fallbacks
  useEffect(() => {
    let mounted = true;

    // Method 1: Capacitor Keyboard Plugin (Primary)
    const setupCapacitorKeyboard = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          // Set keyboard resize mode for better handling
          await Keyboard.setResizeMode({ mode: 'native' });
          
          const showHandler = (info) => {
            if (!mounted) return;
<<<<<<< HEAD
=======
            console.log('Keyboard show event:', info);
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
            setKeyboardOpen(true);
            const height = info?.keyboardHeight || 0;
            setKeyboardHeight(height);
            setTimeout(() => {
              scrollToBottom();
            }, 150);
          };

          const hideHandler = () => {
            if (!mounted) return;
<<<<<<< HEAD
=======
            console.log('Keyboard hide event');
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
            setKeyboardOpen(false);
            setKeyboardHeight(0);
          };

          // Add all possible keyboard event listeners
          Keyboard.addListener('keyboardWillShow', showHandler);
          Keyboard.addListener('keyboardDidShow', showHandler);
          Keyboard.addListener('keyboardWillHide', hideHandler);
          Keyboard.addListener('keyboardDidHide', hideHandler);

          return () => {
            Keyboard.removeAllListeners();
          };
        } catch (error) {
          console.warn('Capacitor Keyboard setup failed:', error);
          return null;
        }
      }
      return null;
    };

    // Method 2: Visual Viewport API (Secondary)
    const setupVisualViewport = () => {
      if (window.visualViewport) {
        const handleViewportChange = () => {
          if (!mounted) return;
          const newHeight = window.visualViewport.height;
          const heightDifference = viewportHeight - newHeight;
<<<<<<< HEAD
=======
          
          console.log('Viewport change:', {
            original: viewportHeight,
            current: newHeight,
            difference: heightDifference
          });
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d

          if (heightDifference > 150) { // Threshold for keyboard detection
            setKeyboardOpen(true);
            setKeyboardHeight(heightDifference);
          } else {
            setKeyboardOpen(false);
            setKeyboardHeight(0);
          }
        };

        window.visualViewport.addEventListener('resize', handleViewportChange);
        return () => {
          window.visualViewport.removeEventListener('resize', handleViewportChange);
        };
      }
      return null;
    };

    // Method 3: Window resize fallback (Tertiary)
    const setupWindowResize = () => {
      const handleResize = () => {
        if (!mounted) return;
        const currentHeight = window.innerHeight;
        const heightDifference = viewportHeight - currentHeight;
<<<<<<< HEAD
=======
        
        console.log('Window resize:', {
          original: viewportHeight,
          current: currentHeight,
          difference: heightDifference
        });
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d

        // Only trigger if significant height change and input is active
        if (inputActive && heightDifference > 150) {
          setKeyboardOpen(true);
          setKeyboardHeight(heightDifference);
        } else if (!inputActive || heightDifference < 50) {
          setKeyboardOpen(false);
          setKeyboardHeight(0);
        }
      };

      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
      };
    };

    // Setup all detection methods
    const cleanupFunctions = [];
    
    setupCapacitorKeyboard().then(cleanup => {
      if (cleanup) cleanupFunctions.push(cleanup);
    });
    
    const visualViewportCleanup = setupVisualViewport();
    if (visualViewportCleanup) cleanupFunctions.push(visualViewportCleanup);
    
    const windowResizeCleanup = setupWindowResize();
    cleanupFunctions.push(windowResizeCleanup);

    return () => {
      mounted = false;
      cleanupFunctions.forEach(cleanup => cleanup && cleanup());
    };
  }, [inputActive, viewportHeight]);

  // Store initial viewport height
  useEffect(() => {
    setViewportHeight(window.innerHeight);
  }, []);

  // Input focus/blur handlers with enhanced logic
  const handleInputFocus = () => {
    setInputActive(true);
    // Fallback keyboard detection after a delay
    setTimeout(() => {
      if (inputActive && keyboardHeight === 0) {
        // Estimate keyboard height based on device
        const estimatedHeight = window.innerHeight * 0.4; // 40% of screen height
        setKeyboardHeight(Math.max(250, estimatedHeight));
        setKeyboardOpen(true);
      }
    }, 500);
  };

  const handleInputBlur = () => {
    setInputActive(false);
    // Delay hiding to prevent flicker
    setTimeout(() => {
      if (!inputActive) {
        setKeyboardOpen(false);
        setKeyboardHeight(0);
      }
    }, 100);
  };

  // Calculate bottom position with improved logic
  const getBottom = () => {
    if (keyboardOpen) {
      // Use detected keyboard height if available, otherwise fallback to 400px
      return keyboardHeight ;
    }
    return '64px';
  };

  // Debug information
  useEffect(() => {
<<<<<<< HEAD
    // Uncomment for debugging:
    // console.log('Keyboard state:', {
    //   keyboardOpen,
    //   keyboardHeight,
    //   inputActive,
    //   platform: Capacitor.getPlatform(),
    //   isNative: Capacitor.isNativePlatform(),
    //   bottom: getBottom()
    // });
=======
    console.log('Keyboard state:', {
      keyboardOpen,
      keyboardHeight,
      inputActive,
      platform: Capacitor.getPlatform(),
      isNative: Capacitor.isNativePlatform(),
      bottom: getBottom()
    });
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
  }, [keyboardOpen, keyboardHeight, inputActive]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    
    const userMessage = inputValue.trim();
    setInputValue("");
    
    setMessages((prev) => [
      ...prev,
      {
        content: userMessage,
        sender: "user",
        timestamp: new Date().toISOString(),
      },
    ]);
<<<<<<< HEAD

    setIsLoading(true);

=======
    
    setIsLoading(true);
    
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
    try {
      const token = await getToken();
      const response = await fetch(`${chatbotServerUrl}/chatbot/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: userMessage }),
      });
      
      const data = await response.json();
<<<<<<< HEAD
      setMessages((prev) => [
        ...prev,
        {
          content: data.response || data.error || "Sorry, I couldn't process that request.",
          sender: "bot",
          isError: !!data.error,
          timestamp: new Date().toISOString(),
        },
      ]);
=======
      
      if (data.response) {
        try {
          // Check if response is JSON
          const jsonResponse = JSON.parse(data.response);
          
          // Format JSON response for better display
          setMessages((prev) => [
            ...prev,
            {
              content: {
                type: jsonResponse.type,
                amount: jsonResponse.amount,
                description: jsonResponse.description,
                category: jsonResponse.category,
                date: jsonResponse.date?.split(" ")[0] || "Today",
                from_account_id: jsonResponse.from_account_id,
                to_account_id: jsonResponse.to_account_id,
                account: jsonResponse.from_account_id || jsonResponse.to_account_id,
              },
              sender: "bot",
              isTransaction: true,
              timestamp: new Date().toISOString(),
            },
          ]);
        } catch (e) {
          // Not JSON, treat as regular message
          setMessages((prev) => [
            ...prev,
            {
              content: data.response,
              sender: "bot",
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      } else if (data.error) {
        setMessages((prev) => [
          ...prev,
          {
            content: `Error: ${data.error}`,
            sender: "bot",
            isError: true,
            timestamp: new Date().toISOString(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            content: "Sorry, I couldn't process that request.",
            sender: "bot",
            isError: true,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          content: `Connection error: ${error.message}`,
          sender: "bot",
          isError: true,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };
  return (
    <div className="flex flex-col min-h-screen bg-transparent">
<<<<<<< HEAD
=======
      
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto px-2"
        style={{
          minHeight: 0,
          paddingBottom:
            (inputActive || keyboardOpen) ? (keyboardHeight || 300) + 20 : 84,
        }}
      >
        <div className="space-y-4">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"} items-end gap-2`}
            >
              {msg.sender === "bot" && (
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                  <Bot className="h-5 w-5 text-white" />
                </div>
              )}
              <div
                className={`max-w-[80%] ${msg.sender === "user" ? "order-1" : "order-2"}`}
              >
                <div
                  className={`p-3 rounded-2xl shadow-sm ${
                    msg.sender === "user"
                      ? "bg-primary text-white dark:bg-primary-dark"
                      : msg.isError
                        ? "bg-red-50 text-red-800 border border-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-900/40"
                        : "bg-white border border-gray-200 dark:bg-gray-900/80 dark:text-gray-200 dark:border-gray-700"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1">
                    {msg.sender === "user" ? (
                      <span className="text-xs text-primary-foreground/80">
                        You
                      </span>
                    ) : msg.isError ? (
                      <span className="text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Error
                      </span>
                    ) : (
                      <span className="text-xs text-primary flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" /> FinmateAI
                      </span>
                    )}
                    <span
                      className={`text-xs ml-auto ${msg.sender === "user" ? "text-primary-foreground/80 dark:text-primary-light/80" : "text-gray-400 dark:text-gray-400"}`}
                    >
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                  <p
                    className={`${msg.sender === "user" ? "text-white dark:text-primary-light" : "text-gray-800 dark:text-gray-200"}`}
                  >
                    {msg.content}
                  </p>
                </div>
              </div>
              {msg.sender === "user" && (
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                  <User className="h-5 w-5 text-white" />
                </div>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex items-start gap-2">
              <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div className="bg-white dark:bg-gray-900/80 p-4 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 max-w-[80%]">
                <div className="flex items-center gap-2 text-gray-500">
                  <div className="flex space-x-1">
                    <div
                      className="h-2 w-2 rounded-full bg-primary/60 animate-bounce"
                      style={{ animationDelay: "0ms" }}
                    ></div>
                    <div
                      className="h-2 w-2 rounded-full bg-primary/60 animate-bounce"
                      style={{ animationDelay: "300ms" }}
                    ></div>
                    <div
                      className="h-2 w-2 rounded-full bg-primary/60 animate-bounce"
                      style={{ animationDelay: "600ms" }}
                    ></div>
                  </div>
<<<<<<< HEAD
                  <span className="text-sm">
                    FinmateAI is thinking...
                  </span>
=======
                  <span className="text-sm">FinmateAI is thinking...</span>
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>
      {/* Input area - fixed, robust hybrid detection */}
      <form
        onSubmit={handleSendMessage}
        className="flex gap-2 items-center p-2 border-t bg-white dark:bg-gray-900 w-full z-50"
        style={{
          position: "fixed",
          left: 0,
          width: "100vw",
          zIndex: 50,
          bottom: getBottom(),
        }}
      >
        <Input
          ref={inputRef}
<<<<<<< HEAD
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
=======
          onFocus={() => setInputActive(true)}
          onBlur={() => setInputActive(false)}
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
          placeholder="Ask FinmateAI about your finances..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isLoading}
          className="flex-1 border-gray-300 dark:bg-gray-900/60 dark:text-white dark:border-gray-700 focus:border-primary/50 focus:ring focus:ring-primary/30 dark:focus:border-primary/60 dark:focus:ring-primary/40"
        />
        <Button
          type="submit"
          disabled={isLoading || !inputValue.trim()}
          className="bg-primary hover:bg-primary/90 text-white dark:bg-primary-dark dark:hover:bg-primary/80"
        >
          {isLoading ? (
            <>
              <Loader2 size={18} className="animate-spin mr-2" />
              <span className="block">Send</span>
            </>
          ) : (
            <>
              <Send size={18} className="mr-2" />
              <span className="hidden md:block">Send</span>
            </>
          )}
        </Button>
      </form>
    </div>
  );
}

const FinmateAI = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const { user, getToken } = useAuthContext();
  const chatbotServerUrl =
    import.meta.env.VITE_CHATBOT_SERVER_URL || "http://localhost:3002";
  const [showOptions, setShowOptions] = useState(false);
  const plusButtonRef = useRef(null);
  // State to track if keyboard is open (for Android)
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Add welcome message on component mount
  useEffect(() => {
    setMessages([
      {
        content:
          "Hello! I'm FinmateAI, your personal finance assistant. I can help you track expenses, check balances, and manage your finances. How can I help you today?",
        sender: "bot",
        timestamp: new Date().toISOString(),
      },
    ]);
  }, []);

  // Close popup when clicking outside
  useEffect(() => {
    if (!showOptions) return;
    function handleClick(e) {
      if (plusButtonRef.current && !plusButtonRef.current.contains(e.target)) {
        setShowOptions(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showOptions]);

  useEffect(() => {
    if (window && window.Capacitor) {
      // Keyboard.setResizeMode({ mode: 'native' }); // Try 'body' mode for better Android keyboard handling
    }
  }, []);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!inputValue.trim()) return;

    const userMessage = inputValue.trim();
    setInputValue("");

    // Add user message to chat
    setMessages((prev) => [
      ...prev,
      {
        content: userMessage,
        sender: "user",
        timestamp: new Date().toISOString(),
      },
    ]);
    setIsLoading(true);

    try {
      const token = await getToken();

      const response = await fetch(`${chatbotServerUrl}/chatbot/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: userMessage }),
      });

      const data = await response.json();

      if (data.response) {
        // Check if response is JSON
        try {
          const jsonResponse = JSON.parse(data.response);
          // Format JSON response for better display
          setMessages((prev) => [
            ...prev,
            {
              content: {
                type: jsonResponse.type,
                amount: jsonResponse.amount,
                description: jsonResponse.description,
                category: jsonResponse.category,
                date: jsonResponse.date?.split(" ")[0] || "Today",
                from_account_id: jsonResponse.from_account_id,
                to_account_id: jsonResponse.to_account_id,
                account: jsonResponse.from_account_id || jsonResponse.to_account_id,
              },
              sender: "bot",
              isTransaction: true,
              timestamp: new Date().toISOString(),
            },
          ]);
        } catch (e) {
          // Not JSON, treat as regular message
          setMessages((prev) => [
            ...prev,
            {
              content: data.response,
              sender: "bot",
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      } else if (data.error) {
        setMessages((prev) => [
          ...prev,
          {
            content: data.error,
            sender: "bot",
            isError: true,
            timestamp: new Date().toISOString(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            content: "Sorry, I couldn't process that request.",
            sender: "bot",
            isError: true,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch (error) {
      console.error("Error communicating with chatbot:", error);
      setMessages((prev) => [
        ...prev,
        {
          content: `Connection error: ${error.message}`,
          sender: "bot",
          isError: true,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // Quick prompts that users can click on
  const quickPrompts = [
    "What's my current balance?",
    "Show my recent transactions",
    "Add a new expense",
    "Add new income",
  ];

  return (
    <ResponsiveLayout>
      {isAndroidApp ? (
        <AndroidChatBox />
      ) : (
        <div className="flex flex-col w-full min-h-screen pt-16 md:pt-[104px]">
          <div className="flex fixed top-14 p-5 md:-mx-6 flex-col w-full md:flex-row md:items-center md:justify-between mb-4 gap-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
            <div className=" flex flex-col md:flex-row w-9/12 items-center justify-between mt-1 -ml-1 md:mt-0 ">
              <div className="flex items-center">
                <div className="bg-primary p-3 rounded-full mr-4 shadow-md">
                  <Bot className="h-8 w-8 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                      FinmateAI
                    </h1>
                    <Badge
                      variant="outline"
                      className="bg-primary/10 text-primary border-primary/20 w-28 dark:bg-primary/20 dark:text-primary-light dark:border-primary/30"
                    >
                      <Sparkles className="h-3 w-3 mr-1" />
                      AI Powered
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Your personal finance assistant
                  </p>
                </div>
              </div>
              <div className="flex-wrap gap-2 hidden md:flex">
                {quickPrompts.map((prompt, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="bg-white hover:bg-gray-50 dark:bg-gray-900/60 dark:text-white dark:border-gray-700 dark:hover:bg-gray-800/80"
                    onClick={() => setInputValue(prompt)}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <div>
            {/* Chat messages */}
            <div
              className="flex-1 flex flex-col justify-end p-4 pb-28 md:pb-20 overflow-y-auto bg-transparent dark:from-gray-900/80 dark:to-gray-800/80"
              style={{
                height: "calc(100vh - 64px)",
                minHeight: "0",
              }}
            >
              <div className="max-w-4xl mx-auto space-y-4">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"} items-end gap-2`}
                  >
                    {msg.sender === "bot" && (
                      <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                        <Bot className="h-5 w-5 text-white" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] ${msg.sender === "user" ? "order-1" : "order-2"}`}
                    >
                      {msg.isTransaction ? (
                        <div className="bg-white dark:bg-gray-900/80 rounded-lg p-4 shadow-sm border border-primary/20 dark:border-primary/30">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge
<<<<<<< HEAD
                              className={`${msg.content.type === "income" ? "bg-green-100 text-green-800 border-green-200" : "bg-primary/10 text-primary border-primary/20"}`}
                            >
                              {msg.content.type === "income"
                                ? "Income"
                                : "Expense"}
=======
                              className={`${
                                msg.content.type === "income" 
                                  ? "bg-green-100 text-green-800 border-green-200" 
                                  : msg.content.type === "transfer"
                                    ? "bg-blue-100 text-blue-800 border-blue-200"
                                    : "bg-primary/10 text-primary border-primary/20"
                              }`}
                            >
                              {msg.content.type === "income" 
                                ? "Income" 
                                : msg.content.type === "transfer" 
                                  ? "Transfer" 
                                  : "Expense"}
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {formatTime(msg.timestamp)}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-gray-700 font-medium">
                                Amount:
                              </span>
                              <span
<<<<<<< HEAD
                                className={`font-bold ${msg.content.type === "income" ? "text-green-600 dark:text-green-400" : "text-primary dark:text-primary-light"}`}
=======
                                className={`font-bold ${
                                  msg.content.type === "income" 
                                    ? "text-green-600 dark:text-green-400" 
                                    : msg.content.type === "transfer"
                                      ? "text-blue-600 dark:text-blue-400"
                                      : "text-primary dark:text-primary-light"
                                }`}
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
                              >
                                ${msg.content.amount.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-700 font-medium">
                                Description:
                              </span>
                              <span className="text-gray-900 dark:text-gray-200">
                                {msg.content.description}
                              </span>
                            </div>
<<<<<<< HEAD
                            <div className="flex justify-between">
                              <span className="text-gray-700 font-medium">
                                Category:
                              </span>
                              <span className="text-gray-900 dark:text-gray-200">
                                {msg.content.category}
                              </span>
                            </div>
=======
                            {msg.content.type === "transfer" ? (
                              <>
                                <div className="flex justify-between">
                                  <span className="text-gray-700 font-medium">
                                    From Account:
                                  </span>
                                  <span className="text-gray-900 dark:text-gray-200">
                                    {msg.content.from_account_id}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-700 font-medium">
                                    To Account:
                                  </span>
                                  <span className="text-gray-900 dark:text-gray-200">
                                    {msg.content.to_account_id}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <>
                                {msg.content.category && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-700 font-medium">
                                      Category:
                                    </span>
                                    <span className="text-gray-900 dark:text-gray-200">
                                      {msg.content.category}
                                    </span>
                                  </div>
                                )}
                                {msg.content.account && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-700 font-medium">
                                      Account:
                                    </span>
                                    <span className="text-gray-900 dark:text-gray-200">
                                      {msg.content.account}
                                    </span>
                                  </div>
                                )}
                              </>
                            )}
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
                            <div className="flex justify-between">
                              <span className="text-gray-700 font-medium">
                                Date:
                              </span>
                              <span className="text-gray-900 dark:text-gray-200">
                                {msg.content.date}
                              </span>
                            </div>
                            <div className="mt-2 pt-2 border-t border-gray-100">
                              <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                                Transaction recorded successfully!
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`p-3 rounded-2xl shadow-sm ${
                            msg.sender === "user"
                              ? "bg-primary text-white dark:bg-primary-dark"
                              : msg.isError
                                ? "bg-red-50 text-red-800 border border-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-900/40"
                                : "bg-white border border-gray-200 dark:bg-gray-900/80 dark:text-gray-200 dark:border-gray-700"
                          }`}
                        >
                          <div className="mb-1 flex items-center gap-1">
                            {msg.sender === "user" ? (
                              <span className="text-xs text-primary-foreground/80">
                                You
                              </span>
                            ) : msg.isError ? (
                              <span className="text-xs text-red-500 flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" /> Error
                              </span>
                            ) : (
                              <span className="text-xs text-primary flex items-center gap-1">
                                <MessageSquare className="h-3 w-3" /> FinmateAI
                              </span>
                            )}
                            <span
                              className={`text-xs ml-auto ${msg.sender === "user" ? "text-primary-foreground/80 dark:text-primary-light/80" : "text-gray-400 dark:text-gray-400"}`}
                            >
                              {formatTime(msg.timestamp)}
                            </span>
                          </div>
                          <p
                            className={`${msg.sender === "user" ? "text-white dark:text-primary-light" : "text-gray-800 dark:text-gray-200"}`}
                          >
                            {msg.content}
                          </p>
                        </div>
                      )}
                    </div>
                    {msg.sender === "user" && (
                      <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                        <User className="h-5 w-5 text-white" />
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex items-start gap-2">
                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                      <Bot className="h-5 w-5 text-white" />
                    </div>
                    <div className="bg-white dark:bg-gray-900/80 p-4 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 max-w-[80%]">
                      <div className="flex items-center gap-2 text-gray-500">
                        <div className="flex space-x-1">
                          <div
                            className="h-2 w-2 rounded-full bg-primary/60 animate-bounce"
                            style={{ animationDelay: "0ms" }}
                          ></div>
                          <div
                            className="h-2 w-2 rounded-full bg-primary/60 animate-bounce"
                            style={{ animationDelay: "300ms" }}
                          ></div>
                          <div
                            className="h-2 w-2 rounded-full bg-primary/60 animate-bounce"
                            style={{ animationDelay: "600ms" }}
                          ></div>
                        </div>
                        <span className="text-sm">
                          FinmateAI is thinking...
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>
          </div>
          {/* Input area */}
          <div className="p-4 border-t bg-white dark:bg-gray-900 bottom-0 mb-16 md:mb-0  right-0 w-full md:w-10/12 fixed">
            <div className="max-w-4xl mx-auto">
              <form
                onSubmit={handleSendMessage}
                className="flex gap-2 items-center relative"
              >
                {/* Plus Icon Button */}
                <div className="relative" ref={plusButtonRef}>
                  <Button
                    type="button"
                    variant="outline"
                    className="p-2 rounded-full dark:bg-gray-900/60 dark:text-white dark:border-gray-700 dark:hover:bg-gray-800/80"
                    onClick={() => setShowOptions((prev) => !prev)}
                    tabIndex={-1}
                  >
                    <Plus size={20} />
                  </Button>
                  {/* Popup Menu */}
                  {showOptions && (
                    <div className="absolute left-0 bottom-12 z-50 bg-white dark:bg-gray-900/90 border dark:border-gray-700 rounded-lg shadow-lg min-w-[180px] flex flex-col animate-fade-in">
                      <button
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                        onClick={() => {
                          setShowOptions(false);
                          // TODO: Add voice input logic
                        }}
                      >
                        <Mic size={16} /> Voice
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                        onClick={() => {
                          setShowOptions(false);
                          // TODO: Add image upload logic
                        }}
                      >
                        <ImageIcon size={16} /> Add Image
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                        onClick={() => {
                          setShowOptions(false);
                          // TODO: Add take image logic
                        }}
                      >
                        <Camera size={16} /> Take Image
                      </button>
                    </div>
                  )}
                </div>
                {/* Input Field */}
                <Input
                  placeholder="Ask FinmateAI about your finances..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isLoading}
                  className="flex-1 border-gray-300 dark:bg-gray-900/60 dark:text-white dark:border-gray-700 focus:border-primary/50 focus:ring focus:ring-primary/30 dark:focus:border-primary/60 dark:focus:ring-primary/40"
                />
                {/* Send Button */}
                <Button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  className="bg-primary hover:bg-primary/90 text-white dark:bg-primary-dark dark:hover:bg-primary/80"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin mr-2" />
                      <span className="block">Send</span>
                    </>
                  ) : (
                    <>
                      <Send size={18} className="mr-2" />
                      <span className="hidden md:block">Send</span>
                    </>
                  )}
                </Button>
              </form>
              <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 justify-center">
                <Info className="h-3 w-3" />
                <span>
                  FinmateAI can help with expenses, income tracking, and
                  financial queries
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </ResponsiveLayout>
  );
};

export default FinmateAI;
