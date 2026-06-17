import { useEffect, useState, useRef } from "react";
import api from "@/utils/api";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { socket, connectSocket } from "@/socket";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Header } from "@/components/layout/Header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {
  Loader2,
  Send,
  ArrowLeft,
  Check,
  CheckCheck,
  Paperclip,
  Smile,
  Circle,
} from "lucide-react";

interface Message {
  _id?: string;
  senderId?: string;
  receiverId?: string;
  senderName: string;
  receiverName: string;
  message: string;
  createdAt?: string;
  status?: "sent" | "delivered" | "seen";
}

interface ChatUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  isOnline: boolean;
  profileImage?: string;
}

const formatMessageTime = (createdAt?: string) => {
  if (!createdAt) return "";

  const date = new Date(createdAt);

  if (isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const AlumniChatPage = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chatUser, setChatUser] = useState<ChatUser | null>(null);

  const { userId: paramUserId } = useParams();
  const [searchParams] = useSearchParams();

  const userId = paramUserId || searchParams.get("userId") || "";

  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (user?._id) {
      connectSocket(user._id);
    }
  }, [user?._id]);

  const fetchChatUser = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      const response = await api.get(`/users/${userId}`);
      const data = response.data;

      setChatUser(data?.user || data);
    } catch (error) {
      console.log(error);
      setError("Failed to load user details");
    }
  };

  const fetchMessages = async () => {
    if (!userId) {
      setLoading(false);
      setError("No chat user selected");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/messages/${userId}`);
      const data = response.data;

      const messageList = data?.messages || (Array.isArray(data) ? data : []);

      const cleanedMessages = messageList.map((msg: Message) => ({
        ...msg,
        createdAt: msg.createdAt || new Date().toISOString(),
      }));

      setMessages(cleanedMessages);

      await api.put(`/messages/read/${userId}`, {});

      socket?.emit("messageSeen", {
        senderId: userId,
      });
    } catch (error) {
      console.log(error);
      setError("Failed to load messages");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!socket || !userId) return;

    socket.emit("joinRoom", user?._id);

    socket.on("receiveMessage", (message: Message) => {
      const finalMessage = {
        ...message,
        createdAt: message.createdAt || new Date().toISOString(),
      };

      setMessages((prev) => {
        const exists = prev.some((msg) => msg._id === finalMessage._id);
        if (exists) return prev;

        return [...prev, finalMessage];
      });

      socket.emit("messageDelivered", {
        senderId: userId,
      });
    });

    socket.on("onlineUsers", (users: string[]) => {
      setOnlineUsers(users);
    });

    socket.on("userTyping", () => {
      setIsTyping(true);
    });

    socket.on("userStopTyping", () => {
      setIsTyping(false);
    });

    socket.on("messageDelivered", () => {
      setMessages((prev) =>
        prev.map((msg) => ({
          ...msg,
          status: msg.senderName === user?.name ? "delivered" : msg.status,
        }))
      );
    });

    socket.on("messageSeen", () => {
      setMessages((prev) =>
        prev.map((msg) => ({
          ...msg,
          status: msg.senderName === user?.name ? "seen" : msg.status,
        }))
      );
    });

    return () => {
      socket.off("receiveMessage");
      socket.off("onlineUsers");
      socket.off("userTyping");
      socket.off("userStopTyping");
      socket.off("messageDelivered");
      socket.off("messageSeen");
    };
  }, [userId, user]);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      setError("No student selected. Please open chat from a guidance request.");
      return;
    }

    fetchMessages();
    fetchChatUser();
  }, [userId]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !userId) return;

    try {
      setSending(true);

      const response = await api.post("/messages", {
        receiverId: userId,
        receiverName: chatUser?.name,
        message: newMessage.trim(),
      });

      const savedMessage = response.data?.message || response.data;

      const finalMessage = {
        ...savedMessage,
        createdAt: savedMessage.createdAt || new Date().toISOString(),
      };

      socket?.emit("sendMessage", finalMessage);

      setMessages((prev) => [...prev, finalMessage]);

      socket?.emit("stopTyping", {
        receiverId: userId,
      });

      setNewMessage("");
      setIsTyping(false);
    } catch (error) {
      console.log(error);

      toast({
        title: "Failed to send message",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (!userId) return;

    socket?.emit("typing", {
      receiverId: userId,
      senderId: user?._id,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket?.emit("stopTyping", {
        receiverId: userId,
        senderId: user?._id,
      });
    }, 1000);
  };

  const isOnline = onlineUsers.includes(userId || "");

  const renderMessageStatus = (status?: string) => {
    if (status === "seen") {
      return <CheckCheck className="h-4 w-4 text-blue-400" />;
    }

    if (status === "delivered") {
      return <CheckCheck className="h-4 w-4 text-gray-300" />;
    }

    return <Check className="h-4 w-4 text-gray-300" />;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="max-w-6xl mx-auto p-4">
        <Card className="h-[85vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col border-0">
          <div className="border-b bg-background p-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button size="icon" variant="ghost" onClick={() => navigate(-1)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>

              <div className="relative">
                <Avatar className="h-14 w-14">
                  <AvatarImage src={chatUser?.profileImage} />
                  <AvatarFallback className="text-lg font-bold">
                    {chatUser?.name?.charAt(0)?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>

                {isOnline && (
                  <Circle className="absolute bottom-0 right-0 h-4 w-4 fill-green-500 text-green-500 border-2 border-white rounded-full" />
                )}
              </div>

              <div>
                <h2 className="text-xl font-bold">{chatUser?.name || "Chat"}</h2>

                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{chatUser?.role || "User"}</Badge>

                  <p className="text-sm text-muted-foreground">
                    {isOnline ? "Online" : "Offline"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-100 text-red-600 p-3 text-sm">{error}</div>
          )}

          <CardContent className="flex-1 overflow-y-auto p-6 bg-muted/20 space-y-4">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
              </div>
            ) : !userId ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <h2 className="text-2xl font-bold mb-2">
                    No student selected
                  </h2>
                  <p className="text-muted-foreground">
                    Open chat from a guidance request to start messaging.
                  </p>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <h2 className="text-2xl font-bold mb-2">No messages yet 🚀</h2>
                  <p className="text-muted-foreground">
                    Start your conversation now
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg, index) => {
                const isMine = msg.senderName === user?.name;

                return (
                  <div
                    key={msg._id || index}
                    className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                  >
                    <motion.div
                      initial={{
                        opacity: 0,
                        y: 10,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      className={`max-w-[75%] rounded-3xl px-5 py-4 shadow-md ${
                        isMine
                          ? "bg-primary text-white rounded-br-md"
                          : "bg-white rounded-bl-md"
                      }`}
                    >
                      <p className="break-words leading-7">{msg.message}</p>

                      <div className="flex items-center justify-end gap-2 mt-3 text-xs opacity-80">
                        <span>{formatMessageTime(msg.createdAt)}</span>

                        {isMine && renderMessageStatus(msg.status)}
                      </div>
                    </motion.div>
                  </div>
                );
              })
            )}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white px-5 py-3 rounded-2xl shadow text-sm animate-pulse">
                  Typing...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </CardContent>

          <div className="border-t bg-background p-4">
            <div className="flex items-center gap-3">
              <Button size="icon" variant="ghost" disabled={!userId}>
                <Paperclip className="h-5 w-5" />
              </Button>

              <Input
                ref={inputRef}
                value={newMessage}
                onChange={handleTyping}
                placeholder={userId ? "Type your message..." : "No student selected"}
                className="rounded-2xl h-12"
                disabled={!userId}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    sendMessage();
                  }
                }}
              />

              <Button size="icon" variant="ghost" disabled={!userId}>
                <Smile className="h-5 w-5" />
              </Button>

              <Button
                onClick={sendMessage}
                disabled={sending || !newMessage.trim() || !userId}
                className="h-12 w-12 rounded-2xl"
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

export default AlumniChatPage;