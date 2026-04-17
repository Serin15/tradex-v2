from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from db.database import get_db
from db.models import Trade, User
from routers.deps import get_user

router = APIRouter()

DAY_LABELS = {
    0: "Luni",
    1: "Marti",
    2: "Miercuri",
    3: "Joi",
    4: "Vineri",
    5: "Sambata",
    6: "Duminica",
}


def breakdown(data: dict, key: str) -> list:
    rows = []
    for name, values in data.items():
        if not name or not values:
            continue
        wins = [value for value in values if value > 0]
        losses = [value for value in values if value < 0]
        decisive = len(wins) + len(losses)
        rows.append({
            key: name,
            "trades": len(values),
            "total_r": round(sum(values), 2),
            "win_rate": round(len(wins) / decisive * 100, 1) if decisive else 0,
            "avg_r": round(sum(values) / len(values), 2),
            "wins": len(wins),
            "losses": len(losses),
        })
    return sorted(rows, key=lambda item: item["total_r"], reverse=True)


def metric_breakdown(trades: list[Trade], label_fn, value_fn, label_key: str, value_key: str = "value") -> list:
    groups = defaultdict(list)
    for trade in trades:
        label = label_fn(trade)
        value = value_fn(trade)
        if label in (None, "", []) or value is None:
            continue
        groups[label].append(value)

    rows = []
    for label, values in groups.items():
        rows.append({
            label_key: label,
            value_key: round(sum(values) / len(values), 2),
            "trades": len(values),
        })
    return sorted(rows, key=lambda item: item[value_key], reverse=True)


def result_breakdown_by_label(trades: list[Trade], label_fn, label_key: str) -> list:
    groups = defaultdict(list)
    for trade in trades:
        label = label_fn(trade)
        if not label:
            continue
        groups[label].append(trade.result_r)

    rows = []
    for label, values in groups.items():
        wins = [value for value in values if value > 0]
        losses = [value for value in values if value < 0]
        decisive = len(wins) + len(losses)
        if not decisive:
            continue
        rows.append({
            label_key: label,
            "total": len(values),
            "wins": len(wins),
            "losses": len(losses),
            "win_rate": round(len(wins) / decisive * 100, 1) if decisive else 0,
            "total_r": round(sum(values), 2),
            "avg_r": round(sum(values) / len(values), 2),
        })
    return sorted(rows, key=lambda item: item["win_rate"], reverse=True)


def build_trade_rows(trades: list[Trade]) -> list:
    rows = []
    for trade in sorted(trades, key=lambda item: item.created_at, reverse=True):
        rows.append({
            "id": trade.id,
            "date": trade.created_at.strftime("%Y-%m-%d"),
            "weekday": DAY_LABELS.get(trade.created_at.weekday(), "-"),
            "pair": trade.pair,
            "session": trade.session or "-",
            "direction": trade.direction or "-",
            "entry_type": trade.entry_type or "-",
            "result_r": round(trade.result_r, 2),
            "emotion": trade.emotion or "-",
            "followed_plan": trade.followed_plan or "-",
            "risk_percent": trade.risk_percent,
            "rr_value": (trade.bias_data or {}).get("rr_value"),
            "confluences": trade.confluences_hit or [],
            "behavior_tags": trade.behavior_tags_hit or [],
            "notes": trade.notes or "",
        })
    return rows


def build_heatmap(trades: list[Trade]) -> tuple[list[dict], list[str]]:
    daily_totals = defaultdict(float)
    for trade in trades:
        daily_totals[trade.created_at.date().isoformat()] += trade.result_r

    heatmap = [
        {"date": date_key, "pnl": round(value, 2)}
        for date_key, value in sorted(daily_totals.items(), reverse=True)
    ]

    months = []
    seen = set()
    for item in heatmap:
        month = item["date"][:7]
        if month not in seen:
            seen.add(month)
            months.append(month)
    return heatmap, months


def build_confluence_combo_stats(trades: list[Trade]) -> list:
    groups = defaultdict(list)
    for trade in trades:
        names = sorted([name for name in (trade.confluences_hit or []) if name])
        label = " + ".join(names) if names else "Fara confluente"
        groups[label].append(trade.result_r)

    rows = []
    for combo, values in groups.items():
        wins = [value for value in values if value > 0]
        losses = [value for value in values if value < 0]
        decisive = len(wins) + len(losses)
        if not decisive:
            continue
        rows.append({
            "combination": combo,
            "total": decisive,
            "wins": len(wins),
            "losses": len(losses),
            "win_rate": round(len(wins) / decisive * 100, 1),
            "avg_r": round(sum(values) / len(values), 2),
            "total_r": round(sum(values), 2),
        })
    return sorted(rows, key=lambda item: item["win_rate"], reverse=True)


def build_behavior_tag_stats(trades: list[Trade]) -> list:
    groups = defaultdict(list)
    for trade in trades:
        for tag in (trade.behavior_tags_hit or []):
            if tag:
                groups[tag].append(trade.result_r)

    rows = []
    for tag, values in groups.items():
        wins = [value for value in values if value > 0]
        losses = [value for value in values if value < 0]
        decisive = len(wins) + len(losses)
        if not decisive:
            continue
        rows.append({
            "tag": tag,
            "total": decisive,
            "wins": len(wins),
            "losses": len(losses),
            "win_rate": round(len(wins) / decisive * 100, 1),
            "total_r": round(sum(values), 2),
        })
    return sorted(rows, key=lambda item: item["win_rate"], reverse=True)


def calc_stats(trades: list[Trade]) -> dict:
    if not trades:
        return {
            "total_logged": 0,
            "total_trades": 0,
            "wins": 0,
            "losses": 0,
            "breakeven": 0,
            "win_rate": 0,
            "avg_rr": 0,
            "avg_r": 0,
            "total_r": 0,
            "avg_risk_percent": 0,
            "discipline_rate": 0,
            "equity_curve": [],
            "outcome_breakdown": [],
            "entry_winrate": [],
            "weekday_winrate": [],
            "daily_pnl": [],
            "available_months": [],
            "trade_rows": [],
            "confluence_combo_stats": [],
            "behavior_tag_stats": [],
            "emotion_stats": [],
            "discipline_stats": [],
            "session_check_stats": [],
            "key_level_stats": [],
            "risk_by_pair": [],
            "rr_by_entry": [],
            "by_pair": [],
            "by_session": [],
        }

    ordered_trades = sorted(trades, key=lambda item: item.created_at)
    results = [trade.result_r for trade in ordered_trades]
    wins = [value for value in results if value > 0]
    losses = [value for value in results if value < 0]
    breakeven = [value for value in results if value == 0]
    decisive_count = len(wins) + len(losses)
    total_r = sum(results)
    win_rate = round(len(wins) / decisive_count * 100, 1) if decisive_count else 0

    risk_values = [trade.risk_percent for trade in ordered_trades if trade.risk_percent is not None]
    rr_values = [
        (trade.bias_data or {}).get("rr_value")
        for trade in ordered_trades
        if (trade.bias_data or {}).get("rr_value") is not None
    ]
    respected_plan = [trade for trade in ordered_trades if trade.followed_plan]
    disciplined = [trade for trade in respected_plan if trade.followed_plan == "Da"]

    equity = []
    running = 0
    for trade in ordered_trades:
        running += trade.result_r
        equity.append({
            "date": trade.created_at.strftime("%Y-%m-%d"),
            "value": round(running, 2),
        })

    by_entry = defaultdict(list)
    by_weekday = defaultdict(list)
    by_pair = defaultdict(list)
    by_session = defaultdict(list)
    by_session_check = defaultdict(list)
    by_key_level = defaultdict(list)

    for trade in ordered_trades:
        by_pair[trade.pair].append(trade.result_r)
        by_session[trade.session or "Unknown"].append(trade.result_r)
        if trade.entry_type:
            by_entry[trade.entry_type].append(trade.result_r)
        by_weekday[DAY_LABELS.get(trade.created_at.weekday(), "-")].append(trade.result_r)
        for check in (trade.session_data or {}).get("checks_hit", []):
            if check:
                by_session_check[check].append(trade.result_r)
        for level in (trade.levels_hit or {}).get("levels", []):
            if level:
                by_key_level[level].append(trade.result_r)

    entry_winrate = []
    for entry_type, values in by_entry.items():
        entry_wins = len([value for value in values if value > 0])
        entry_losses = len([value for value in values if value < 0])
        decisive = entry_wins + entry_losses
        entry_winrate.append({
            "entry_type": entry_type,
            "win_rate": round(entry_wins / decisive * 100, 1) if decisive else 0,
            "total": decisive,
        })
    entry_winrate.sort(key=lambda item: item["win_rate"], reverse=True)

    weekday_order = ["Luni", "Marti", "Miercuri", "Joi", "Vineri", "Sambata", "Duminica"]
    weekday_winrate = []
    for day in weekday_order:
        values = by_weekday.get(day, [])
        weekday_wins = len([value for value in values if value > 0])
        weekday_losses = len([value for value in values if value < 0])
        decisive = weekday_wins + weekday_losses
        weekday_winrate.append({
            "day": day,
            "win_rate": round(weekday_wins / decisive * 100, 1) if decisive else 0,
            "total": decisive,
        })

    heatmap, months = build_heatmap(ordered_trades)

    return {
        "total_logged": len(results),
        "total_trades": decisive_count,
        "wins": len(wins),
        "losses": len(losses),
        "breakeven": len(breakeven),
        "win_rate": win_rate,
        "avg_rr": round(sum(rr_values) / len(rr_values), 2) if rr_values else round(sum(wins) / len(wins), 2) if wins else 0,
        "avg_r": round(total_r / len(results), 2),
        "total_r": round(total_r, 2),
        "avg_risk_percent": round(sum(risk_values) / len(risk_values), 2) if risk_values else 0,
        "discipline_rate": round(len(disciplined) / len(respected_plan) * 100, 1) if respected_plan else 0,
        "outcome_breakdown": [
            {"name": "WIN", "value": len(wins)},
            {"name": "LOSS", "value": len(losses)},
            {"name": "BE", "value": len(breakeven)},
        ],
        "entry_winrate": entry_winrate,
        "weekday_winrate": weekday_winrate,
        "equity_curve": equity,
        "daily_pnl": heatmap,
        "available_months": months,
        "trade_rows": build_trade_rows(ordered_trades),
        "confluence_combo_stats": build_confluence_combo_stats(ordered_trades),
        "behavior_tag_stats": build_behavior_tag_stats(ordered_trades),
        "emotion_stats": result_breakdown_by_label(ordered_trades, lambda trade: trade.emotion, "emotion"),
        "discipline_stats": result_breakdown_by_label(ordered_trades, lambda trade: trade.followed_plan, "followed_plan"),
        "session_check_stats": breakdown(by_session_check, "session_check"),
        "key_level_stats": breakdown(by_key_level, "key_level"),
        "risk_by_pair": metric_breakdown(ordered_trades, lambda trade: trade.pair, lambda trade: trade.risk_percent, "pair", "avg_risk"),
        "rr_by_entry": metric_breakdown(ordered_trades, lambda trade: trade.entry_type, lambda trade: (trade.bias_data or {}).get("rr_value"), "entry_type", "avg_rr"),
        "by_pair": breakdown(by_pair, "pair"),
        "by_session": breakdown(by_session, "session"),
    }


@router.get("/")
def get_stats(user: User = Depends(get_user), db: Session = Depends(get_db)):
    trades = (
        db.query(Trade)
        .options(joinedload(Trade.confluences))
        .filter(Trade.user_id == user.id)
        .all()
    )
    return calc_stats(trades)


@router.get("/strategy/{strategy_id}")
def get_stats_by_strategy(strategy_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    trades = (
        db.query(Trade)
        .options(joinedload(Trade.confluences))
        .filter(Trade.user_id == user.id, Trade.strategy_id == strategy_id)
        .all()
    )
    return calc_stats(trades)
