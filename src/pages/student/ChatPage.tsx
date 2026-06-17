import {
  useEffect,
  useState,
  useRef,
} from "react";

import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import api from "@/utils/api";
import { getSocket } from "@/socket";
import { useAuth } from "@/contexts/AuthContext";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Header } from "@/components/layout/Header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

import {
  Check,
  CheckCheck,
  Send,
  Loader2,
  Smile,
  Paperclip,
  Circle,
  ShieldCheck,
} from "lucide-react";

interface Message {
  _id?: string;
  senderId?: string;
  receiverId?: string;
  senderName?: string;
  receiverName?: string;
  sender?: any;
  receiver?: any;
  message: string;
  createdAt?: string;
  updatedAt?: string;
  status?: "sent" | "delivered" | "seen";
}

interface ChatUser {
  _id: string;
  name: string;
  email?: string;
  role?: string;
  profileImage?: string;
  isOnline?: boolean;
  bio?: string;
}

const ChatPage = () => {
  const socket = getSocket();
  const { userId } = useParams();
  const { user } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chatUser, setChatUser] = useState<ChatUser | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typingTimeout = useRef<any>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const normalizeId = (value: any) => {
    if (!value) return "";
    if (typeof value === "string") return value;
    if (value._id) return String(value._id);
    return String(value);
  };

  const getOtherUserFromMessages = (list: Message[]) => {
    if (!user?._id || !userId) return null;

    for (const msg of list) {
      const senderId = normalizeId(msg.senderId || msg.sender);
      const receiverId = normalizeId(msg.receiverId || msg.receiver);

      if (senderId === userId && msg.sender) {
        return {
          _id: senderId,
          name: msg.sender?.name || msg.senderName || "User",
          email: msg.sender?.email || "",
          role: msg.sender?.role || "User",
          profileImage: msg.sender?.profileImage || "",
        };
      }

      if (receiverId === userId && msg.receiver) {
        return {
          _id: receiverId,
          name: msg.receiver?.name || msg.receiverName || "User",
          email: msg.receiver?.email || "",
          role: msg.receiver?.role || "User",
          profileImage: msg.receiver?.profileImage || "",
        };
      }
    }

    return null;
  };

  const fetchChatUser = async () => {
    if (!userId) return;

    try {
      const response = await api.get(`/users/${userId}`);

      const possibleUser =
        response.data?.user ||
        response.data?.data ||
        response.data?.profile ||
        response.data;

      if (possibleUser?._id || possibleUser?.name) {
        setChatUser({
          _id: possibleUser._id || userId,
          name: possibleUser.name || "User",
          email: possibleUser.email || "",
          role: possibleUser.role || "User",
          profileImage: possibleUser.profileImage || "",
        });
      }
    } catch (userErr) {
      try {
        const response = await api.get(`/profile/${userId}`);

        const possibleUser =
          response.data?.user ||
          response.data?.data ||
          response.data?.profile ||
          response.data;

        if (possibleUser?._id || possibleUser?.name) {
          setChatUser({
            _id: possibleUser._id || userId,
            name: possibleUser.name || "User",
            email: possibleUser.email || "",
            role: possibleUser.role || "User",
            profileImage: possibleUser.profileImage || "",
          });
        }
      } catch (profileErr) {
        console.error("USER ERROR:", profileErr);
      }
    }
  };

  const fetchMessages = async () => {
    if (!userId) return;

    try {
      setLoading(true);

      const response = await api.get(`/messages/${userId}`);

      const list =
        response.data?.messages ||
        response.data?.data ||
        (Array.isArray(response.data) ? response.data : []);

      setMessages(list);

      const inferredUser = getOtherUserFromMessages(list);

      if (inferredUser) {
        setChatUser(inferredUser);
      }
    } catch (err) {
      console.error("MESSAGE ERROR:", err);
      setError("Failed to load messages");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!userId) return;

    fetchMessages();
    fetchChatUser();
  }, [userId]);

  useEffect(() => {
    if (!socket || !userId || !user?._id) return;

    socket.emit("joinRoom", user._id);

    const handleReceiveMessage = (message: Message) => {
      const senderId = normalizeId(message.senderId || message.sender);
      const receiverId = normalizeId(message.receiverId || message.receiver);

      const isCurrentChat =
        senderId === userId ||
        receiverId === userId;

      if (!isCurrentChat) return;

      setMessages((prev) => {
        if (message._id && prev.some((m) => m._id === message._id)) {
          return prev;
        }

        return [...prev, message];
      });

      const inferredUser = getOtherUserFromMessages([message]);

      if (inferredUser) {
        setChatUser(inferredUser);
      }

      socket.emit("messageSeen", {
        senderId,
        messageId: message._id,
      });
    };

    const handleOnlineUsers = (users: string[]) => {
      setOnlineUsers(users);
    };

    const handleTyping = (data: any) => {
      if (data.senderId === userId) {
        setIsTyping(true);
      }
    };

    const handleStopTyping = (data: any) => {
      if (data.senderId === userId) {
        setIsTyping(false);
      }
    };

    const handleDelivered = (data: any) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === data.messageId
            ? {
                ...m,
                status: "delivered",
              }
            : m
        )
      );
    };

    const handleSeen = (data: any) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === data.messageId
            ? {
                ...m,
                status: "seen",
              }
            : m
        )
      );
    };

    socket.on("receiveMessage", handleReceiveMessage);
    socket.on("onlineUsers", handleOnlineUsers);
    socket.on("userTyping", handleTyping);
    socket.on("userStopTyping", handleStopTyping);
    socket.on("messageDelivered", handleDelivered);
    socket.on("messageSeen", handleSeen);

    return () => {
      socket.off("receiveMessage", handleReceiveMessage);
      socket.off("onlineUsers", handleOnlineUsers);
      socket.off("userTyping", handleTyping);
      socket.off("userStopTyping", handleStopTyping);
      socket.off("messageDelivered", handleDelivered);
      socket.off("messageSeen", handleSeen);
    };
  }, [socket, userId, user?._id]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !socket || !userId) return;

    try {
      setSending(true);

      const response = await api.post("/messages", {
        receiverId: userId,
        message: newMessage,
      });

      const saved =
        response.data?.data ||
        response.data?.message ||
        response.data;

      if (!saved?.message) {
        throw new Error("Invalid message response from server");
      }

      const fixedSaved: Message = {
        ...saved,
        senderId: normalizeId(saved.senderId || saved.sender || user?._id),
        receiverId: normalizeId(saved.receiverId || saved.receiver || userId),
        createdAt: saved.createdAt || new Date().toISOString(),
        status: saved.status || "sent",
      };

      const inferredUser = getOtherUserFromMessages([fixedSaved]);

      if (inferredUser) {
        setChatUser(inferredUser);
      }

      socket.emit("sendMessage", fixedSaved);

      setMessages((prev) => {
        if (fixedSaved._id && prev.some((m) => m._id === fixedSaved._id)) {
          return prev;
        }

        return [...prev, fixedSaved];
      });

      socket.emit("stopTyping", {
        receiverId: userId,
      });

      setNewMessage("");
    } catch (err) {
      console.error("SEND ERROR:", err);
      setError("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleTypingInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (!socket || !userId) return;

    socket.emit("typing", {
      receiverId: userId,
    });

    if (typingTimeout.current) {
      clearTimeout(typingTimeout.current);
    }

    typingTimeout.current = setTimeout(() => {
      socket.emit("stopTyping", {
        receiverId: userId,
      });
    }, 1000);
  };

  const isUserOnline = onlineUsers.includes(userId || "");

  const getMessageTime = (dateValue?: string) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderMessageStatus = (status?: string) => {
    if (status === "seen") {
      return <CheckCheck className="h-4 w-4 text-blue-400" />;
    }

    if (status === "delivered") {
      return <CheckCheck className="h-4 w-4 text-gray-300" />;
    }

    return <Check className="h-4 w-4 text-gray-300" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />

        <div className="h-[80vh] flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold">
              Loading Chat...
            </h2>
          </div>
        </div>
      </div>
    );
  }

  const displayName = chatUser?.name || "Chat User";
  const displayRole = chatUser?.role || "User";

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="max-w-6xl mx-auto p-4">
        <Card className="h-[85vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col border-0 bg-background/80 backdrop-blur-xl">
          {/* CHAT HEADER */}
          <div className="border-b bg-background/80 backdrop-blur-xl p-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar className="h-14 w-14 ring-2 ring-primary/20">
                  <AvatarImage src={chatUser?.profileImage} />

                  <AvatarFallback className="text-lg font-bold bg-gradient-to-r from-primary to-purple-600 text-white">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                {isUserOnline && (
                  <Circle className="absolute bottom-0 right-0 h-4 w-4 fill-green-500 text-green-500 border-2 border-white rounded-full" />
                )}
              </div>

              <div>
                <h2 className="text-xl font-bold">
                  {displayName}
                </h2>

                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {displayRole}
                  </Badge>

                  <p className="text-sm text-muted-foreground">
                    {isUserOnline ? "Online" : "Offline"}
                  </p>
                </div>
              </div>
            </div>

            {/* REMOVED PHONE / VIDEO / MENU BUTTONS */}
            <div className="hidden md:flex items-center">
              <Badge
                variant="outline"
                className="rounded-xl px-4 py-2 flex items-center gap-2"
              >
                <ShieldCheck className="h-4 w-4" />
                Secure Chat
              </Badge>
            </div>
          </div>

          {/* ERROR */}
          {error && (
            <div className="bg-red-100 text-red-600 p-3 text-sm">
              {error}
            </div>
          )}

          {/* MESSAGES */}
          <CardContent className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-muted/20 to-background space-y-4">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center py-20">
                <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                  <Send className="h-10 w-10 text-primary" />
                </div>

                <h2 className="text-3xl font-bold mb-3">
                  Start Conversation
                </h2>

                <p className="text-muted-foreground max-w-md leading-7">
                  Send your first message and start building meaningful alumni connections.
                </p>
              </div>
            )}

            {messages.map((msg, index) => {
              const senderId = normalizeId(msg.senderId || msg.sender);
              const isMine = senderId === user?._id;
              const messageTime = getMessageTime(msg.createdAt || msg.updatedAt);

              return (
                <div
                  key={msg._id || index}
                  className={`flex ${
                    isMine ? "justify-end" : "justify-start"
                  }`}
                >
                  <motion.div
                    initial={{
                      opacity: 0,
                      y: 10,
                      scale: 0.98,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: 1,
                    }}
                    transition={{
                      duration: 0.25,
                    }}
                    className={`max-w-[75%] rounded-3xl px-5 py-4 shadow-xl backdrop-blur-sm border transition-all duration-300 ${
                      isMine
                        ? "bg-gradient-to-r from-primary to-purple-600 text-white rounded-br-md border-primary/30"
                        : "bg-background rounded-bl-md border-border/50"
                    }`}
                  >
                    <p className="break-words leading-7">
                      {msg.message}
                    </p>

                    <div className="flex items-center justify-end gap-2 mt-3 text-xs opacity-80">
                      {messageTime && <span>{messageTime}</span>}
                      {isMine && renderMessageStatus(msg.status)}
                    </div>
                  </motion.div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-background border px-5 py-3 rounded-2xl shadow-xl text-sm animate-pulse">
                  Typing...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </CardContent>

          {/* INPUT */}
          <div className="border-t bg-background/80 backdrop-blur-xl p-4">
            <div className="flex items-center gap-3">
              <Button
                size="icon"
                variant="ghost"
                className="rounded-xl"
              >
                <Paperclip className="h-5 w-5" />
              </Button>

              <Input
                ref={inputRef}
                value={newMessage}
                onChange={handleTypingInput}
                placeholder="Type your message..."
                className="rounded-2xl h-12 shadow-sm border-primary/20 focus-visible:ring-primary"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    sendMessage();
                  }
                }}
              />

              <Button
                size="icon"
                variant="ghost"
                className="rounded-xl"
              >
                <Smile className="h-5 w-5" />
              </Button>

              <Button
                onClick={sendMessage}
                disabled={sending || !newMessage.trim()}
                className="h-12 w-12 rounded-2xl bg-gradient-to-r from-primary to-purple-600 hover:opacity-90"
              >
                {sending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ChatPage;