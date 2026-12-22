import { useChat } from "@ai-sdk/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { DefaultChatTransport } from "ai";
import { MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Loader } from "@/components/ai-elements/loader";
import { CedarMessage } from "@/components/cedar-message";
import { InputBox } from "@/components/input-box";
import { useModelSelection } from "@/hooks/use-model-selection";
import { createQueryFn } from "@/utils/queries";
import { resolveEffort } from "@/utils/reasoning";
import {
  $mcpSelectedServers,
  $model,
  $prompt,
  $reasoningEfforts,
  $webSearchEnabled,
} from "@/utils/stores";

export function Thread() {
  const { threadToken } = useParams({ from: "/chat/$threadToken" });
  const { selected } = useModelSelection();
  const [showDebug, setShowDebug] = useState(false);
  const queryClient = useQueryClient();

  const { data: thread } = useQuery({
    queryKey: [`thread_${threadToken}`],
    queryFn: createQueryFn(`/api/v1/threads/${threadToken}`),
  });

  const {
    messages,
    setMessages,
    sendMessage,
    status: chatStatus,
    regenerate,
  } = useChat({
    id: threadToken,
    generateId: () => crypto.randomUUID(),
    transport: new DefaultChatTransport({
      api: `/api/v1/threads/${threadToken}`,
      credentials: "include",
      prepareSendMessagesRequest: (request) => {
        const model = $model.get().id;
        const common = {
          model,
          mcpServers: $mcpSelectedServers.value
            ? $mcpSelectedServers.value.split(",").filter(Boolean)
            : [],
          webSearchEnabled: $webSearchEnabled.value === "true",
          reasoningEffort: resolveEffort(model, $reasoningEfforts.get()[model]),
        };

        if (request.trigger === "regenerate-message") {
          return {
            api: `/api/v1/threads/${threadToken}/regenerate`,
            body: common,
          };
        }

        return {
          body: {
            ...common,
            newMessage: request.messages.at(-1),
          },
        };
      },
    }),
    experimental_throttle: 50,
    onFinish: () => {
      queryClient.invalidateQueries({ queryKey: ["sidebarThreads"] });
    },
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: sendMessage dependency would cause infinite re-renders
  useEffect(() => {
    const prompt = $prompt.value;

    if (threadToken && thread) {
      if (thread.messages.length === 0 && prompt) {
        sendMessage({ text: prompt });
        $prompt.set("");
      } else {
        setMessages(thread.uiMessages);
      }
    }
  }, [thread, threadToken]);

  function handleSubmit(message: { text: string; files: unknown[] }) {
    sendMessage({ text: message.text });
  }

  function handleRegenerate() {
    if (!selected) return;
    if (!threadToken) {
      toast.error("Thread not found");
      return;
    }

    regenerate();
  }

  return (
    <div className="relative size-full h-screen">
      <div className="flex flex-col h-full min-h-0">
        <Conversation initial="instant" resize="instant">
          <ConversationContent
            className={
              messages.length > 0
                ? "space-y-6 max-w-3xl mx-auto"
                : "max-w-3xl mx-auto"
            }
          >
            {messages.length === 0 ? (
              <ConversationEmptyState
                icon={<MessageSquare className="size-12" />}
                title="Start a conversation"
                description="Type a message below to begin chatting"
              />
            ) : (
              <>
                {messages.map((msg) => (
                  <CedarMessage
                    key={msg.id}
                    message={msg}
                    chatStatus={chatStatus}
                    isLatestMessage={msg.id === messages.at(-1)?.id}
                    threadToken={threadToken}
                    onRegenerate={
                      msg.role === "assistant" && selected
                        ? handleRegenerate
                        : undefined
                    }
                  />
                ))}
                {chatStatus === "submitted" && <Loader />}
              </>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
        <div className="w-full max-w-3xl mx-auto mb-2">
          <InputBox onSubmit={handleSubmit} status={chatStatus} />
        </div>
      </div>

      {process.env.NODE_ENV === "development" && (
        <>
          <div className="fixed bottom-16 right-4 z-50 w-md max-h-[60vh] overflow-auto rounded border border-zinc-700 bg-black/90 p-3 text-green-200">
            {showDebug ? (
              <pre className="whitespace-pre-wrap wrap-break-word text-xs font-mono">
                {JSON.stringify(messages, null, 2)}
              </pre>
            ) : (
              <div className="text-xs text-zinc-300">Debug panel hidden</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowDebug((v: boolean) => !v)}
            className="fixed bottom-4 right-4 z-50 rounded bg-zinc-800 px-3 py-1.5 text-xs text-white shadow hover:bg-zinc-700"
          >
            {showDebug ? "Hide messages" : "Show messages"}
          </button>
        </>
      )}
    </div>
  );
}
