import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { Button } from '@/components/ui/button';
import { router, usePage } from '@inertiajs/react';
import { MessageSquare, Send, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';

interface Sender {
  id: number;
  name: string;
  role: string;
  avatar?: string | null;
}

interface MessageItem {
  id: number;
  sender_id: number;
  body: string;
  created_at: string;
  sender: Sender;
}

interface Props {
  applicationId: number;
  recipientName: string;
  recipientAvatar?: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ApplicationChatModal({
  applicationId,
  recipientName,
  recipientAvatar = null,
  isOpen,
  onClose,
}: Props): ReactElement | null {
  const page = usePage();
  const authUser = (page.props.auth as any)?.user;
  const currentUserId = authUser?.id;
  const currentUserAvatar: string | null = authUser?.avatar || authUser?.company_profile?.logo_url || null;

  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await fetch(`/applications/${applicationId}/messages`, {
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (e) {
      console.error('Failed to load messages', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMessages();
    }
  }, [isOpen, applicationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e: FormEvent): void => {
    e.preventDefault();
    if (!newMessage.trim() || isSending) return;

    setIsSending(true);
    router.post(
      `/applications/${applicationId}/messages`,
      { body: newMessage },
      {
        preserveScroll: true,
        onSuccess: () => {
          setNewMessage('');
          setIsSending(false);
          fetchMessages();
        },
        onError: () => {
          setIsSending(false);
        },
      }
    );
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="flex h-[560px] w-full max-w-lg flex-col rounded-2xl border border-slate-200 dark:border-[#1E2B4D] bg-white dark:bg-[#071336] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E2B4D] p-4">
          <div className="flex items-center gap-3 min-w-0">
            <ChatAvatar
              src={recipientAvatar}
              name={recipientName}
              className="h-10 w-10 border-[#D0E5F0] bg-[#EBF5FA] text-[#1769E0] dark:border-white/15 dark:bg-[#0D2352] dark:text-[#38BDF8]"
            />
            <div className="min-w-0">
              <h3 id="chat-modal-title" className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Pesan: {recipientName}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Percakapan proses lamaran kerja</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200 shrink-0"
            aria-label="Tutup percakapan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Message Thread */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 bg-[#F8FBFE]/40 dark:bg-[#020B3C]">
          {isLoading && messages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              Memuat percakapan...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
              <MessageSquare className="mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
              <span>Belum ada pesan. Mulai sapa {recipientName}.</span>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === currentUserId;
              const senderAvatar =
                msg.sender?.avatar || (isMine ? currentUserAvatar : recipientAvatar);

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <ChatAvatar
                    src={senderAvatar}
                    name={msg.sender.name}
                    className="h-8 w-8 border-[#D0E5F0] dark:border-white/15"
                  />

                  <div className={`flex flex-col max-w-[78%] ${isMine ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                      {msg.sender.name}
                    </span>
                    <div
                      className={`w-full rounded-2xl px-4 py-2.5 text-sm ${
                        isMine
                          ? 'bg-[#1769E0] text-white rounded-br-none'
                          : 'bg-white border border-slate-200 text-slate-800 dark:bg-[#0B1E48] dark:border-white/10 dark:text-white rounded-bl-none'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.body}</p>
                    </div>
                    <span className="mt-0.5 text-[10px] text-slate-400">
                      {new Date(msg.created_at).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="border-t border-slate-100 dark:border-[#1E2B4D] p-3 flex gap-2 bg-white dark:bg-[#071336] rounded-b-2xl">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Tulis pesan..."
            className="flex-1 rounded-xl border border-slate-300 dark:border-[#1E2B4D] dark:bg-[#050E2E] dark:text-white px-3.5 py-2 text-sm focus:border-[#1769E0] focus:outline-none focus:ring-2 focus:ring-[#1769E0]/30 min-h-[44px]"
            disabled={isSending}
          />
          <Button
            type="submit"
            disabled={isSending || !newMessage.trim()}
            className="bg-[#1769E0] hover:bg-[#1254B5] text-white font-bold min-h-[44px] min-w-[44px] flex items-center justify-center px-4"
            aria-label="Kirim pesan"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
