import { Card } from "./Card";
import { Button } from "./Button";

export function Join({ daysLeft, tickets, onJoin, onInvite, joining, showInviteBlock = true }) {
  return (
    <>
      <Card className="hero">
        <div className="heroTitle">Отлично — ты в участвуешь!</div>
        <div className="heroSub">До завершения</div>
        <div className="heroDays">{daysLeft} дней</div>

        <div className="ticketCard">
          <div className="ticketLabel">Мои билеты:</div>
          <div className="ticketValue">{tickets}</div>
        </div>

        <div className="heroFooter">
          <Button
            onClick={onJoin}
            variant="ghost"
            className="full"
            disabled={joining || tickets > 0}
          >
            {tickets > 0 ? "Вы уже участвуете" : "Получить билет"}
          </Button>
        </div>
      </Card>

      {showInviteBlock && (
        <Card className="invite">
          <div className="inviteText">
            <div className="inviteTitle">
              Больше билетов
              <br />
              за друзей:
            </div>
            <Button onClick={onInvite} variant="white">
              Пригласить
            </Button>
          </div>
          <div className="unicorn" aria-hidden="true">
            <span>🦄</span>
          </div>
        </Card>
      )}
    </>
  );
}
