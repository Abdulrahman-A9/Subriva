'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth.store';
import { apiClient } from '@/lib/api';
import type { ChatRoom, ChatMessage } from '@atlascore/shared';
import { cn } from '@/lib/utils';
import {
  MessageCircle,
  Send,
  Plus,
  Search,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';

// ─── WebSocket Hook ────────────────────────────────────────────────────────────

const WS_BASE = (process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:8000').replace(/\/$/, '');

function useChatSocket(
  roomId: string | null,
  onMessage: (msg: ChatMessage) => void,
  onTyping: (payload: { user_id: string; sender_name: string; is_typing: boolean }) => void,
) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const { user, tokens } = useAuthStore();
  const accessToken = tokens?.access ?? null;

  useEffect(() => {
    if (!roomId) return;

    const url = `${WS_BASE}/ws/chat/${roomId}/?token=${accessToken ?? ''}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data as string);
        if (data.type === 'message') {
          onMessage(data as ChatMessage);
        } else if (data.type === 'typing') {
          onTyping(data);
        }
      } catch {
        // ignore parse errors
      }
    };

    return () => {
      ws.close();
      setConnected(false);
    };
  }, [roomId, accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback((content: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'message', content }));
    }
  }, []);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'typing', is_typing: isTyping }));
    }
  }, []);

  const markRead = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'mark_read' }));
    }
  }, []);

  return { connected, send, sendTyping, markRead };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

function formatRoomDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 86_400_000) return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  if (diff < 604_800_000) return d.toLocaleDateString('ar-SA', { weekday: 'short' });
  return d.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
}

function getRoomDisplayName(room: ChatRoom, currentUserId: string): string {
  if (room.room_type !== 'DIRECT') return room.name || 'محادثة جماعية';
  const other = room.members_info.find((m) => m.user_id !== currentUserId);
  return other?.full_name || room.name || 'محادثة مباشرة';
}

function getRoomInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();
}

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-emerald-500', 'bg-violet-500',
  'bg-orange-500', 'bg-pink-500', 'bg-teal-500',
];

function avatarColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = h * 31 + id.charCodeAt(i);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Avatar({ name, id, size = 'md' }: { name: string; id: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base' }[size];
  return (
    <div className={cn('rounded-full flex items-center justify-center font-bold text-white flex-shrink-0', sizeClass, avatarColor(id))}>
      {getRoomInitials(name)}
    </div>
  );
}

function RoomItem({
  room,
  active,
  currentUserId,
  onClick,
}: {
  room: ChatRoom;
  active: boolean;
  currentUserId: string;
  onClick: () => void;
}) {
  const displayName = getRoomDisplayName(room, currentUserId);
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-right transition-colors',
        active
          ? 'bg-primary text-primary-foreground'
          : 'hover:bg-muted/60',
      )}
    >
      <div className="relative flex-shrink-0">
        <Avatar name={displayName} id={room.id} size="md" />
        {room.room_type === 'GROUP' && (
          <span className="absolute -bottom-0.5 -right-0.5 bg-muted border border-border rounded-full p-0.5">
            <Users className="w-2.5 h-2.5 text-muted-foreground" />
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0 rtl:text-right">
        <div className="flex items-center justify-between gap-1">
          <p className="font-semibold text-sm truncate">{displayName}</p>
          {room.last_message && (
            <span className={cn('text-xs flex-shrink-0', active ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
              {formatRoomDate(room.last_message.created_at)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-1">
          <p className={cn('text-xs truncate', active ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
            {room.last_message?.content ?? 'لا يوجد رسائل'}
          </p>
          {room.unread_count > 0 && !active && (
            <span className="flex-shrink-0 bg-primary text-primary-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {room.unread_count > 9 ? '9+' : room.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function MessageBubble({
  msg,
  isOwn,
  showSender,
}: {
  msg: ChatMessage;
  isOwn: boolean;
  showSender: boolean;
}) {
  return (
    <div className={cn('flex gap-2 mb-1', isOwn ? 'flex-row-reverse' : 'flex-row')}>
      {!isOwn && (
        <Avatar name={msg.sender_name} id={msg.sender_id ?? msg.id} size="sm" />
      )}
      <div className={cn('max-w-[70%] flex flex-col', isOwn ? 'items-end' : 'items-start')}>
        {showSender && !isOwn && (
          <span className="text-xs font-medium text-muted-foreground mb-1 px-1">{msg.sender_name}</span>
        )}
        <div
          className={cn(
            'px-4 py-2.5 rounded-2xl text-sm shadow-sm',
            isOwn
              ? 'bg-primary text-primary-foreground rounded-tr-sm'
              : 'bg-muted rounded-tl-sm',
          )}
        >
          {msg.content}
        </div>
        <span className="text-xs text-muted-foreground mt-1 px-1">{formatTime(msg.created_at)}</span>
      </div>
    </div>
  );
}

// ─── Create Room Modal ─────────────────────────────────────────────────────────

function CreateRoomModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (room: ChatRoom) => void;
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'GROUP' | 'SUPPORT'>('GROUP');
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: () => apiClient.chat.createRoom({ name, room_type: type }),
    onSuccess: (room) => {
      queryClient.invalidateQueries({ queryKey: ['chat-rooms'] });
      onCreated(room);
      onClose();
      setName('');
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold">إنشاء محادثة جديدة</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">اسم المحادثة</label>
            <input
              className="w-full border border-border bg-background rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              placeholder="مثال: فريق التدريب"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">النوع</label>
            <div className="grid grid-cols-2 gap-2">
              {(['GROUP', 'SUPPORT'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={cn(
                    'py-2.5 rounded-xl border text-sm font-medium transition-colors',
                    type === t
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-muted',
                  )}
                >
                  {t === 'GROUP' ? '👥 مجموعة' : '🎧 دعم'}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => createMutation.mutate()}
            disabled={!name.trim() || createMutation.isPending}
            className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl font-semibold disabled:opacity-50 transition-opacity"
          >
            {createMutation.isPending ? 'جارٍ الإنشاء...' : 'إنشاء المحادثة'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function ChatPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const currentUserId = user?.id ?? '';

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Fetch rooms ────────────────────────────────────────────────────────────
  const { data: rooms = [], isLoading: roomsLoading } = useQuery<ChatRoom[]>({
    queryKey: ['chat-rooms'],
    queryFn: () => apiClient.chat.listRooms(),
    refetchInterval: 15_000,
  });

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? null;
  const filteredRooms = searchQuery
    ? rooms.filter((r) => {
        const name = getRoomDisplayName(r, currentUserId).toLowerCase();
        return name.includes(searchQuery.toLowerCase());
      })
    : rooms;

  // ── Load history when room changes ────────────────────────────────────────
  useEffect(() => {
    if (!activeRoomId) return;
    apiClient.chat.listMessages(activeRoomId).then(setMessages).catch(() => setMessages([]));
  }, [activeRoomId]);

  // ── Scroll to bottom ──────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── WebSocket ─────────────────────────────────────────────────────────────
  const handleNewMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => {
      // Avoid duplicates
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
    // Update room list unread counts
    queryClient.invalidateQueries({ queryKey: ['chat-rooms'] });
  }, [queryClient]);

  const handleTyping = useCallback(
    (payload: { user_id: string; sender_name: string; is_typing: boolean }) => {
      setTypingUsers((prev) => {
        const next = new Map(prev);
        if (payload.is_typing) {
          next.set(payload.user_id, payload.sender_name);
        } else {
          next.delete(payload.user_id);
        }
        return next;
      });
    },
    [],
  );

  const { connected, send, sendTyping, markRead } = useChatSocket(
    activeRoomId,
    handleNewMessage,
    handleTyping,
  );

  // Mark as read when room is opened
  useEffect(() => {
    if (activeRoomId && connected) {
      markRead();
    }
  }, [activeRoomId, connected, markRead]);

  // ── Send message ──────────────────────────────────────────────────────────
  const handleSend = () => {
    const text = inputText.trim();
    if (!text || !activeRoomId) return;

    // Optimistic message
    const optimistic: ChatMessage = {
      id: `opt-${Date.now()}`,
      room: activeRoomId,
      sender_id: currentUserId,
      sender_name: `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim() || user?.email || '',
      content: text,
      message_type: 'TEXT',
      is_deleted: false,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimistic]);
    send(text);
    setInputText('');
    sendTyping(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    sendTyping(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => sendTyping(false), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* ── Room List ─────────────────────────────────────────────────────── */}
      <div className="w-80 flex-shrink-0 border-l border-border flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-lg font-bold flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              المحادثات
            </h1>
            <button
              onClick={() => setShowCreate(true)}
              className="p-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
              title="محادثة جديدة"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              className="w-full bg-muted border-0 rounded-xl py-2 pr-9 pl-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="بحث في المحادثات..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Room list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {roomsLoading ? (
            <div className="flex flex-col gap-2 p-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-2">
                  <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
                  <div className="flex-1 space-y-1">
                    <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
                    <div className="h-2.5 bg-muted rounded animate-pulse w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <MessageCircle className="w-10 h-10 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">لا توجد محادثات</p>
              <button
                onClick={() => setShowCreate(true)}
                className="mt-3 text-sm text-primary hover:underline"
              >
                ابدأ محادثة جديدة
              </button>
            </div>
          ) : (
            filteredRooms.map((room) => (
              <RoomItem
                key={room.id}
                room={room}
                active={room.id === activeRoomId}
                currentUserId={currentUserId}
                onClick={() => {
                  setActiveRoomId(room.id);
                  setMessages([]);
                  setTypingUsers(new Map());
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Chat Area ─────────────────────────────────────────────────────── */}
      {activeRoom ? (
        <div className="flex-1 flex flex-col min-w-0">
          {/* Chat header */}
          <div className="px-5 py-3.5 border-b border-border flex items-center gap-3">
            <Avatar
              name={getRoomDisplayName(activeRoom, currentUserId)}
              id={activeRoom.id}
              size="md"
            />
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold truncate">
                {getRoomDisplayName(activeRoom, currentUserId)}
              </h2>
              <p className="text-xs text-muted-foreground">
                {activeRoom.members_info.length} عضو
                {typingUsers.size > 0 && (
                  <span className="text-primary animate-pulse mr-2">
                    {[...typingUsers.values()].join('، ')} يكتب...
                  </span>
                )}
              </p>
            </div>
            {/* Connection status */}
            <div className={cn('flex items-center gap-1.5 text-xs', connected ? 'text-emerald-500' : 'text-muted-foreground')}>
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{connected ? 'متصل' : 'غير متصل'}</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-2">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                  <MessageCircle className="w-8 h-8 text-primary" />
                </div>
                <p className="font-medium">ابدأ المحادثة!</p>
                <p className="text-sm text-muted-foreground mt-1">أرسل أول رسالة الآن</p>
              </div>
            )}
            {messages.map((msg, idx) => {
              const isOwn = msg.sender_id === currentUserId;
              const prevMsg = messages[idx - 1];
              const showSender = !prevMsg || prevMsg.sender_id !== msg.sender_id;
              return (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  isOwn={isOwn}
                  showSender={showSender}
                />
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3 bg-muted rounded-2xl px-4 py-2">
              <input
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                placeholder="اكتب رسالة..."
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                dir="rtl"
              />
              <button
                onClick={handleSend}
                disabled={!inputText.trim() || !connected}
                className={cn(
                  'p-2 rounded-xl transition-colors',
                  inputText.trim() && connected
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'text-muted-foreground cursor-not-allowed',
                )}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            {!connected && (
              <p className="text-xs text-amber-500 mt-1.5 text-center">
                ⚠️ غير متصل بالخادم — سيتم إعادة الاتصال تلقائياً
              </p>
            )}
          </div>
        </div>
      ) : (
        /* Empty state */
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center mb-5">
            <MessageCircle className="w-12 h-12 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">المحادثات الفورية</h2>
          <p className="text-muted-foreground max-w-sm mb-6">
            اختر محادثة من القائمة لتبدأ أو أنشئ محادثة جديدة مع فريق العمل
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-semibold hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            محادثة جديدة
          </button>
        </div>
      )}

      {/* Create modal */}
      <CreateRoomModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={(room) => setActiveRoomId(room.id)}
      />
    </div>
  );
}
