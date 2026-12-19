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
    "honey": (
        "Sidr honey",
        "250 g",
        "Groceries",
        None,
        None,
        "sidr samar wild honey jar asal عسل سدر",
    ),
    "sadu": (
        "Sadu weaving",
        "cushion cover",
        "Crafts",
        None,
        None,
        "sadu handwoven textile rug weaving craft souvenir gift سدو",
    ),
}
# Arabic display names. Shown beside English, never used for matching alone.
arabic = dict(
    dates="تمر خلاص",
    tent="خيمة عائلية",
    meal="مكبوس دجاج",
    tomato="طماطم",
    water="ماء الشرب",
    coffee="قهوة عربية",
    bread="خبز",
    camp="تجهيز مخيم",
    rutab="رطب",
    honey="عسل السدر",
    sadu="نسيج السدو",
)
products = {
    k: dict(
        name=n,
        unit=u,
        category=c,
        pic=i,
        ref=r * 100 if r else None,
        aliases=a,
        ar=arabic[k],
    )
    for k, (n, u, c, i, r, a) in goods.items()
}
categories = ["Groceries", "Dining", "Equipment", "Crafts", "Experiences", "Fulfilment"]
# Licensed photographs (web/public/photos) for entries outside the original
# illustration sheet. Credits are listed in web/app/photos.ts.
for _k in ("honey", "sadu"):
    products[_k]["pic"] = _k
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
        dict(
            tent=305, dates=26, tomato=6, water=9, bread=5, coffee=21, meal=31, honey=58
        ),
    ),
    ("bees", "Liwa Beekeepers", 3, "Family", 30, dict(honey=75)),
    ("weave", "Dhafra Sadu Circle", 2, "Family", 12, dict(sadu=160, coffee=24)),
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
    (
        "forts",
        "Forts of the Liwa crescent",
        3,
        None,
        "Heritage",
        "Watchtowers of the oasis",
        "Drive between restored forts such as Mezaira'a, Qutuf and Dhafeer, built to "
        "guard the settlements and palm groves strung along the Liwa crescent.",
        0,
        75,
        False,
    ),
    (
        "festival",
        "Al Dhafra Festival grounds",
        2,
        None,
        "Heritage",
        "Camels, crafts and competition",
        "Madinat Zayed hosts the Al Dhafra Festival each winter, with camel mazayna, "
        "a heritage market and crafts such as Sadu weaving and Talli embroidery.",
        0,
        90,
        True,
    ),
    (
        "island",
        "Sir Bani Yas Island",
        4,
        None,
        "Coast",
        "Island of the oryx",
        "Cross from the Jebel Dhanna jetty near Al Ruwais to an island wildlife park "
        "with free-roaming Arabian oryx and the remains of an early monastery.",
        0,
        240,
        False,
    ),
    (
        "harbour",
        "Mirfa fishing harbour",
        1,
        None,
        "Food",
        "The morning catch",
        "Watch boats return to a working fishing town and see the day's Gulf catch "
        "before the heat of the day.",
        0,
        40,
        True,
    ),
]
# Editorial details: Arabic name, landscape, best season and a practical note.
# Seasons and notes are general guidance and need local confirmation.
extras = dict(
    coast=("المرفأ", "Coast", "Oct – Apr, late afternoon", "Bring shade. The shore is exposed."),
    dunes=("تل مرعب", "Sands", "Nov – Mar, sunrise or sunset", "Soft sand. Visit with a guide or a capable 4×4."),
    fort=("ليوا", "Oasis", "Oct – Apr, mornings", "Wear covered shoes for uneven ground."),
    farm=("بستان النخيل", "Oasis", "Jun – Aug for rutab, Oct – Apr for walks", "Ask before picking fruit."),
    sea=("الرويس", "Coast", "Oct – Apr", "Quiet roadside stops with limited services."),
    table=("قهوة السوق", "Heartland", "Year-round, evenings", "Coffee is served with the right hand."),
    night=("مخيم الصحراء", "Sands", "Nov – Mar", "Nights get cold in winter. Pack a layer."),
    forts=("قلاع ليوا", "Oasis", "Oct – Apr, mornings", "Many forts are viewed from outside. Check access locally."),
    festival=("مهرجان الظفرة", "Heartland", "Late Oct – Jan", "Festival dates change each edition. Confirm before travelling."),
    island=("صير بني ياس", "Coast", "Oct – Apr", "Ferry and park entry are booked separately. Allow half a day."),
    harbour=("ميناء المرفأ", "Coast", "Year-round, early morning", "A working harbour. Keep clear of boats and nets."),
)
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
        ar=extras[k][0],
        region=extras[k][1],
        best=extras[k][2],
        tip=extras[k][3],
    )
    for k, n, t, i, c, s, d, p, m, a in places
}
# Regional calendar. "confirmed" marks dates published by organisers for this
# edition; other rows describe the usual season and must be checked.
events = [
    dict(
        id="dhafra",
        name="Al Dhafra Festival",
        ar="مهرجان الظفرة",
        place="festival",
        months=[10, 11, 12, 1],
        when="27 Oct 2026 – Jan 2027",
        detail="20th edition. Madinat Zayed finale 12 – 19 Dec 2026 with camel "
        "mazayna, a heritage market and crafts.",
        start="2026-10-27",
        end="2027-01-22",
        confirmed=True,
    ),
    dict(
        id="liwa",
        name="Liwa International Festival",
        ar="مهرجان ليوا الدولي",
        place="dunes",
        months=[12, 1],
        when="Mid-Dec – early Jan",
        detail="Dune races, camping and New Year at Tal Moreeb. The 2025–26 "
        "edition ran 12 Dec – 3 Jan.",
        confirmed=False,
    ),
    dict(
        id="dates",
        name="Al Dhafra Dates Festival & Auction",
        ar="مهرجان ومزاد الظفرة للتمور",
        place="festival",
        months=[10],
        when="October",
        detail="Khalas, Khenaizi and Fard competitions with a honey village. "
        "The 2025 edition ran 17 – 26 Oct.",
        confirmed=False,
    ),
    dict(
        id="water",
        name="Al Dhafra Watersports Festival",
        ar="مهرجان الظفرة للرياضات المائية",
        place="coast",
        months=[3, 4],
        when="Spring",
        detail="Sailing and watersports off Al Mirfa. Dates vary by year.",
        confirmed=False,
    ),
    dict(
        id="rutab",
        name="Rutab harvest",
        ar="موسم الرطب",
        place="farm",
        months=[6, 7, 8],
        when="Jun – Aug",
        detail="Fresh dates ripen in the Liwa groves. A date festival has "
        "traditionally been held in Liwa in July.",
        confirmed=False,
    ),
]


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
    lines: list[Line] = Field(default_factory=list, max_length=len(goods))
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
            k not in categories
            or v < 0
            for k, v in self.caps.items()
        ):
            raise ValueError("Check category caps")
        return self


# Licensed photographs for places added after the illustration sheet.
for _k in ("forts", "festival", "island", "harbour"):
    places[_k]["pic"] = _k

# What the embedded Google map looks up. Invented demo visits have no real
# address, so they show the surrounding area and say so.
for _k, _v in dict(
    coast=("Al Mirfa, Abu Dhabi", True),
    dunes=("Tal Moreeb, Liwa, Abu Dhabi", True),
    fort=("Liwa, Abu Dhabi", False),
    farm=("Liwa Oasis, Abu Dhabi", False),
    sea=("Al Ruwais, Abu Dhabi", True),
    table=("Madinat Zayed, Abu Dhabi", False),
    night=("Tal Moreeb, Liwa, Abu Dhabi", False),
    forts=("Liwa, Abu Dhabi", False),
    festival=("Madinat Zayed, Abu Dhabi", False),
    island=("Sir Bani Yas Island, Abu Dhabi", True),
    harbour=("Al Mirfa, Abu Dhabi", False),
).items():
    places[_k]["map"] = dict(query=_v[0], exact=_v[1])
