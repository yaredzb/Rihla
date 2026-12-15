"""Replaceable demo catalogue. All prices are in fils."""

import json
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, model_validator

DATA = Path(__file__).resolve().parents[1] / "data"
roads = json.loads((DATA / "roads.json").read_text(encoding="utf-8"))
towns = [
    "Abu Dhabi",
    "Al Mirfa",
    "Madinat Zayed",
    "Liwa",
    "Al Ruwais",
    "Tel Moreeb",
    "Liwa farms",
    "City market",
]
# title, unit, category, image, reference AED, aliases
goods = {
    "dates": (
        "Khalas dates",
        "kg",
        "Groceries",
        4,
        32,
        "date fruit fresh dates tamr تمر",
    ),
    "tent": (
        "Family tent",
        "rental",
        "Equipment",
        5,
        340,
        "camping tent canvas shelter خيمة",
    ),
    "meal": (
        "Chicken machboos",
        "meal",
        "Dining",
        6,
        38,
        "rice chicken dinner lunch biryani",
    ),
    "tomato": (
        "Vine tomatoes",
        "kg",
        "Groceries",
        7,
        9,
        "fresh tomato tomatoes vegetables طماطم",
    ),
    "water": (
        "Drinking water",
        "6 × 1 L",
        "Groceries",
        8,
        12,
        "bottled mineral water six pack ماء",
    ),
    "coffee": (
        "Arabic coffee",
        "250 g",
        "Groceries",
        9,
        28,
        "gahwa roasted coffee beans قهوة",
    ),
    "bread": (
        "Khubz bread",
        "6 pieces",
        "Groceries",
        10,
        7,
        "flatbread pita khubz bread خبز",
    ),
    "camp": (
        "Camp setup",
        "night",
        "Equipment",
        11,
        None,
        "furnished campsite overnight glamping",
    ),
    "rutab": ("Rutab dates", "kg", "Groceries", 4, 34, "soft ripe dates rutab"),
}
products = {
    k: dict(name=n, unit=u, category=c, pic=i, ref=r * 100 if r else None, aliases=a)
    for k, (n, u, c, i, r, a) in goods.items()
}
# id, name, town, category, capacity in packs, product offers in AED
suppliers = [
    ("palm", "Liwa Palm Grove", 6, "Farm", 48, dict(dates=30, rutab=29, tomato=8)),
    ("fields", "Oasis Growers", 2, "Farm", 60, dict(dates=28, tomato=7, rutab=32)),
    ("dune", "Dune Outfitters", 3, "Equipment", 15, dict(tent=330, camp=415)),
    (
        "kitchen",
        "Mirfa Family Kitchen",
        1,
        "Family",
        35,
        dict(meal=32, coffee=24, bread=6),
    ),
    (
        "souk",
        "Zayed Grocer",
        2,
        "Grocer",
        100,
        dict(water=10, coffee=26, bread=6, tomato=8, dates=29),
    ),
    (
        "majlis",
        "Oasis Table",
        3,
        "Family",
        70,
        dict(meal=34, coffee=23, bread=5, water=12),
    ),
    (
        "coast",
        "Coast Provisions",
        4,
        "Grocer",
        65,
        dict(water=9, bread=5, tent=320, coffee=22),
    ),
    (
        "chain",
        "Regional Superstore",
        2,
        "Chain",
        180,
        dict(tent=305, dates=26, tomato=6, water=9, bread=5, coffee=21, meal=31),
    ),
]
# Display anchors are routing nodes, not verified business addresses.
places = [
    (
        "coast",
        "Al Mirfa",
        1,
        -1,
        "Coast",
        "The quiet coast",
        "Follow the fishing harbour to the shore and watch the light move across the Gulf.",
        0,
        45,
        True,
    ),
    (
        "dunes",
        "Tel Moreeb",
        5,
        0,
        "Desert",
        "A sea of dunes",
        "Take the road south of Liwa to the edge of the Empty Quarter.",
        0,
        60,
        False,
    ),
    (
        "fort",
        "Liwa heritage walk",
        3,
        1,
        "Heritage",
        "Stories in clay",
        "Explore the oasis and its earthen fort architecture on a community walk.",
        25,
        60,
        True,
    ),
    (
        "farm",
        "Date palm grove",
        6,
        2,
        "Farms",
        "Beneath the palms",
        "Join a grower for a walk through a date grove and collect farm goods here.",
        15,
        45,
        True,
    ),
    (
        "sea",
        "Al Ruwais",
        4,
        3,
        "Coast",
        "The western shore",
        "Pause beside the Gulf on the western stretch of the coastal road.",
        0,
        35,
        True,
    ),
    (
        "table",
        "Coffee at the souk",
        2,
        9,
        "Food",
        "A shared table",
        "Meet a local host for Arabic coffee in Madinat Zayed.",
        20,
        40,
        True,
    ),
    (
        "night",
        "Desert camp visit",
        5,
        11,
        "Desert",
        "The last light",
        "Visit a camp at the dunes with a community guide.",
        45,
        90,
        False,
    ),
]
places = {
    k: dict(
        id=k,
        name=n,
        town=t,
        pic=i,
        kind=c,
        subtitle=s,
        description=d,
        price=p * 100,
        minutes=m,
        accessible=a,
    )
    for k, n, t, i, c, s, d, p, m, a in places
}


class Line(BaseModel):
    item: str
    qty: int = Field(ge=1, le=500)
    vendor: str = ""
    receipt: int | None = Field(None, ge=0, le=100000000)


class Trip(BaseModel):
    model_config = ConfigDict(extra="forbid")
    origin: int = Field(0, ge=0, le=4)
    end: int = Field(3, ge=1, le=5)
    people: int = Field(1, ge=1, le=60)
    days: int = Field(1, ge=1, le=14)
    budget: int = Field(0, ge=0, le=100000000)
    caps: dict[str, int] = {}
    lines: list[Line] = Field(default_factory=list, max_length=9)
    stops: list[str] = []
    weights: list[int] = [40, 30, 30]
    accessible: bool = False
    split: bool = False
    delivery: bool = False
    localOnly: bool = False

    @model_validator(mode="after")
    def valid(self):
        keys = [x.item for x in self.lines]
        if len(set(keys)) != len(keys) or not set(keys) <= products.keys():
            raise ValueError("Review items")
        if (
            len(set(self.stops)) != len(self.stops)
            or not set(self.stops) <= places.keys()
        ):
            raise ValueError("Review stops")
        if len(self.weights) != 3 or min(self.weights) < 0 or sum(self.weights) != 100:
            raise ValueError("Weights must total 100")
        if any(
            k not in {"Groceries", "Dining", "Equipment", "Experiences", "Fulfilment"}
            or v < 0
            for k, v in self.caps.items()
        ):
            raise ValueError("Check category caps")
        return self
