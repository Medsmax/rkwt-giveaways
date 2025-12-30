import { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import { initTg, getTg } from "./tg";
import { api } from "./api";
import { Join } from "./ui/Join";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { SplashScreen } from "./ui/SplashScreen";
import "./styles.css";

function calcDaysLeft(endAt) {
  if (!endAt) return 0;
  const end = new Date(endAt);
  const now = new Date();
  const diff = end.getTime() - now.getTime();
  const d = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return Math.max(0, d);
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [splashVisible, setSplashVisible] = useState(true);

  const [cfg, setCfg] = useState(null);
  const [participant, setParticipant] = useState(null);

  const [needSub, setNeedSub] = useState(false);
  const [subCheck, setSubCheck] = useState(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    initTg();
    (async () => {
      const st = await api.state();
      if (st.ok) {
        setCfg(st.data.config);
        setParticipant(st.data.participant);
      }
      setLoading(false);

      // Плавно скрываем splash после первого ответа от backend.
      // Небольшая задержка, чтобы экран не "мигнул".
      setTimeout(() => setSplashVisible(false), 250);
    })();
  }, []);

  const daysLeft = useMemo(() => calcDaysLeft(cfg?.endAt), [cfg?.endAt]);

  const inviteLink = useMemo(() => {
    const myId = participant?.tgId;
    if (!myId) return null;
    const botUsername = import.meta.env.VITE_BOT_USERNAME;
    return `https://t.me/${botUsername}?startapp=ref_${myId}`;
  }, [participant?.tgId]);

  const runConfetti = () => {
    const duration = 1200;
    const end = Date.now() + duration;
    (function frame() {
      confetti({ particleCount: 6, startVelocity: 28, spread: 65, origin: { y: 0.65 } });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const onCheckSubscription = async () => {
    const res = await api.checkSubscription();
    setSubCheck(res.data);
    setNeedSub(!res.data?.allOk);
    if (res.data?.allOk) await onJoin();
  };

  const onJoin = async () => {
    if (participant?.tickets > 0) return; // защита от повторного нажатия
    setJoining(true);
    const res = await api.join();
    setJoining(false);

    if (!res.ok) {
      if (res.data?.error === "NOT_SUBSCRIBED") {
        setNeedSub(true);
        await onCheckSubscription();
        return;
      }
      alert("Ошибка: " + (res.data?.error || "UNKNOWN"));
      return;
    }

    if (res.data.joined) runConfetti();

    // обновим state из backend
    const st = await api.state();
    if (st.ok) {
      setCfg(st.data.config);
      setParticipant(st.data.participant);
    }
  };

  const onInvite = async () => {
    if (!inviteLink) {
      alert("Сначала получите билет (вступите в розыгрыш).");
      return;
    }
    const tg = getTg();
    tg?.openTelegramLink?.(inviteLink);
  };

  return (
    <>
      {/* Splash всегда поверх, плавно исчезает после загрузки */}
      <SplashScreen visible={splashVisible} />

      {loading ? (
        <div className="page">
          <div className="loader">Загрузка…</div>
        </div>
      ) : needSub ? (
        <div className="page">
          <div className="wrap">
            <Card className="hero">
              <div className="heroTitle">Подпишитесь на каналы</div>
              <div className="heroSub">Чтобы участвовать в розыгрыше</div>

              <div className="channels">
                {(cfg?.channels || []).map((ch) => (
                  <a
                    className="channelBtn"
                    key={ch.id}
                    href={ch.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Перейти в канал — {ch.title || ch.id}
                  </a>
                ))}
              </div>

              <Button onClick={onCheckSubscription} variant="white" className="full">
                Проверить подписку
              </Button>

              {subCheck && (
                <div className="subResult">
                  {subCheck.allOk
                    ? "✅ Подписка подтверждена"
                    : "❗ Подпишитесь на все каналы и попробуйте снова"}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : (
        <div className="page">
          <div className="wrap">
            <Join
              daysLeft={daysLeft}
              tickets={participant?.tickets || 0}
              onJoin={onJoin}
              joining={joining}
              onInvite={onInvite}
              showInviteBlock={true}
            />

            <Card className="small">
              <div className="muted">Ваши приглашения учитываются автоматически по ссылке.</div>
              <div className="muted" style={{ marginTop: 8 }}>
                {inviteLink ? (
                  <>
                    Ссылка: <span className="mono">{inviteLink}</span>
                  </>
                ) : (
                  "Ссылка появится после вступления."
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
