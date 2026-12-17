import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/i18n";
import { answerQuestion } from "@/lib/chat/respond";
import { placePath } from "@/lib/geo/routing";
import { asset, useUnits } from "@/lib/format";
import { Icon, WeatherIcon } from "@/components/icons";
import { AgreementDot } from "@/components/sources";
import { useChat, type ChatMessage, type NiviMood } from "./chatStore";
import "./ChatDock.css";

function Nivi({ mood = "hello", size = 34 }: { mood?: NiviMood; size?: number }) {
  return <img className="nivi" src={asset(`img/nivi/${mood}.webp`)} alt="" width={size} height={size} />;
}

function Bubble({ m, onOpen }: { m: ChatMessage; onOpen: (path: string) => void }) {
  const { t, f } = useI18n();
  const u = useUnits();
  if (m.from === "user") return <p className="bubble bubble--user">{m.text}</p>;
  return (
    <div className="bubble-row">
      <Nivi mood={m.pending ? "thinking" : m.mood} />
      <div className="bubble bubble--nivi">
        {m.pending ? (
          <span className="typing" aria-label={t.chat.thinking}>
            <i />
            <i />
            <i />
          </span>
        ) : (
          <p>{m.text}</p>
        )}
        {m.card && (
          <div className="rcard">
            <div className="rcard__top">
              <WeatherIcon kind={m.card.kind} size={44} />
              <div>
                <p className="rcard__title">
                  {m.card.place.name} · {m.card.dateLabel}
                </p>
                <p className="num rcard__temps">
                  {u.temp(m.card.tMax)} / {u.temp(m.card.tMin)} · {t.weather[m.card.kind]}
                </p>
                <p className="faint row" style={{ gap: 6 }}>
                  <AgreementDot level={m.card.agreement.level} /> {t.agreement[m.card.agreement.level]} ·{" "}
                  {f(t.agreement.count, { a: m.card.agreement.agreeing, t: m.card.agreement.total })}
                </p>
              </div>
            </div>
            <button className="btn btn--primary btn--block" onClick={() => onOpen(placePath(m.card!.place, { tab: "compare", day: m.card!.date }))}>
              {t.chat.seeComparison}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ChatDock({ desktop }: { desktop: boolean }) {
  const { t, lang } = useI18n();
  const { open, setOpen, messages, push, update } = useChat();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setText("");
    setBusy(true);
    push({ from: "user", text: question });
    const id = push({ from: "nivi", text: "", pending: true });
    try {
      const a = await answerQuestion(question, qc);
      update(id, { text: a.text, mood: a.mood, card: a.card, pending: false });
      if (a.goTo) {
        // Llevamos al usuario al sitio (en escritorio el chat sigue abierto al lado).
        navigate(placePath(a.goTo.place, { day: a.goTo.date }));
      }
    } catch {
      update(id, { text: t.chat.error, mood: "confused", pending: false });
    } finally {
      setBusy(false);
    }
  };

  const onOpen = (path: string) => {
    navigate(path);
    if (!desktop) setOpen(false);
  };

  if (!open) {
    return desktop ? (
      <button className="chat-fab" onClick={() => setOpen(true)} aria-label={t.chat.open}>
        <Nivi size={46} />
        <span>{t.chat.placeholder}</span>
      </button>
    ) : null;
  }

  return (
    <section className={`chat ${desktop ? "chat--dock" : "chat--sheet"}`} role="dialog" aria-label={`${t.chat.title} · ${t.chat.subtitle}`}>
      <header className="chat__head">
        <img src={asset("img/nivi/avatar.webp")} alt="" width={36} height={36} className="chat__avatar" />
        <div>
          <strong>{t.chat.title}</strong>
          <p className="faint">{t.chat.subtitle}</p>
        </div>
        <button className="icon-btn" onClick={() => setOpen(false)} aria-label={t.chat.close}>
          <Icon name="close" />
        </button>
      </header>

      <div className="chat__list" ref={listRef} aria-live="polite">
        <div className="bubble-row">
          <Nivi mood="hello" />
          <p className="bubble bubble--nivi">{t.chat.hello}</p>
        </div>
        {messages.map((m) => (
          <Bubble key={m.id} m={m} onOpen={onOpen} />
        ))}
      </div>

      <div className="chat__sugs" key={lang}>
        {t.chat.suggestions.map((s) => (
          <button key={s} className="chip chat__sug" onClick={() => ask(s)} disabled={busy}>
            {s}
          </button>
        ))}
      </div>
      <form
        className="chat__form"
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
      >
        <label className="visually-hidden" htmlFor="chat-input">
          {t.chat.placeholder}
        </label>
        <input
          id="chat-input"
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.chat.placeholder}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button className="icon-btn chat__send" type="submit" disabled={!text.trim() || busy} aria-label={t.chat.send}>
          <Icon name="send" size={18} />
        </button>
      </form>
    </section>
  );
}
