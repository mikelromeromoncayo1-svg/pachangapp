import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage, PlayerRecord, SportType, UserProfile } from '../types';
import type { WeatherDay } from '../utils/weather';
import { cleanChatMessage, getTodayDateString } from '../utils/storage';
import { CourtChatBackdrop } from './CourtChatBackdrop';
import { Send, AlertCircle, ShieldCheck, Flag, X } from 'lucide-react';

interface CourtChatProps {
  courtId: string;
  courtName: string;
  sportMode: SportType;
  user: UserProfile;
  messages: ChatMessage[];
  courtPlayers?: PlayerRecord[];
  weather?: WeatherDay;
  onSendMessage: (msg: ChatMessage) => void;
  onReportUser?: (targetNick: string, messageText: string) => void;
  onClose?: () => void;
}

const QUICK_CHIPS_BY_SPORT: Record<SportType, string[]> = {
  futbol: [
    '¡Llevo balón! ⚽',
    '¿Falta portero? 🧤',
    '¿Quién más se apunta? 👥',
    '¡Ya estoy en la pista! 📍',
    '¡Por favor, puntualidad! ⏱️',
  ],
  basket: [
    '¡Llevo balón! 🏀',
    '¿Hacemos un 3x3? 🎯',
    '¿Quién más se apunta? 👥',
    '¡Ya estoy en la pista! 📍',
    '¡Por favor, puntualidad! ⏱️',
  ],
};

export const CourtChat: React.FC<CourtChatProps> = ({
  courtId,
  courtName,
  sportMode,
  user,
  messages,
  courtPlayers = [],
  weather,
  onSendMessage,
  onReportUser,
  onClose,
}) => {
  const quickChips = QUICK_CHIPS_BY_SPORT[sportMode];
  const isBasket = sportMode === 'basket';
  const [inputText, setInputText] = useState('');
  const [warning, setWarning] = useState<string | null>(null);
  const [reportedMsgIds, setReportedMsgIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('pachangapp_reported_msgs_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [reportTarget, setReportTarget] = useState<{ id: string; nick: string; text: string } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const lastSendTimeRef = useRef<number>(0);
  const messagesListRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Filtrar mensajes de esta cancha y deporte activo
  const courtMessages = messages.filter((m) => {
    if (m.courtId !== courtId) return false;
    if (m.sport) return m.sport === sportMode;
    // Compatibilidad con mensajes antiguos sin campo sport
    if (m.text.startsWith('🏀')) return sportMode === 'basket';
    if (m.text.startsWith('⚽')) return sportMode === 'futbol';
    return true;
  });

  useEffect(() => {
    const el = messagesListRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [courtMessages.length]);

  const handleSend = (textToSend?: string) => {
    const raw = textToSend || inputText;
    const trimmed = raw.trim();
    if (!trimmed) return;

    // Limitador anti-spam: 1.5s entre mensajes
    const now = Date.now();
    if (now - lastSendTimeRef.current < 1500) {
      setWarning('Por favor, no spamees. Espera un momento antes de volver a escribir.');
      return;
    }
    lastSendTimeRef.current = now;

    // Filtro de lenguaje respetuoso
    const { cleanText, hadProfanity } = cleanChatMessage(trimmed);

    if (hadProfanity) {
      setWarning('Aviso de moderación: Se ha filtrado lenguaje ofensivo. En la cancha se juega limpio y con respeto.');
    } else {
      setWarning(null);
    }

    const newMessage: ChatMessage = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      courtId,
      sport: sportMode,
      senderId: user.id,
      senderNick: user.nick,
      senderAvatar: user.avatarUrl,
      text: cleanText,
      timestamp: Date.now(),
    };

    onSendMessage(newMessage);
    if (!textToSend) setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="rounded-3xl bg-zinc-900 border border-zinc-800 shadow-xl overflow-hidden flex flex-col h-[420px]">
      {/* Header del Chat */}
      <div className="p-3.5 bg-zinc-950/80 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white m-0">
              {isBasket ? '🏀' : '⚽'} Chat // {courtName.replace('Pistas de ', '').replace('Canchas de ', '')}
            </h3>
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
          </div>
          <p className="text-[10px] text-zinc-400 font-medium m-0 mt-0.5">
            {isBasket
              ? 'Coordina 3x3, balones de basket y llegadas'
              : 'Coordina pachangas de fútbol, balones y llegadas'}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-400 px-2 py-1 rounded-lg bg-zinc-800/80 border border-zinc-700">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Filtro anti-spam</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition cursor-pointer"
              title="Cerrar chat"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Lista de mensajes con fondo dinámico de pista + montañas según hora y clima */}
      <div className="relative flex-1 overflow-hidden">
        <CourtChatBackdrop sportMode={sportMode} weather={weather} />
        <div
          ref={messagesListRef}
          className="relative z-10 h-full p-3.5 overflow-y-auto space-y-2.5"
        >
        {courtMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-zinc-400">
            <span className="text-2xl mb-1">💬</span>
            <span className="text-xs font-bold text-zinc-200 drop-shadow-sm">
              No hay mensajes todavía en esta cancha
            </span>
            <span className="text-[11px] text-zinc-300 mt-0.5 drop-shadow-sm">
              ¡Di hola o pulsa un botón rápido abajo para animar la pachanga!
            </span>
          </div>
        ) : (
          courtMessages.map((msg) => {
            const isMe = (msg.senderId && msg.senderId === user.id) || msg.senderNick === user.nick;
            const timeStr = new Date(msg.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            // Buscar si quien escribe tiene un partido apuntado en esta cancha (priorizando HOY)
            const today = getTodayDateString();
            const senderCommitments = courtPlayers
              .filter(
                (p) =>
                  p.courtId === courtId &&
                  p.sport === sportMode &&
                  ((p.userId && msg.senderId && p.userId === msg.senderId) ||
                    p.nick.trim().toLowerCase() === msg.senderNick.trim().toLowerCase())
              )
              .sort((a, b) => `${a.targetDate} ${a.targetTime}`.localeCompare(`${b.targetDate} ${b.targetTime}`));

            const todayCommitment = senderCommitments.find((p) => p.targetDate === today);
            const senderCommitment = todayCommitment || senderCommitments[0];

            // 3 niveles visuales: 'today' (protagonista), 'other_day' (secundario), 'none' (espectador)
            const tier: 'today' | 'other_day' | 'none' = todayCommitment
              ? 'today'
              : senderCommitment
              ? 'other_day'
              : 'none';

            const commitmentBadge = senderCommitment
              ? (() => {
                  const icon = senderCommitment.sport === 'basket' ? '🏀' : '⚽';
                  if (tier === 'today') {
                    return senderCommitment.status === 'confirmed'
                      ? `${icon} EN PISTA`
                      : `⚡ HOY ${senderCommitment.targetTime}`;
                  }
                  const dayLabel = `${senderCommitment.targetDate.slice(8, 10)}/${senderCommitment.targetDate.slice(5, 7)}`;
                  return `📅 ${dayLabel} ${senderCommitment.targetTime}`;
                })()
              : 'Sin apuntar';

            const avatarClasses =
              tier === 'today'
                ? 'w-8 h-8 rounded-full bg-zinc-900 border-2 border-[var(--accent)] shadow-[0_0_10px_rgba(var(--accent-rgb),0.55)] flex items-center justify-center text-sm shrink-0 overflow-hidden'
                : tier === 'other_day'
                ? 'w-7 h-7 rounded-full bg-zinc-900 border border-sky-400/50 flex items-center justify-center text-sm shrink-0 overflow-hidden'
                : 'w-6 h-6 rounded-full bg-zinc-900/80 border border-zinc-800 opacity-70 flex items-center justify-center text-xs shrink-0 overflow-hidden';

            const bubbleClasses = isMe
              ? tier === 'today'
                ? 'bg-[var(--accent)] text-black font-semibold rounded-br-none shadow-lg shadow-[rgba(var(--accent-rgb),0.25)]'
                : tier === 'other_day'
                ? 'bg-[var(--accent)]/85 text-black font-semibold rounded-br-none shadow-md'
                : 'bg-[var(--accent)]/65 text-black font-medium rounded-br-none shadow-sm'
              : tier === 'today'
              ? 'bg-zinc-900/92 backdrop-blur-sm text-white rounded-bl-none border border-[var(--accent)]/65 shadow-lg shadow-[rgba(var(--accent-rgb),0.14)]'
              : tier === 'other_day'
              ? 'bg-zinc-900/85 backdrop-blur-sm text-zinc-100 rounded-bl-none border border-zinc-700/80 shadow-md'
              : 'bg-zinc-950/75 backdrop-blur-sm text-zinc-300 rounded-bl-none border border-zinc-800/80 opacity-85';

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                {!isMe && (
                  <div className={avatarClasses}>
                    {(() => {
                      const liveAvatar = senderCommitment?.avatarUrl || msg.senderAvatar;
                      return liveAvatar && liveAvatar.length > 4 ? (
                        <img src={liveAvatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        liveAvatar || (isBasket ? '🏀' : '⚽')
                      );
                    })()}
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs ${bubbleClasses}`}
                >
                  {!isMe ? (
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[11px] font-black ${
                            tier === 'today'
                              ? 'text-[var(--accent)]'
                              : tier === 'other_day'
                              ? 'text-sky-300'
                              : 'text-zinc-400'
                          }`}
                        >
                          {msg.senderNick}
                        </span>
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                            tier === 'today'
                              ? 'bg-[var(--accent)] text-black shadow-sm'
                              : tier === 'other_day'
                              ? 'bg-sky-500/15 text-sky-300 border border-sky-400/30'
                              : 'bg-zinc-800/80 text-zinc-500 border border-zinc-700/60 font-bold'
                          }`}
                        >
                          {commitmentBadge}
                        </span>
                      </div>
                      {onReportUser && (
                        <button
                          type="button"
                          disabled={reportedMsgIds.includes(msg.id)}
                          onClick={() => {
                            if (reportedMsgIds.includes(msg.id)) return;
                            setReportReason('');
                            setReportTarget({ id: msg.id, nick: msg.senderNick, text: msg.text });
                          }}
                          className={`text-[9px] flex items-center gap-0.5 cursor-pointer transition disabled:cursor-default ${
                            reportedMsgIds.includes(msg.id)
                              ? 'text-amber-400 font-bold'
                              : 'text-zinc-500 hover:text-rose-400'
                          }`}
                          title={
                            reportedMsgIds.includes(msg.id)
                              ? 'Ya reportaste este mensaje'
                              : 'Reportar mensaje al administrador'
                          }
                        >
                          <Flag className="w-2.5 h-2.5" />
                          {reportedMsgIds.includes(msg.id) && <span>Reportado</span>}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex justify-end mb-0.5">
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                          tier === 'today'
                            ? 'bg-black/20 text-black'
                            : 'bg-black/15 text-black/75'
                        }`}
                      >
                        {commitmentBadge}
                      </span>
                    </div>
                  )}
                  <p className="m-0 leading-relaxed break-words">{msg.text}</p>
                  <span
                    className={`text-[9px] block text-right mt-1 font-bold ${
                      isMe ? 'text-black/60' : 'text-zinc-500'
                    }`}
                  >
                    {timeStr}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={chatBottomRef} />
        </div>
      </div>

      {/* Alerta de moderación / anti-spam */}
      {warning && (
        <div className="px-3 py-1.5 bg-amber-500/10 border-t border-amber-500/20 text-amber-300 text-[10px] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      {/* Botones de mensajes rápidos */}
      <div className="px-3 py-1.5 bg-zinc-950/60 border-t border-zinc-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {quickChips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => handleSend(chip)}
            className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold whitespace-nowrap border border-zinc-700 transition cursor-pointer active:scale-95 shrink-0"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input box */}
      <div className="p-2.5 bg-zinc-950/90 border-t border-zinc-800 flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isBasket
              ? 'Escribe un mensaje para la pachanga de basket...'
              : 'Escribe un mensaje para la pachanga de fútbol...'
          }
          className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="button"
          onClick={() => handleSend()}
          className="p-2 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black transition cursor-pointer active:scale-95 shrink-0"
        >
          <Send className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Modal de confirmación para reportar mensaje del chat */}
      {reportTarget && onReportUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0c0f14] border border-zinc-800 rounded-3xl w-full max-w-sm p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-rose-400" />
                <h3 className="text-sm font-black uppercase tracking-wider text-white m-0">
                  Reportar mensaje
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="p-1 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs space-y-1">
              <span className="font-black text-[#10b981] block">{reportTarget.nick}</span>
              <p className="text-zinc-300 m-0 break-words">"{reportTarget.text}"</p>
            </div>

            <input
              type="text"
              maxLength={120}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Motivo opcional (ej: insulto, spam)..."
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-400"
            />

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="w-1/2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const detail = reportReason.trim()
                    ? `${reportTarget.text} (Motivo: ${reportReason.trim()})`
                    : reportTarget.text;
                  onReportUser(reportTarget.nick, detail);
                  const nextIds = [...reportedMsgIds, reportTarget.id];
                  setReportedMsgIds(nextIds);
                  try {
                    localStorage.setItem('pachangapp_reported_msgs_v1', JSON.stringify(nextIds.slice(-100)));
                  } catch {}
                  setReportTarget(null);
                }}
                className="w-1/2 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                Reportar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
