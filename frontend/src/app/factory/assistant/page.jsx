"use client";
import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { ChatWindow } from "@/components/chatbot/ChatWindow";
import { Button } from "@/components/common/Button";
import { FactoryPageHeader } from "@/components/factory/FactoryPageHeader";
import { aiService } from "@/services/ai.service";
export default function FactoryAssistantPage() {
    const [history, setHistory] = React.useState([]);
    const [selected, setSelected] = React.useState(null);
    const loadHistory = React.useCallback(() => {
        aiService.getChatHistory().then(setHistory).catch(() => { });
    }, []);
    React.useEffect(() => {
        loadHistory();
    }, [loadHistory]);
    const handleDelete = async (id) => {
        await aiService.deleteChatConversation(id).catch(() => { });
        if (selected?._id === id)
            setSelected(null);
        loadHistory();
    };
    return (<div className="space-y-5">
      <FactoryPageHeader title="AI Assistant" description="Search verified spare parts, find nearby suppliers, inspect pending requests, or review demand forecasts using your authenticated account data." actions={<Button variant="secondary" size="sm" onClick={() => setSelected(null)} leftIcon={<Plus size={14} aria-hidden="true"/>}>
            New conversation
          </Button>}/>

      <div className="grid gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="rounded-lg border border-line bg-paper-raised p-3">
          <p className="spec-label px-2 pb-2 text-ink">Recent threads</p>
          {history.length === 0 ? (<p className="px-2 py-3 text-xs text-ink-muted">No saved conversations yet.</p>) : (<ul className="space-y-1">
              {history.map((conv) => (<li key={conv._id} className="flex items-center gap-1">
                  <button type="button" onClick={() => setSelected(conv)} className={`min-w-0 flex-1 truncate rounded-sm px-2.5 py-2 text-left text-xs font-medium ${selected?._id === conv._id
                    ? "bg-petrol-50 text-petrol-800"
                    : "text-ink-secondary hover:bg-paper-sunk"}`}>
                    {conv.conversationTitle}
                  </button>
                  <button type="button" onClick={() => void handleDelete(conv._id)} aria-label={`Delete ${conv.conversationTitle}`} className="rounded-sm p-1.5 text-ink-faint hover:bg-danger-soft hover:text-danger">
                    <Trash2 size={13} aria-hidden="true"/>
                  </button>
                </li>))}
            </ul>)}
        </aside>

        <ChatWindow key={selected?._id ?? "new"} initialConversationId={selected?._id} initialMessages={selected?.messages ?? []} onConversationChange={() => loadHistory()}/>
      </div>
    </div>);
}
